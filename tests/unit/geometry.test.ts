/**
 * Tests for testSegmentCircle in src/utils/geometry.ts
 *
 * Covers the four boundary cases defined in Requirement 15.9:
 * 1. Endpoint on boundary → hit
 * 2. Endpoint 1 px outside → miss
 * 3. Segment enters circle → hit
 * 4. Segment misses entirely → miss
 */

import { describe, it, expect } from 'vitest';
import { testSegmentCircle } from '../../src/utils/geometry';

describe('testSegmentCircle — boundary cases (Requirement 15.9)', () => {
  // Shared fixture: circle at (100, 100) with radius 30.
  // Boundary points are exactly 30 px from the centre.
  const cx = 100;
  const cy = 100;
  const r = 30;

  it('endpoint exactly on boundary → hit', () => {
    // Segment from (50, 100) to (130, 100).
    // The endpoint (130, 100) lies precisely on the boundary (distance = 30).
    expect(testSegmentCircle(50, 100, 130, 100, cx, cy, r)).toBe(true);
  });

  it('endpoint 1 px outside boundary → miss', () => {
    // Segment runs vertically at x = 131 (31 px right of centre).
    // The closest point on this infinite line to (100, 100) is (131, 100),
    // which is 31 px away — just outside the radius of 30.
    expect(testSegmentCircle(131, 50, 131, 150, cx, cy, r)).toBe(false);
  });

  it('segment enters circle (starts outside, ends inside) → hit', () => {
    // Segment from (200, 100) to (90, 100).
    // The endpoint (90, 100) is 10 px from the centre — well inside.
    expect(testSegmentCircle(200, 100, 90, 100, cx, cy, r)).toBe(true);
  });

  it('segment misses entirely → miss', () => {
    // Horizontal segment at y = 200, running from x=0 to x=300.
    // The nearest point to (100, 100) on this segment is (100, 200),
    // which is 100 px away — far outside the radius of 30.
    expect(testSegmentCircle(0, 200, 300, 200, cx, cy, r)).toBe(false);
  });
});

// ─── Degenerate (zero-length) segment ────────────────────────────────────────

describe('testSegmentCircle — zero-length segment (degenerate case)', () => {
  const cx = 100,
    cy = 100,
    r = 30;

  it('zero-length segment at the circle center → inside (hit)', () => {
    // Both endpoints are the same as the center
    expect(testSegmentCircle(cx, cy, cx, cy, cx, cy, r)).toBe(true);
  });

  it('zero-length segment exactly on boundary → hit', () => {
    // Both endpoints are the same point exactly on the boundary
    expect(testSegmentCircle(130, 100, 130, 100, cx, cy, r)).toBe(true);
  });

  it('zero-length segment outside circle → miss', () => {
    // Both endpoints are 50 px from center — outside radius of 30
    expect(testSegmentCircle(150, 100, 150, 100, cx, cy, r)).toBe(false);
  });
});
