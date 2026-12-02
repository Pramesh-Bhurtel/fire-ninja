/**
 * Tests whether a line segment from (ax,ay)→(bx,by) intersects a circle
 * centered at (cx,cy) with radius r.
 *
 * Uses the quadratic discriminant method:
 * d = B - A, f = A - C
 * a = d·d, b = 2(f·d), c = f·f - r²
 * D = b²-4ac; if D < 0 → no intersection
 * t = (-b ± √D) / 2a; hit if any t ∈ [0,1]
 */
export function testSegmentCircle(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  r: number
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const fx = ax - cx;
  const fy = ay - cy;

  const a = dx * dx + dy * dy;
  if (a === 0) {
    // Degenerate segment (zero length) — test point-in-circle
    return fx * fx + fy * fy <= r * r;
  }

  const b = 2 * (fx * dx + fy * dy);
  const c = fx * fx + fy * fy - r * r;
  let discriminant = b * b - 4 * a * c;

  if (discriminant < 0) return false;

  discriminant = Math.sqrt(discriminant);
  const t1 = (-b - discriminant) / (2 * a);
  const t2 = (-b + discriminant) / (2 * a);

  return (t1 >= 0 && t1 <= 1) || (t2 >= 0 && t2 <= 1);
}
