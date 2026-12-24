# SECOND SUNS, fifth session: the sea at dusk, clean (2026-12-23)
Branch `claude/second-suns-5`, cut from 163c7a95, `main` merged as of 06eb49fa. The switches stand as in 163c7a95. The new sea shows only with the readable ground (`READ`) on; visitors have that off.

## What a person sees
- `two-sun-evening-3.mp4` (the same evening, 40 s, 12 MB) and `5-the-sea-at-29-s-old-beside-new.png` (old left, new right).
- **The black dashes are gone.** The sea carries the sky's own colours, even toward the horizon, with long soft waves near you. They move slowly along the wind and stand when time is paused.
- **Under each low sun lies a broken path of light,** in that sun's colour, until it sets.
- **The hard black line at 34 to 40 s and the upright edges are gone:** the water darkens evenly, in the sky's own kind of dither.
- **Woods lose their green as the light goes,** and stay darker than the sand. The land is dimmer by night.

## Read before showing it
1. **The film was made before the last merge.** SUNS LIVE AND DIE came on in `main` meanwhile, and this world's white sun has aged there: on the merged branch the same evening is a deeper orange. The film keeps the colours Luke knows.
2. **In the film the waves have their own clock.** The evening goes far faster than on the site, and the clouds with it; at that pace the waves would stand. So they go at the site's own pace, a second a second. Only the film tool parts the two; on the site clouds and waves share one clock.
3. At 22 to 27 s the woods are still rather green: there is still sunlight then.

## How (`terrain/seaglass.ts`, new)
The sky goes once a frame into a small table by height and direction. Each sample of the sea keeps the lowest and highest sky its waves can show, and a cell lies between the two by how its wave leans to the eye.
Far off a cell shows their mean. In `main`'s conflict (`draw-bodies.ts`) an ageing sun's colour is kept for every sun over the land.

## Claims (`Temp/check-terrain-dusk-sea.cjs`: 10, with 12 plants, each seen red)
| | new | old |
|---|---|---|
| Cells darker than the darkest sky they can mirror (one dither step allowed) | 0 of 77,120, by dusk and by night | not measured |
| Largest step between neighbours, dusk (of 255) | 17 (limit 24) | 52 |
| The same by night | 3.2 (limit 4.5) | 4.8 |
| Cells that change in a second | 22% (3 to 50) | 5% |
| From one picture to the next; paused | 0.6%; none | |
| Unevenness just under the horizon | 1.1% | 18.4% |
| Glints: under the two suns; anywhere else | 395 and 262; 0 | |
| Cells other than before by day, five scenes | 0 | |

Colour kept as the light fails: woods 100, 97, 59, 30%, sand 100, 94, 57, 24%. Night land's mean light is under the far water's: 25 against 60, later 19 against 22. **Near you, late at night, sand and water are about equally dark.**

## Proof
- On a fresh clone of the pushed, merged branch (e19e8ce0; after it only this report): `npm run verify`, and nine checks green: the six named in the brief, the new one, `check-omega-second-suns`, `check-starfield-terrain`. Omega's laws: none off its list.
- `check-terrain-night-light`: all 19 plants red again. Two were re-aimed, as the code they point at changed.
- **The packer:** a build with every switch on (`READ` too) starts, and two pages open with no error. `Temp/SECOND-SUNS/packed.cjs` (new; any lane can use it for the ground) draws with the packed code itself: ten scenes, the same as the source to the bit.
- **Looked at:** 22, 26, 29, 33 and 36 s at full size, and six pictures of one second. The first waves looked like blotches on the left; mended.

## Speed (600x323, open sea, two suns; this machine is far slower than the laptop, so read the ratios)
| ms a picture | old | new |
|---|---|---|
| Dusk, moving / at rest | 75 / 89 | 64 / 54 |
| Day, moving / at rest | 31 / 33 | 25 / 20 |

Runs swing by a quarter or so. **Dusk still costs about two and a half times what day does.** Please time it on the laptop against 16.7 ms: `node Temp/SECOND-SUNS/sea-time.cjs`, or EN DANKOR's second world at sunset with `READ` on.

## Not proved
- Speed on the laptop. A phone. The sunset in a real browser: the built site was only started, not flown to a world.
- The whole of `checks:changed` was not run, only the checks above.
- The dither lies on the screen, as the sky's does, so it slides over the water as the view turns.
