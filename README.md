# 🏮 Lantern Below

[![make.fun competition](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/jinan86/best-maze-game-20261212/rank.svg)](https://make.fun/c/best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/jinan86/best-maze-game-20261212/reward.svg)](https://make.fun/c/best-maze-game-20261212-1200)

Entry for the make.fun bounty **[Make the best maze game](https://make.fun/c/best-maze-game-20261212-1200)**.

Five flooded temple floors, one shrinking lantern. The maze is always
visible as drowned stone, but only what your lantern has touched is lit —
the minimap fills in as you explore, and the golden EXIT door glows through
the fog so you always know what you're hunting.

## How to play

- **WASD / arrow keys**, or **click** a neighbouring cell, to walk.
- 🗝️ **Brass key** opens the locked door that bars the solution path.
- 🧨 **Blast charge**: click a cracked orange wall beside you to blast a shortcut.
- 🫙 **Lantern oil** (F) widens your light for the rest of the floor.
- 🌀 **Shrines** teleport you across the floor.
- Wrong turns cost: spike traps take a heart and +8s, hollow wisps baiting
  dead ends steal +6s. Lose all hearts and the floor resets (+20s).
- Every floor is bigger, darker and more trapped than the last — the HUD
  warns you why. Clear floor 5 for the final time / moves / score screen.

## Run it

Static files, no build step, no network requests:

```sh
python3 -m http.server -d game 8000
# open http://localhost:8000
```

Add `?seed=123` for a different temple, or `?shot=cover|deep|finish` for the
demo poses used in the screenshots.

The make.fun entrypoint is `main.ts` (Node 22): it copies `game/` and
`screenshots/` to `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
`dossier.json` via `vendor/makefun-game.ts`.

## Layout

- `game/src/maze-generator.js` — recursive-backtracker carving + loop removal
- `game/src/floor-builder.js` — per-floor recipes, keys/doors/traps/portals
- `game/src/player-movement.js`, `tools-and-traps.js` — rules and consequences
- `game/src/fog-and-minimap.js` — lantern fog and the explored minimap
- `game/src/render-maze.js`, `render-hud.js` — canvas + HUD rendering
- `game/src/input-controls.js`, `sound-effects.js` — keyboard/mouse, generated WebAudio

MIT licensed.
