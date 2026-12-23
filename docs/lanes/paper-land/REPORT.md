# PAPER LAND: the report

The land as stacked sheets of cut paper, in the real engine, behind one switch that is off. Nothing is on `main`.

**The speed budget is not met.** The brief allows 2 ms a picture more than the readable ground; paper costs 3 to 8 ms
more in every view timed here. It should be timed on Luke's laptop before it goes any further.

## What to look at

- **`film-4.mp4`**: the one to watch, 25 seconds: the green world, the sand, the green world at evening.
- `still-1-orbit.png`, `still-2-green-land.png`, `still-3-sand.png`, `still-4-evening.png`: the same code.
- `first-film.mp4`, `film-2.mp4`, `film-3.mp4`: how it got there.

## What you will see

- **Walls that stand.** Near the ground the land really goes up in steps. A wall hides what is behind it, has a lit or a
  dark face, and cuts the skyline. The mountains are built of steps. The dark outline round the water is gone down there.
- **Strata C.** Where the land is really cut, steeper than 9 on the bench's scale, each wall has the colour of its own
  bed of rock, sand or iron. A wall over twelve cells tall is in two tones: the lower half is a darker shade of the same
  bed, not a second bed's colour. Gentle land stays plain.
- **Long shadows** from the sun that is there. Once it has set nothing casts, and no wall looks sunlit.
- **From higher up**, the calm map of the earlier films, its sheets splitting in two as you come closer.

## Speed: over budget everywhere

Middle picture in ms, timed in turns on this lane's machine, which is a shared one: the readable ground's own times moved
by up to 2.6 ms from one run to the next.

| View (radii from the middle) | DOT SIZE 4, readable to paper | DOT SIZE 5, readable to paper |
|---|---|---|
| Green 1.012 | 7.8 to 13.7 (+5.9) | 6.9 to 10.5 (+3.6) |
| Ice 1.005 | 8.0 to 13.0 (+5.0) | 7.8 to 10.9 (+3.1) |
| Green 1.03 | 6.1 to 12.0 (+5.9) | 5.1 to 9.7 (+4.6) |
| Sand 1.01 | 7.6 to 13.2 (+5.6) | 6.9 to 9.9 (+3.0) |
| Green 1.3 | 5.7 to 10.9 (+5.2) | 5.6 to 9.0 (+3.4) |
| Green 1.5 | 8.0 to 15.1 (+7.1) | 6.5 to 10.4 (+3.9) |
| Green 2.2 | 7.4 to 13.0 (+5.6) | 5.9 to 9.8 (+3.9) |
| Ice 1.5 | 8.3 to 16.2 (+7.9) | 8.9 to 14.6 (+5.7) |
| Sand 1.5 | 6.8 to 13.5 (+6.7) | 8.4 to 12.9 (+4.5) |

The walls themselves are not most of it: the views from 1.3 up have none, and cost as much.

## Flicker: better than the readable ground, but for sand on average

Share of the ground that changes from one picture to the next, coming down in 4 seconds, average and worst picture:

| World | Readable | Paper |
|---|---|---|
| Green | 6.0% / 20.5% | 5.3% / 14.6% |
| Ice | 6.6% / 17.6% | 6.5% / 15.8% |
| Sand | 5.3% / 26.2% | 5.7% / 19.9% |

The brief asked for "at most what the readable one has": sand misses that by 0.4 on average. The jump at 0.03 radii that
NEW WORLDS handed on was mended here another way: paper starts to stand up from 0.1 radii, not 0.03. The readable
ground still has it.

## What was proved

On commit eb94848f; only this report came after it.

- **Switch off, nothing changes:** 0 cells differ in 5 still views, and the sky is the same cell for cell in all 1,604
  pictures of the wider comparison with `main`.
- **`npm run verify`** passes.
- **`npm run checks:changed`: 143 of 146 pass.** `check-floating-player` and `check-starfieldplus-descent` fail the same
  way on `main`. `check-starfieldplus` holds a rush to 8 ms a frame: run alone, it passed once and failed once here, and
  did the same on `main`.
- **All ten `check-terrain-*`** pass.
- **`Temp/check-paper-land.cjs`:** all 15 claims hold, and all 15 planted faults turned it red. It does not measure each
  wall's height against the land, or which bed a wall shows.

A helper who had not seen the reasoning reviewed the walls: one must-fix, nine smaller points, five nits. The must-fix (stray cells
under solid cloud) and most of the rest are mended; what is not is in the list below. The mends were not reviewed again.

## Where another map plugs in

`COVER.at(world, tile, kinds)` in `app/lib/backdrops/starfieldplus/terrain/paper-sheet.ts`, also handed on from
`paper.ts`. A map of what covers the ground, and how much, goes in there and gives a sheet its tone and an edge. No
mounds or clumps were built.

## Left out, or still wrong

- **Pointing at the ground** near the surface still goes by the smooth land, so the place named can be up to a wall's
  height off the one drawn.
- **Glints from a second sun** are still laid at the old height, so by a far shore they can sit on the wall.
- **Moonlight and second suns** cast no shadows: `claude/second-suns-4` is not joined.
- **A tilted camera:** the walls get shorter as it rolls, but do not lean with it.
- **Marks:** torn dashes at the horizon of rough airless worlds, ragged bits along some shores and crests, and short
  pieces of another colour along a wall where two edges meet. Up to 10.8% of the cells in an edge are one cell wide.
- **The sand from orbit** is busier than the green world.
- **A lake** is one darker tone, not two or three of depth. **Peaks** are steps, not two clean faces.
- **HEAT, GASES and WEIGHT** were not looked at in pictures, and it was not run in a real browser. The films have no
  clouds; ground under cloud was looked at in stills.

## To turn it on

`PAPER.on` in `terrain/paper.ts` and `READ.on` for the readable ground, both before the world is made. `STRATA.on` in the
same file turns the beds' colours off.
