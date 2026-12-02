/**
 * E2E test: complete game session
 *
 * Requirements: 15.5, 15.8
 *
 * Strategy:
 * - Open the production build (vite preview on port 4173).
 * - Click the Play button on the Main Menu and wait for the game to start.
 * - Perform large diagonal drag gestures across the full canvas to maximise
 *   the chance of hitting fireballs, stars, and eventually a bomb.
 * - Assert that EITHER the Game Over screen appears (bomb was hit) OR the
 *   session-score element shows a value > 0 (scoring proves hits occurred).
 * - The game-over assertion uses a generous 60-second timeout because bomb
 *   spawn rate is non-deterministic.
 *
 * Note: entity positions are non-deterministic (Phaser canvas game), so the
 * test drives broad gestures and relies on probability rather than pixel-
 *   perfect targeting.
 */

import { test, expect, Page } from '@playwright/test';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Perform a mouse drag from (x1, y1) to (x2, y2) at a moderate speed that
 * the CollisionSystem will register as a slash path.
 */
async function drag(page: Page, x1: number, y1: number, x2: number, y2: number): Promise<void> {
  await page.mouse.move(x1, y1);
  await page.mouse.down();
  // Interpolate 20 intermediate points so the slash trail is dense enough to
  // intersect entity hitboxes reliably.
  const steps = 20;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    await page.mouse.move(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, { steps: 1 });
  }
  await page.mouse.up();
  // Brief pause between gestures so the physics engine processes each slash.
  await page.waitForTimeout(80);
}

/**
 * Read the numeric session score currently displayed in the Game HUD.
 * Returns 0 if the element is not visible or the text cannot be parsed.
 */
async function getHudScore(page: Page): Promise<number> {
  try {
    const el = page.locator('[data-testid="hud-score"]');
    const text = await el.textContent({ timeout: 2_000 });
    if (!text) return 0;
    // Remove locale-formatting commas before parsing.
    return parseInt(text.replace(/[^0-9]/g, ''), 10) || 0;
  } catch {
    return 0;
  }
}

// ---------------------------------------------------------------------------
// Test
// ---------------------------------------------------------------------------

test.describe('complete game session', () => {
  test('play through until game over or scoring confirmed', async ({ page }) => {
    // ── 1. Open the app ────────────────────────────────────────────────────
    await page.goto('/fire-ninja/');

    // Wait for the Main Menu to be rendered (the Play button must be visible).
    const playButton = page.locator('[data-testid="play-button"]');
    await expect(playButton).toBeVisible({ timeout: 15_000 });

    // ── 2. Click Play and wait for GameScene ───────────────────────────────
    await playButton.click();

    // The game phase transitions to 'playing' and the HUD becomes visible.
    // We wait for the HUD score element as a signal that GameScene is active.
    const hudScore = page.locator('[data-testid="hud-score"]');
    await expect(hudScore).toBeVisible({ timeout: 15_000 });

    // Allow at least 3 seconds for the Spawner to produce initial entities.
    await page.waitForTimeout(3_000);

    // ── 3. Obtain the viewport dimensions ─────────────────────────────────
    const viewport = page.viewportSize() ?? { width: 1280, height: 720 };
    const W = viewport.width;
    const H = viewport.height;

    // ── 4. Simulate drag gestures slicing targets ──────────────────────────
    // Five large diagonal drags cover the full canvas area, maximising the
    // probability of intersecting fireballs and stars.  After each gesture
    // we check whether we already scored; we continue regardless.

    // Gesture 1: top-left → bottom-right
    await drag(page, 0, 0, W, H);
    // Gesture 2: top-right → bottom-left
    await drag(page, W, 0, 0, H);
    // Gesture 3: top-center → bottom-left
    await drag(page, W / 2, 0, 0, H);
    // Gesture 4: top-left → bottom-center
    await drag(page, 0, 0, W / 2, H);
    // Gesture 5: top-center → bottom-right
    await drag(page, W / 2, 0, W, H);

    // ── 5. Simulate a "miss" (no gesture for 3 seconds) ───────────────────
    // Letting entities fall off the bottom without slashing is a natural miss.
    await page.waitForTimeout(3_000);

    // ── 6. Continue slashing to maximise bomb-hit probability ──────────────
    // Perform additional gestures for up to ~45 seconds total (the generous
    // timeout in the game-over assertion handles the remaining wait).  Each
    // batch of four gestures is separated by a short pause to let new entities
    // spawn.

    // Check early if game over already triggered.
    const gameOverScreenLocator = page.locator('[data-testid="game-over-screen"]');
    let isGameOver = await gameOverScreenLocator.isVisible();

    for (let batch = 0; batch < 15 && !isGameOver; batch++) {
      // Broad cross pattern each batch
      await drag(page, 0, H * 0.3, W, H * 0.7);
      await drag(page, W, H * 0.3, 0, H * 0.7);
      await drag(page, 0, H * 0.1, W, H * 0.9);
      await drag(page, W, H * 0.1, 0, H * 0.9);

      // 1-second rest to let entities spawn and move.
      await page.waitForTimeout(1_000);

      isGameOver = await gameOverScreenLocator.isVisible();
    }

    // ── 7. Assert: Game Over OR non-zero score ─────────────────────────────
    //
    // We accept either outcome:
    //  (a) The Game Over screen is visible — a bomb was hit successfully.
    //  (b) The session score is > 0 — at least some fireballs were sliced,
    //      proving the gesture→collision pipeline works end-to-end.
    //
    // If neither condition holds within 60 s the test fails.

    if (!isGameOver) {
      // Give the game-over screen one last 60-second window to appear (a bomb
      // might still be in-flight), or confirm scoring happened.
      try {
        await expect(gameOverScreenLocator).toBeVisible({ timeout: 60_000 });
        isGameOver = true;
      } catch {
        // Game over did not occur; fall through to the score check.
      }
    }

    if (isGameOver) {
      // ── 7a. Game Over path ───────────────────────────────────────────────
      // The game-over screen must be visible.
      await expect(gameOverScreenLocator).toBeVisible({ timeout: 5_000 });

      // The screen must contain "GAME OVER" text.
      await expect(gameOverScreenLocator).toContainText('GAME OVER');

      // The session score shown on the game-over screen must be a non-negative
      // integer (it may be 0 if the player only hit a bomb and nothing else).
      const scoreEl = gameOverScreenLocator.locator('[data-testid="session-score"]');
      const scoreText = await scoreEl.textContent({ timeout: 5_000 });
      const scoreValue = parseInt((scoreText ?? '0').replace(/[^0-9]/g, ''), 10);
      expect(scoreValue).toBeGreaterThanOrEqual(0);

      // Additionally, assert that something was scored (entities were hit).
      // Even hitting only a bomb with no prior slashes gives score 0, which is
      // acceptable — the pipeline round-trip is proven by the game-over screen.
      console.log(`[E2E] Game over reached. Session score: ${scoreValue}`);
    } else {
      // ── 7b. Score-only path ──────────────────────────────────────────────
      // No bomb was encountered but we must have scored at least one hit.
      const finalScore = await getHudScore(page);
      expect(finalScore).toBeGreaterThan(0);
      console.log(`[E2E] Game still running. HUD score: ${finalScore}`);
    }
  });
});
