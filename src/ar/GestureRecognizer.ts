import { HandLandmarks } from '../stores/ARStore';

export interface SwipeGesture {
  ax: number;
  ay: number;
  bx: number;
  by: number;
}

/**
 * Detect a swipe gesture from the index fingertip (landmark 8).
 *
 * Returns a SwipeGesture segment when:
 *   - The fingertip displacement is >= 80 px (in viewport space)
 *   - The elapsed time since the previous frame is <= 200 ms (and > 0)
 *
 * @param landmarks      Current frame hand landmarks (21 points, normalized 0–1)
 * @param prevLandmarks  Previous frame hand landmarks
 * @param deltaMs        Time between the two frames in milliseconds
 * @param viewportWidth  Viewport width in pixels (used to un-normalize x)
 * @param viewportHeight Viewport height in pixels (used to un-normalize y)
 */
export function detectSwipe(
  landmarks: HandLandmarks,
  prevLandmarks: HandLandmarks,
  deltaMs: number,
  viewportWidth: number,
  viewportHeight: number
): SwipeGesture | null {
  if (deltaMs > 200 || deltaMs <= 0) return null;

  const curr = landmarks[8];
  const prev = prevLandmarks[8];
  if (!curr || !prev) return null;

  const currX = curr.x * viewportWidth;
  const currY = curr.y * viewportHeight;
  const prevX = prev.x * viewportWidth;
  const prevY = prev.y * viewportHeight;

  const dx = currX - prevX;
  const dy = currY - prevY;
  if (Math.sqrt(dx * dx + dy * dy) >= 80) {
    return { ax: prevX, ay: prevY, bx: currX, by: currY };
  }
  return null;
}

/**
 * Detect a pinch gesture between thumb tip (landmark 4) and index tip (landmark 8).
 *
 * Returns true when the normalized distance between the two tips is < 0.05,
 * which corresponds to roughly 30 px at 640 × 480 resolution.
 *
 * @param landmarks Hand landmarks (21 points, normalized 0–1)
 */
export function detectPinch(landmarks: HandLandmarks): boolean {
  const thumb = landmarks[4];
  const index = landmarks[8];
  if (!thumb || !index) return false;
  const dx = thumb.x - index.x;
  const dy = thumb.y - index.y;
  return Math.sqrt(dx * dx + dy * dy) < 0.05;
}
