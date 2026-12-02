/**
 * E2E: Runtime console audit
 *
 * Drives the app through its main flows (boot, main menu, gameplay, pause,
 * game over) and collects every browser console error / page error. The
 * audit fails if any runtime error occurs.
 */

import { test, expect } from '@playwright/test';

// Per-test error collection: reassigned in beforeEach so each test only
// asserts on its own page's console output.
let errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`[console.error] ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => {
    errors.push(`[pageerror] ${err.message}`);
  });
});

test('app loads and runs with a clean console', async ({ page }) => {
  await page.goto('/fire-ninja/');

  // Main menu appears
  const playButton = page
    .locator('[data-testid="play-button"], button')
    .filter({ has: page.getByText(/play/i) })
    .first();
  await expect(playButton).toBeVisible({ timeout: 30_000 });

  // Let the menu settle (audio init, PWA, etc.)
  await page.waitForTimeout(2_000);

  // Start gameplay
  await playButton.click();
  const hudScore = page.locator('[data-testid="hud-score"]');
  await expect(hudScore).toBeVisible({ timeout: 20_000 });

  // Interact with the game: drags to slash, plus a Fire Nova keypress
  const viewport = page.viewportSize() ?? { width: 1280, height: 720 };
  const { width: W, height: H } = viewport;
  for (let i = 0; i < 6; i++) {
    await page.mouse.move((i % 2 === 0 ? 0 : W), 0);
    await page.mouse.down();
    await page.mouse.move((i % 2 === 0 ? W : 0), H, { steps: 15 });
    await page.mouse.up();
    await page.waitForTimeout(150);
  }
  await page.keyboard.press('a');
  await page.waitForTimeout(3_000);

  // Pause and resume
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(1_000);

  // Wait for remaining entities to fall / game to keep running
  await page.waitForTimeout(3_000);

  // The canvas must still be alive
  await expect(page.locator('canvas').first()).toBeVisible();

  // Final console check
  const pageErrors = errors.filter((e) => e.startsWith('[pageerror]'));
  expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);

  // Warnings about 404s of assets are real errors too, but tolerate
  // benign favicon noise: filter nothing for now, list everything.
  console.log('Captured console errors:', JSON.stringify(errors, null, 2));
  const consoleErrors = errors.filter(
    (e) =>
      !/favicon|Download the React DevTools/i.test(e) &&
      // Chrome autoplay policy noise is environmental, not app errors
      !/Autoplay is only allowed/i.test(e),
  );
  expect(consoleErrors, `Browser console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
});

test('menu screens (settings, achievements, leaderboard, soundboard) load cleanly', async ({ page }) => {
  await page.goto('/fire-ninja/');

  const playButton = page.locator('[data-testid="play-button"]');
  await expect(playButton).toBeVisible({ timeout: 30_000 });

  const nav = async (label: string) => {
    await page.getByRole('button', { name: label }).click();
    await page.waitForTimeout(1_500);
  };

  // Settings
  await nav(/settings/i);
  await page.waitForTimeout(1_000);
  await page.getByRole('button', { name: /back/i }).click();
  await page.waitForTimeout(1_000);

  // Achievements
  await nav(/achievements/i);
  await page.waitForTimeout(1_000);
  await page.getByRole('button', { name: /back/i }).click();
  await page.waitForTimeout(1_000);

  // Leaderboard
  await nav(/leaderboard/i);
  await page.waitForTimeout(1_000);
  await page.getByRole('button', { name: /back/i }).click();
  await page.waitForTimeout(1_000);

  // Soundboard (modal with close)
  await nav(/soundboard/i);
  await page.waitForTimeout(1_000);
  const close = page.getByRole('button', { name: /close|back/i });
  if (await close.isVisible().catch(() => false)) await close.click();
  await page.waitForTimeout(500);

  const consoleErrors = errors.filter(
    (e) =>
      !/favicon|Download the React DevTools|Autoplay is only allowed/i.test(e),
  );
  console.log('Captured console errors (screens):', JSON.stringify(consoleErrors, null, 2));
  expect(consoleErrors, `Browser console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
});

test('AR mode screen degrades gracefully without camera', async ({ page }) => {
  await page.goto('/fire-ninja/');

  const playButton = page.locator('[data-testid="play-button"]');
  await expect(playButton).toBeVisible({ timeout: 30_000 });

  await page.getByRole('button', { name: /ar mode/i }).click();
  await page.waitForTimeout(4_000);

  // The app must still be alive
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible();

  const pageErrors = errors.filter((e) => e.startsWith('[pageerror]'));
  const consoleErrors = errors.filter(
    (e) =>
      !/favicon|Download the React DevTools|Autoplay is only allowed/i.test(e) &&
      // Camera permission is denied in the test environment; only unhandled
      // failures count, not the expected denial itself.
      !/Permission denied|NotAllowedError|Permission dismissed/i.test(e),
  );
  console.log('Captured console errors (AR):', JSON.stringify(errors, null, 2));
  expect(pageErrors, `Uncaught page errors:\n${pageErrors.join('\n')}`).toEqual([]);
  expect(consoleErrors, `Browser console errors:\n${consoleErrors.join('\n')}`).toEqual([]);
});
