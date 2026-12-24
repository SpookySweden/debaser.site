# SOFT LANDING: report

**In short:** a fall's long pictures were not the tiles. They were code running for the first time, at each height a new piece of it. It is practised now, out of sight, as you come to a world.
On the cloud machine one picture in twenty goes from 21-32 ms to 15-21 and the worst from 37-85 to 18-34; the picture is `main`'s in every cell, so there is **no switch**.

## What isn't right, first
- **The bar (16.7, one in twenty a little over) is met on sand, ocean and ice, not quite on green:** one in twenty is 21 there in a fall of 2 s. What is left there is not the ground: the stars, a sun's skin, storms' own practice, and the last line of this list.
- **Arriving at the first world of a page costs a little more than it did:** in the two seconds after its ground first shows, about ten more pictures over 16.7 (green 14 -> 21, ocean 12 -> 27 of 150, four runs each). Once a page, in orbit. Without a browser the worst one there is no longer than before; in Chrome it was (73 -> 92, three runs).
- **He who rolls the wheel before that is over** gets part of it. Rolled at once, as the ground first shows: one in twenty 41 -> 35 on green (one run). A second and more later: all of it.
- **Nothing was timed on Luke's laptop.** `Temp/soft-landing/laptop.cjs` is for that.
- **Once a second a picture is some 10 ms longer, everywhere inside a galaxy:** `rephase` in `cyclical/dive.ts` brings the whole web to now in one step (`advance` in `rails.ts`). It isn't the ground's, so it was left. It is the next thing to mend.
- Now and then one picture of about 50 ms as the galaxy's heart comes into view (`matterOf`, `setArms`). Seen, not looked into, not the ground's.
- Every picture makes some 5 MB of memory, before and now. Clearing it was 0.2 ms of an ordinary picture and 1.8 of a long one, so it was left too.

## What was changed (small, for the other two lanes to take in)
| file | what |
|---|---|
| `terrain/globe.ts` | `warmUp`, its constants and one line in `terrainDraw`: practised on every screen over 24,000 cells (it was only over 120,000), before the true picture, one small picture a frame, 52 of them; a set of samples of its own, and the last block's inks put back. In `newWorld`/`seenOf`: the clouds' map made with the world, in slices (it was 25 ms of the first picture). `v.manmade` read once |
| `terrain/tiles.ts` | `practiceTiles`: a ground nobody sees with every kind of land on every slope, no noise, no helper asked. One line in `finest` |
| `new-stars.ts`, `sun-now.ts` | two numbers begin as a fraction. TIME's ease went from a whole 1 to a fraction as the ground's camera took over, and the quick code of some thirty functions was thrown away in the middle of the fall |

**For `new-ground` and `lands-together`: a new kind of ground is practised by itself** (the practice ground goes by `BIOMES`), but whatever draws in a new way below some height must be reached by `WARM_HEIGHTS`. `check-terrain-soft-landing` says so if it isn't. New ground code will bring the long pictures back if nobody looks.

## What the brief supposed, and what was found
- *A tile's arrival shared over pictures:* taking one over is 0.0 ms, five lists changing hands. Nothing to share.
- *Fewer tiles:* 3 to 9 in a hundred that come in a fall are never drawn. Left.
- *A fall never waits for a tile, the coarser one stands, the finer comes in over some pictures:* so it is in `main` already. Left.
- *The last tile:* no later than before; both between 0.3 s before the camera stands and 0.25 s after.

## Before and now
384 x 216, `node Temp/soft-landing/laptop.cjs` on the cloud machine, old and new in turns, one run; ms a picture, the fall and a second below: middle / one in twenty / worst; how many over 16.7 and 33.

| fall | before | | now | | tiles asked, before / now |
|---|---|---|---|---|---|
| green 2 s | 13.4 / 32.2 / 85 | 45, 7 | 12.8 / 20.9 / 26 | 25, 0 | 406 / 405 |
| sand 2 s | 10.4 / 26.6 / 47 | 27, 3 | 10.3 / 15.7 / 21 | 6, 0 | 299 / 299 |
| ocean 2 s | 8.6 / 28.1 / 37 | 24, 2 | 8.9 / 14.8 / 23 | 5, 0 | 317 / 317 |
| ice 2 s | 10.4 / 27.2 / 53 | 32, 4 | 9.5 / 15.0 / 19 | 2, 0 | 350 / 352 |
| green 3 s | 10.6 / 22.6 / 39 | 24, 4 | 10.4 / 16.0 / 19 | 8, 0 | 516 / 516 |
| sand 3 s | 10.1 / 20.6 / 62 | 18, 4 | 10.3 / 15.1 / 18 | 2, 0 | 318 / 318 |
| ocean 3 s | 9.5 / 22.5 / 44 | 28, 4 | 9.4 / 14.6 / 26 | 3, 0 | 334 / 327 |
| ice 3 s | 10.8 / 28.2 / 52 | 28, 6 | 9.9 / 16.3 / 34 | 10, 1 | 351 / 352 |
| sand 2 s, 600 x 323 | 13.0 / 22.1 / 32 | 31, 0 | 12.0 / 19.0 / 33 | 19, 0 | 374 / 378 |

One run each: a difference of a millisecond or two is noise, and so is a single worst picture. At 600 x 323 the old practice already ran, so there is less to win.

**In a real Chrome** (`node Temp/soft-landing/browser.cjs 3`: the site on a mock server, OMEGA's own thread and helpers, the same sand world, 2 s, before and now three times each, in turns), the thread's own work a picture:
before 13.9 / 31.0 / 49, over 16.7: 49, over 33: 7. Now 12.5 / 20.0 / 37, over 16.7: 25, over 33: 1. In orbit before 11.0 / 34.9 / 73, now 11.6 / 37.1 / 92.

## Proof
- `Temp/check-terrain-soft-landing.cjs` (75 s, no clock in it): what of the ground's code runs for the first time in a fall is 650 to 680 characters on four worlds (59,000 on green before); six kinds of world, orbit, fall and rest, 1,500 pictures the same in every cell as the old ground's, and as many tiles; the state's quick code still good below; every kind of land practised on three slopes. `--plants`: five, each red.
  **It caught a fault of mine** that `same-sky` had not: one to three cells of cloud left wrong by the practice.
- `same-sky.cjs origin/main .`: all 27 scenes, 1,604 pictures the same, STARFIELDPLUS's among them.
- All 15 `check-terrain-*` there were, `check-who-lives-where`, `check-omega-flight`: green. `check-omega-laws`: 710 hold, 16 red and known, none new.
- `npm run verify` passes. The check, its plants, `laptop.cjs` and `check-terrain-kept` ran in a fresh clone too.
- **Then `main` came in** (second suns' new `sunair.ts`; no conflict). Run again on the merged code: the check and its plants, eight scenes of `same-sky` (407 pictures the same), nine of the `check-terrain-*`, `verify`. Not run again: the other `check-terrain-*`, the laws check, the fresh clone, the other scenes, the browser. The tables and the film are from before it.
- "Before" in the scripts is today's code with this lane's lines put back as they were (`WAS` in `Temp/soft-landing/lib.cjs`), so it stays true when the ground changes. If one of those lines is rewritten, the scripts stop and name it. The tables here were made with copies of the true old files.
- Tried and taken out again: practising while the world is still being made. No better in eight runs.

## The film
`film.mp4`, 19 s, BEFORE beside NOW: green and sand at their own pace, then green at half of it. The times are the cloud machine's; **a picture over a sixtieth of a second is made 1.9 times as long, on both sides alike,** which is what turns the old falls here into the ones measured on the laptop (one in twenty 55.7). So the film is a guess at the laptop, not a recording of it.
Looked at: BEFORE hangs as the sky comes in and as the ground stands up, and lands about a second after NOW. The land is the same on both sides.

## Where the long pictures come from (measured before any line of the engine was changed)
The whole of OMEGA without a browser, 384 x 216, both helper threads real, on the cloud machine: orbit over a world of HOME's, then the wheel rolled evenly down
to 0.012 radii, and a second below (`node Temp/soft-landing/trace.cjs green 2`). **Then up again, everything of that world forgotten, and the same fall a second time.**

| fall of 2 s | first: middle / one in twenty / worst | over 20 ms | second time: the same | over 20 ms |
|---|---|---|---|---|
| green | 12.7 / 28.8 / 66.6 | 20 | 9.3 / 13.1 / 54.5 | 3 |
| sand | 11.1 / 23.4 / 60.2 | 13 | 9.6 / 23.5 / 53.9 | 10 |
| ocean | 8.1 / 22.5 / 43.7 | 10 | 8.7 / 13.0 / 22.7 | 1 |
| ice | 9.6 / 22.7 / 52.6 | 16 | 7.6 / 9.5 / 12.3 | 0 |

What a picture over 20 ms spends beside any other, ms, the mean of the eight first falls (four worlds, 2 s and 3 s; 127 long ones of 1,680):

| part | 2 s: long | others | 3 s: long | others |
|---|---|---|---|---|
| the ground's great function itself (`drawOnce`) | **10.5** | 0.4 | **9.8** | 0.5 |
| the ground's cells | 5.5 | 2.0 | 5.5 | 2.0 |
| the rest of the picture (stars, clouds of gas, glow) | 4.5 | 3.6 | 4.3 | 3.3 |
| the ground's samples | 3.5 | 1.4 | 3.3 | 1.4 |
| memory cleared up | 1.8 | 0.2 | 1.5 | 0.2 |
| the step, and the weather's | 1.7 | 1.4 | 1.7 | 1.3 |
| sky | 1.0 | 0.3 | 1.0 | 0.3 |
| the ground's rays | 0.9 | 0.3 | 0.7 | 0.3 |
| clouds | 0.5 | 0.5 | 0.6 | 0.5 |
| tiles sent and sorted | 0.3 | 0.1 | 0.2 | 0.1 |
| **tiles taken over from the helpers** | **0.0** | 0.0 | 0.0 | 0.0 |
| tiles baked on the page | none | none | none | none |
| the ball becomes ground (its making) | 0.0 | 0.0 | 0.0 | 0.0 |

**So it is not the tiles.** A tile's arrival is five lists changing hands. The long pictures stand at the same heights on every world: 1.35 radii up (the ground's camera takes
over), 0.16, 0.098 (the sky begins), 0.044 (the close look), 0.029 (the ground stands up), 0.022 (clouds overhead). There the drawing runs code it has never run, which the
browser first reads and then makes fast. The same fall a second time, with every tile baked anew, has a tenth of them on green and none on ice. The engine has a cure for this, small pictures drawn out
of sight in orbit (`warmUp`), **but only for canvases of over 120,000 cells: 384 x 216 is 82,944, so Luke's laptop never got it.**
