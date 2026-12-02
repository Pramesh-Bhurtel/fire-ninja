/**
 * Tests for CollisionSystem
 *
 * Unit tests:
 * - Segment endpoint exactly on the hitbox boundary → hit
 * - Segment endpoint 1 px outside the boundary → miss
 * - Segment starts outside, ends inside the circle → hit
 * - Segment passes entirely outside → miss
 *
 * Property 7: Slash segment collision is a single-hit guarantee
 * Validates: Requirements 4.7
 */

import { describe, it, expect, vi } from 'vitest';
import fc from 'fast-check';
import { CollisionSystem } from '../../src/systems/CollisionSystem';

// ─── Minimal stub entity — no Phaser dependency needed ───────────────────────

function makeEntity(x: number, y: number, radius: number) {
  // Keep a reference we can close over before onHit is defined.
  const entity: {
    x: number;
    y: number;
    radius: number;
    isActive: boolean;
    isHit: boolean;
    onHit: ReturnType<typeof vi.fn>;
  } = {
    x,
    y,
    radius,
    isActive: true,
    isHit: false,
    onHit: vi.fn(),
  };

  // Wrap the spy so each call also sets isHit (mirroring the real entity guard).
  const spy = entity.onHit;
  entity.onHit = vi.fn(() => {
    entity.isHit = true;
    spy();
  });

  return entity;
}

// ─── Unit tests ───────────────────────────────────────────────────────────────

describe('CollisionSystem — unit tests', () => {
  const system = new CollisionSystem();

  it('segment endpoint exactly on the hitbox boundary → hit', () => {
    // Circle at (100, 100) radius 30. Point (130, 100) lies exactly on boundary.
    const entity = makeEntity(100, 100, 30);
    system.update(
      [
        { x: 50, y: 100 },
        { x: 130, y: 100 }, // endpoint at boundary (distance = 30 = radius)
      ],
      [entity as never]
    );
    expect(entity.onHit).toHaveBeenCalledTimes(1);
  });

  it('segment endpoint 1 px outside the boundary → miss', () => {
    // Circle at (100, 100) radius 30. The nearest point on the segment to the
    // circle centre must be more than 30 px away.
    // Segment runs vertically at x=131 (31 px right of centre): min distance
    // from (100,100) to this segment is 31 > 30, so it misses.
    const entity = makeEntity(100, 100, 30);
    system.update(
      [
        { x: 131, y: 50 }, // above and 31 px right of circle centre
        { x: 131, y: 150 }, // below and 31 px right of circle centre
      ],
      [entity as never]
    );
    expect(entity.onHit).not.toHaveBeenCalled();
  });

  it('segment starts outside, ends inside the circle → hit', () => {
    // Circle at (100, 100) radius 30. Segment from (200, 100) to (90, 100).
    // 90 is inside the circle (distance from center = 10 < 30).
    const entity = makeEntity(100, 100, 30);
    system.update(
      [
        { x: 200, y: 100 },
        { x: 90, y: 100 },
      ],
      [entity as never]
    );
    expect(entity.onHit).toHaveBeenCalledTimes(1);
  });

  it('segment passes entirely outside → miss', () => {
    // Circle at (100, 100) radius 30. Segment well above the circle.
    const entity = makeEntity(100, 100, 30);
    system.update(
      [
        { x: 0, y: 200 },
        { x: 300, y: 200 }, // 100 px below center, never intersects
      ],
      [entity as never]
    );
    expect(entity.onHit).not.toHaveBeenCalled();
  });
});

// ─── Property 7: Single-hit guarantee ────────────────────────────────────────
/**
 * Validates: Requirements 4.7
 *
 * For any entity (position, radius) and any slash path of K ≥ 1 segments that
 * all intersect the entity's hitbox, CollisionSystem.update() must call
 * onHit exactly once regardless of K.
 */

describe('Property 7: single-hit guarantee', () => {
  it('onHit is called exactly once regardless of how many segments intersect', () => {
    const system = new CollisionSystem();

    fc.assert(
      fc.property(
        // Entity: position and radius
        fc.record({
          x: fc.integer({ min: 100, max: 900 }),
          y: fc.integer({ min: 100, max: 700 }),
          radius: fc.integer({ min: 10, max: 60 }),
        }),
        // Number of segments that all pass through the entity
        fc.integer({ min: 1, max: 10 }),
        (entityProps, k) => {
          const entity = makeEntity(entityProps.x, entityProps.y, entityProps.radius);

          // Build a slash path with k+1 points so there are k consecutive
          // segments. Each segment is guaranteed to intersect the entity by
          // constructing points that pass straight through the center.
          // We alternate the path: left-of-center → right-of-center → left → …
          // so each segment crosses the center, definitely intersecting.
          const { x, y, radius } = entityProps;
          const offset = radius + 5; // just outside the boundary

          const slashPath = Array.from({ length: k + 1 }, (_, i) => ({
            x: i % 2 === 0 ? x - offset : x + offset,
            y, // keep the same y so segments travel horizontally through center
          }));

          system.update(slashPath, [entity as never]);

          expect(entity.onHit).toHaveBeenCalledTimes(1);
        }
      ),
      { numRuns: 100 }
    );
  });
});

// ─── Short path guard ─────────────────────────────────────────────────────────

describe('CollisionSystem — short path guard', () => {
  it('update() with a single-point path (< 2 points) is a no-op', () => {
    const system = new CollisionSystem();
    const entity = makeEntity(100, 100, 30);

    // A path with only one point should not trigger any hit
    system.update([{ x: 100, y: 100 }], [entity as never]);

    expect(entity.onHit).not.toHaveBeenCalled();
  });

  it('update() with an empty path is a no-op', () => {
    const system = new CollisionSystem();
    const entity = makeEntity(100, 100, 30);

    system.update([], [entity as never]);

    expect(entity.onHit).not.toHaveBeenCalled();
  });
});
