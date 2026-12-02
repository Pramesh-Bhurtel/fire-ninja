import { useAudioStore } from '../stores/AudioStore';

interface SoundPool {
  buffer: AudioBuffer;
  sources: AudioBufferSourceNode[];
  gainNodes: GainNode[];
  nextIndex: number;
}

const POOL_SIZE = 5;

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let sfxBus: GainNode | null = null;
let musicBus: GainNode | null = null;
const pools = new Map<string, SoundPool>();
let gestureUnlockAttached = false;

/**
 * Resume the AudioContext after a user gesture.  Browsers suspend any
 * AudioContext that was created before — or without — a user interaction.
 * We call resume() here and update the store so playback can proceed.
 */
function resumeContext(): void {
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx
      .resume()
      .then(() => {
        useAudioStore.getState().setAudioContextState('running');
      })
      .catch(() => {
        /* ignore */
      });
  }
}

/**
 * Attach one-time and persistent gesture listeners that unlock the
 * AudioContext on the first user interaction and re-unlock it whenever
 * the page becomes visible again after a suspend.
 */
function attachGestureUnlock(): void {
  if (gestureUnlockAttached) return;
  gestureUnlockAttached = true;

  const unlock = () => resumeContext();

  // Cover pointer, keyboard, and touch in one pass
  document.addEventListener('pointerdown', unlock, { passive: true });
  document.addEventListener('keydown', unlock, { passive: true });
  document.addEventListener('touchstart', unlock, { passive: true });

  // Visibility change — suspend when hidden, resume when visible
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audioCtx
        ?.suspend()
        .then(() => {
          useAudioStore.getState().setAudioContextState('suspended');
        })
        .catch(() => {
          /* ignore */
        });
    } else {
      resumeContext();
    }
  });
}

function getContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext();
    masterGain = audioCtx.createGain();
    sfxBus = audioCtx.createGain();
    musicBus = audioCtx.createGain();

    sfxBus.connect(masterGain);
    musicBus.connect(masterGain);
    masterGain.connect(audioCtx.destination);

    masterGain.gain.value = 1.0;
    sfxBus.gain.value = 1.0;
    musicBus.gain.value = 0.8;

    attachGestureUnlock();

    // Sync initial state to store
    useAudioStore
      .getState()
      .setAudioContextState(audioCtx.state === 'running' ? 'running' : 'suspended');
  }
  return audioCtx;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/** Exported for testing: applies the [0.1, 4.0] pitch clamp used by playSound. */
export function clampPitch(pitch: number): number {
  return clamp(pitch, 0.1, 4.0);
}

export const AudioManager = {
  init(): void {
    // Lazily creates context on first user interaction
    getContext();
  },

  async preload(soundName: string, url: string): Promise<void> {
    const ctx = getContext();
    try {
      const response = await fetch(url);
      const arrayBuffer = await response.arrayBuffer();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer);

      const pool: SoundPool = {
        buffer: audioBuffer,
        sources: [],
        gainNodes: [],
        nextIndex: 0,
      };

      // Pre-create gain nodes for the pool
      for (let i = 0; i < POOL_SIZE; i++) {
        const gain = ctx.createGain();
        gain.connect(sfxBus!);
        pool.gainNodes.push(gain);
        pool.sources.push(null as unknown as AudioBufferSourceNode); // placeholder
      }

      pools.set(soundName, pool);
      useAudioStore.getState().updatePoolStat(soundName, {
        size: POOL_SIZE,
        nextIndex: 0,
      });
    } catch (err) {
      console.warn(`[AudioManager] Failed to preload ${soundName}:`, err);
    }
  },

  playSound(
    soundName: string,
    pitch = 1.0,
    volume = 1.0,
    position?: { x: number; y: number }
  ): void {
    const ctx = audioCtx;
    if (!ctx) return;
    // Attempt to resume if still suspended (e.g. after a user gesture we may
    // not have caught yet via the global listener).
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          useAudioStore.getState().setAudioContextState('running');
          // Re-attempt playback now that context is running
          AudioManager.playSound(soundName, pitch, volume, position);
        })
        .catch(() => {
          /* ignore */
        });
      return;
    }

    const pool = pools.get(soundName);
    if (!pool) {
      console.warn(`[AudioManager] Sound not loaded: ${soundName}`);
      return;
    }

    const idx = pool.nextIndex;
    pool.nextIndex = (pool.nextIndex + 1) % POOL_SIZE;

    // Create a new source node (they are single-use by Web Audio spec)
    const source = ctx.createBufferSource();
    source.buffer = pool.buffer;
    source.playbackRate.value = clamp(pitch, 0.1, 4.0);
    pool.sources[idx] = source;

    const gainNode = pool.gainNodes[idx];
    gainNode.gain.value = clamp(volume, 0.0, 1.0);

    if (position && sfxBus) {
      // Spatial panning based on horizontal position
      const panner = ctx.createStereoPanner();
      const viewportWidth = window.innerWidth;
      panner.pan.value = clamp((position.x / viewportWidth) * 2 - 1, -1, 1);
      source.connect(panner);
      panner.connect(gainNode);
    } else {
      source.connect(gainNode);
    }

    source.start();

    useAudioStore.getState().updatePoolStat(soundName, {
      size: POOL_SIZE,
      nextIndex: pool.nextIndex,
    });
  },

  /**
   * Play the slice/hit sound with combo-driven pitch.
   * pitch = 1.0 + clamp(combo, 0, 20) * 0.05
   */
  playSliceSound(combo: number, position?: { x: number; y: number }): void {
    const pitch = 1.0 + clamp(combo, 0, 20) * 0.05;
    this.playSound('click', pitch, 1.0, position);
  },

  setMasterVolume(v: number): void {
    if (masterGain) masterGain.gain.value = clamp(v, 0, 1);
  },

  setSFXVolume(v: number): void {
    if (sfxBus) sfxBus.gain.value = clamp(v, 0, 1);
  },

  setMusicVolume(v: number): void {
    if (musicBus) musicBus.gain.value = clamp(v, 0, 1);
  },
};
