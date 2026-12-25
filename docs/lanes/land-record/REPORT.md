# THE LAND'S RECORD: report

## Step 4: METRE by the record (newest)
- METRE's own sums say where; level 7's shares say how much. 121,108 parents on dry land, every one the exact sum of its sixteen at 1.5 m. Another kind in 3.7 of 100 places, 3.1 of them the river's own gravel and water, which aren't dealt.
- Trees come up by the wood share of the level above, in METRE's own groves; along a bank METRE's own stay. The ground changes through its layers (soil, sand, gravel, wetness), so whoever draws from them draws the same land. `Temp/check-metre.cjs` holds, all seven claims.
- Without `land.wood` (nobody on the site gives it) METRE is to the last bit what it was: nothing is switched on.
- **The two joins near the ground are still open: 944 to 367 m 14, 367 to 143 m 31 in 100.** What lies there agrees now, kind and mean ink; what differs is pattern the skins paint on their own account. Taken out one at a time (367 to 143 m): the grain made at every look 7 to 8 points, the valley's flower and straw patches 4 to 5, the map's own meadow patches 6 to 7. That is step 5.

## What isn't right (after step 3)
1. **The two joins near the ground are not cured: 944 to 367 m 14 in 100 (was 24), 367 to 143 m 34 (was 36).** From level 8 on METRE still chooses for itself (step 4), and its skin paints patches the square above knows nothing of (step 5).
2. **A gorge can't be foretold by the 6 km land.** The measured sum gets the AMOUNT of rock right over many places (on the hills of four worlds it never saw 1.0 told against 1.2 grown, in 100), but not WHICH place: summed place by place it is off by 57 to 77 in 100 of the rock there is. Over all land it is within 2 in 100 of the ground in 96 to 97 places of 100; on the hills alone 89 to 94.
3. **So walls are not dealt.** From 97 m a sample down, ground that is steep by its own height is bare, like a shore: off the parent's share first, and beyond it where the parent said too little. There sixteen children are NOT the sum of their parent: 3,585, 8,805 and 8,502 parents at levels 4, 5 and 6, together 0.06, 0.25 and 1.02 in 100 of the land. Everywhere else they are.
4. **A sample is counted in 240 parts, not in sixteenths** (fifteen to each). In sixteenths the gorge had no rock at all: two in a hundred is less than one of them. Same bytes, same whole sums; `WHOLE = 16` still works if it has to be.
5. Bare soil is learnt from the living worlds only; a dry world's bare flats are its climate.
6. The gorge drawn by its river while it is narrower than a sample (the brief's section 3, last line) isn't there yet. How deep a cut goes is measured and told (`cutWithin`: 126 m against 124 at 6 km a sample), but nothing draws it.
7. The rims two neighbours share: at levels 1 to 3 one sample in 100 to 250 differs by a part or two of 240, from 24 m down none.
8. The woods by the landing river are fewer than before (4 in 100): the coarsest level says it is grassland, and nobody below asks again.
9. Another kind in 100, level 0 to 1: 4.1 (asked: 3). Tried on one world and one fall; not across an edge of the cube.

## What holds
| Join | Over 24 steps, in 100: before | now |
|---|---|---|
| 8,290 to 4,630 km | 12.1 | 3.6 |
| 4,630 to 1,810 km | 3.5 | 0.5 |
| 1,810 to 703 km | 10.2 | 1.9 |
| 703 to 273 km | 16.9 | 0.9 |
| 273 to 106 km | 6.1 | 1.8 |
| 106 to 41 km | 7.8 | 1.7 |
| 41 to 16 km | 3.0 | 2.0 |
| 16 to 6.2 km | 6.7 | 2.1 |
| 6.2 to 2.4 km | 3.8 | 1.6 |
| 2.4 to 0.94 km | 5.4 | 3.8 |

| Parent against children, another kind in 100 | before | now |
|---|---|---|
| level 0 to 1 | 21.7 | 4.1 |
| 1 to 2 | 14.6 | 2.4 |
| 2 to 3 | 19.3 | 2.3 |
| 3 to 4 | 8.4 | 1.9 |
| 4 to 5 | 11.5 | 1.5 |
| 5 to 6 | 6.6 | 0.6 |
| 6 to 7 | 10.4 | 1.2 |

- **Up:** levels 0 and 1 are sums of level 2 over the whole ball (`ball.cjs`, 46 s once for a world on four cores), and level 2 is dealt out of level 1 again, so the sums hold there too.
- No square of the parent shows: 23 to 28 in 100 of a kind's edges lie on the lines between two parents, 25 would be none.
- Heights where they are drawn, and all rivers, are to the last bit what they were (632 squares).
- Rock by slope is the same on wet and on dry worlds, so it is one table (`steep-table.ts`; twelve worlds, eight to learn from).
- Planted and seen red: a level that asks for itself; the table of another world's rock.
- `measure/` has each step's tables, `stills/` the 18 heights before and now.

## Lines touched in `terrain/round/`
None yet. New files only: `grown/shares.ts` (the law), `grown/leads.ts` (the causes), `grown/steep-table.ts` (measured).

## How to run it
`node Temp/round-ground/things.cjs` once (a minute), then `node Temp/one-land/passes.cjs --name <name>` (45 s once the squares are there, two and a half minutes more the first time), then `sh Temp/land-record/tables.sh <name>` (it reads a run named `before`, made with `LAND_RECORD=0`). `sh Temp/land-record/again.sh` tells every kept square anew without growing land (28 s). `sample.cjs` and `fit.cjs --write --plant` make the measured table.
