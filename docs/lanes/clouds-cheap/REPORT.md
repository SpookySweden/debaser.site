# CLOUDS CHEAP: report

**Kept:** no cloud is missing and no edge is coarse. **Better:** by software's clock the clouds cost a fifth of push 1 on the ground, under a half from 4 km. **Not reached, as far as can be told here: 3 ms from 8 and 15 km.** Nothing was timed on the small chip: `Temp/clouds-cheap/measure.html` is ready for that.

## What isn't right
1. **From 8 and 15 km it is only a fifth to a quarter cheaper** than push 1. If the chip follows software's clock, that is some 7 and 10 ms where 3 are allowed. There nearly every cell is cloud, and each finds its own: no walk by blocks can take that away. What is left there: the lights for fewer cells (a finding of weather-way's, untried), or a coarser cloud from afar. Both change the picture, so I did neither.
2. **"Under 1 in 100 cells differ" does not hold for the whole.** It holds for the block's walk and the cheaper hits by themselves (0.00 to 0.95; one extra hour, 4 km under a full deck, 1.17). It does not hold with the longer strides and the kept sky, which are weather-way's own newest ways. The table below says how much, and why I took them all the same.
3. My brief was overtaken: weather-way built the block walk, the shade's map and the strips itself while I worked. I set my work on top of its newest and dropped what was double; its READY (890bccb52) is merged in.
4. Two of weather-way's proofs do not end well here, on its untouched branch as on mine: `shade` finds 4 of 84 cells wrong (allowed: 8 in 100) but wants over 100 cells to judge by; `clear` stops inside the land's own code (`Choice.roomForMap`). Neither is about this change, but `clear` is therefore **not proven** anew. (`gaps`, a nearly clear hour, differs in 0.00.)
5. Not tried: the fall as a film, a storm of 9 km, `npm run verify`. The type check passes.

## What it costs
Software's clock, the clouds' own passes, versions in turns; push 1 is the one that was timed at home. A reckoning, not a measurement. Hour 134, half a sky.

| | push 1 | weather-way before its newest | its newest | **now** | now against push 1 | push 1 at home, ms |
|---|---|---|---|---|---|---|
| on the ground, looking up | 141 | 167 | 161 | **29** | 0.20 | 9.1 to 11.5 |
| from 160 m | 150 | 180 | 172 | **34** | 0.23 | 8.0 to 11.1 |
| 4 km | 283 | 297 | 237 | **131** | 0.46 | 4 to 11.5 (falling, 8 to 4.5 km) |
| 8 km | 292 | 284 | 223 | **216** | 0.74 | 9.0 (full deck) |
| 15 km | 253 | 235 | 221 | **204** | 0.81 | 13.0 (full deck) |
| between towers | 195 | 249 | 243 | **233** | 1.20 | 6.4 to 11.2 |

**Readings alone mislead:** weather-way's block walk takes far fewer of them than push 1 and is hardly quicker by the clock.

## The picture
Cells of 100 that differ by over 8 steps. "The fine walk" is the same cloud with 400 looks a cell: what the picture is meant to be. "Approved" is weather-way at d16a766de, before its long strides.

| | approved, off the fine walk | its newest, off the fine walk | **now, off the fine walk** | its newest, off the approved | **now, off the approved** |
|---|---|---|---|---|---|
| ground level / up | 1.07 / 1.54 | 5.68 / 6.67 | **1.06 / 1.53** | 5.34 / 5.88 | **0.18 / 0.19** (with the kept sky, up: 1.84) |
| 160 m | 0.96 | 4.50 | **0.93** | 4.28 | **0.24** (with the kept sky: 2.72) |
| 4 km | 1.17 | 2.54 | **0.60** | 2.55 | **1.14** |
| 8 km | 2.61 | 3.20 | **1.83** | 3.44 | **2.15** |
| 15 km | 7.59 | 6.36 | **6.67** | 5.56 | **4.20** |
| inside a cloud | 3.73 | 0.45 | **0.32** | 3.44 | **3.80** |
| between towers | 13.05 | 6.97 | **5.50** | 11.09 | **8.83** |
| gaps | 0.00 | 0.00 | **0.00** | 0.00 | **0.00** |

So the approved picture was itself some cells off, and weather-way's newest moved away from it. Mine goes back toward it in all views but the inside, and is truer than its newest in all but 15 km. No seams of blocks (places by fours are even: 24 to 26 in 100). Nearly all that differs is one light more or less along an edge. Pictures, old / new / where they differ: `from-above.png` (4, 8, 15 km), `low.png` (160 m, the ground, between towers).

**If the letter of the limit is wanted:** `Temp/clouds-cheap/steps/2-strict/` holds it against the approved picture in all nine views (0.00 to 0.93). It costs 203 / 261 / 217 from 4 / 8 / 15 km instead of 131 / 216 / 204. It is on the measuring page too.

## For weather-way: which lines are mine
All against 890bccb52: `git diff 890bccb52 -- app`. `round.ts` is untouched.

**`clouds.ts`, one line, `keep`: the greatest gain, and a fault.** The kept sky was switched off wherever ANY map had a cloud lower than the eye. This landing lies at 679 m, some cloud of the country's map at 569, so the kept sky never ran here at all. Now it asks the nearest map's floor, and of the farther ones only whether they lie deeper than this sky reaches under the skyline.

**`cloud-words.ts`:**
| where | what |
|---|---|
| `STRIDE`, and the step in `cloudF`'s loop | 2,500 m for a whole of depth instead of 4,200, and only for a look that goes down. A cloud's floor begins within some 200 m: from below the long stride went past its edge and gaps in the deck changed their size |
| `beside = v > -0.29` | close to a cloud the free air is too short to be worth asking |
| the halvings after the hit | until the two places are three cells apart, then where the rim should lie. After a long stride four were too few |
| the light | the looks to the sun end once none of the rest can change the light |
| `cIn` | no lump is read that can't pass |
| `aheadF`, from "CLOSE BY" on | the block asks the two greatest lumps where the free air is too coarse, so a cell begins beside its cloud: looks a cell from 4 km 17.5 -> 4.8 |

**Is a block's start safe?** `safe.cjs`: every cell walks again from its own shell; 0.000 of 100 met cloud outside what its block told (4 km, 8 km, 160 m). Faults planted and seen: lumps held to change by less (2.8 to 4.5 of 100), a beam of no width (0.05, seen from 160 m only). `still`, `fall`, `edges`, `weather` of `check-weather-way.cjs` hold.

## Tried and left out
- **Fewer looks from high up (step 4 of the order):** every way broke the limit: `far` 12 instead of 16 changes 1.6 of 100 at 8 km and 3.8 at 15.
- **A table round the eye of where clouds stand (step 2):** counted first: outside clear hours about 0 of 100 cells could end by it.
- **Halving the map of tops down to one square:** no gain. That map is gone now.
- **The shade by thirteen nested maps, made by the helper alone (step 3):** one reading, 0.29 of 100 at the most, edges finer than weather-way's 59 m near by. Weather-way's own was there first, so it isn't in. Kept as `Temp/clouds-cheap/other/shade-nested.patch` (against 421e98914), should shade edges look coarse at one's feet.
- Slope from three readings: 12 to 25 of 100 differ.

## To measure at home
Open `Temp/clouds-cheap/measure.html` (36 MB, about five minutes, writes its table into the page; `finished` when done). In turns: a clear sky, `old` (weather-way's newest), `before` (approved), `strict`, `now`, and old and now without shade; nine views, the fall at three hours, and what laying a map costs. Its maps are made by a helper out of the real climate. It has no trees or stones.
Benches beside it: `bench.cjs` (two versions, whole picture, readings), `many.cjs` (many versions, quickly), `clock.cjs` (software's clock), `safe.cjs`.
