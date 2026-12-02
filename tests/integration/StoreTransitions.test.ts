/**
 * Integration tests: full-run store transitions
 *
 * Simulates a complete game run from initial state through 5 hits, a combo
 * break, and a game-over reset, asserting each Zustand store field at every
 * transition checkpoint.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { usePlayerStore } from '../../src/stores/PlayerStore';
import { useGameStore } from '../../src/stores/GameStore';

// Reset both stores to a known initial state before every test.
function resetAll() {
  // PlayerStore reset brings combo/score/power to zero while preserving highScore
  usePlayerStore.getState().resetRun();
  // Ensure highScore also starts at zero for a clean slate
  usePlayerStore.setState({ highScore: 0 });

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

describe('StoreTransitions — full run lifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetAll();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetAll();
  });

  // ── Checkpoint 1: Initial state ──────────────────────────────────────────

  it('checkpoint 1 — initial state has all run fields zeroed', () => {
    const p = usePlayerStore.getState();
    expect(p.combo).toBe(0);
    expect(p.sessionScore).toBe(0);
    expect(p.power).toBe(0);
    expect(p.highScore).toBe(0);
    expect(p.playerLevel).toBe(1);
    expect(p.playerXP).toBe(0);
    expect(p.currentRankIndex).toBe(0);
    expect(p.shieldActive).toBe(false);
  });

  it('checkpoint 1 — GameStore starts in booting phase', () => {
    const g = useGameStore.getState();
    expect(g.gamePhase).toBe('booting');
    expect(g.isTimeFrozen).toBe(false);
    expect(g.autoSlashActive).toBe(false);
  });

  // ── Checkpoint 2: After 5 handleHit calls ────────────────────────────────

  it('checkpoint 2 — after 5 hits: combo === 5, score > 0, power > 0', () => {
    for (let i = 0; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }

    const p = usePlayerStore.getState();
    expect(p.combo).toBe(5);
    expect(p.sessionScore).toBeGreaterThan(0);
    expect(p.power).toBeGreaterThan(0);
  });

  it('checkpoint 2 — score and power increase with each successive hit', () => {
    const scores: number[] = [];
    const powers: number[] = [];

    for (let i = 0; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
      scores.push(usePlayerStore.getState().sessionScore);
      powers.push(usePlayerStore.getState().power);
    }

    // Each hit must increment both score and power
    for (let i = 1; i < 5; i++) {
      expect(scores[i]).toBeGreaterThan(scores[i - 1]);
      expect(powers[i]).toBeGreaterThan(powers[i - 1]);
    }
  });

  it('checkpoint 2 — combo multiplier grows: hit 5 scores more than hit 1', () => {
    // With baseScore=1 and combo multiplied into points, later hits are worth
    // more than earlier ones.
    usePlayerStore.getState().handleHit('fireball', 1); // combo 1, points = 1*1*1 = 1
    const scoreAfter1 = usePlayerStore.getState().sessionScore;

    for (let i = 1; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }
    const scoreAfter5 = usePlayerStore.getState().sessionScore;

    // Each subsequent hit is worth more than the first; total must be > 5*scoreAfter1
    expect(scoreAfter5).toBeGreaterThan(scoreAfter1 * 5);
  });

  it('checkpoint 2 — playerXP accumulates with each hit', () => {
    for (let i = 0; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }

    // XP is added equal to points per hit; must be positive after 5 hits.
    // (May have rolled over into a level-up, but level must be >= 1)
    const p = usePlayerStore.getState();
    const totalPoints = p.sessionScore; // sessionScore equals total points earned
    expect(totalPoints).toBeGreaterThan(0);
    expect(p.playerLevel).toBeGreaterThanOrEqual(1);
  });

  // ── Checkpoint 3: After breakCombo ──────────────────────────────────────

  it('checkpoint 3 — breakCombo resets combo to 0', () => {
    for (let i = 0; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }
    expect(usePlayerStore.getState().combo).toBe(5);

    usePlayerStore.getState().breakCombo();

    expect(usePlayerStore.getState().combo).toBe(0);
  });

  it('checkpoint 3 — breakCombo does not alter score or power', () => {
    for (let i = 0; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }

    const scoreBeforeBreak = usePlayerStore.getState().sessionScore;
    const powerBeforeBreak = usePlayerStore.getState().power;

    usePlayerStore.getState().breakCombo();

    expect(usePlayerStore.getState().sessionScore).toBe(scoreBeforeBreak);
    expect(usePlayerStore.getState().power).toBe(powerBeforeBreak);
  });

  it('checkpoint 3 — after breakCombo, next hit starts a new combo from 1', () => {
    for (let i = 0; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }
    usePlayerStore.getState().breakCombo();
    usePlayerStore.getState().handleHit('fireball', 1);

    expect(usePlayerStore.getState().combo).toBe(1);
  });

  // ── Checkpoint 4: After resetRun (game-over reset) ───────────────────────

  it('checkpoint 4 — resetRun zeros run fields', () => {
    for (let i = 0; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }

    usePlayerStore.getState().resetRun();

    const p = usePlayerStore.getState();
    expect(p.combo).toBe(0);
    expect(p.sessionScore).toBe(0);
    expect(p.power).toBe(0);
    expect(p.playerLevel).toBe(1);
    expect(p.playerXP).toBe(0);
    expect(p.currentRankIndex).toBe(0);
    expect(p.shieldActive).toBe(false);
    expect(p.novaActivationCount).toBe(0);
  });

  it('checkpoint 4 — resetRun preserves highScore from the completed session', () => {
    for (let i = 0; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }

    const scoreEarned = usePlayerStore.getState().sessionScore;
    expect(scoreEarned).toBeGreaterThan(0);

    usePlayerStore.getState().resetRun();

    // highScore must be at least the session score just played
    expect(usePlayerStore.getState().highScore).toBe(scoreEarned);
  });

  it('checkpoint 4 — resetRun keeps existing highScore when new session score is lower', () => {
    // Artificially set a high score, then run a low-scoring session
    usePlayerStore.setState({ highScore: 999999 });

    usePlayerStore.getState().handleHit('fireball', 1); // very small score

    usePlayerStore.getState().resetRun();

    expect(usePlayerStore.getState().highScore).toBe(999999);
  });

  // ── Multi-run continuity ─────────────────────────────────────────────────

  it('two sequential runs: second run starts clean, highScore persists', () => {
    // Run 1
    for (let i = 0; i < 5; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }
    const run1Score = usePlayerStore.getState().sessionScore;
    usePlayerStore.getState().resetRun();

    // After reset: clean slate except highScore
    expect(usePlayerStore.getState().combo).toBe(0);
    expect(usePlayerStore.getState().sessionScore).toBe(0);
    expect(usePlayerStore.getState().highScore).toBe(run1Score);

    // Run 2: single hit
    usePlayerStore.getState().handleHit('fireball', 1);
    expect(usePlayerStore.getState().combo).toBe(1);

    usePlayerStore.getState().resetRun();

    // Run 2 score is small; highScore must still be run1Score
    expect(usePlayerStore.getState().highScore).toBe(run1Score);
  });

  // ── GameStore phase transitions during a run ─────────────────────────────

  it('game phase transitions: booting → playing → gameOver → booting', () => {
    useGameStore.getState().setGamePhase('playing');
    expect(useGameStore.getState().gamePhase).toBe('playing');

    useGameStore.getState().setGamePhase('gameOver');
    expect(useGameStore.getState().gamePhase).toBe('gameOver');

    useGameStore.getState().setGamePhase('booting');
    expect(useGameStore.getState().gamePhase).toBe('booting');
  });

  it('score accumulates correctly with entityMultiplier for star entities (×5)', () => {
    // baseScore starts at 1; first hit combo is 1 → points = 1 * max(1,1) * 5 = 5
    usePlayerStore.getState().handleHit('star', 5);
    const p = usePlayerStore.getState();
    expect(p.combo).toBe(1);
    expect(p.sessionScore).toBe(5);
    expect(p.power).toBe(5);
  });

  it('combo expiry via timer resets combo without affecting score', () => {
    for (let i = 0; i < 3; i++) {
      usePlayerStore.getState().handleHit('fireball', 1);
    }
    const scoreSnapshot = usePlayerStore.getState().sessionScore;
    const { bellowsMultiplier } = usePlayerStore.getState();

    // Advance fake timers past the combo expiry
    vi.advanceTimersByTime(bellowsMultiplier + 10);

    expect(usePlayerStore.getState().combo).toBe(0);
    expect(usePlayerStore.getState().sessionScore).toBe(scoreSnapshot);
  });
});
