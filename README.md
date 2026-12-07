# The Last Lighthouse

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/oxizbinance-aox/aox-last-lighthouse/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/oxizbinance-aox/aox-last-lighthouse/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A point-and-click rescue adventure, built for the make.fun bounty
[Make the best point and click game](https://make.fun/c/best-point-and-click-game-20261206-2000).

## The story

Dusk is falling on a lonely cliff, the lighthouse lamp has gone dark, and a
ship is sailing straight for the rocks, trusting a light that is not there.
You are the keeper's apprentice, the only soul on the cliff, and the lamp is
yours to light. The keeper left three notes in his journal. Read them. Then
hurry — the ship will not wait.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open
http://localhost:8080). No install, no network, no account.

| Input | What it does |
|---|---|
| Click an object | Look at it, take it, open it, or walk through it |
| Click an inventory item, then click a thing in the scene | Use the item on that thing |
| H | Highlight every hotspot for 3 seconds |
| M | Mute / unmute the sound |
| Esc | Close a popup |
| Tab / Enter | Cycle hotspots and activate the focused one |

## The five puzzles

Everything gates the next step — you cannot light a dry lamp, and you cannot
light a still lens.

1. **The brass key** — something glints under the doormat by the lighthouse
   door. Lift the mat, take the key, unlock the door.
2. **The oil can** — the cupboard in the keeper's room holds a full can. Pour
   it into the lamp's reservoir before anything else.
3. **The crank handle** — it hangs by the stairs. Fit it into the clockwork
   socket in the lamp room and wind until the great lens turns.
4. **The flint striker** — from the keeper's desk. Strike it on the wick, but
   only once the lamp is full and the lens is turning.
5. **The lens cloth** — optional, before lighting. Wipe the salt off the great
   Fresnel lens and the beam reaches twice as far, for a brighter ending.

## The ship's clock

A meter at the top of the screen always shows the ship sailing toward the
rocks. You have about three minutes. Light the lamp in time and the beam
sweeps out, the ship turns away, and dawn breaks. Run out of time and the
ship strikes the rocks — then try again, faster. The win screen reports your
time to spare, your clicks, and whether the lens was spotless.

## The three scenes

- **Cliff Path** — dusk sky, stars coming out, a moon, layered waves, gulls,
  the tower with its glowing windows, the ship on the horizon, and the
  apprentice with a lantern.
- **Keeper's Room** — warm wood, a rug, a desk with a flickering lantern, the
  keeper's journal, his portrait, a cooling stove, and Marmalade the cat
  asleep beside it, breathing.
- **Lamp Room** — the great Fresnel lens in brass, the lamp and its wick, the
  crank socket, a window on the sea, and — once lit — a beam that sweeps the
  dark.

## Sound

Every sound is synthesized live with WebAudio: the wash of the sea, gull
cries, the door's creak, the key's jingle, oil pouring, the clockwork winding,
the flint's spark, the lamp's hum, a chime when the ship is saved, and a
foghorn when it is not. No audio files anywhere.

## Tech

- Static HTML + ES modules under `game/` — `index.html` and `src/*.js`, one
  file per job (state, scenes, rendering, sound, input, screenshots).
- All art is painted on canvas at runtime: gradients, shapes, and light. No
  images, no fonts, no requests.
- `main.ts` (Node 22) copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with the kit's vendored library.
- `shots.json` lists the four screenshots; `?shot=cliff|room|lamp|win` stages
  each one from the real game state for a reproducible render.

## Screenshots

1. `1-cliff.jpg` — the cliff path at dusk, ship on the horizon.
2. `2-room.jpg` — the keeper's room, journal open, key and oil in hand.
3. `3-lamp.jpg` — the lamp lit, the lens turning, the beam sweeping out.
4. `4-win.jpg` — dawn, the ship safe, the run's stats.

## License

MIT — see [LICENSE](LICENSE).
