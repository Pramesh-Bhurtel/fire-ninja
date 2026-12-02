/**
 * Integration tests: GameScene lifecycle — resource leak detection
 *
 * Mounts GameScene against a minimal Phaser stub in jsdom, runs the scene's
 * create/shutdown cycle twice, and asserts:
 *   1. No leaked setTimeout handles after shutdown (every set has a matching clear)
 *   2. No leaked window event listeners (every addEventListener has a matching
 *      removeEventListener by the time the scene shuts down)
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ─── Phaser stub ─────────────────────────────────────────────────────────────
// GameScene uses only a small surface of the Phaser API in create() and
// shutdown(). We stub exactly those members so the module can be imported
// and exercised without a real browser/WebGL context.

vi.mock('phaser', () => {
  // Minimal camera stub
  const makeCamera = () => ({
    setSize: vi.fn(),
    shake: vi.fn(),
    flash: vi.fn(),
  });

  // Minimal Scale stub
  const makeScale = (w = 800, h = 600) => ({
    width: w,
    height: h,
    on: vi.fn(),
  });

  // Key stub returned by addKey()
  const makeKey = () => ({
    on: vi.fn(),
  });

  // Keyboard stub
  const makeKeyboard = () => ({
    addKey: vi.fn(() => makeKey()),
  });

  // Input stub
  const makeInput = (keyboard = makeKeyboard()) => ({
    on: vi.fn(),
    keyboard,
  });

  // Tweens stub
  const makeTweens = () => ({
    add: vi.fn(),
  });

  // Minimal Scene class — holds references that GameScene's create() uses
  class Scene {
    key: string;
    scale = makeScale();
    input = makeInput();
    cameras = { main: makeCamera() };
    tweens = makeTweens();
    // scene manager (for launching/pausing other scenes)
    scene = {
      pause: vi.fn(),
      launch: vi.fn(),
      start: vi.fn(),
      restart: vi.fn(),
    };

    constructor(config: { key: string }) {
      this.key = config?.key ?? 'UnknownScene';
    }

    // Phaser Scene lifecycle stubs
    add = {
      rectangle: vi.fn(() => ({})),
      text: vi.fn(() => ({
        setOrigin: vi.fn().mockReturnThis(),
        setDepth: vi.fn().mockReturnThis(),
      })),
      existing: vi.fn(),
    };
  }

  const KeyCodes = {
    SPACE: 32,
    A: 65,
    S: 83,
    D: 68,
    W: 87,
  };

  return {
    default: {
      Scene,
      Input: { Keyboard: { KeyCodes } },
    },
    Scene,
  };
});

// ─── Stub heavy subsystems that GameScene imports ────────────────────────────
// These all do real work (IndexedDB, Web Audio, Phaser graphics) that is
// irrelevant to the lifecycle/leak tests.

vi.mock('../../src/systems/Spawner', () => ({
  Spawner: class {
    getAllActiveEntities = vi.fn(() => []);
    getPoolMap = vi.fn(() => new Map());
    tick = vi.fn();
    setSpawner = vi.fn();
  },
}));

vi.mock('../../src/systems/PhysicsSystem', () => ({
  PhysicsSystem: class {
    update = vi.fn();
  },
}));

vi.mock('../../src/systems/CollisionSystem', () => ({
  CollisionSystem: class {
    update = vi.fn();
  },
}));

vi.mock('../../src/systems/AutoSparkSystem', () => ({
  AutoSparkSystem: class {
    tick = vi.fn();
  },
}));

vi.mock('../../src/systems/SkillsSystem', () => ({
  SkillsSystem: {
    setSpawner: vi.fn(),
    fireNova: vi.fn(),
    timeFreeze: vi.fn(),
    meteorShower: vi.fn(),
    spiritBlade: vi.fn(),
    fireNovaFree: vi.fn(),
  },
  SKILL_DEFS: [],
}));

vi.mock('../../src/systems/SaveManager', () => ({
  SaveManager: {
    getCurrent: vi.fn(() => ({ highScore: 0, runHistory: [] })),
    debouncedSave: vi.fn(),
    load: vi.fn(() => Promise.resolve({ highScore: 0, runHistory: [] })),
  },
}));

vi.mock('../../src/systems/AchievementSystem', () => ({
  AchievementSystem: { evaluate: vi.fn() },
}));

vi.mock('../../src/audio/AudioManager', () => ({
  AudioManager: {
    playSound: vi.fn(),
    playSliceSound: vi.fn(),
    init: vi.fn(),
  },
}));

vi.mock('../../src/utils/floatingText', () => ({
  spawnFloatingText: vi.fn(),
  screenShake: vi.fn(),
  screenFlash: vi.fn(),
}));

// ─── Import GameScene AFTER mocks are established ────────────────────────────
import { GameScene } from '../../src/scenes/GameScene';
import { usePlayerStore } from '../../src/stores/PlayerStore';
import { useGameStore } from '../../src/stores/GameStore';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function resetStores() {
  usePlayerStore.getState().resetRun();
  useGameStore.setState({
    gamePhase: 'booting',
    isTimeFrozen: false,
    autoSlashActive: false,
    currentSceneKey: 'BootScene',
    spawnRate: 1500,
    frameTime: 16.67,
    particleBudget: 30,
  });
}

/**
 * Instantiate GameScene and call its create() / shutdown() lifecycle methods.
 * Returns the scene instance so callers can inspect state if needed.
 */
function runSceneLifecycle(): GameScene {
  const scene = new GameScene();
  scene.create();
  scene.shutdown();
  return scene;
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('GameScene lifecycle — no resource leaks', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetStores();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetStores();
    vi.restoreAllMocks();
  });

  // ── setTimeout leak detection ──────────────────────────────────────────────

  describe('setTimeout handles', () => {
    it('every setTimeout call is paired with a clearTimeout after shutdown (run 1)', () => {
      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

      runSceneLifecycle();

      const setCount = setTimeoutSpy.mock.calls.length;
      const clearCount = clearTimeoutSpy.mock.calls.length;

      // After shutdown the number of clearTimeout calls must be >= setCount.
      // (PlayerStore's combo timer adds its own pair; we only care that nothing
      //  stays outstanding.)
      expect(clearCount).toBeGreaterThanOrEqual(setCount);
    });

    it('every setTimeout call is paired with a clearTimeout after shutdown (run 2)', () => {
      // Run the lifecycle a second time with fresh spies to confirm no
      // timers leaked from the first run.
      runSceneLifecycle(); // run 1 — warms up any module-level timers

      vi.restoreAllMocks();

      const setTimeoutSpy = vi.spyOn(globalThis, 'setTimeout');
      const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');

      runSceneLifecycle(); // run 2

      const setCount = setTimeoutSpy.mock.calls.length;
      const clearCount = clearTimeoutSpy.mock.calls.length;

      expect(clearCount).toBeGreaterThanOrEqual(setCount);
    });

    it('no pending timers survive scene shutdown (fake-timer check)', () => {
      // After shutdown, advancing fake timers should not trigger any
      // callbacks that try to mutate store state.
      runSceneLifecycle();

      const comboBefore = usePlayerStore.getState().combo;

      // Advance well past the longest timer the scene could set (bellows ~4000ms).
      vi.advanceTimersByTime(10_000);

      // No timer should have incremented or decremented combo.
      expect(usePlayerStore.getState().combo).toBe(comboBefore);
    });
  });

  // ── window.addEventListener leak detection ────────────────────────────────

  describe('window event listeners', () => {
    it('no net window event listeners are added during create/shutdown (run 1)', () => {
      const addSpy = vi.spyOn(window, 'addEventListener');
      const removeSpy = vi.spyOn(window, 'removeEventListener');

      runSceneLifecycle();

      // Count how many times each listener type was added / removed.
      // For every unique [type, listener] pair added, there should be a
      // matching removal.
      const added = addSpy.mock.calls.length;
      const removed = removeSpy.mock.calls.length;

      // GameScene does not call window.addEventListener directly — the
      // count must be zero (or balanced if any internal stub uses it).
      expect(added).toBe(removed);
    });

    it('no net window event listeners are added during create/shutdown (run 2)', () => {
      runSceneLifecycle(); // prime

      vi.restoreAllMocks();

      const addSpy = vi.spyOn(window, 'addEventListener');
      const removeSpy = vi.spyOn(window, 'removeEventListener');

      runSceneLifecycle();

      expect(addSpy.mock.calls.length).toBe(removeSpy.mock.calls.length);
    });

    it('specific event types added during create are removed during shutdown', () => {
      const addSpy = vi.spyOn(window, 'addEventListener');
      const removeSpy = vi.spyOn(window, 'removeEventListener');

      runSceneLifecycle();

      // Build a set of event types that were added
      const addedTypes = new Set(addSpy.mock.calls.map(([type]) => type as string));
      const removedTypes = new Set(removeSpy.mock.calls.map(([type]) => type as string));

      // Every event type that was added must also have been removed
      for (const type of addedTypes) {
        expect(removedTypes).toContain(type);
      }
    });
  });

  // ── GameEvents subscriber cleanup ─────────────────────────────────────────

  describe('GameEvents subscriptions', () => {
    it('create() subscribes to events, shutdown() unsubscribes all', () => {
      // After shutdown(), the _eventUnsubs array should be cleared.
      const scene = new GameScene();
      scene.create();

      // The scene has 5 internal subscriptions while running
      // (levelUp, rankUp, comboMilestone, gameOver, hitScored).
      // Access via the private field requires casting.
      const privateScene = scene as unknown as { _eventUnsubs: Array<() => void> };
      expect(privateScene._eventUnsubs.length).toBeGreaterThan(0);

      scene.shutdown();

      // After shutdown, the array must be cleared (no dangling listeners)
      expect(privateScene._eventUnsubs.length).toBe(0);
    });

    it('two scene lifecycles: second create has fresh subscriptions', () => {
      const scene1 = new GameScene();
      scene1.create();
      scene1.shutdown();

      const scene2 = new GameScene();
      scene2.create();

      const privateScene2 = scene2 as unknown as { _eventUnsubs: Array<() => void> };
      expect(privateScene2._eventUnsubs.length).toBeGreaterThan(0);

      scene2.shutdown();
      expect(privateScene2._eventUnsubs.length).toBe(0);
    });
  });

  // ── Store state invariants across two lifecycle runs ──────────────────────

  describe('store state across two lifecycle runs', () => {
    it('stores reset cleanly between runs — no state bleeds from run 1 to run 2', () => {
      runSceneLifecycle(); // run 1

      // Manually set some state to simulate mid-run values
      usePlayerStore.setState({ combo: 7, sessionScore: 500 });
      resetStores(); // simulate game-over reset

      runSceneLifecycle(); // run 2

      const p = usePlayerStore.getState();
      expect(p.combo).toBe(0);
      expect(p.sessionScore).toBe(0);
    });

    it('gamePhase transitions correctly through two scene mounts', () => {
      // create() calls setGamePhase('playing')
      const scene1 = new GameScene();
      scene1.create();
      expect(useGameStore.getState().gamePhase).toBe('playing');
      scene1.shutdown();

      // Reset to booting between runs (as the app would)
      useGameStore.getState().setGamePhase('booting');

      const scene2 = new GameScene();
      scene2.create();
      expect(useGameStore.getState().gamePhase).toBe('playing');
      scene2.shutdown();
    });
  });
});
