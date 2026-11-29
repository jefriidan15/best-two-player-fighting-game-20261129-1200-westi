# EMBER FISTS 🔥

[![make.fun](https://img.shields.io/badge/make.fun-bounty-ff6a1f)](https://make.fun)
[![make.fun](https://img.shields.io/badge/make.fun-two--player-ff6a1f)](https://make.fun)
[![make.fun](https://img.shields.io/badge/make.fun-ember--fists-ff6a1f)](https://make.fun)

A two-player fighting game in a lava arena, built for the make.fun bounty
**"Make the best two-player fighting game"**. Two original martial-arts
fighters — **Ember**, the flame fighter, and **Ash**, the cinder fighter —
duel on one screen: health bars, a 60-second round timer, round wins, best
of 3, block, dash, jump, and a special meter that fills on hits and fires a
fireball when full.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no assets to download — plain static
files under `game/`, with WebAudio synth sound effects.

| | Player 1 — Ember | Player 2 — Ash |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Punch (fast, short) | F | K |
| Kick (slower, longer) | G | L |
| Special fireball (50 meter) | H | ; |
| Dash | V | . |

**Enter** starts, **R** restarts a match, **M** mutes.

## Design

- **Moves with distinct reach and recovery:** punch is quick and short,
  kick is slower with longer reach, the fireball crosses the arena but costs
  half a meter and has a long recovery.
- **Reading your opponent:** block beats punches and kicks (chip damage
  only), but a blocked fireball still pushes you back; dash closes distance
  or escapes the corner.
- **Feel:** hitstop freezes the action on every clean hit, hit sparks and
  floating damage numbers mark the contact, the screen shakes, and a K.O.
  slows the round down for the banner.
- **Deterministic engine:** fixed 1/60 s timestep and a seeded RNG, so the
  scripted screenshot scenes (`?shot=faceoff|brawl|special|ko`) render the
  same frame on every run.

## Files

- `game/index.html` — the page; `game/src/main.js` — loop and screens
- `game/src/config.js` — arena, timing and balance constants
- `game/src/fighter.js` — fighter bodies, movement and moves
- `game/src/combat.js` — match state, hits, projectiles, rounds
- `game/src/render.js` — canvas drawing: arena, fighters, HUD, banners
- `game/src/input.js` — two-player keyboard input + scripted scenes
- `game/src/audio.js` — WebAudio synth sound effects
- `game/src/rng.js` — seeded random numbers
- `game/src/shots.js` — deterministic screenshot scenes
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json`
- `screenshots/` — 4 renders of the game's own code

## License

MIT — see [LICENSE](LICENSE). SPDX-License-Identifier: MIT
