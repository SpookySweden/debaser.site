# The record from above: what lies on the ball for levels 0 and 1, without growing COUNTRY

## What isn't right
- **The goal of 3 in 100 is not reached.** Level 0 lies otherwise than the sum of COUNTRY in **6.5 in 100 of the land** (4.4 to 8.2 by world), on worlds the table never saw 6.6. Level 1: 11.3. Level 2, dealt from it: 10.8.
- **Where the rest lies: dry land.** Dry climates are 59 in 100 of the land and carry 73 of all that is off; flat land under a dry sky is worst. Wet land is off by 3 to 6, white land by 2.
- **Why.** In a dry land wood and grass stand only where the ground is low by a stream. How low each place lies is decided by COUNTRY's own small streams, 6 km a sample. What REGION knows of a place explains some 70 in 100 of that and no more. I tried fifteen things it could say, a finer drainage of its own and the hills' own noise at four places a sample: all end there. With the true heights over water put in, a world that was off by 5.6 was off by 3.1. So it is not one missing measured sum: it is which valley has the stream.
- It is mostly WHERE, not HOW MUCH: over all worlds no kind is off by more than half a part in 100 of the land. Taken together by 200, 400 and 800 km the error falls to 4.6, 3.3, 2.4. Two of the deserts it learned from still have about 1 in 100 of their land too little broadleaf.
- **2 seconds on four cores holds for sea worlds only, or nearly for a green one.** One thread's time divided by four, not run on four: sea 1.2 s, green 2.3 to 3.6 s, desert 5.4 s. Measured while other work ran on this machine, so a free one will be faster; by how much I couldn't see. Two helpers need twice that.
- **It reads REGION, not only the whole world's land.** The brief hoped for the latter. Told from it alone, two worlds were off by 7.8 and 9.4 where REGION gave 4.7 and 5.4 (an earlier table, taught on one of the two), and it has no rivers under some 17,000 square km. REGION is 56 to 96 pieces, half of the time above. They are the very pieces one flies over later.
- `npm run verify` and the site's other checks were not run; the types and the linter are clean for these files.

## The numbers
| off, in 100 of the land | level 0 | level 1 | sea for land, in 100 of the ball (level 0) |
|---|---|---|---|
| temperate 3, 0, 8 | 4.4, 5.1, 5.4 | 8.8, 9.6, 10.3 | 0.55, 0.51, 0.66 |
| desert 0 | 7.9 | 12.8 | 0.31 |
| ocean 1 | 4.6 | 8.9 | 0.26 |
| **unseen** temperate 11, 6 | 5.4, 5.5 | 10.1, 10.0 | 0.66, 0.90 |
| **unseen** desert 2, 5 | 6.0, 8.2 | 10.0, 13.9 | 0.50, 0.52 |
| **unseen** ocean 4 | 5.4 | 9.3 | 0.23 |
| **all ten** (by land) | **6.5** | **11.3** | **0.51** |
| **the five unseen** | **6.6** | **11.3** | **0.56** |

- Another kind leads in 4.2 of 100 (level 0), 7.9 (level 1), 8.7 (level 2). Level 2: four squares a world, 10.8 off, the unseen 11.3; sea worlds worst (14 to 16: their few islands).
- By kind, level 0: broadleaf 1.5, sand 1.3, straw 1.1, meadow 0.9, crust 0.7, needle 0.4, moss 0.3, snow 0.1.
- Sea and land are COUNTRY's own coast, asked where the coast is. The sum's coast is itself taken from COUNTRY's samples; against the bench's own level 1 heights one very ragged square differed in 0.9 of 100 samples.
- Rivers over 25,000 square km: 94.5 in 100 of their length have one from above within 25 km, 99.4 within 100 km; the other way 95.9 and 99.4.
- One thread, ms (temperate 3, temperate 6, desert 0, ocean 1): REGION 3697, 5720, 9204, 1913; faces 2971, 4971, 5441, 1303; rivers 466, 721, 1467, 164; the 6 squares 190, 226, 357, 151; the 96 squares 1623, 2498, 4706, 1094. The 96 can wait till each is looked at.

## How to use it
`regionsAbove(land, f)` names the REGION pieces to grow first (any thread, any order; what is missing is grown on the spot, which blocks). `tellFace(land, f)` tells one face by itself; `handOver` puts one told in another thread in its place. Then `sharesAbove`, or `partsAbove` for `first` and `deal`; `coursesAbove` for the rivers; `letGo` when the 102 squares stand. A face is 8 MB while it is held. **For one world take one way for good:** the sum's level 0 and this one are not the same land, so the prepared world and its deeper squares must hang on the same.

## Files, and a shared line
- `grown/record-above.ts`, `grown/above-table.ts` (54 KB, written by `node Temp/record-alive/fit-above.cjs --write`, a minute; taught on temperate 3, 0, 8, 1, desert 0, 1, ocean 1, 0).
- **Shared file touched:** `grown/rough.ts`, one word: `hillsAt` is exported, so that the hills are asked and not copied.
- What stands twice: the first level's law (`firstParts` in `Temp/land-record/record.cjs`) is in `record-above.ts` again, because the bench's is not the site's. If that law changes, both must, and the table be written anew.
- `Temp/record-alive/`: `below.cjs` (COUNTRY once a world, a minute, kept), `above.cjs` (the measure, a minute and a half), `two.cjs` (level 2, three minutes), `speed.cjs`, `lib.cjs`.
- `Temp/check-record-above.cjs`: five claims, 56 s; seven planted faults, all seen red, 75 s.
