/**
 * E2E: Settings volume persistence across page reloads (IndexedDB)
 *
 * Flow:
 *  1. Load the production build — the app starts at the main menu
 *  2. Click "⚙  SETTINGS" to open the Settings overlay
 *  3. Find the Master Volume slider and set it to 0.5 via page.evaluate()
 *  4. Trigger the React onChange handler so the value is written to IndexedDB
 *  5. Click "← Back" to return to the main menu
 *  6. Reload the page (simulates closing and re-opening the browser tab)
 *  7. Navigate back to Settings
 *  8. Assert the Master Volume slider reads 0.5 (± 0.05)
 *
 * This test proves IndexedDB / SaveManager persistence across page loads.
 */

import { test, expect } from '@playwright/test';

test.describe('Settings – Master Volume persistence', () => {
  test('saves Master Volume to IndexedDB and restores it after reload', async ({ page }) => {
    // ── 1. Navigate to the app ──────────────────────────────────────────────
    await page.goto('/fire-ninja/');

    // Wait for the main menu React overlay to appear
    const settingsButton = page.getByRole('button', { name: /settings/i });
    await settingsButton.waitFor({ state: 'visible', timeout: 30_000 });

    // ── 2. Open Settings ────────────────────────────────────────────────────
    await settingsButton.click();

    // The Settings overlay mounts when currentSceneKey === 'SettingsScene'.
    // The heading "⚙ Settings" confirms the overlay is visible.
    await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible({
      timeout: 10_000,
    });

    // ── 3. Set the Master Volume slider to 0.5 ───────────────────────────────
    // The slider is <input type="range"> with label "🔊 Master Volume".
    // We locate it by finding the label text first, then the sibling/nearby input.
    // As a fallback, we target the first range input on the page.
    const masterSlider = page.locator('input[type="range"]').first();

    await masterSlider.waitFor({ state: 'visible', timeout: 5_000 });

    // Use page.evaluate to programmatically set the value and dispatch events
    // so the React onChange handler fires and triggers the debounced save.
    await page.evaluate(() => {
      const slider = document.querySelector('input[type="range"]') as HTMLInputElement | null;
      if (!slider) throw new Error('Master Volume slider not found');
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )?.set;
      nativeInputValueSetter?.call(slider, '0.5');
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
    });

    // Confirm the slider visual value updated
    const sliderValue = await masterSlider.inputValue();
    expect(parseFloat(sliderValue)).toBeCloseTo(0.5, 1);

    // Allow the debounced save to flush (SaveManager uses a 500 ms debounce)
    await page.waitForTimeout(1_500);

    // ── 4. Navigate back to the main menu ───────────────────────────────────
    const backButton = page.getByRole('button', { name: /back/i });
    await backButton.click();

    // Wait for the Settings overlay to disappear
    await expect(page.getByRole('heading', { name: /settings/i })).toBeHidden({
      timeout: 10_000,
    });

    // ── 5. Reload the page ───────────────────────────────────────────────────
    await page.reload();

    // Wait for the main menu to reappear after the reload + Phaser re-init
    const settingsButtonAfterReload = page.getByRole('button', { name: /settings/i });
    await settingsButtonAfterReload.waitFor({ state: 'visible', timeout: 30_000 });

    // ── 6. Navigate to Settings again ───────────────────────────────────────
    await settingsButtonAfterReload.click();

    await expect(page.getByRole('heading', { name: /settings/i })).toBeVisible({
      timeout: 10_000,
    });

    // ── 7. Assert the Master Volume slider reads ≈ 0.5 ──────────────────────
    const restoredSlider = page.locator('input[type="range"]').first();
    await restoredSlider.waitFor({ state: 'visible', timeout: 5_000 });

    const restoredValue = await restoredSlider.inputValue();
    const numeric = parseFloat(restoredValue);

    // Allow ±0.05 tolerance (slider step is 0.05)
    expect(numeric).toBeGreaterThanOrEqual(0.45);
    expect(numeric).toBeLessThanOrEqual(0.55);
  });
});
