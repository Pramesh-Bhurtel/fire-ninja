/**
 * Tests for ObjectPool
 *
 * Property 5: Object pool acquire-release-acquire cycle returns a clean entity
 * **Validates: Requirements 3.5, 14.2**
 *
 * Also covers:
 * - Pool expansion: exhausting a pool of 20 triggers an expand() producing a
 *   valid entity from a pool of 30.
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { ObjectPool } from '../../src/systems/ObjectPool';
import type { Entity, EntityType } from '../../src/entities/Entity';

// ---------------------------------------------------------------------------
// Minimal entity stub — no Phaser dependency required.
// ObjectPool only reads/writes isActive and calls deactivate().
// ---------------------------------------------------------------------------

class StubEntity implements Pick<
  Entity,
  'isActive' | 'isHit' | 'deactivate' | 'onHit' | 'id' | 'entityType'
> {
  isActive = false;
  isHit = false;
  id = `stub-${Math.random().toString(36).slice(2, 9)}`;
  entityType: EntityType = 'fireball';
  vx = 0;
  vy = 0;
  gravity = 0;
  radius = 24;
  spawnX = 0;
  elapsed = 0;
  x = 0;
  y = 0;

  deactivate(): void {
    this.isActive = false;
    this.isHit = false;
  }

  onHit(): void {
    if (this.isHit) return;
    this.isHit = true;
  }

  spawn(x: number, y: number, vx: number, vy: number): void {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.isHit = false;
    this.isActive = true;
  }
}

/** Create a fresh ObjectPool backed by StubEntity instances. */
function makePool(initialSize = 20, expandBy = 10): ObjectPool<StubEntity> {
  return new ObjectPool<StubEntity>(() => new StubEntity(), initialSize, expandBy);
}

// ---------------------------------------------------------------------------
// Property 5: Acquire → hit → release → acquire yields a clean entity
// **Validates: Requirements 3.5, 14.2**
// ---------------------------------------------------------------------------

describe('Property 5: acquire-release-acquire cycle returns a clean entity', () => {
  it('after releasing a hit entity, re-acquiring it yields isHit=false and isActive=false', () => {
    /**
     * Validates: Requirements 3.5, 14.2
     *
     * For N cycles (1 ≤ N ≤ 20):
     *   - acquire entity `e`
     *   - simulate a hit by setting `e.isHit = true` (or calling `e.onHit()`)
     *   - release `e` back to the pool (pool calls `e.deactivate()`)
     *   - acquire again from the pool
     *
     * The re-acquired entity MUST have:
     *   - isHit === false
     *   - isActive === false  (pool returns inactive entities; caller activates via spawn())
     */
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 20 }), (n) => {
        const pool = makePool(20, 10);

        for (let i = 0; i < n; i++) {
          // Acquire an entity from the pool
          const entity = pool.acquire();

          // Simulate being hit (entity is in use, so mark it active first)
          entity.isActive = true;
          entity.onHit();
          expect(entity.isHit).toBe(true);

          // Release back to pool — pool calls entity.deactivate()
          pool.release(entity);

          // Now re-acquire; the pool should return this (or another) clean entity
          const reacquired = pool.acquire();
          expect(reacquired.isHit).toBe(false);
          expect(reacquired.isActive).toBe(false);

          // Clean up for next iteration
          pool.release(reacquired);
        }
      }),
      { numRuns: 100 }
    );
  });

  it('released entity has isHit=false and isActive=false immediately after release', () => {
    /**
     * Validates: Requirements 3.5
     *
     * Directly verifies that pool.release() resets entity state, not just
     * that a subsequent acquire() returns a clean entity.
     */
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 20 }), (n) => {
        const pool = makePool(20, 10);

        for (let i = 0; i < n; i++) {
          const entity = pool.acquire();
          entity.isActive = true;
          entity.onHit();

          pool.release(entity);

          // The entity itself must be clean after release
          expect(entity.isHit).toBe(false);
          expect(entity.isActive).toBe(false);
        }
      }),
      { numRuns: 100 }
    );
  });
});

// ---------------------------------------------------------------------------
// Pool expansion test
// ---------------------------------------------------------------------------

describe('ObjectPool — pool expansion', () => {
  it('acquire() on a fully-exhausted pool of 20 returns a valid entity from an expanded pool of 30', () => {
    const pool = makePool(20, 10);

    // Exhaust all 20 initial entities without releasing them
    const acquired: StubEntity[] = [];
    for (let i = 0; i < 20; i++) {
      const e = pool.acquire();
      e.isActive = true; // mark active so the pool won't return them again
      acquired.push(e);
    }

    // The pool now has all 20 entities active — the next acquire() must expand
    expect(pool.size).toBe(20);

    // Acquiring one more entity triggers expand(), growing the pool to 30
    const extra = pool.acquire();

    expect(pool.size).toBe(30);
    expect(extra).toBeDefined();
    expect(extra).toBeInstanceOf(StubEntity);
    // The freshly-created entity from the expansion is inactive (clean)
    expect(extra.isActive).toBe(false);
    expect(extra.isHit).toBe(false);

    // Clean up
    for (const e of acquired) pool.release(e);
    pool.release(extra);
  });

  it('acquire() after expansion still returns a valid entity on further exhaustion', () => {
    const pool = makePool(20, 10);

    // Exhaust all 30 entities (initial 20 + first expansion of 10) = 30
    const batch1: StubEntity[] = [];
    for (let i = 0; i < 30; i++) {
      const e = pool.acquire();
      e.isActive = true;
      batch1.push(e);
    }

    expect(pool.size).toBe(30);

    // The 31st acquire triggers a second expansion → pool grows to 40
    const extra = pool.acquire();
    expect(pool.size).toBe(40);
    expect(extra).toBeDefined();
    expect(extra.isActive).toBe(false);

    // Clean up
    for (const e of batch1) pool.release(e);
    pool.release(extra);
  });
});
