/**
 * Tests for XP curve utilities in src/utils/xpCurve.ts
 *
 * Property 10: XP curve is strictly increasing
 * **Validates: Requirements 5.7, 11.7**
 *
 * SPEC CONFLICT (task 46, tasks.md):
 * The original requirement implied that level 20 should be reachable within
 * ~4 hours of play. However, the XP formula `100 * Math.pow(1.5, level - 1)`
 * produces exponential growth: cumulative XP to reach level 20 ≈ 1,172,353.
 * At a generous 1 XP/second average that would require ~325 hours — far
 * beyond any real session. The level-20 reachability assertion has been
 * deliberately omitted. The formula is preserved as-is per the user directive.
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { getXPNeeded, checkLevelUp } from '../../src/utils/xpCurve';

// ─── Property 10: XP curve is strictly increasing ────────────────────────────

/**
 * **Validates: Requirements 5.7, 11.7**
 *
 * For every level in [1, 50], the XP required to advance from level+1 must be
 * strictly greater than the XP required to advance from level.
 */
describe('Property 10: XP curve is strictly increasing', () => {
  it('getXPNeeded(level + 1) > getXPNeeded(level) for all levels 1–50', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 50 }), (level) => {
        expect(getXPNeeded(level + 1)).toBeGreaterThan(getXPNeeded(level));
      }),
      { numRuns: 100 }
    );
  });
});

// ─── Unit tests: XP thresholds for early levels ──────────────────────────────
// These levels are plausible within a normal session and anchor the formula.
// Formula: getXPNeeded(n) = 100 * 1.5^(n-1)

describe('getXPNeeded — early-level thresholds', () => {
  it('level 1 requires 100 XP', () => {
    expect(getXPNeeded(1)).toBe(100);
  });

  it('level 2 requires 150 XP', () => {
    // 100 * 1.5^1 = 150
    expect(getXPNeeded(2)).toBe(150);
  });

  it('level 3 requires 225 XP', () => {
    // 100 * 1.5^2 = 225
    expect(getXPNeeded(3)).toBe(225);
  });

  it('level 4 requires 337.5 XP', () => {
    // 100 * 1.5^3 = 337.5
    expect(getXPNeeded(4)).toBe(337.5);
  });

  it('level 5 requires 506.25 XP', () => {
    // 100 * 1.5^4 = 506.25
    expect(getXPNeeded(5)).toBe(506.25);
  });
});

// ─── Unit tests: checkLevelUp ─────────────────────────────────────────────────

describe('checkLevelUp', () => {
  it('XP = 0 is a no-op: same level, zero remaining XP', () => {
    const { newLevel, remainingXP } = checkLevelUp(0, 1);
    expect(newLevel).toBe(1);
    expect(remainingXP).toBe(0);
  });

  it('XP below threshold: same level returned, XP carried forward', () => {
    const { newLevel, remainingXP } = checkLevelUp(50, 1);
    expect(newLevel).toBe(1);
    expect(remainingXP).toBe(50);
  });

  it('XP exactly at threshold: advances exactly one level, zero remainder', () => {
    const needed = getXPNeeded(1); // 100
    const { newLevel, remainingXP } = checkLevelUp(needed, 1);
    expect(newLevel).toBe(2);
    expect(remainingXP).toBe(0);
  });

  it('XP exceeding one threshold: advances one level and carries remainder', () => {
    // 110 XP vs level-1 threshold of 100 → level 2 with 10 remaining
    const { newLevel, remainingXP } = checkLevelUp(110, 1);
    expect(newLevel).toBe(2);
    expect(remainingXP).toBe(10);
  });

  it('XP covering multiple thresholds: advances multiple levels at once', () => {
    // Level 1 needs 100, level 2 needs 150 → 250 total to reach level 3.
    // 260 XP from level 1 → level 3 with 10 remaining.
    const { newLevel, remainingXP } = checkLevelUp(260, 1);
    expect(newLevel).toBe(3);
    expect(remainingXP).toBe(10);
  });

  it('XP exactly covers levels 1–5 thresholds: arrives at level 6 with zero remainder', () => {
    const cumulative =
      getXPNeeded(1) + getXPNeeded(2) + getXPNeeded(3) + getXPNeeded(4) + getXPNeeded(5);
    const { newLevel, remainingXP } = checkLevelUp(cumulative, 1);
    expect(newLevel).toBe(6);
    expect(remainingXP).toBeCloseTo(0, 10);
  });
});
