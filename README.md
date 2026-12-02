# Fire Ninja — Maka Bosada Aag 🔥

**Version: V.0.1(b) (0.1.0-beta)** — see
[`docs/release-notes-v0.1.0-beta.md`](docs/release-notes-v0.1.0-beta.md) for what
changed in this release.

A premium arcade fireball slash-em-up. Slice fireballs and stars, dodge bombs, build
combos, level up, buy upgrades, and climb from **Spark** to **Maka Bosada Aag**. Includes
a shop, active skills (Fire Nova, Time Freeze, Meteor Shower, Spirit Blade), an
achievement system, and an optional AR hand-tracking mode.

Built as a TypeScript + React rewrite of the original vanilla-JS game (see
[`docs/audit.md`](docs/audit.md) for the full migration audit).

## Tech Stack

| Layer                 | Technology                                           |
| --------------------- | ---------------------------------------------------- |
| UI                    | React 19, TypeScript                                 |
| Build                 | Vite                                                 |
| Game engine           | Phaser 4                                             |
| State management      | Zustand                                              |
| Save validation       | Zod (IndexedDB persistence)                          |
| Animation             | GSAP                                                 |
| AR mode               | TensorFlow.js + MediaPipe Hands (lazy-loaded chunks) |
| Unit / property tests | Vitest, fast-check, jsdom                            |
| E2E tests             | Playwright                                           |
| PWA                   | vite-plugin-pwa (Workbox service worker)             |

## Local Setup

```bash
npm install
npm run dev
```

Then open the printed Vite dev-server URL.

## Testing & Quality

```bash
npm test            # unit + integration tests (Vitest, with coverage)
npm run test:e2e    # Playwright E2E — run `npm run build` first
npm run lint        # ESLint (src/)
npm run type-check  # tsc --noEmit
npm run build       # production build into dist/
```

## Changes in V.0.1(b)

This is a rebuilt, runtime-verified release. Highlights:

- Fixed the build: `vite.config.ts` no longer uses `__dirname` in an ES module
  (commit `c4cf8ba`); it now uses `import.meta.dirname`, so `npm run build`
  succeeds on current Node/Vite.
- Fixed screen routing: canvas-drawn nav buttons in `MainMenuScene`,
  `GameOverScene`, and `ARModeScene` collided with the React overlay buttons at
  the same screen coordinates (clicking Settings "Back" landed on Achievements).
  All menu and AR navigation is now owned by the React overlays; the scenes are
  pure renderers.
- Clean console at runtime: zero `console.error` and zero uncaught
  `pageerror` across the full Playwright suite (7/7) and the console-audit
  spec (3/3).
- Test suite fully green: 235/235 Vitest tests, ~93% statement coverage.

Full details: [`docs/release-notes-v0.1.0-beta.md`](docs/release-notes-v0.1.0-beta.md).

## Build & Deploy

```bash
npm run build   # tsc -b && vite build → dist/
```

The site is deployed to **GitHub Pages** at
`https://pramesh-bhurtel.github.io/fire-ninja/` by the GitHub Actions
workflow in `.github/workflows/ci.yml`.

On every push to `main`, CI runs the full gate (lint, type-check, unit tests
with coverage, build with the 500 KB chunk budget, `npm audit`, Playwright
E2E). Only after all jobs pass does the `deploy` job build `dist/` and publish
it via `actions/upload-pages-artifact` + `actions/deploy-pages`.

Required one-time repository settings (Settings → Pages):

- Source: **GitHub Actions** (not "Deploy from a branch")

The workflow carries the required permissions (`contents: read`,
`pages: write`, `id-token: write`); no secrets are needed.

### Base path

`vite.config.ts` sets `base: '/fire-ninja/'` because the project is served
under the repository name. All asset URLs (JS chunks, CSS, the PWA manifest,
service worker, icons, and audio) are resolved relative to this base. If a
custom domain is ever attached to the Pages site, change `base` back to `'/'`.

### Security headers on GitHub Pages

GitHub Pages does not support per-file response headers, so
`public/_headers` is **not served** — it is retained only as documentation
(and for a potential future move to Cloudflare Pages/Netlify, which would
serve it natively). The protections that _can_ be applied via HTML are in
`index.html`:

- `Content-Security-Policy` via `<meta http-equiv>` (note: `frame-ancestors`
  is ignored in meta form, so click-jacking protection relies on GitHub's
  edge behavior; `X-Frame-Options` cannot be set)
- `Referrer-Policy: no-referrer` via `<meta name="referrer">`

Headers that GitHub Pages cannot deliver for a static site:
`X-Content-Type-Options`, `X-Frame-Options`, `Permissions-Policy`. This is a
documented hosting limitation, verified at
[securityheaders.com](https://securityheaders.com) after deployment.

## Known Spec Conflict: XP Curve

The XP formula is `getXPNeeded(level) = 100 * 1.5^(level - 1)`. Cumulative XP to
reach level 20 is **≈ 1,172,353**, which makes the original requirement's
"level 20 in 4 hours" assumption unreachable (several hundred hours at realistic
XP rates). The formula is preserved intentionally, and the conflict is documented in:

- `src/utils/xpCurve.ts`
- `tests/unit/xpCurve.test.ts`

Adjust the base or exponent there if a shorter progression is desired.

## Project Layout

```
src/
  scenes/      Phaser scenes (Boot, MainMenu, Game, Pause, GameOver, Settings, AR, Achievements)
  entities/    Fireball, Star, Bomb, PowerUpOrb
  systems/     Spawner, Physics, Collision, Skills, Achievement, AutoSpark, ...
  stores/      Zustand stores (Game, Player, Audio, Settings, AR)
  schemas/     Zod save schema
  utils/       XP curve, geometry, floating text
  ui/          React HUD and shop components
tests/
  unit/        Vitest unit tests
  integration/ Vitest integration tests
  e2e/         Playwright specs
public/        Static assets, manifest, icons, audio
docs/          Migration audit, release notes
```
