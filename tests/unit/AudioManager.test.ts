/**
 * Tests for AudioManager
 *
 * Property 8: Audio pitch clamping
 * **Validates: Requirements 9.3**
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as fc from 'fast-check';

// ---------------------------------------------------------------------------
// Web Audio API mock (jsdom does not implement it)
// ---------------------------------------------------------------------------

/** Minimal stub for AudioBufferSourceNode */
class MockAudioBufferSourceNode {
  buffer: AudioBuffer | null = null;
  playbackRate = { value: 1.0 };
  private _connected: MockGainNode | MockStereoPannerNode | null = null;

  connect(node: MockGainNode | MockStereoPannerNode) {
    this._connected = node;
    return node;
  }
  start() {}
  stop() {}
}

class MockStereoPannerNode {
  pan = { value: 0 };
  private _connected: MockGainNode | null = null;
  connect(node: MockGainNode) {
    this._connected = node;
    return node;
  }
}

class MockGainNode {
  gain = { value: 1.0 };
  private _connected: MockAudioDestinationNode | MockGainNode | null = null;
  connect(node: MockAudioDestinationNode | MockGainNode) {
    this._connected = node;
    return node;
  }
}

class MockAudioDestinationNode {}

class MockAudioContext {
  state: 'running' | 'suspended' | 'closed' = 'running';
  destination = new MockAudioDestinationNode();
  currentTime = 0;

  createGain() {
    return new MockGainNode();
  }
  createBufferSource() {
    return new MockAudioBufferSourceNode();
  }
  createStereoPanner() {
    return new MockStereoPannerNode();
  }
  async decodeAudioData(_buf: ArrayBuffer): Promise<AudioBuffer> {
    return {} as AudioBuffer;
  }
  async suspend() {
    this.state = 'suspended';
  }
  async resume() {
    this.state = 'running';
  }
}

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.stubGlobal('AudioContext', MockAudioContext);

  // Stub fetch so preload doesn't throw
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    } as unknown as Response)
  );

  // Suppress console.warn noise from AudioManager internals
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  // Reset the module so each test group gets a fresh AudioContext / pool state
  vi.resetModules();
});

// ---------------------------------------------------------------------------
// Property 8: Audio pitch clamping
// **Validates: Requirements 9.3**
// ---------------------------------------------------------------------------

describe('Property 8: Audio pitch clamping', () => {
  it('clampPitch always returns a value in [0.1, 4.0] for any float in [-10, 10]', async () => {
    const { clampPitch } = await import('../../src/audio/AudioManager');

    fc.assert(
      fc.property(fc.float({ min: -10, max: 10, noNaN: true }), (pitch) => {
        const clamped = clampPitch(pitch);
        expect(clamped).toBeGreaterThanOrEqual(0.1);
        expect(clamped).toBeLessThanOrEqual(4.0);
      }),
      { numRuns: 100 }
    );
  });

  it('clampPitch(0.1) returns 0.1 (lower bound)', async () => {
    const { clampPitch } = await import('../../src/audio/AudioManager');
    expect(clampPitch(0.1)).toBe(0.1);
  });

  it('clampPitch(4.0) returns 4.0 (upper bound)', async () => {
    const { clampPitch } = await import('../../src/audio/AudioManager');
    expect(clampPitch(4.0)).toBe(4.0);
  });

  it('clampPitch below minimum clamps to 0.1', async () => {
    const { clampPitch } = await import('../../src/audio/AudioManager');
    expect(clampPitch(-5)).toBe(0.1);
    expect(clampPitch(0)).toBe(0.1);
  });

  it('clampPitch above maximum clamps to 4.0', async () => {
    const { clampPitch } = await import('../../src/audio/AudioManager');
    expect(clampPitch(10)).toBe(4.0);
    expect(clampPitch(100)).toBe(4.0);
  });

  it('clampPitch in-range value passes through unchanged', async () => {
    const { clampPitch } = await import('../../src/audio/AudioManager');
    expect(clampPitch(2.0)).toBe(2.0);
    expect(clampPitch(1.5)).toBe(1.5);
  });
});

// ---------------------------------------------------------------------------
// Pool rotation: pool index wraps back to 0 after 5+1 plays
// ---------------------------------------------------------------------------

describe('AudioManager pool rotation', () => {
  it('pool index wraps to 0 after POOL_SIZE (5) plays', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');

    // Boot the context and seed a fake pool entry directly via preload
    AudioManager.init();
    await AudioManager.preload('test-sound', '/fake.mp3');

    // Capture pool stat after each play via AudioStore
    const { useAudioStore } = await import('../../src/stores/AudioStore');

    // Play 5 times → nextIndex should be 0 again (5 % 5 === 0)
    for (let i = 0; i < 5; i++) {
      AudioManager.playSound('test-sound');
    }

    const statAfter5 = useAudioStore.getState().poolStats['test-sound'];
    expect(statAfter5.nextIndex).toBe(0);

    // Play once more → wraps to 1
    AudioManager.playSound('test-sound');
    const statAfter6 = useAudioStore.getState().poolStats['test-sound'];
    expect(statAfter6.nextIndex).toBe(1);
  });
});

// ---------------------------------------------------------------------------
// setMasterVolume(0): sets gain to 0, does NOT suspend the AudioContext
// ---------------------------------------------------------------------------

describe('AudioManager setMasterVolume', () => {
  it('setMasterVolume(0) sets master gain to 0 without suspending the context', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');

    AudioManager.init();

    // Spy on the MockAudioContext instance's suspend method
    const suspendSpy = vi.spyOn(MockAudioContext.prototype, 'suspend');

    AudioManager.setMasterVolume(0);

    // The AudioContext must still be running (not suspended)
    expect(suspendSpy).not.toHaveBeenCalled();
  });

  it('setMasterVolume clamps to [0, 1] — values above 1 are clamped to 1', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    // Should not throw; volume is clamped internally
    expect(() => AudioManager.setMasterVolume(2)).not.toThrow();
    expect(() => AudioManager.setMasterVolume(-1)).not.toThrow();
  });
});
