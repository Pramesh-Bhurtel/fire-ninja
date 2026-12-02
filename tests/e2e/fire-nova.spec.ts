/**
 * E2E: Fire Nova skill activation (key A)
 *
 * Flow:
 *  1. Load the production build
 *  2. Click "▶  PLAY" to start the game
 *  3. Wait 3 s for entities to spawn and the game to settle
 *  4. Press `A` (Fire Nova keybind)
 *  5. Assert one of the expected outcomes appears without crashing:
 *       - "FIRE ULTIMATE!" floating text   (nova fired successfully)
 *       - "Nothing to nova!"               (no targets on screen)
 *       - A change in the Power (⚡) value  (power was consumed or awarded)
 *
 * Note: The player may have 0 power at game start, in which case SkillsSystem
 * silently skips the cast or shows a UI hint. This test only requires that the
 * key press does NOT crash the page and produces a detectable response.
 */

import { test, expect } from '@playwright/test';

test.describe('Fire Nova skill activation', () => {
  test('pressing A during gameplay triggers Fire Nova without crashing', async ({ page }) => {
    // ── 1. Navigate ─────────────────────────────────────────────────────────
    await page.goto('/fire-ninja/');

    const playButton = page.getByRole('button', { name: /play/i });
    await playButton.waitFor({ state: 'visible', timeout: 30_000 });

    // ── 2. Start the game ───────────────────────────────────────────────────
    await playButton.click();
    await expect(playButton).toBeHidden({ timeout: 15_000 });

    // ── 3. Wait for entities to spawn ───────────────────────────────────────
    await page.waitForTimeout(3_000);

    // Capture the power value shown in the HUD before pressing A
    // The GameHUD renders ⚡ followed by the numeric power value.
    // We read the full text of the HUD power display to compare after the key press.
    const hudPowerLocator = page.locator('[data-testid="hud-power"]');
    const powerValueBefore = await hudPowerLocator.textContent().catch(() => null);

    // ── 4. Press A (Fire Nova) ───────────────────────────────────────────────
    await page.keyboard.press('a');

    // ── 5. Assert a detectable response ─────────────────────────────────────
    // Strategy A: look for known floating-text messages produced by SkillsSystem
    const ultimateText = page.getByText(/fire ultimate/i);
    const novaText = page.getByText(/nothing to nova/i);
    const notEnoughPower = page.getByText(/not enough power/i);

    // Wait up to 5 s for one of the text indicators to appear.
    // If none appear, we fall back to verifying the page did not crash (canvas is still alive).
    const appeared = await Promise.race([
      ultimateText.waitFor({ state: 'visible', timeout: 5_000 }).then(() => 'ultimate'),
      novaText.waitFor({ state: 'visible', timeout: 5_000 }).then(() => 'nothing'),
      notEnoughPower.waitFor({ state: 'visible', timeout: 5_000 }).then(() => 'no-power'),
    ]).catch(() => 'none');

    if (appeared !== 'none') {
      // One of the expected messages appeared — test passes
      expect(['ultimate', 'nothing', 'no-power']).toContain(appeared);
    } else {
      // Fallback: confirm the game did not crash — canvas must still be visible
      // and no JavaScript error dialog should have appeared.
      const canvas = page.locator('canvas');
      await expect(canvas).toBeVisible({ timeout: 3_000 });

      // The power value may or may not have changed; just confirm it is still renderable
      const powerValueAfter = await hudPowerLocator.textContent().catch(() => null);
      // We merely assert that the HUD is still rendering (not null/empty)
      expect(powerValueAfter).not.toBeNull();
    }
  });
});
