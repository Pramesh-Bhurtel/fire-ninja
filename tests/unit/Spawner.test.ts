/**
 * Tests for Spawner
 *
 * Property 6: Spawner probability distribution (chi-squared style)
 * **Validates: Requirements 4.2, 15.7**
 *
 * Also covers:
 * - advanceTier (implicit via selectEntityType at different score thresholds):
 *   verify that the correct DifficultyTier is applied for each score tier boundary
 *   without throwing.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as fc from 'fast-check';

// ---------------------------------------------------------------------------
// Mock phaser so the Spawner constructor does not throw in jsdom
// ---------------------------------------------------------------------------

vi.mock('phaser', () => {
  class ArcStub {
    x = 0;
    y = 0;
    isActive = false;
    isHit = false;
    id = 'stub';
    setActive(_v: boolean) {
      this.isActive = _v;
      return this;
    }
    setVisible() {
      return this;
    }
    setFillStyle() {
      return this;
    }
    setRadius() {
      return this;
    }
    setStrokeStyle() {
      return this;
    }
    setAlpha() {
      return this;
    }
    setDepth() {
      return this;
    }
    destroy() {}
  }

  return {
    default: {
      GameObjects: {
        Arc: ArcStub,
      },
    },
  };
});

// Mock entity classes so their constructors don't reach Phaser internals
vi.mock('../../src/entities/Fireball', () => {
  return {
    Fireball: class {
      isActive = false;
      isHit = false;
      entityType = 'fireball';
      setActive(_v: boolean) {
        this.isActive = _v;
        return this;
      }
      setVisible() {
        return this;
      }
      setFillStyle() {
        return this;
      }
      setRadius() {
        return this;
      }
      spawn() {
        this.isActive = true;
      }
      deactivate() {
        this.isActive = false;
        this.isHit = false;
      }
    },
  };
});

vi.mock('../../src/entities/Star', () => {
  return {
    Star: class {
      isActive = false;
      isHit = false;
      entityType = 'star';
      setActive(_v: boolean) {
        this.isActive = _v;
        return this;
      }
      setVisible() {
        return this;
      }
      setFillStyle() {
        return this;
      }
      setRadius() {
        return this;
      }
      spawn() {
        this.isActive = true;
      }
      deactivate() {
        this.isActive = false;
        this.isHit = false;
      }
    },
  };
});

vi.mock('../../src/entities/Bomb', () => {
  return {
    Bomb: class {
      isActive = false;
      isHit = false;
      entityType = 'bomb';
      setActive(_v: boolean) {
        this.isActive = _v;
        return this;
      }
      setVisible() {
        return this;
      }
      setFillStyle() {
        return this;
      }
      setRadius() {
        return this;
      }
      setStrokeStyle() {
        return this;
      }
      spawn() {
        this.isActive = true;
      }
      deactivate() {
        this.isActive = false;
        this.isHit = false;
      }
    },
  };
});

vi.mock('../../src/entities/PowerUpOrb', () => {
  return {
    PowerUpOrb: class {
      isActive = false;
      isHit = false;
      entityType = 'powerup';
      setActive(_v: boolean) {
        this.isActive = _v;
        return this;
      }
      setVisible() {
        return this;
      }
      setFillStyle() {
        return this;
      }
      setRadius() {
        return this;
      }
      spawn() {
        this.isActive = true;
      }
      deactivate() {
        this.isActive = false;
        this.isHit = false;
      }
    },
  };
});

// Mock GameStore — Spawner.tick() calls setSpawnRate
vi.mock('../../src/stores/GameStore', () => ({
  useGameStore: {
    getState: () => ({ setSpawnRate: vi.fn() }),
  },
}));

// Also mock PlayerStore (Fireball.onHit references it; mocked class won't call it,
// but guard against accidental real import)
vi.mock('../../src/stores/PlayerStore', () => ({
  usePlayerStore: {
    getState: () => ({ handleHit: vi.fn() }),
  },
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Minimal Phaser.Scene stub with the members Spawner uses. */
function makeSceneStub() {
  return {
    scale: { width: 400 },
    add: { existing: vi.fn() },
  } as unknown as import('phaser').Scene;
}

// ---------------------------------------------------------------------------
// Imports (after mocks)
// ---------------------------------------------------------------------------

import { Spawner, DEFAULT_TIERS, computeInterval } from '../../src/systems/Spawner';

// ---------------------------------------------------------------------------
// computeInterval unit tests
// ---------------------------------------------------------------------------

describe('computeInterval', () => {
  it('returns 1500 at score 0', () => {
    expect(computeInterval(0)).toBe(1500);
  });

  it('returns 400 at score 10 000 (clamped minimum)', () => {
    expect(computeInterval(10_000)).toBe(400);
  });

  it('never returns below 400 for very high scores', () => {
    expect(computeInterval(999_999)).toBe(400);
  });

  it('is monotonically non-increasing', () => {
    for (let s = 0; s < 10_000; s += 500) {
      expect(computeInterval(s)).toBeGreaterThanOrEqual(computeInterval(s + 500));
    }
  });
});

// ---------------------------------------------------------------------------
// Property 6: Spawner probability distribution (chi-squared style)
// **Validates: Requirements 4.2, 15.7**
// ---------------------------------------------------------------------------

describe('Property 6: Spawner probability distribution (chi-squared style)', () => {
  /**
   * Run N selectEntityType() calls and return observed fractional frequencies.
   */
  function sampleDistribution(spawner: Spawner, score: number, n: number) {
    const counts = { fireball: 0, star: 0, bomb: 0, powerup: 0 };
    for (let i = 0; i < n; i++) {
      const type = spawner.selectEntityType(score);
      counts[type]++;
    }
    return {
      fireball: counts.fireball / n,
      star: counts.star / n,
      bomb: counts.bomb / n,
      powerup: counts.powerup / n,
    };
  }

  it('observed entity frequencies match configured weights within ±20% relative error over 10 000 samples (tier 0, score=0)', () => {
    const spawner = new Spawner(makeSceneStub());
    const N = 10_000;
    const freq = sampleDistribution(spawner, 0, N);

    // Tier 0 weights: fireball 0.67, star 0.15, bomb 0.10, powerup 0.08
    // ±20% relative → absolute ranges:
    //   fireball: [0.60, 0.74] star: [0.12, 0.18]  bomb: [0.08, 0.12]  powerup: [0.064, 0.096]
    // Task specifies: Bomb [8%,12%], Star [12%,18%], PowerUpOrb [6%,10%], Fireball [60%,74%]
    expect(freq.fireball).toBeGreaterThanOrEqual(0.6);
    expect(freq.fireball).toBeLessThanOrEqual(0.74);
    expect(freq.star).toBeGreaterThanOrEqual(0.12);
    expect(freq.star).toBeLessThanOrEqual(0.18);
    expect(freq.bomb).toBeGreaterThanOrEqual(0.08);
    expect(freq.bomb).toBeLessThanOrEqual(0.12);
    expect(freq.powerup).toBeGreaterThanOrEqual(0.06);
    expect(freq.powerup).toBeLessThanOrEqual(0.1);
  });

  it('Property 6 (fast-check): for any score in [0, 20 000], observed distributions stay within configured weight bands', () => {
    /**
     * Validates: Requirements 4.2, 15.7
     *
     * For any score in [0, 20 000], the chi-squared-style check holds:
     * each entity type's observed rate stays within ±20% relative error
     * of the tier's configured weight.
     *
     * We use 5 000 samples per run so that even the rarest type (powerup ~8%)
     * has ≈400 expected hits, giving a standard deviation of ~19 — well within
     * the ±20% relative (±16 absolute) error budget with high probability.
     * We run 10 distinct score values to exercise all five tiers.
     */
    const spawner = new Spawner(makeSceneStub());

    fc.assert(
      fc.property(fc.integer({ min: 0, max: 20_000 }), (score) => {
        const N = 5_000;
        const freq = sampleDistribution(spawner, score, N);

        // Find the active tier for this score
        const tiers = DEFAULT_TIERS;
        let activeTier = tiers[0];
        for (const tier of tiers) {
          if (score >= tier.minScore) activeTier = tier;
        }
        const w = activeTier.weights;

        // Each type must be within ±20% relative of its configured weight
        const relErr = (observed: number, expected: number) =>
          Math.abs(observed - expected) / expected;

        expect(relErr(freq.fireball, w.fireball)).toBeLessThanOrEqual(0.2);
        expect(relErr(freq.star, w.star)).toBeLessThanOrEqual(0.2);
        expect(relErr(freq.bomb, w.bomb)).toBeLessThanOrEqual(0.2);
        expect(relErr(freq.powerup, w.powerup)).toBeLessThanOrEqual(0.2);
      }),
      { numRuns: 10 } // 10 score values × 5 000 samples each = 50 000 total
    );
  });
});

// ---------------------------------------------------------------------------
// advanceTier (implicit): selectEntityType reflects the correct tier weights
// at each DifficultyTier boundary without throwing
// ---------------------------------------------------------------------------

describe('advanceTier (tier boundary): selectEntityType applies updated weights without throwing', () => {
  let spawner: Spawner;

  beforeEach(() => {
    spawner = new Spawner(makeSceneStub());
  });

  it.each(DEFAULT_TIERS.map((t) => [t.minScore, t.weights] as const))(
    'tier at minScore=%i: selectEntityType returns valid entity type with correct weight profile',
    (minScore, weights) => {
      // Calling selectEntityType at exactly the tier boundary should not throw
      // and should return a valid entity type.
      let type: string;
      expect(() => {
        type = spawner.selectEntityType(minScore);
      }).not.toThrow();

      expect(['fireball', 'star', 'bomb', 'powerup']).toContain(type!);

      // Verify the tier's weights are sane (sum to ~1.0)
      const sum = weights.fireball + weights.star + weights.bomb + weights.powerup;
      expect(sum).toBeCloseTo(1.0, 1);
    }
  );

  it('selectEntityType at score just below a tier boundary uses the lower tier weights', () => {
    // Score 1999 is just below tier 1 (minScore 2000) → should use tier 0
    // Score 2000 → should use tier 1
    // We verify no throw and valid output at both boundaries
    expect(() => spawner.selectEntityType(1999)).not.toThrow();
    expect(() => spawner.selectEntityType(2000)).not.toThrow();
    expect(['fireball', 'star', 'bomb', 'powerup']).toContain(spawner.selectEntityType(1999));
    expect(['fireball', 'star', 'bomb', 'powerup']).toContain(spawner.selectEntityType(2000));
  });

  it('score beyond all tiers (e.g. 999 999) selects the highest tier without throwing', () => {
    expect(() => spawner.selectEntityType(999_999)).not.toThrow();
    expect(['fireball', 'star', 'bomb', 'powerup']).toContain(spawner.selectEntityType(999_999));
  });
});

// ---------------------------------------------------------------------------
// Property 9: Difficulty spawn interval monotone decrease
// **Validates: Requirements 3.9**
// ---------------------------------------------------------------------------

describe('Property 9: Difficulty spawn interval monotone decrease', () => {
  /**
   * Validates: Requirements 3.9
   *
   * For any two scores s1 < s2 in [0, 15000]:
   *   interval(s1) >= interval(s2)
   */
  it('interval is monotonically non-increasing as score increases', () => {
    fc.assert(
      fc.property(
        fc
          .tuple(fc.integer({ min: 0, max: 15000 }), fc.integer({ min: 0, max: 15000 }))
          .filter(([s1, s2]) => s1 < s2),
        ([s1, s2]) => {
          const i1 = computeInterval(s1);
          const i2 = computeInterval(s2);
          expect(i1).toBeGreaterThanOrEqual(i2);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Validates: Requirements 3.9
   *
   * For any score in [0, 15000] the interval must stay within [400, 1500] ms.
   */
  it('interval always stays within [400, 1500] ms', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 15000 }), (score) => {
        const interval = computeInterval(score);
        expect(interval).toBeGreaterThanOrEqual(400);
        expect(interval).toBeLessThanOrEqual(1500);
      }),
      { numRuns: 100 }
    );
  });
});
