/**
 * Integration test: AutoSparkSystem passive income
 *
 * Verifies that AutoSparkSystem.tick() correctly awards passive power and
 * session score at 1-second intervals when the game is in the 'playing' phase.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { usePlayerStore } from '../../src/stores/PlayerStore';
import { useGameStore } from '../../src/stores/GameStore';
import { AutoSparkSystem } from '../../src/systems/AutoSparkSystem';

// Suppress debouncedSave side-effects (called by handleHit internally)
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
    save: vi.fn(),
  },
}));

describe('AutoSparkSystem — passive income', () => {
  let system: AutoSparkSystem;

  beforeEach(() => {
    vi.useFakeTimers();

    // Reset stores to known state
    usePlayerStore.getState().resetRun();
    useGameStore.getState().setGamePhase('playing');

    // Inject autoSparkValue = 5 and clear power/sessionScore
    usePlayerStore.setState({ autoSparkValue: 5, power: 0, sessionScore: 0 });

    system = new AutoSparkSystem();
  });

  afterEach(() => {
    vi.useRealTimers();
    usePlayerStore.getState().resetRun();
    useGameStore.setState({ gamePhase: 'booting' });
  });

  it('awards 5 power and 5 sessionScore after 1 second', () => {
    // Drive 1000 ms worth of ticks in one call
    system.tick(1000);

    expect(usePlayerStore.getState().power).toBe(5);
    expect(usePlayerStore.getState().sessionScore).toBe(5);
  });

  it('awards 15 power and 15 sessionScore after 3 seconds (5 × 3)', () => {
    // Simulate 3 discrete 1-second ticks matching a typical game loop
    system.tick(1000);
    system.tick(1000);
    system.tick(1000);

    expect(usePlayerStore.getState().power).toBe(15);
    expect(usePlayerStore.getState().sessionScore).toBe(15);
  });

  it('awards 15 power when ticked with sub-second deltas summing to 3000 ms', () => {
    // 60 fps-style: 50 ticks × 60 ms = 3000 ms
    for (let i = 0; i < 50; i++) {
      system.tick(60);
    }

    expect(usePlayerStore.getState().power).toBe(15);
    expect(usePlayerStore.getState().sessionScore).toBe(15);
  });

  it('does not award income when gamePhase is not "playing"', () => {
    useGameStore.getState().setGamePhase('paused');

    system.tick(3000);

    expect(usePlayerStore.getState().power).toBe(0);
    expect(usePlayerStore.getState().sessionScore).toBe(0);
  });

  it('does not award income when autoSparkValue is 0', () => {
    usePlayerStore.setState({ autoSparkValue: 0 });

    system.tick(1000);

    expect(usePlayerStore.getState().power).toBe(0);
    expect(usePlayerStore.getState().sessionScore).toBe(0);
  });

  it('reset() clears accumulated time, preventing a tick on the next small delta', () => {
    // Accumulate almost a full second
    system.tick(900);
    system.reset();

    // After reset, 200 ms should not be enough to trigger an award
    system.tick(200);

    expect(usePlayerStore.getState().power).toBe(0);
    expect(usePlayerStore.getState().sessionScore).toBe(0);
  });
});
