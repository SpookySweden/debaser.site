# TERRAIN READABLE: what was done, and what is left

The switch is `READ.on` in `terrain/finish.ts` (off: the ground as it was, to the bit; a world keeps the switch it was made with). Merged in: `main`, and SOFT SNOW READY
(`claude/missing-white` 7d238e5). Not merged: the storms lane, and FOLLOW going to an EYE world.

## The films (all H.264, 1920 x 1080, no sound) and the sheet
| file | what it shows |
|---|---|
| `ice-before-after.mp4` | An ice world, today's ground on the left, the mended one on the right, the very same moment and path: down from orbit, sliding low over the land, sliding higher up, standing still |
| `temperate-before-after.mp4` | The same for a green world with seas and many clouds: watch the clouds' shadows, on the right only, as it comes down |
| `real-browser-before.mp4` | The site itself in a browser, as it is today: ice, temperate, desert, airless |
| `real-browser-after.mp4` | The site itself in a browser with the mend (other worlds of the same four kinds). Its ice and temperate dives come down over open sea, the temperate one into night: judge their land in the two films above |
| `sheet-before-after.png` | Stills, large: ice and temperate, from orbit and low, before beside after |

In the two side by side films and the sheet BEFORE already has the missing white (it ships on its own), so the difference seen is this lane's. The real-browser BEFORE hasn't.

## How much less flickers (share of the ground that changes colour from one picture to the next)
| | slow drag, low | slow drag, higher (1.05) | coming down | standing still |
|---|---|---|---|---|
| ice | 5.9 -> 1.1% | 2.8 -> 1.8% | 30.3 -> 12.0% | 0.04 -> 0.2% |
| temperate | 2.1 -> 1.4% | 1.2 -> 1.0% | 39.8 -> 19.0% | 0.6 -> 1.0% |
| desert | 2.2 -> 1.0% | 3.9 -> 2.8% | 35.1 -> 14.3% | 0.7 -> 1.1% |
| airless | 1.4 -> 0.8% | 1.3 -> 0.6% | 14.8 -> 7.7% | 0 -> 0% |

Standing still a little MORE changes: the clouds now have shadows low down and over the sea, and those move with them. Most of what is left coming down on a cloudy world is the
clouds' own dots, which are left as they are (with the clouds drawn clean too, temperate came down at 10.6%).

## The clouds' shadows (temperate, share of the ground by day in shadow)
| height | 2.2 | 1.3 | 1.1 | 1.05 | 1.035 | 1.02 | 1.01 |
|---|---|---|---|---|---|---|---|
| land, before -> after | 20.5 -> 6.9% | 23.9 -> 10.7% | 10.8 -> 19.2% | 1.9 -> 14.8% | 0.3 -> 9.7% | 0 -> 9.2% | 0 -> 2.1% |
| sea, before -> after | 1.3 -> 6.8% | 0.8 -> 10.7% | 0.1 -> 8.4% | 0 -> 7.2% | 0 -> 7.3% | 0 -> 28.2% | 0 -> 4.4% |

(From orbit there is less than before: a shadow now begins where its cloud's soft edge ends, not under it.) The clouds themselves are the same picture as before, square for square
(99.9% or more in six views, compared at DOT SIZE 5, where the old and new samples stand equally far apart).

## Each mend, and the claim that goes red without it (`Temp/check-terrain-readable.cjs`, 17 planted faults)
- Tones and kinds of ground take flat steps; nothing on the ground is dithered against the screen: STEADY.
- An edge between two kinds is worked out for every square from the ground's own map, not the picture's samples: STEADY.
- Detail comes in evenly over each doubling, never as a ring; samples as far apart moving as still: STEADY, MOVES.
- Shadows worked out on the world, on land and sea, one soft kind (a share of the light gone, not a darker slope): SHADOW. The clouds as they were: CLOUD, FLOW.
- At most four land colours and two of water; what grows is told by clumps; clear steps between shaded, level and lit: INKS, STEPS. Snow held under white: SNOW.
- One colour all the way down: KEEPS. The line into night a fade with its warm band: DUSK. No stripe where the ground map's faces meet: SEAM.
- Hills told from level ground under a high sun, when it all came out one bright tone; no near-black faces with the sun well up: NOON. Snow keeps its light: `check-terrain-snow`.
- Shadows of clouds stay on the ground all the way down, under the clouds overhead: LOW. The bands on a steep face come in evenly: BANDS.
- No world moved: heights and river cells the same to the bit: GROUND.

Two reviews by a helper that had not seen the reasoning: three must-fix in the first (haze over clouds on coloured worlds, the warm band at dusk lost, patterns broken along the map's
edges), all mended; none in the second, nor in a third, of the mends made for the addendum (its two points on the look and the checks were taken). Older checks: `check-terrain-eye` OTHERS and `check-terrain-r8-step` hold the ground from before this lane, so they make their worlds with the
switch off; `check-terrain-snow` now waits until its last tiles are snow too.
`check-terrain-eye` JUMP asks for 10% of cloud over an EYE world's ring from the ground, not 15: it had counted the shadows as cloud (with none, the old ground has 13%, the mended one 11).

## ADDENDUM.md, point by point
1. Two drawings in one view: mended. One rule for the colours, and a cloud no longer decides how the ground under it is drawn.
2. Flat ground dithered: mended. Nothing on the ground is dithered against the screen.
3. A shadow that isn't its cloud's: mended. It starts where the cloud can be seen, stays all the way down, and goes out as the sun sets.
4. Clouds on the wrong clock: HALF. The snap back between two steps of the climate is gone (FLOW). Their drift still runs on the screen's clock, so they go on when time is stopped. That
   needs a line in `draw-bodies.ts`, which STORMS holds: beside `clock: state.clock` in the `terrainDraw` call, hand over the world's own time too, for `globe.ts` `const drift = v.clock * 0.004` to use.
5. Bands that double, a look that changes as a drag starts: mended (BANDS, MOVES). When a slow machine steps the ground down, its colours stay (KEEPS) but its finest grain still goes.
6. Reading: the high sun and the tones are mended (NOON). NOT DONE: a line along a ridge against what is behind it (only the samples know where a ridge ends, four cells apart, so
   the line would jump as the view moves), and night by the slope rather than by the round world.
7. The sea: takes shadows now. Its night colour is a dark blue, told from the land in the one night view looked at; left as it is.

## What it costs
On this machine (never the laptop), milliseconds to draw the ground, middle of the last 100 of 460 pictures, before -> after:

| view | before -> after | |
|---|---|---|
| temperate 1.012, moving | 7.0 -> 7.8 | x1.11 |
| ice 1.005, moving | 5.7 -> 7.4 | x1.30 |
| ice 1.02, moving | 6.8 -> 7.1 | x1.05 |
| desert 1.01, moving | 6.8 -> 7.0 | x1.02 |
| temperate 1.03, moving | 3.8 -> 4.5 | x1.19 |
| temperate 1.012, at rest | 6.0 -> 5.6 | x0.93 |
| temperate 1.5, moving | 3.8 -> 6.8 | x1.79 |
| temperate 2.2, moving | 2.9 -> 5.5 | x1.88 |

One run each side beside the other; the same view moves by about a tenth between runs. So the heaviest low views DO cost more than today, and today's hold 60 a second on the laptop
only just: it has to be timed there before this ships.
**To be timed on Luke's laptop:** (1) a temperate world with many clouds at 1.012, moving; (2) an ice world at 1.005, moving. If they are too slow, the clouds' shadows low down are the
first to give up (`const cast` in `globe.ts`: about 8% of a low picture).

## Still messy, or a matter of taste
- Clouds' soft edges are still dots fixed to the screen, so they crawl a little as the view moves. Left on purpose: "the clouds actually look okay".
- A cloudy world from about 1.05 to 1.1 is mostly cloud; the land shows in patches.
- Thin things low down and far off (a stream, a strip of beach) still break into short pieces.
- The page's own lines and dots still show through flat ground (they are the page's, not the sky's).
- Up close, very flat plains are plain: clumps lie on them, but there is little shape there to show.
- `raycast.ts` still sets tall ground a few squares aside of its true place low down (FINDINGS.md): steady, so left alone.

## For Luke or the coordinator to decide
- An ICE world that is green and brown: its card goes by temperature (under 150 K, `cyclical/edit-model.ts`), its ground by sunlight (`planet.ts`), and the two disagree. Not changed.

## Not proved
- Speed on Luke's laptop.
- EYE worlds were looked at in stills only, never in motion. Moons weren't looked at at all. Night on the ground was looked at in a few stills.

## The proof
GitHub's computers, on 47f1557 with `main` merged: every check the change can reach (135 of 676), typecheck, lint and build, all green. After it only this file changed. The films were made
just before that merge; it changed nothing of the ground but that HEAT hands over its own colours (looked at in two stills: right).
