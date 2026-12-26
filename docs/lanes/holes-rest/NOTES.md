# HOLES REST: notes

## What isn't right, first
- **At rest the holes still cost more than +0.5 / +0.5.** By this container (some one and a half times slower than the computer of the brief's table) +1.32 / +1.37 ms at 600 x 323, the tick and B not done yet.
- **A brings a third, not nine tenths.** The feedback reckoned 0.150 -> 0.02 ms for finding who stands behind a hole. But the galaxies stand where the holes are: 11,000 of 18,050 lie near one, and 2,400 to 4,700 stand behind one in every picture. Each needs its place and today's ink every time.
  What would take most of the rest away: the web's own loop in `drawMatter` (`sim.ts`) works out every galaxy's place already; if it asked `isBehind` there, as `mass-draw.ts` does, the second pass would go. That part of `sim.ts` isn't mine, so it is only said here.
- **"Once a second, 8 cells" was not safe, so it is not built so.** A galaxy that ends behind a hole goes up to 54 thousandths of the map in a second (universe 461, 40:45): 29 cells at rest. The list reaches two tiles out and lasts till one half as quick again could have crossed them: some 20 pictures at rest, fewer nearer by.
- The quickest was measured in four universes (456, 457, 461, 470), every quarter of a minute, not in all of them.
- My base was wrong for ten minutes: begun from main, where `1a4cdcfe8` is not in it. Nothing of that was pushed.

## For the number to land (`HOLES: READY TO LAND`): commits 2, 5, 5b and A
| more than today's page, ms, middle / one in twenty (`Temp/holes-times.cjs`, 600 x 323, picture by picture by turns, this container) | tables (commit 1) | no store (5) | sums that stand (5b) | with A |
|---|---|---|---|---|
| at rest | 1.40 / 1.28 | 1.74 / 1.44 | 1.50 / 1.69 | **1.32 / 1.37** |
| near a hole, at rest | 1.06 / 1.33 | 3.29 / 3.20 | 0.71 / 2.58 | **0.62 / 2.70** |
| rolling in to three holes and out | 2.52 / 3.54 | 2.27 / 2.19 | 2.43 / 2.33 | **2.48 / 2.52** |

The first two columns are one run, the last two another; in one run they can be compared to a tenth or two, between runs less well. The slowest twentieth swings most: near at rest the bend is laid from what stands, so the 2.6 there is not the bend's own.
- Pictures: 5 and 5b the same cell for cell as with tables: 620 pictures each in eight scenes (`Temp/holes-same.cjs`), 180 more past three holes, up to a ring of 840 cells, and 204 in the ride of the times.
- A: a sixteenth of a cell of rounding. 353 cells of 193,800 are another at 33:00, 606 at 30:00, 1,072 at the most (23:11). Looked at beside each other, full size and eight times as large round a great, a middling and the smallest hole: I can't tell them apart. The new ending is the same cell for cell.
- STORE: 2.5 MB from the first bend on, and no more after 180 rings of 1.2 to 840 cells.
- `who-holds.cjs holes`: "HOLDS holes at 64:00, 53 MB: NOBODY, the old universe is gone".
- Held, on beside off (`Temp/holes-memory.cjs`, number lists and objects together): at rest +6.2 MB, after 3,000 pictures of rolling +5.3, at rest again +5.4.
- Checks: `check-omega-one-hole-dark` green with 27 plants red; `check-omega-one-hole`, `check-omega-holes-first` and `check-omega-ending-ways`: green, 19, 6 and 3 plants red.
- The resting map is main's older one: `claude/same-for-all-2` was not on main yet.

## Tools (all in `Temp/`)
`holes-same.cjs <commit>` cell for cell beside a commit; `holes-times.cjs <commit>` the three times; `holes-behind.cjs` what is kept behind the holes, counted; `holes-margin.cjs <universe>` how quick they are; `holes-memory.cjs on|off` with `--expose-gc`.
