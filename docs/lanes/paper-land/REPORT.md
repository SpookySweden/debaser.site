# PAPER LAND: the report

The land as stacked sheets of cut paper, in the real engine, behind one switch that is off. Nothing is on `main`.

**Two of the brief's limits are not met: the 2 ms speed budget, and flicker on the way down over ice and desert.**
The numbers are below.

## What to look at

- `film-3.mp4`: the latest. `film-2.mp4` and `first-film.mp4` show how it got there.
- `still-1-orbit.png`, `still-2-green-land.png`, `still-3-sand.png`, `still-4-evening.png`.

## What you will see

- **Sheets that split as you come closer.** One sheet becomes two, and the new edge slides out from the old one.
- **Height.** The land stands 1.6 times taller than the readable ground, and every sheet has a wall you can see.
- **Long shadows**, reaching further as the sun sinks. Once the sun has set there are none.
- **Heavier lines** at every fifth edge, and the heaviest at the coast.
- **Water cut through the land**, with sheets below it that darken with depth.
- **Smooth cuts.** Lines are made at least two cells wide; thinner ones caused many of the marks in the first film.

## Speed: over budget

The brief allows 2 ms a picture more than the readable ground. Middle picture, in ms, timed in turns on this lane's machine:

| View | DOT SIZE 4, readable to paper | DOT SIZE 5, readable to paper |
|---|---|---|
| Green world, near the ground | 8.1 to 10.9 (+2.8) | 7.2 to 8.6 (+1.4, met) |
| Ice, near the ground | 7.5 to 11.4 (+3.9) | 7.2 to 9.6 (+2.4) |
| Green world, middle height | 6.8 to 10.8 (+4.0) | 6.9 to 9.1 (+2.2) |
| Green world, orbit | 5.6 to 9.0 (+3.4) | 5.0 to 6.4 (+1.4, met) |
| Desert, middle height | 6.5 to 11.8 (+5.3) | 6.5 to 9.9 (+3.4) |

Two of ten are within it. It has not been timed on Luke's laptop, which is what decides.

## Flicker

Share of the picture that flickers on the way down, average and worst picture:

| World | Readable | Paper |
|---|---|---|
| Green | 6.0% / 20.5% | 5.5% / 15.1% (better) |
| Ice | 6.6% / 17.6% | 7.2% / 27.3% (worse) |
| Desert | 5.3% / 26.2% | 7.6% / 24.2% (worse on average) |

Dragged sideways, paper was calmer in three of four views and a little worse on ice (4.9% against 4.0%). That was
measured before the last change to how closely the ground is sampled.

## What was proved

On commit 040d5fd6; only this report came after it.

- **Switch off, nothing changes:** 0 cells differ in 5 views, and the sky is the same cell for cell in all 1,604 pictures
  of the wider sky comparison with `main`.
- **`npm run verify`** passes.
- **`npm run checks:changed`: 143 of 146 pass.** Two of the reds fail the same way on `main` (`check-floating-player`,
  `check-starfieldplus-descent`). The third, `check-starfieldplus-grand`, holds a frame to 17 ms: it passes alone and
  fails on a busy machine, on `main` as well.
- **All ten `check-terrain-*`** pass.
- **`Temp/check-paper-land.cjs`:** all 12 claims hold, and all 12 planted faults turned it red. Its limits for the way
  down (8.5% on average, 30% at worst) are this lane's own, and looser than the brief's, which ice and desert miss.
- **Thin lines:** up to 10.8% of the cells in an edge are still one cell wide.

A helper who had not seen the reasoning reviewed the code: one must-fix and four smaller points, all mended. One nit
is left: nothing limits how many tiles' smooth ground is worked out in one picture. The mends were not reviewed again.

## Where another map plugs in

`COVER.at(world, tile, kinds)` in `app/lib/backdrops/starfieldplus/terrain/paper-sheet.ts`, also handed on from
`paper.ts`. A map of what covers the ground, and how much, goes in there and gives a sheet its tone and an edge. No
mounds or clumps were built.

## Left out, or still wrong

- **Strata** are not built: Luke isn't sure of them. A sheet knows its number, and its tone is chosen in one place
  (`inkOf` and `tintOf`), so they can be added.
- **Moonlight and second suns.** Sheets take their shadows from the first sun only. `claude/second-suns-4` is not joined.
- **Marks left in the film:** a small bright patch on the second peak at noon, and a few on sharp crests and in the sand
  crater. Sand from orbit is busier than the green world.
- **Strokes down sheer sides** and things lying on the sheets are not built.
- **Not looked at in pictures:** HEAT, GASES and WEIGHT.
- **Not run in a real browser.** The films come from the engine on a bench, without clouds; clouds were looked at in stills.

## To turn it on

`PAPER.on` in `terrain/paper.ts` and `READ.on` for the readable ground, both before the world is made.
