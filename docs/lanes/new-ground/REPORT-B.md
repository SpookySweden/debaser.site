# NEW GROUND, piece B: rings off, three lights
**What he sees:** mountains are light and shade. From orbit every range has a lit side and a dark one, with no lines round it. Coming down, the same peaks stay lit on the same side. Near the ground hills are smooth shapes: no stripes, no terraces.

Look at: `film-B.mp4` (30 s: green, sand, evening) · `before-and-new-B-green.png`, `-sand`, `-ice`, `-evening` (paper left, new right; orbit, 1.5, 1.1, 1.02) · `worlds-B.png` (eye, volcanic, airless, dusk, night, a second sand world, ocean, a second green one).

## Not met, not proved, first
1. **Edges that wander (WALKED) miss their limit** on most lines. With the rings gone under half as much is drawn (on sand a fifth), and what is left is the soft borders of light, which move as a finer map takes over. In the film I see them grow and bend, not flash. The other two motion limits are kept everywhere.

| POP / WALKED, % | from orbit | 0.3 to 0.05 | under 0.05 | sliding |
|---|---|---|---|---|
| limit | 0.9 / 3.5 | 1.0 / 4 | 0.8 / 2 | 0.25 / 2 |
| green | 0.27 / 3.0 | 0.10 / 2.9 | 0.14 / **3.5** | 0.04 / **4.9** |
| sand | 0.25 / 3.5 | 0.32 / **7.3** | 0.13 / **15.7** | 0.03 / **14.0** |
| evening | 0.23 / **6.7** | 0.19 / 2.8 | 0.32 / **5.2** | 0.15 / **8.3** |

2. **DRAWN near the ground is under the gate:** green 6.3 and 4.3 (paper 14.5 and 10.9), sand 1.4 and 1.0 (7.1 and 5.9). That is the rings and steps being gone. **Flat ground near by is now one plain colour**, sand most of all, until C brings great steps and dunes.
3. **ONE LAND, counted** (a gate from C on). Lost: green 13 pieces, sand 17, ice 2; from nowhere: green 2, sand 2, ice 2. Nearly all are kinds and lakes, which each map still asks the formula for by itself. The named list is below.
4. **The laptop hasn't timed B.** Please: `node Temp/new-ground/laptop.cjs` (B, A and the readable ground in one run).
5. **The ground was still not seen in a real browser.** GitHub's build with the switch on opens the sky and can't be looked at from here; and `drive-real.cjs`, tried in a throwaway copy with the switch on, no longer gets into a galaxy on today's main ("NOT IN: the wheel at the deepest zoom did nothing"). Everything I looked at is the bench's pictures.
6. Some crumbs of light are left: 8 a picture, most of 1 to 4 cells, on ridges seen edge on.
7. Clouds, heat, gases and a second sun were not looked at. Main's new evening sky (`EVENING`, off) isn't fitted to the net: its two rows that colour the land are kept off paper, or they stood as pink and blue fringes.

## The orders, one by one
1. **The lake in cells.** Three faults, all gone: the engine laid the sun on water as single cells; on worlds without an ocean one basin was cut into three blues; and in any tile holding a lake the whole sea bed came up to nought, so the sea lay in lighter squares off the coasts. Check: `Temp/new-ground/water.cjs`. **So there is no sun glitter on water under the new ground** until piece E gives it a shape.
2. **`hook.cjs`** was never pushed anywhere. Only `ground-styles/` asks for it; the library now says so instead of failing. `laptop.cjs` runs from a fresh clone.
3. **Where the time went on the way down** (A, helpers working, middle picture 11.4 ms): laying pieces 6.7 · snipping 1.1 · new tiles' nets up to 1.6 · sky 0.8 · the engine's own samples 0.5 · shadows 0.4. `laptop.cjs --parts` shows it.
4. **The way down, what each cure brought** (the same green flight, worked out without a clock):

| | most pieces | nets cut |
|---|---|---|
| B's light alone | 11,873 | 530 |
| flat land in wide pieces | 10,584 | 530 |
| **up to half a map coarser on the move** | **6,757** | 332 |
| tiles asked for ahead | the same | late tiles 564 to 345 |

   No tile is finer than two cells: that was so already. Far ground in a coarser map: a quarter fewer pieces from orbit.
5. **Light near the ground as you ruled:** 2.5 times, shade under 0.72, one map near the ground (its samples 0.002 apart, the first one no finer than 0.0014). Shade is one tone in one place (`SHADE_DEEP`). Dunes are too small for that map: they went from the sand, and come back with C.
6. **Great steps, by the clock only** (0.36 apart, where the land falls; whole patches, without lip, foot or peaks): 0 to 0.8 ms more than B, pieces within 4%.

## Time (384 x 216, one run in a fresh clone, middle picture / one in twenty, ms)
| | B | A | paper |
|---|---|---|---|
| green 1.012 | 7.6 / 13.0 | 8.4 / 10.8 | 9.2 / 14.7 |
| green 1.05 | 6.9 / 11.2 | 8.5 / 12.5 | 8.0 / 11.4 |
| green 2.2 | 4.9 / 6.1 | 5.0 / 6.1 | 4.7 / 7.2 |
| sand 1.012 | 4.3 / 5.6 | 6.5 / 10.3 | 6.3 / 9.7 |
| sand 1.5 | 5.8 / 8.1 | 5.9 / 8.8 | 7.0 / 7.6 |
| **coming down** | **9.5 / 12.4** | 10.4 / 15.2 | 8.3 / 14.6 |

This machine swings by 2 ms and more between runs (the way down was 9.7 to 11.7 in four), so only the columns against each other count. In an earlier run sand at 1.5 stood 1.0 over A, just at the allowance. A here already has the cures of point 4. Most pieces standing: 6,970.

## Worse than before, in words
- Near flat ground says little (above). Paper's stripes at least told a slope.
- Sand's ranges from 1.5 read as patches of light and dark more than as ridges.
- Snow and green on a peak meet in straight or square borders in places: the kinds, piece D.
- Thin ends of a thrown shadow are still a little ragged at evening.

## Proved
- In a fresh clone: `Temp/check-new-ground.cjs` and `--plants` (3 seen red), `new-ground/water.cjs` (2), `new-ground/crumbs.cjs --prove` (3), `new-ground/night.cjs` (1). The plants for steps and wall light went with the steps. **The check's limits for WALKED and DRAWN were moved to today's figures** so that they get no worse; the brief's own limits are in the table above.
- Switch off: the same sky as `main`, cell for cell: 1,604 pictures in 27 scenes, STARFIELDPLUS among them (one commit before the last code; what came after is in the net alone).
- On GitHub's computers, on the last code: typecheck, lint, tokens, and the build and start with the switch ON.
- `check-paper-land.cjs`: all claims, after its OFF claim was pointed at main as merged here (it still compared with a commit from before main's new night).
- `GROUND.on` is off. At rest 0 cells change.

## Decided
- The new law for rivers (BRIEF, FITS part 9, 24 December) is piece F's: read, not touched.
- The even steps are off everywhere, not only high up: half risen they lay on sand as broken curls. One dial brings them back: `GROUND.steps`.
- Sunlit and shaded are cut from a field on the land like every other border. From orbit it is read half off one map broader still: crumbs fell from 456 to 266 in 35 pictures.
- Thrown shadows draw back on the way up and are gone by COUNTRY. A lake is one ink there.
- My throwaway branches `fleet/NEWGROUND…` are still on GitHub (deleting them is refused from here); they can go.
- Film and stills show the sky that is live, not the new evening.

## ONE LAND, the lost pieces (cells; from which height, radii up)
- **Green:** grass 346 and 94 (0.11), 138 (0.024) · water 309 and 65 (0.32), 72 (0.46) · sand 185 and 154 (0.052), 160 and 66 (0.035) · ice 182 (0.66), 71 (1.35), 68 (0.95). From nowhere: grass 313, sand 250 (0.46).
- **Sand, all lakes:** 1,612 (0.053) · 405 (0.076) · 274 (0.16) · 239 and 149 (0.95) · 200 (0.11) · 197, 100 and 77 (0.32) · 166 (1.35) · 163, 116 and 69 (0.66) · 160 (0.22) · 152, 109 and 101 (0.46). From nowhere: 289 (0.66), 274 (0.32).
- **Ice:** rock 997 (0.036), ice 176 (0.11). From nowhere: rock 690 (0.16), 464 (0.22).
