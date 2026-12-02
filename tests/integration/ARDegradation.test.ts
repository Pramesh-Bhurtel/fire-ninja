/**
 * Integration test: AR mode camera permission degradation
 *
 * When getUserMedia rejects (permission denied), ARModeScene must:
 *   - Set ARStore.cameraPermission to 'denied'
 *   - Not throw / crash (error is handled gracefully)
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useARStore } from '../../src/stores/ARStore';

// ─── Phaser mock ──────────────────────────────────────────────────────────────
// ARModeScene extends Phaser.Scene and references Phaser.Input.Keyboard.KeyCodes.
// We stub enough of Phaser to allow importing and running create() without a renderer.
vi.mock('phaser', () => {
  class MockScene {
    scale = { width: 800, height: 600 };
    input = {
      on: vi.fn(),
      keyboard: { addKey: vi.fn(() => ({ on: vi.fn() })) },
    };
    add = {
      rectangle: vi.fn(() => ({})),
      text: vi.fn(() => ({
        setOrigin: vi.fn().mockReturnThis(),
        setDepth: vi.fn().mockReturnThis(),
        setInteractive: vi.fn().mockReturnThis(),
        on: vi.fn().mockReturnThis(),
      })),
    };
    scene = { start: vi.fn() };
    constructor(_config: unknown) {}
  }

  const Input = {
    Keyboard: {
      KeyCodes: { SPACE: 32 },
    },
    Pointer: class {},
  };

  return {
    default: { Scene: MockScene, Input },
    Scene: MockScene,
    Input,
  };
});

// ─── System mocks (Phaser-dependent subsystems) ───────────────────────────────
vi.mock('../../src/systems/Spawner', () => {
  class Spawner {
    getAllActiveEntities = vi.fn(() => []);
    getPoolMap = vi.fn(() => new Map());
    tick = vi.fn();
  }
  return { Spawner };
});

vi.mock('../../src/systems/PhysicsSystem', () => {
  class PhysicsSystem {
    update = vi.fn();
  }
  return { PhysicsSystem };
});

vi.mock('../../src/systems/CollisionSystem', () => {
  class CollisionSystem {
    update = vi.fn();
  }
  return { CollisionSystem };
});

vi.mock('../../src/systems/AutoSparkSystem', () => {
  class AutoSparkSystem {
    tick = vi.fn();
    reset = vi.fn();
  }
  return { AutoSparkSystem };
});

vi.mock('../../src/systems/SaveManager', () => ({
  SaveManager: {
    debouncedSave: vi.fn(),
    getCurrent: vi.fn(() => ({
      version: 1,
      highScore: 0,
      runHistory: [],
      achievements: {},
      unlockedCosmetics: [],
      settings: {
        masterVolume: 1.0,
        sfxVolume: 1.0,
        musicVolume: 0.8,
        activeCosmetics: [],
      },
      meta: { totalPlayTimeSeconds: 0 },
    })),
  },
}));

// AR subsystem mocks — must be at module top level (Vitest hoists vi.mock calls)
vi.mock('../../src/ar/HandTracker', () => ({
  HandTracker: vi.fn().mockImplementation(() => ({
    start: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn(),
  })),
}));

vi.mock('../../src/ar/ARCollisionBridge', () => ({
  ARCollisionBridge: {
    setCollisionSystem: vi.fn(),
    setActiveEntities: vi.fn(),
    processSwipe: vi.fn(),
    processPinch: vi.fn(),
  },
}));

describe('AR degradation — camera permission denied', () => {
  beforeEach(() => {
    // Reset AR store to initial state
    useARStore.setState({
      cameraPermission: 'unknown',
      trackerReady: false,
    });

    // Suppress expected console.warn noise
    vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    // Restore mediaDevices if it was set
    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      value: undefined,
      writable: true,
      configurable: true,
    });
  });

  it('sets cameraPermission to "denied" when getUserMedia rejects', async () => {
    // Arrange: getUserMedia rejects with a permission denied error
    const permissionError = new DOMException('Permission denied', 'NotAllowedError');
    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn().mockRejectedValue(permissionError),
      },
      writable: true,
      configurable: true,
    });

    const { ARModeScene } = await import('../../src/scenes/ARModeScene');
    const scene = new ARModeScene();

    // create() sets up the scene synchronously; camera init is triggered via initCamera()
    scene.create();

    // Act: initCamera() performs the getUserMedia call
    await expect(scene.initCamera()).resolves.toBeUndefined();

    // Assert
    expect(useARStore.getState().cameraPermission).toBe('denied');
  });

  it('does not throw when getUserMedia is unavailable entirely', async () => {
    // Simulate an environment where mediaDevices is not present at all
    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      value: undefined,
      writable: true,
      configurable: true,
    });

    const { ARModeScene } = await import('../../src/scenes/ARModeScene');
    const scene = new ARModeScene();

    // create() must not throw; initCamera() must not throw even without mediaDevices
    scene.create();
    await expect(scene.initCamera()).resolves.toBeUndefined();
  });

  it('leaves cameraPermission as "granted" when getUserMedia succeeds', async () => {
    // A minimal mock MediaStream / MediaStreamTrack
    const mockTrack = { stop: vi.fn() };
    const mockStream = {
      getTracks: vi.fn(() => [mockTrack]),
    } as unknown as MediaStream;

    // Mock a video element that play() resolves immediately
    const mockVideo = {
      srcObject: null as unknown,
      autoplay: false,
      playsInline: false,
      muted: false,
      style: { cssText: '' },
      play: vi.fn().mockResolvedValue(undefined),
      remove: vi.fn(),
    } as unknown as HTMLVideoElement;

    vi.spyOn(document, 'createElement').mockReturnValue(mockVideo as unknown as HTMLElement);
    vi.spyOn(document.body, 'appendChild').mockImplementation(() => mockVideo as unknown as Node);

    Object.defineProperty(globalThis.navigator, 'mediaDevices', {
      value: {
        getUserMedia: vi.fn().mockResolvedValue(mockStream),
      },
      writable: true,
      configurable: true,
    });

    const { ARModeScene } = await import('../../src/scenes/ARModeScene');
    const scene = new ARModeScene();

    // create() sets up the scene synchronously; camera init is triggered via initCamera()
    scene.create();
    await expect(scene.initCamera()).resolves.toBeUndefined();

    expect(useARStore.getState().cameraPermission).toBe('granted');
  });
});
