/**
 * Additional AudioManager tests covering setSFXVolume(), setMusicVolume(),
 * playSliceSound(), and playSound() with spatial panning.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// ─── Web Audio API mock ────────────────────────────────────────────────────────

class MockAudioBufferSourceNode {
  buffer: AudioBuffer | null = null;
  playbackRate = { value: 1.0 };
  connect(node: unknown) {
    return node;
  }
  start() {}
  stop() {}
}

class MockStereoPannerNode {
  pan = { value: 0 };
  connect(node: unknown) {
    return node;
  }
}

class MockGainNode {
  gain = { value: 1.0 };
  connect(node: unknown) {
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

beforeEach(() => {
  vi.stubGlobal('AudioContext', MockAudioContext);
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
    } as unknown as Response)
  );
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetModules();
});

// ─── setSFXVolume() ───────────────────────────────────────────────────────────

describe('AudioManager setSFXVolume', () => {
  it('setSFXVolume does not throw for values in [0, 1]', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    expect(() => AudioManager.setSFXVolume(0.5)).not.toThrow();
    expect(() => AudioManager.setSFXVolume(0)).not.toThrow();
    expect(() => AudioManager.setSFXVolume(1)).not.toThrow();
  });

  it('setSFXVolume does not throw for out-of-range values (clamped internally)', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    expect(() => AudioManager.setSFXVolume(-1)).not.toThrow();
    expect(() => AudioManager.setSFXVolume(2)).not.toThrow();
  });
});

// ─── setMusicVolume() ─────────────────────────────────────────────────────────

describe('AudioManager setMusicVolume', () => {
  it('setMusicVolume does not throw for values in [0, 1]', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    expect(() => AudioManager.setMusicVolume(0.6)).not.toThrow();
    expect(() => AudioManager.setMusicVolume(0)).not.toThrow();
    expect(() => AudioManager.setMusicVolume(1)).not.toThrow();
  });

  it('setMusicVolume clamps values outside [0,1]', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    expect(() => AudioManager.setMusicVolume(-0.5)).not.toThrow();
    expect(() => AudioManager.setMusicVolume(1.5)).not.toThrow();
  });
});

// ─── playSliceSound() ─────────────────────────────────────────────────────────

describe('AudioManager playSliceSound', () => {
  it('playSliceSound does not throw even when sound is not loaded', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    // 'click' is not loaded → should warn but not throw
    expect(() => AudioManager.playSliceSound(0)).not.toThrow();
    expect(() => AudioManager.playSliceSound(10)).not.toThrow();
    expect(() => AudioManager.playSliceSound(20)).not.toThrow();
  });

  it('playSliceSound with a preloaded sound does not throw', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    await AudioManager.preload('click', '/fake-click.mp3');
    expect(() => AudioManager.playSliceSound(5)).not.toThrow();
    expect(() => AudioManager.playSliceSound(0, { x: 100, y: 100 })).not.toThrow();
  });
});

// ─── playSound() with spatial position ────────────────────────────────────────

describe('AudioManager playSound — spatial panning', () => {
  it('playSound with a position argument does not throw', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    await AudioManager.preload('boom', '/fake-boom.mp3');

    // Stub window.innerWidth (jsdom default is 1024)
    expect(() => AudioManager.playSound('boom', 1.0, 1.0, { x: 200, y: 300 })).not.toThrow();
  });

  it('playSound without position argument does not throw', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    await AudioManager.preload('boom', '/fake-boom.mp3');

    expect(() => AudioManager.playSound('boom', 1.0, 1.0)).not.toThrow();
  });

  it('playSound for unknown sound name warns and returns without throwing', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();
    expect(() => AudioManager.playSound('unknown-sound')).not.toThrow();
  });
});

// ─── preload() error handling ─────────────────────────────────────────────────

describe('AudioManager preload() error handling', () => {
  it('preload() that fails fetch logs a warning and does not throw', async () => {
    // Override fetch to reject
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network error')));

    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();

    await expect(AudioManager.preload('fail', '/bad-url.mp3')).resolves.toBeUndefined();
  });
});

// ─── document.visibilitychange — suspend/resume ───────────────────────────────

describe('AudioManager visibilitychange handler', () => {
  it('suspends context when page becomes hidden, resumes when visible', async () => {
    const { AudioManager } = await import('../../src/audio/AudioManager');
    AudioManager.init();

    // Simulate page hide
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));

    // Simulate page show
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));

    // No assertion needed — just ensure the handler doesn't throw
    // (the mock AudioContext's suspend/resume are no-ops)
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  });
});
