/**
 * E2E: Pause/Shop panel open → close flow
 *
 * Flow:
 *  1. Load the production build at http://localhost:4173
 *  2. Click "▶  PLAY" to start the game
 *  3. Wait for Phaser to initialise and the game phase to become "playing"
 *  4. Press Space to pause and open the shop panel
 *  5. Assert the panel is visible (contains "Base Fire" text)
 *  6. Click the "▶ RESUME" button to close the panel
 *  7. Assert the panel is gone and the Phaser canvas is interactive
 */

import { test, expect } from '@playwright/test';

test.describe('Shop panel open/close flow', () => {
  test('opens shop on pause and closes on resume', async ({ page }) => {
    // ── 1. Navigate to the app ──────────────────────────────────────────────
    await page.goto('/fire-ninja/');

    // Wait for the main menu to appear (the Play button text is "▶  PLAY")
    const playButton = page.getByRole('button', { name: /play/i });
    await playButton.waitFor({ state: 'visible', timeout: 30_000 });

    // ── 2. Start the game ───────────────────────────────────────────────────
    await playButton.click();

    // ── 3. Wait for the game to be "playing" ────────────────────────────────
    // The MainMenu disappears once the gamePhase changes away from "menu".
    // Give Phaser 10 s to boot and transition to playing.
    await expect(playButton).toBeHidden({ timeout: 15_000 });

    // Extra settle time for Phaser's first frame
    await page.waitForTimeout(2_000);

    // ── 4. Open the shop by pressing Space (triggers PauseScene) ───────────
    await page.keyboard.press('Space');

    // ── 5. Assert the shop panel is visible ─────────────────────────────────
    // The PauseShop component renders when gamePhase === 'paused'.
    // "Base Fire" is the first upgrade label — reliable text anchor.
    const baseFireText = page.getByText('Base Fire');
    await expect(baseFireText).toBeVisible({ timeout: 10_000 });

    // Also assert the panel heading "⏸ Shop" is present
    await expect(page.getByRole('heading', { name: /shop/i })).toBeVisible();

    // ── 6. Close the panel via the RESUME button ─────────────────────────────
    const resumeButton = page.getByRole('button', { name: /resume/i });
    await resumeButton.click();

    // ── 7. Assert the panel is gone ──────────────────────────────────────────
    await expect(baseFireText).toBeHidden({ timeout: 10_000 });

    // The Phaser canvas should still be present and visible
    const canvas = page.locator('canvas');
    await expect(canvas).toBeVisible();
  });
});
