# Fire Ninja — Maka Bosada Aag 🔥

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
| Game engine           | Phaser 3                                             |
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

## Deployment

Pushing to `main` triggers the GitHub Actions workflow, which builds the project
and deploys `dist/` to **Cloudflare Pages**.

Required repository secrets:

| Secret                  | Purpose                                           |
| ----------------------- | ------------------------------------------------- |
| `CLOUDFLARE_API_TOKEN`  | API token with Cloudflare Pages deploy permission |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account that owns the Pages project    |

The site is a static SPA with a service worker (Workbox) — no server-side runtime
is needed.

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
docs/          Migration audit
```
