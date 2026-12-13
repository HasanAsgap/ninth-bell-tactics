# Ninth Bell Tactics

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/HasanAsgap/ninth-bell-tactics/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/HasanAsgap/ninth-bell-tactics/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game where **every enemy intent is telegraphed and every
shot is forecast before you commit** — no dice you didn't agree to.

Open `game/index.html` in desktop Chrome. Fully offline, no build step, no
network loads.

## How it plays

- **Squad of 4, 2 AP each:** Serra the Knight (Shield Wall), Ivo the Archer
  (Pinning Shot, Rain of Arrows), Mira the Mage (Ember Nova 3×3 telegraph),
  Tomas the Cleric (Sanctuary — squad-wide shield).
- **Telegraphed intent:** dashed lines + the Enemy Intent panel show exactly
  who each foe will strike next phase and for how much. Move, shield, pin,
  or pay — your call, made with full information.
- **Combat forecast:** hit %, damage, crit and LETHAL warnings price in
  forest cover (−25%), high ground (+15%), elevation and long range before
  you spend the AP.
- **Terrain that matters:** forest (cover, move cost 2), high ground,
  impassable water and ruins, and a shrine that heals its holder 4/turn.
- **The Bell Warden:** a 58 HP boss with a 2-range Toll of Ruin anchors the
  enemy line. Six foes, one shrine field, deterministic seed #913 — replay
  the identical battle and beat your own line.
- **Undo move (U), end turn (Space)**, seeded RNG, battle log that explains
  every miss and shield absorb.

## Structure

- `game/core.js` — deterministic rules engine (BFS movement, forecast,
  intents, enemy AI, seeded RNG); runs in browser and Node.
- `game/app.js` — isometric canvas renderer, unit sprites, intent lines,
  forecast/intent/log panels, input. `?scene=2|3|4` loads later battle
  states used for the screenshots.
- `game/index.html`, `game/style.css` — shell and theme.
- `hostile_gatekeeper.mjs` — exits 1 unless every rule, file and screenshot
  constraint passes.
- `main.ts` + `vendor/makefun-game.ts` — make.fun hand-in; copies `game/`
  and `screenshots/` to `/output` and writes `dossier.json`.

## Verify

```
node hostile_gatekeeper.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
