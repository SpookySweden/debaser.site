# THE HOLE IS FAR: report

Switch: `HOLE_FAR.on` in `app/lib/backdrops/starfieldplus/hole-far.ts`, **off**. How long the way in is: `HOLE_FAR.way` beside it, one number (1, 0.5, 0.25).
Merged in: `main` of 11:38Z (HOT DISC is in it) and NO HITCH (ready). After that join: the nine claims, the 1,604 pictures and `verify` run again, all green.
Films, 25 s: `film-brown.mp4`, `film-black.mp4` (TODAY, ALL OF IT, HALF, A QUARTER side by side). Four stills, BEFORE beside NEW: `still-1` to `still-4`.

## For Luke to choose: how long the way is
| | rolls, nearest sun to the hole | rolls on which nothing new comes |
|---|---|---|
| all of it | 87 | 19: rolls 40, 44 to 47, 49, 50, 52, 54 to 64 |
| half | 43 | none |
| a quarter | 22 | none |

"New" is counted by true place: at least three stars passed, or the hole itself in sight. In a giant galaxy with a heavier hole all of it is 63 rolls, 3 of them empty. The hole's first light comes about 22 rolls before the end. **I'd take HALF now**, and all of it once the gas ring and the whirling suns fill rolls 40 to 64.

## What isn't right
1. **On the brown page the wide glow round the heart is faint.** The bright point and its crowd read well; the glow is the old suns' own orange, on orange. The sketch in `to-scale` is stronger.
2. **The crowd is thicker toward the hole than a true one.** One star in twelve is left behind at each roll; truly about one in four would be, and none would be left after some ten rolls.
3. **Some single views show more grains than today,** looking in from the nearest sun most (2,625 against 2,163) and out from it (983 against 351). Over all sixteen views asked it is fewer (45,585 against 46,445), and so is the fullest picture (9,010 against 9,725). Today's count has the hole's own circling stars in it.
4. **With HALF or A QUARTER the corner's figure falls faster than 1.25 a roll,** so that it still starts at 5,520 LY and ends true.
5. **To take the wheel to the heart one has to point within 8 cells of it,** with the whole system in view, and the view turns slowly by itself beside a sun: a slow hand misses and goes to the sun. From a world one rolls out to its sun first.
6. **A sun's halo laid over a hole's true black still has hard steps.** Where the coordinator saw it that was the oversized hole's shadow; there it is gone and the halos are soft. The halo's own drawing isn't changed.
7. **The films are at 10 pictures a second,** and small (800 cells' width of dots), to stay under 25 MB at `-crf 16`. TODAY doesn't get back out in its 25 s: its wheel at the hole goes half a notch.
8. In RUSH the hole is as it was.

## Decided without asking
- **Straight in from the web one still lands on a sun, as today.** The pointer is then always on a galaxy's middle, so by the brief's letter every way in would have led to the hole. Only from inside does pointing at the heart go there.
- **The great jets are seen from outside the galaxy and beside the hole, not from a sun:** a spike there points at something too small to see.
- The thin lane of dust before the heart, and the crowd's glow in a night sky, are from the feedback of 07:50. The rest of the galaxy is as it was dealt, grain for grain; only the heart's own crowd is moved, and none of it that is seen from outside.

## What holds
`node Temp/check-omega-hole-far.cjs` (nine claims, under a minute) and `--plants` (22 faults, each seen red), both again in a fresh clone:
no dark cell, disc, ring or bend from 20 suns; 1.25 a roll with the heart under the pointer to a hundredth of a cell; out again every cell given back; the hole with all that is round it, on arrival, today's cell for cell (8 views); the galaxy from outside keeps a bright middle, no dark cell; **no way in goes black** (feedback of 10:04: cycle 472, the click at 750, 450, is 100% black at today's size, 0% now).

**Switched off:** 27 scenes, 1,604 pictures, STARFIELDPLUS's among them, cell for cell what `main` with HOT DISC and NO HITCH draws (`Temp/hole-far/same.cjs`). `npm run verify` passes.

**Time,** ms, middle / one in twenty (`node Temp/hole-far/laptop.cjs`, for the laptop; here, on the merged code):
| | today | new |
|---|---|---|
| the nearest sun, looking in | 8.3 / 9.6 | 7.3 / 8.7 |
| half the way in | 11.6 / 16.6 | 4.7 / 6.6 |
| at the heart | 12.9 / 18.7 | 11.7 / 16.6 |
| the galaxy, half out | 6.2 / 8.1 | 4.9 / 6.0 |

## The site's own checks
All 192 of the sky's were run once with the switch off, and the 29 this touches again on the merged code. `check-omega-laws` in real browsers: 726 cells, nothing red that wasn't known. Not green:
- `check-omega-rolls` (one frame, seed 3): **the same without this lane.** It was green before NO HITCH, HOT DISC and today's `main` were joined: for the coordinator.
- `check-starfieldplus-descent`, `check-starfieldplus-grand`: red on `main` here too. `check-cyclical-uv1a`, `check-omega-brief`: need old commits this machine's clone hasn't got.
- `check-cyclical-dive`, `check-cyclical`, `check-omega-foresee`, `check-starfieldplus-dots` were red on time beside other work, green alone.

**Before the switch goes on**, these say today's hole in so many words and need new ones: `check-omega-nightsky`, `check-omega-near-sky`, `check-cyclical-readout` (FROM THE HEART), `check-starfieldplus-grand` (its size), `check-starfieldplus-body` (nothing inside the heart's dark), and `check-omega-inside-storm` by a hair (0.109% of twinkling cells against 0.1% allowed; 0.091% today).
Two checks' probes and six planted faults of others named lines that changed; they name the new ones, and the five of these that could be run are seen red.
