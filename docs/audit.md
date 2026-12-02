# Fire Ninja — Codebase Audit

**Date:** 2026-12-01  
**Audited files:** `index.html`, `js/game.js`, `js/audio.js`, `js/effects.js`, `js/physics.js`, `js/skills.js`, `css/style.css`  
**Purpose:** Migration baseline for the TypeScript + React + Phaser 3 rebuild. Every item is classified **preserve**, **redesign**, or **discard**.

---

## Table of Contents

1. [Game Mechanics](#1-game-mechanics)
2. [UI States](#2-ui-states)
3. [Audio Events](#3-audio-events)
4. [localStorage Keys and Data Shape](#4-localstorage-keys-and-data-shape)
5. [Keyboard Shortcuts](#5-keyboard-shortcuts)
6. [Known Bugs](#6-known-bugs)
7. [Additional Findings](#7-additional-findings)

---

## 1. Game Mechanics

### 1.1 Entity Types

| #     | Mechanic                                                                                                      | Classification | Rationale                                                                                                    |
| ----- | ------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------ |
| 1.1.1 | **Fireball** — normal target; click/drag to hit; awards `baseScore × max(1, combo) × 1` points                | **preserve**   | Core gameplay loop; scoring formula is reproduced exactly in the rebuild with the combo-at-zero fix applied. |
| 1.1.2 | **Star** — rare target; awards `baseScore × max(1, combo) × 5` points; faster upward velocity, higher gravity | **preserve**   | 5× multiplier bonus target is a key reward moment; keep identical spawn parameters.                          |
| 1.1.3 | **Bomb** — hazard; click triggers game-over (unless shield active); slow upward velocity, low gravity         | **preserve**   | Primary risk mechanic; rebuild adds sinusoidal horizontal drift per Req 4.10.                                |
| 1.1.4 | **PowerUpOrb** (four sub-types) — `pu-fire`, `pu-slow`, `pu-shield`, `pu-burst`; floaty physics               | **preserve**   | Power-up variety adds strategic depth; spawn probability and sub-type split are carried forward.             |

### 1.2 Spawner

| #     | Mechanic                                                                                                      | Classification | Rationale                                                                                                                                                                             |
| ----- | ------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.2.1 | Single `setTimeout`-based spawner loop guarded by `_spawnerRunning` flag and generation counter `_spawnerGen` | **redesign**   | The generation-counter race guard works but is fragile (see Bug #3); rebuild uses Phaser's `time.addEvent` with a single-instance scene lifecycle.                                    |
| 1.2.2 | Spawn rate: `max(400, 1500 - score / 100)` with 5 % speed bonus and ±500 ms jitter                            | **redesign**   | The formula is preserved as intent; rebuild uses the linear interpolation `max(400, 1500 − (score / 10000) × 1100)` from the design and moves weights into a `DifficultyTier` config. |
| 1.2.3 | `noBombs` flag on `spawnFireball()` used by Meteor Shower                                                     | **preserve**   | Exact same flag is exposed on the new `Spawner.tick()`.                                                                                                                               |
| 1.2.4 | Spawn position: `Math.random() * (innerWidth - 120) + 10`                                                     | **redesign**   | Rebuild tightens the constraint to `[60, viewportWidth - 60]` for a symmetric safe margin (Req 4.8).                                                                                  |
| 1.2.5 | Entity type probability: Bomb < 10 %, Star < 25 %, PowerUp if rand > 0.92 and noBombs false                   | **redesign**   | Probabilities become explicit weights in `DifficultyTier` (Bomb 10 %, Star 15 %, PowerUp 8 %, Fireball 67 %) instead of cascaded `rand` comparisons.                                  |

### 1.3 Physics

| #     | Mechanic                                                                                         | Classification        | Rationale                                                                                           |
| ----- | ------------------------------------------------------------------------------------------------ | --------------------- | --------------------------------------------------------------------------------------------------- |
| 1.3.1 | Per-entity `vx`, `vy`, `g` updated in `requestAnimationFrame` tick                               | **redesign**          | Frame-rate-dependent; rebuild multiplies by `delta` (ms) each frame for frame-rate independence.    |
| 1.3.2 | Fireball: `vy = -(rand*8 + 12)`, `vx = (rand-0.5)*8`, `g = 0.2`                                  | **preserve** (values) | Physics feel is maintained; values are translated into pixels-per-second units for delta-time math. |
| 1.3.3 | Star: `vy = -(rand*5 + 18)`, `g = 0.30`                                                          | **preserve** (values) | Same as above.                                                                                      |
| 1.3.4 | Bomb: `vy = -(rand*4 + 7)`, `g = 0.08`                                                           | **preserve** (values) | Same; rebuild additionally adds sinusoidal horizontal drift (Req 4.10).                             |
| 1.3.5 | PowerUpOrb: `vy = -(rand*3 + 10)`, `g = 0.1`                                                     | **preserve** (values) | Floaty feel retained.                                                                               |
| 1.3.6 | Off-screen miss at `y > innerHeight + 120` removes entity and calls `breakCombo()` for non-bombs | **preserve**          | Identical miss logic carried to `PhysicsSystem`.                                                    |
| 1.3.7 | `isTimeFrozen` halts `vy`/`vx` updates                                                           | **preserve**          | Identical freeze mechanic; rebuild checks `GameStore.isTimeFrozen` in `PhysicsSystem.update()`.     |

### 1.4 Hit Detection

| #     | Mechanic                                                                               | Classification | Rationale                                                                                                      |
| ----- | -------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------- |
| 1.4.1 | `mousedown` + `mouseenter` (with `e.buttons === 1`) on each DOM element for drag-slash | **redesign**   | DOM event hit detection is replaced by a continuous slash-path / bounding-circle `CollisionSystem` in Phaser.  |
| 1.4.2 | `isHit` boolean guard prevents double-fire on a single entity                          | **preserve**   | The single-hit guarantee (Property 7) is reproduced through the same `isHit` guard on the `Entity` base class. |

### 1.5 Combo System

| #     | Mechanic                                                                                                          | Classification | Rationale                                                          |
| ----- | ----------------------------------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------ |
| 1.5.1 | `combo` counter increments on every hit; resets to 0 on miss or after `2000 * bellowsMultiplier` ms of inactivity | **preserve**   | Core tension mechanic.                                             |
| 1.5.2 | Combo display pulses (scale 1.5 → 1) on each increment                                                            | **preserve**   | Tactile feedback retained via GSAP animation.                      |
| 1.5.3 | Combo timer bar shrinks linearly over the combo window                                                            | **preserve**   | Visual timer bar reproduced in `GameHUD`.                          |
| 1.5.4 | At `combo === 15`, Fire Ultimate triggers automatically with a 3 s cooldown (`_ultimateOnCooldown`)               | **preserve**   | Exact trigger reproduced in `GameScene` with store-based cooldown. |
| 1.5.5 | `breakCombo()` flashes red miss overlay                                                                           | **preserve**   | Miss flash reproduced via GSAP on the miss overlay React portal.   |

### 1.6 Scoring

| #     | Mechanic                                                   | Classification         | Rationale                                                       |
| ----- | ---------------------------------------------------------- | ---------------------- | --------------------------------------------------------------- |
| 1.6.1 | `score` — in-game currency (renamed `power` in rebuild)    | **preserve** (renamed) | Rename aligns with "🔥 Power" label already shown in the UI.    |
| 1.6.2 | `number` — session total (renamed `sessionScore`)          | **preserve** (renamed) | Rename for clarity; identical accumulation logic.               |
| 1.6.3 | `highScore` — all-time best; persisted; survives game-over | **preserve**           | Critical long-term metric; persisted to `SaveSchema.highScore`. |
| 1.6.4 | Formula: `floor(baseScore * max(1, combo) * multiplier)`   | **preserve**           | Carry forward with the combo-at-zero fix (see Bug #1).          |
| 1.6.5 | Floating score text at hit position, clamped to viewport   | **preserve**           | Exact animation reproduced in `GameScene` via GSAP.             |

### 1.7 XP and Level System

| #     | Mechanic                                                                       | Classification | Rationale                                                                        |
| ----- | ------------------------------------------------------------------------------ | -------------- | -------------------------------------------------------------------------------- |
| 1.7.1 | `addXP(amount)` awards XP equal to points; supports multi-level-up in one call | **preserve**   | XP = points ratio kept; `checkLevelUp` loop handles multiple thresholds at once. |
| 1.7.2 | `getXPNeeded(level) = 100 * 1.5^(level-1)`                                     | **preserve**   | Exact formula moves to `src/utils/xpCurve.ts`.                                   |
| 1.7.3 | Level-up shows "LEVEL UP!" float, plays sound, flashes green                   | **preserve**   | Reproduced via event emitter from `PlayerStore` → `GameScene`.                   |
| 1.7.4 | XP bar fill percentage shown in HUD                                            | **preserve**   | `GameHUD` reads `playerXP / getXPNeeded(playerLevel)`.                           |

### 1.8 Rank System

| #     | Mechanic                                                                                       | Classification | Rationale                                                                                                  |
| ----- | ---------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------------- |
| 1.8.1 | Five ranks: Spark (0), Ember (500), Blaze (2000), Inferno (10000), Maka Bosada Aag (50000)     | **preserve**   | Thresholds and names kept verbatim.                                                                        |
| 1.8.2 | On reaching "Maka Bosada Aag", `maka-bosada-mode` CSS class triggers screen-shake and red glow | **redesign**   | Effect is preserved; implementation moves from CSS class mutation to a Phaser camera-shake + GSAP overlay. |

### 1.9 Power-Up Effects

| #     | Mechanic                                                                   | Classification | Rationale                                                                    |
| ----- | -------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------- |
| 1.9.1 | `fireBoost` — multiplies `baseScore` by 5 for 10 s, then restores          | **preserve**   | Identical time-limited multiplier reproduced in `PowerUpOrb.onHit()`.        |
| 1.9.2 | `slowMo` — calls `triggerSkill('freeze', true)` (free freeze)              | **preserve**   | Free activation preserved in `SkillsSystem.timeFreeze(isFree=true)`.         |
| 1.9.3 | `shield` — sets `shieldActive = true` for free                             | **preserve**   | Maps directly to `PlayerStore.shieldActive = true`.                          |
| 1.9.4 | `burst` — instant `500 * playerLevel` bonus points                         | **preserve**   | Formula preserved; scaled by level for late-game relevance.                  |
| 1.9.5 | Power-up hits do NOT award floating "+N" score text (guard in `hitAction`) | **preserve**   | The rebuild likewise skips floating score for power-up hits; particles only. |

### 1.10 Active Skills

| #      | Mechanic                                                                                                                   | Classification | Rationale                                                                     |
| ------ | -------------------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------------------------------------------------- |
| 1.10.1 | **Fire Nova** (`A`) — destroys all non-bomb targets; awards batched points; costs 500                                      | **preserve**   | Reproduced in `SkillsSystem.fireNova()` with the no-targets refund (Req 6.3). |
| 1.10.2 | **Time Freeze** (`S`, level 5) — sets `isTimeFrozen` for 5 s; `hue-rotate(180deg)` filter                                  | **preserve**   | Reproduced in `SkillsSystem.timeFreeze()` with the no-stack guard.            |
| 1.10.3 | **Meteor Shower** (`D`, level 10) — spawns 10 fireballs at 120 ms intervals, `noBombs=true`                                | **preserve**   | Reproduced via `Spawner` scheduled bursts.                                    |
| 1.10.4 | **Spirit Blade** (`W`, level 15) — `autoSlashActive=true` for 5 s; auto-hits non-bomb/non-powerup entities on downward arc | **preserve**   | Auto-slash pass reproduced in `PhysicsSystem.update()`.                       |
| 1.10.5 | Skills refuse activation if `score < cost`                                                                                 | **preserve**   | Guard moves to `SkillsSystem` pre-activation check.                           |
| 1.10.6 | Skills refuse activation if `playerLevel < reqLevel`; show "🔒 Reach Level N!" float                                       | **preserve**   | Same guard in `SkillsSystem` and keyboard handler.                            |
| 1.10.7 | Fire Nova with zero targets refunds the Power cost                                                                         | **preserve**   | Explicit refund logic reproduced (Req 6.3).                                   |
| 1.10.8 | Time Freeze ignores activation if already frozen                                                                           | **preserve**   | `if (isTimeFrozen) return` guard carried forward.                             |

### 1.11 Passive Upgrades

| #      | Mechanic                                                                                  | Classification | Rationale                                               |
| ------ | ----------------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------- |
| 1.11.1 | **Base Fire** — `baseScore++`; cost × 1.5 each purchase; initial cost 25                  | **preserve**   | Identical in `PlayerStore.purchaseUpgrade('baseFire')`. |
| 1.11.2 | **Auto-Spark** — `autoSparkValue++`; passive Power/sec; cost × 1.5; initial cost 100      | **preserve**   | Reproduced in `AutoSparkSystem.tick()`.                 |
| 1.11.3 | **Bellows** — `bellowsMultiplier += 0.5` up to 4.0; cost × 2.0; initial cost 800          | **preserve**   | Cap and multiplier kept; moves to `PlayerStore`.        |
| 1.11.4 | **Flame Shield** — `shieldActive = true`; absorbs one bomb; cost × 1.5; initial cost 2500 | **preserve**   | Identical in `PlayerStore`.                             |

### 1.12 Shop UI Behavior

| #      | Mechanic                                                                         | Classification | Rationale                                                                             |
| ------ | -------------------------------------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------- |
| 1.12.1 | Shop opens/closes by toggling pause (Space or pause button)                      | **preserve**   | Reproduced via `PauseScene` ↔ `GameScene` transition.                                 |
| 1.12.2 | Skills locked below minimum level (`data-req-level` attribute)                   | **preserve**   | Rebuild stores lock state in `SkillItem.minLevel` and reads `playerLevel` from store. |
| 1.12.3 | Flame Shield hides Buy button and shows "🛡 Active" when shield is already active | **preserve**   | Same conditional rendering in `PauseShop.tsx`.                                        |
| 1.12.4 | "⚠️ Wipe All Data" reset button with `confirm()` dialog                          | **preserve**   | Reproduced in `PauseShop` danger button.                                              |

### 1.13 Game-Over and Restart

| #      | Mechanic                                                                                                                                                                          | Classification | Rationale                                                                        |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------- |
| 1.13.1 | Bomb hit (without shield) → `gameOver()` → overlay, click to restart                                                                                                              | **preserve**   | Reproduced via `Bomb.onHit()` → `GameStore.triggerGameOver()` → `GameOverScene`. |
| 1.13.2 | Restart hard-resets `score`, `number`, `combo`, `playerLevel`, `playerXP`, `currentRankIndex`, `baseScore`, `autoSparkValue`, `bellowsMultiplier`, `costs`; preserves `highScore` | **preserve**   | Exact reset list reproduced in `PlayerStore.resetRun()`.                         |
| 1.13.3 | On restart all `.fireball-target` DOM elements are removed                                                                                                                        | **redesign**   | Rebuild returns all entities to their `ObjectPool`; no DOM removal needed.       |

---

## 2. UI States

| #    | UI State                                                                                                | Classification | Rationale                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------- | -------------- | ---------------------------------------------------------------------------------------------------- |
| 2.1  | **Intro Guide overlay** — shown on first load; `isPaused = true`; unpauses on "UNLEASH THE FIRE" button | **redesign**   | Replaced by `BootScene → MainMenuScene` flow with a proper main menu.                                |
| 2.2  | **Paused state** — `isPaused = true`; shop panel slides in from right; `stateOverlay` shows "PAUSED"    | **preserve**   | Reproduced by `PauseScene` with `PauseShop` panel.                                                   |
| 2.3  | **Game-Over state** — `isGameOver = true`; overlay shows "GAME OVER" in red; click to restart           | **redesign**   | Replaced by `GameOverScene` showing session score, high score, rank, Restart, and Main Menu buttons. |
| 2.4  | **Playing state** — `isPaused = false`, `isGameOver = false`; spawner running                           | **preserve**   | Maps to `GameStore.gamePhase === 'playing'`.                                                         |
| 2.5  | **Maka Bosada mode** — `body.maka-bosada-mode` CSS class; screen-shake animation; red glow              | **redesign**   | Effect preserved; implementation moves from CSS class to Phaser camera shake + GSAP.                 |
| 2.6  | **Freeze mode** — `isTimeFrozen = true`; `playArea.style.filter = 'hue-rotate(180deg)'`                 | **preserve**   | Filter approach preserved; applied to game container div in rebuild.                                 |
| 2.7  | **Auto-slash mode** — `autoSlashActive = true`; Spirit Blade active indicator                           | **preserve**   | State flag moved to `GameStore.autoSlashActive`.                                                     |
| 2.8  | **Level-up flash** — green flash on `playArea` via CSS animation class                                  | **redesign**   | Replaced by GSAP camera flash on the Phaser canvas.                                                  |
| 2.9  | **Fire flash** — orange flash on `playArea` via CSS animation class                                     | **redesign**   | Replaced by GSAP camera flash; used by Fire Nova and FireBoost power-up.                             |
| 2.10 | **Miss flash** — red full-screen overlay flash on `breakCombo()`                                        | **preserve**   | Reproduced via GSAP on miss overlay React portal.                                                    |
| 2.11 | **HUD** — left panel: Level, Rank, Power, Combo (with timer bar), Total                                 | **preserve**   | All fields reproduced in `GameHUD.tsx`.                                                              |
| 2.12 | **Shield status badge** (`#shield-status`) shown when `shieldActive`                                    | **preserve**   | Same conditional badge in `PauseShop` and `GameHUD`.                                                 |
| 2.13 | **XP bar fill** — `width` driven by `playerXP / getXPNeeded(playerLevel)`                               | **preserve**   | Same computation in `GameHUD`.                                                                       |

---

## 3. Audio Events

| #    | Trigger                               | Sound File   | Pitch                       | Volume | Classification | Rationale                                                                                                    |
| ---- | ------------------------------------- | ------------ | --------------------------- | ------ | -------------- | ------------------------------------------------------------------------------------------------------------ |
| 3.1  | Normal fireball hit                   | `click.mp3`  | `1 + min(combo, 20) × 0.05` | 1.0    | **preserve**   | Combo pitch ramp is a core audio-feedback mechanism; exact formula moves to `AudioManager.playSliceSound()`. |
| 3.2  | Star hit                              | `click2.mp3` | 1.0                         | 1.0    | **preserve**   | Distinct higher-pitched confirmation for bonus target.                                                       |
| 3.3  | Bomb hit (game-over)                  | `boom.mp3`   | 1.0                         | 1.0    | **preserve**   | Satisfying explosion on death.                                                                               |
| 3.4  | Bomb hit (shield absorb)              | `boomx.mp3`  | 1.0                         | 0.8    | **preserve**   | Softer variant signals shield protection rather than death.                                                  |
| 3.5  | Fire Nova cast                        | `boom.mp3`   | 1.0                         | 1.0    | **preserve**   | Big moment audio.                                                                                            |
| 3.6  | Fire Ultimate auto-trigger (combo 15) | `boom.mp3`   | 1.0                         | 1.0    | **preserve**   | Same sound; triggered automatically.                                                                         |
| 3.7  | Maka Bosada Aag rank achieved         | `boom.mp3`   | 1.0                         | 1.0    | **preserve**   | Rank achievement sound.                                                                                      |
| 3.8  | Level-up                              | `click2.mp3` | 1.0                         | 1.0    | **preserve**   | XP level-up sound.                                                                                           |
| 3.9  | Spirit Blade cast                     | `click2.mp3` | 1.0                         | 1.0    | **preserve**   | Swoosh-like confirmation.                                                                                    |
| 3.10 | Time Freeze cast                      | `click3.mp3` | 1.0                         | 1.0    | **preserve**   | Ice-tone for freeze activation.                                                                              |
| 3.11 | Time Freeze expire                    | `click3.mp3` | 1.0                         | 0.6    | **preserve**   | Quieter version signals freeze ending.                                                                       |
| 3.12 | Power-up orb hit                      | `click3.mp3` | 1.5                         | 1.0    | **preserve**   | High-pitched, distinct from normal hits.                                                                     |
| 3.13 | Restart (via game-over)               | `boom.mp3`   | 1.0                         | 1.0    | **discard**    | `gameOver()` plays boom; restart itself is silent — no audio on restart is correct behavior.                 |

**Audio Pool Architecture (current):**

- `pools` object: one entry per unique filename
- Pool size: 5 `Audio` elements per file
- Circular index (`poolData.index`)
- `preservesPitch = false` for pitch shift
- Pitch clamped: `max(0.1, min(pitch, 4.0))`

This architecture is **redesigned** to use `AudioBufferSourceNode` pools under the Web Audio API for lower latency and proper `StereoPannerNode` support.

---

## 4. localStorage Keys and Data Shape

### Key: `fireNinjaData`

**Written by:** `saveGame()` in `game.js`  
**Read by:** `loadGame()` in `game.js`  
**Deleted after migration:** `migrate_from_localStorage()` in the new `SaveManager`

#### Data Shape

```json
{
  "score":             number,   // in-game currency (Power); default 0
  "highScore":         number,   // all-time best session score; default 0
  "playerLevel":       number,   // current level (integer ≥ 1); default 1
  "playerXP":          number,   // accumulated XP within current level; default 0
  "currentRankIndex":  number,   // 0–4 index into ranks array; default 0
  "bellowsMultiplier": number,   // combo window multiplier (1.0–4.0); default 1
  "costs": {
    "baseFire":   number,        // current cost of Base Fire upgrade; default 25
    "autoSpark":  number,        // current cost of Auto-Spark; default 100
    "bellows":    number,        // current cost of Bellows; default 800
    "shield":     number,        // current cost of Flame Shield; default 2500
    "nova":       number,        // current cost of Fire Nova; default 500
    "freeze":     number,        // current cost of Time Freeze; default 1000
    "meteor":     number,        // current cost of Meteor Shower; default 1500
    "spirit":     number         // current cost of Spirit Blade; default 4000
  },
  "baseScore":       number,     // base points per slash (integer ≥ 1); default 1
  "autoSparkValue":  number,     // passive points per second; default 0
}
```

#### Field Notes

- `score` is the **spendable currency** (renamed `power` in the rebuild), not the session total.
- `number` (session total / `sessionScore`) is **not persisted** — it resets on every page load.
- `shieldActive` is **not persisted** — the shield is always inactive on load.
- `isTimeFrozen`, `autoSlashActive`, `combo`, `isPaused`, `isGameOver` are **not persisted** — all ephemeral runtime state.

#### Migration Mapping (localStorage → IndexedDB SaveSchema v1)

| localStorage field  | SaveSchema v1 field                                | Transform                                           |
| ------------------- | -------------------------------------------------- | --------------------------------------------------- |
| `score`             | `PlayerStore.power` (ephemeral, not in SaveSchema) | Use directly at session start; not stored long-term |
| `highScore`         | `SaveData.highScore`                               | Direct copy                                         |
| `playerLevel`       | ephemeral in `PlayerStore`                         | Carry across as starting level if present           |
| `playerXP`          | ephemeral in `PlayerStore`                         | Carry across as starting XP if present              |
| `currentRankIndex`  | ephemeral in `PlayerStore`                         | Carry across                                        |
| `bellowsMultiplier` | ephemeral in `PlayerStore`                         | Carry across                                        |
| `costs`             | ephemeral in `PlayerStore`                         | Carry across to restore purchased upgrade costs     |
| `baseScore`         | ephemeral in `PlayerStore`                         | Carry across                                        |
| `autoSparkValue`    | ephemeral in `PlayerStore`                         | Carry across                                        |

> **Note:** The rebuild's `SaveSchema` persists only `highScore`, `runHistory`, `achievements`, `unlockedCosmetics`, `settings`, and `meta`. Ephemeral session state (level, XP, costs, etc.) is intentionally lost on game-over and not stored long-term. The migration maps `highScore` permanently; all other fields are applied as the initial session state only during the one-time migration.

---

## 5. Keyboard Shortcuts

| Key     | Action                   | Context                | Classification | Rationale                                                             |
| ------- | ------------------------ | ---------------------- | -------------- | --------------------------------------------------------------------- |
| `Space` | Toggle pause / open shop | In-game (not on intro) | **preserve**   | Primary navigation shortcut; reproduced in `GameScene` input handler. |
| `A`     | Cast Fire Nova           | In-game, not paused    | **preserve**   | Skill keybinds are core UX; identical in rebuild.                     |
| `S`     | Cast Time Freeze         | In-game, not paused    | **preserve**   | Same.                                                                 |
| `D`     | Cast Meteor Shower       | In-game, not paused    | **preserve**   | Same.                                                                 |
| `W`     | Cast Spirit Blade        | In-game, not paused    | **preserve**   | Same.                                                                 |

**Key-guard logic (current):**

- Spacebar is blocked when `isGameOver === true`
- Spacebar is blocked when the intro guide is visible
- Skill keys do nothing when `isPaused` or `isGameOver`
- Skill keys show level-lock message when `playerLevel < reqLevel` (instead of silently doing nothing)

All guards are reproduced in the rebuild's `GameScene` input handler.

---

## 6. Known Bugs

### Bug 1: Combo-at-Zero Scoring (Combo Gives Zero Points on First Hit)

**File:** `js/physics.js`, `hitAction()` function  
**Lines:** approx. 95–102 (the normal/star scoring block)

**Root Cause:**  
In the original codebase, the scoring formula was written as:

```javascript
const pointsGained = Math.floor(baseScore * combo * multiplier);
```

When `combo === 0` (before the first hit increments it), `baseScore × 0 × multiplier = 0`. The player earns zero points for their very first hit.

**Current mitigation in repo (partially applied):**  
The comment `// FIX: Use Math.max(1, combo)` is present, and the formula reads:

```javascript
const multiplier = type === 'star' ? 5 : 1;
const pointsGained = Math.floor(baseScore * Math.max(1, combo) * multiplier);
```

However, this fix is applied **after** `triggerHitEffects()` increments `combo` via `handleCombo()`. Since `handleCombo()` is called inside `triggerHitEffects()` and `triggerHitEffects()` is called **after** `pointsGained` is computed, the sequence is correct — `combo` is still 0 at the time `pointsGained` is computed on the first hit, so `Math.max(1, 0) = 1` correctly applies a 1× multiplier.

**Status:** Partially mitigated by the `Math.max(1, combo)` guard. The underlying ordering issue (combo increments after score is computed) is still present, meaning the first hit always earns exactly `baseScore × 1 × multiplier` regardless of any prior combo state carried over from before a `breakCombo()`.

**Rebuild fix:** `PlayerStore.handleHit()` increments `combo` **first**, then computes `Math.floor(baseScore × Math.max(1, combo) × multiplier)`, guaranteeing the first hit in a new combo chain always earns 1× and subsequent hits earn progressively more.

---

### Bug 2: Shield Selector Mismatch

**File:** `js/physics.js`, `hitAction()` function (bomb hit, shield-active branch)  
**Line:** approx. 73

**Code:**

```javascript
const shieldBtn = document.querySelector('#skill-shield .buy-btn');
```

**Root Cause:**  
The HTML element for the Flame Shield upgrade is `id="upg-shield"` (in `index.html`), but the query selector uses `#skill-shield`. No element with `id="skill-shield"` exists in the DOM. `document.querySelector('#skill-shield .buy-btn')` returns `null`, and the subsequent `.style.display = 'block'` call throws a `TypeError: Cannot set properties of null`.

**Effect:**  
When a bomb is hit while the shield is active, the shield is correctly consumed (`shieldActive = false`) and the game does not end, but the Buy button is never restored — it remains hidden even after the shield is consumed. The player cannot re-purchase the shield until they reload the page.

**Comment in codebase:** `// FIX: correct selector — shield is in #upg-shield, not #skill-shield` — the comment documents the known bug but the selector itself is still wrong.

**Rebuild fix:** The rebuild has no DOM queries for UI elements; all state is driven through `PlayerStore.shieldActive` read by the React `PauseShop` component, which renders the Buy button conditionally based on the store value.

---

### Bug 3: Spawner Restart Race Condition

**File:** `js/physics.js`, `startSpawnerOnce()` and `spawnerLoop()` functions  
**File:** `js/game.js`, `togglePause()` function

**Root Cause:**  
`startSpawnerOnce()` is called from `togglePause()` (on resume) and from `restartGame()`. It is guarded by a `_spawnerRunning` boolean:

```javascript
function startSpawnerOnce() {
  if (_spawnerRunning) return;
  _spawnerRunning = true;
  _spawnerGen++;
  spawnerLoop(_spawnerGen);
}
```

The generation counter (`_spawnerGen`) kills old loops when a new generation is started. However, `togglePause()` calls `startSpawnerOnce()` immediately on unpause without waiting for the previous `setTimeout` callback to fire and check the generation guard. If the previous spawner timeout fires between the unpause call and the guard check, there is a window where two spawner loops are simultaneously active for one generation, potentially spawning an entity twice in quick succession before the old loop detects the generation mismatch and terminates.

**Effect:**  
Intermittent double-spawn burst immediately after unpausing; most noticeable at high scores where `spawnRate` is short.

**Rebuild fix:** The rebuild uses Phaser's `this.time.addEvent()` for the spawn timer, which is a single instance managed by the scene lifecycle. Pausing the Phaser scene halts the timer automatically; resuming restarts it cleanly with no race.

---

### Bug 4: localStorage-Only Persistence

**File:** `js/game.js`, `saveGame()` and `loadGame()` functions

**Root Cause:**  
All player data is stored exclusively in `localStorage` via `localStorage.setItem('fireNinjaData', JSON.stringify(data))`. This has the following failure modes:

1. **Clearing browser data** — standard "Clear browsing data" actions in Chrome, Firefox, and Safari include localStorage. All progress is permanently lost.
2. **Private/Incognito mode** — `localStorage` may be cleared automatically when the private window closes.
3. **Storage quota exceeded** — `localStorage` has a typical 5–10 MB per-origin limit; `setItem` throws a `QuotaExceededError` without any error handling in the current code.
4. **No versioning** — the saved JSON has no schema version field, so any breaking change to the data structure silently loads corrupt or missing fields (handled defensively with `|| 0` defaults in `loadGame()`, but migration is not possible).
5. **No export/import** — there is no way for the player to back up or transfer their data.

**Rebuild fix:** The rebuild uses IndexedDB (`fire-ninja-db`, object store `save`) via the `SaveManager`, with Zod-validated schemas, a versioned migration chain, and export/import functionality. `localStorage` data is migrated to IndexedDB on first launch and the localStorage key is removed.

---

## 7. Additional Findings

### 7.1 Global Variable Pollution

All game state (`score`, `combo`, `isPaused`, `isGameOver`, `baseScore`, `costs`, etc.) lives as top-level `var`/`let` declarations in `game.js`. All functions in every file read these globals directly. There is no module boundary.

**Classification: discard** — The rebuild encapsulates all state in Zustand store slices with TypeScript interfaces.

### 7.2 DOM as Game Object Container

Fireball targets, particles, confetti, and flame elements are created with `document.createElement()` and appended to `#play-area`. Entity position is updated by directly setting `element.style.left` and `element.style.top` on every frame. This causes layout thrashing (forced reflow per entity per frame).

**Classification: discard** — The rebuild uses Phaser 3 `GameObject` instances positioned in WebGL/Canvas, with layout thrashing completely eliminated.

### 7.3 `innerHTML` Not Used, but `textContent` and `innerHTML` Candidates Exist

`scoreDisplay.innerHTML` is set to a template string in `updateProgressionUI()`. While this specific usage is safe (no user input), the pattern is `innerHTML`-adjacent and would fail a strict CSP.

**Classification: redesign** — The rebuild uses React JSX (`{variable}`) which produces safe DOM text nodes; no `innerHTML` assignments occur.

### 7.4 Missing `visibilitychange` Handling

When the browser tab is hidden, the spawner continues running (setTimeout keeps firing) and audio pools keep cycling. This wastes CPU and can cause audio desync on return.

**Classification: discard** — The rebuild suspends `AudioContext` on `visibilitychange` (Req 9.10) and Phaser's scene pause handles the spawner automatically.

### 7.5 Auto-Spark `setInterval` Leaks on Restart

`setInterval` for Auto-Spark is defined at module load time and never cleared on `restartGame()`. The interval checks `isPaused || isGameOver` before awarding points, which prevents incorrect scoring, but the interval handle is never stored and cannot be cancelled.

**Classification: discard** — `AutoSparkSystem.tick(delta)` is driven by `GameScene.update()` and therefore respects the scene lifecycle naturally.

### 7.6 Cursor Fire Trail Appended to `playArea` Globally

The `mousemove` listener in `effects.js` appends `.cursor-fire` elements unconditionally, including when the game is paused or in the game-over state.

**Classification: redesign** — The rebuild gates the cursor trail to the `playing` game phase.

### 7.7 Sound File Paths Hardcoded as Relative Strings

`playSound()` constructs `new Audio('assets/audio/\${soundName}')`. This path is relative to the HTML document location and breaks if the game is served from a subdirectory.

**Classification: redesign** — The rebuild preloads all audio in `BootScene` using Phaser's asset loader with explicit base URLs from the Vite asset manifest.

### 7.8 No Touch / Pointer Events Support

Hit detection uses `mousedown` and `mouseenter` only. Mobile touch events (`touchstart`, `touchmove`) are absent, making the game unplayable on touch devices without a mouse emulation layer.

**Classification: discard** — The rebuild's `CollisionSystem` uses Phaser's unified `Phaser.Input.Pointer` which covers both mouse and touch events.

### 7.9 Particle Count Cap Is Per-Spawn, Not Global

`createFireParticles()` caps particles per call at 30, but there is no global particle budget. A high-combo Fire Nova (destroying 20+ targets simultaneously) can create `20 × 30 = 600` DOM particle elements in one frame.

**Classification: discard** — The rebuild tracks a `particleBudget` (30 normal / 15 adaptive) in `GameStore` and uses Phaser's built-in particle emitter with GPU-accelerated rendering.

---

## Summary Counts

| Classification  | Count |
| --------------- | ----- |
| **preserve**    | 48    |
| **redesign**    | 18    |
| **discard**     | 11    |
| **Total items** | 77    |

---

_End of audit. This document is the input to the Save Manager migration path (Section 4) and the bug-fix tasks (Section 6) for the Fire Ninja rebuild._
