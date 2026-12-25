# THE LAND'S RECORD: report

## What isn't right (after step 2)
1. **The two joins near the ground are not cured: 944 to 367 m 13 in 100 (was 24), 367 to 143 m 36 (was 36).** From level 8 on METRE still chooses for itself. That is step 4.
2. **The ball down to 703 km is as it was: 12, 3, 9 in 100.** Levels 0 and 1 still ask for themselves. Step 3.
3. **How much rock there is, is told by slope alone, measured on one world.** The gorge's walls therefore get too little. The table over eight worlds, with the water that cuts, is step 3.
4. **The land by the landing river has less wood than before** (6 in 100): the coarsest level says it is grassland, and nobody below asks again. That is the law's doing, not a look chosen here.
5. Where a kind ends, 23 to 29 in 100 of the edges lie on the parent's lines; 25 would be none at all. No planted fault for this yet.
6. By a shore the child has other water than its parent said. There the land's kinds share what land is left, in the parent's proportions; the water itself isn't dealt.
7. Not tried across an edge of the cube, nor on a second world.

## What holds (one world, one fall, 18 heights)
| Join | Over 24 steps, in 100: before | now |
|---|---|---|
| 703 to 273 km | 16.9 | 0.9 |
| 273 to 106 km | 6.1 | 1.9 |
| 106 to 41 km | 7.8 | 1.7 |
| 41 to 16 km | 3.0 | 2.0 |
| 16 to 6.2 km | 6.7 | 2.1 |
| 6.2 to 2.4 km | 3.8 | 1.6 |
| 2.4 to 0.94 km | 5.4 | 3.1 |

| Parent against children, another kind in 100 | before | now |
|---|---|---|
| level 2 to 3 | 19.3 | 2.3 |
| 3 to 4 | 8.4 | 1.8 |
| 4 to 5 | 11.5 | 1.4 |
| 5 to 6 | 6.6 | 0.6 |
| 6 to 7 | 10.4 | 0.3 |

- Sixteen children add up to their parent to the last sixteenth: 443,109 parents on dry land, none off (`Temp/land-record/sums.cjs`).
- Two neighbours say the same of the rim they share: 291,501 samples, none unlike.
- Heights where they are drawn, and all rivers, are to the last bit what they were (632 squares). Four samples out on the rim, which nobody draws, differ.
- Planted: level 5 asks for itself again. Red: 95,831 of 95,832 parents off, another kind in 23.7 of 100.
- `measure/step-2/` has the tables, `stills/step-2-ink.png` the 18 heights before and now.

## Lines touched in `terrain/round/`
None yet. New files only: `grown/shares.ts` (the law), `grown/leads.ts` (the causes), `grown/steep-table.ts` (measured).

## How to run it
`node Temp/round-ground/things.cjs` once (a minute), then `node Temp/one-land/passes.cjs --name <name>` (45 s once the squares are there, a minute and a half more to grow them), then `sh Temp/land-record/tables.sh <name>` (it reads a run named `before`, made with `LAND_RECORD=0`). `sh Temp/land-record/again.sh` tells every kept square anew without growing land (25 s).
