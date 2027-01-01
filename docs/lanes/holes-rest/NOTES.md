# HOLES REST: notes

## What isn't right, first
- **At rest the holes are still over the bar of +0.5 / +0.5** with A2: +1.23 in the middle in this container. The tick with B, the bend as a list and the dots as a list come next; none of them is in the number below.
- The slow pictures while one stands still near a hole, and as the wheel stops, are not found yet.
- Between zoom 2 and 3 the galaxies behind a hole are still looked for among all of them, as at first (0.2 to 0.3 ms here): there the map's depth opens and another pass (`drawDeep`) draws them. Asked in that pass they would stand elsewhere, and the picture would be another.
- My base was wrong for ten minutes: begun from main, where `1a4cdcfe8` is not in it. Nothing of that was pushed.

## For the number to land (`HOLES: READY TO LAND`, the second time): 5, 5b, A, 6, 7 and A2
More than today's page, ms, middle / one in twenty: `Temp/holes-times.cjs`, 600 x 323, by turns, the real stopwatch, the view the page opens with, after 30 seconds of running; this container.
| | 31e04946e | this number |
|---|---|---|
| the first two seconds | 1.93 / 3.52 | 2.13 / 5.49 |
| at rest | 1.39 / -0.08 | **1.23 / 1.22** |
| near a hole, at rest | 0.53 / 0.53 | **0.37 / 0.70** |
| rolling in to three holes and out | 1.98 / 0.64 | **1.51 / 0.29** |
| **the holes off, main against this number** | | 8.15 / 19.24 against 8.02 / 19.73: inside the scatter |

One in twenty swings by one to two ms from run to run here: read the middles.
- **Two panes of one universe:** PARALLEL's panes each have a cycle of their own, so what stands of the bend and what is kept of the arcs, both by the cycle, never meet. The same universe is drawn twice in one picture only when a new view comes over the old one, and then by the same view.
- **A galaxy's own hole** doesn't come into the sums: nothing in `one-heart.ts` bends by them.
- **Pictures:** A2 the same cell for cell as f0769d3d2 in eight scenes, 620 pictures; 6 and 7 the same as 33552e9d3 in the same ones; 5 and 5b the same as with tables. A alone changed cells: a sixteenth of a cell of rounding, 353 of 193,800 at 33:00, 1,072 at the most; looked at beside each other I can't tell them apart.
- **Held, on beside off** (`Temp/holes-memory.cjs`, done again; number lists and objects, MB more): at rest +6.7, after 3,000 pictures of rolling +5.1, at rest again +5.8, **at 62:00 +3.0, at 63:00 +4.3, at 64:00 +4.2**. The peak of a new universe is gone.
- **Not done again,** for A2 doesn't touch them: `who-holds.cjs holes` ("NOBODY, the old universe is gone", on 301cae6e1's tree; the claim LET GO asks the same on this one).
- **Checks on this number:** `check-omega-one-hole-dark` green, 27 plants red; `check-omega-one-hole` 19 plants red; `check-omega-holes-first` 6 plants red; `check-omega-ending-ways` 3.
- The resting map is main's older one: `claude/same-for-all-2` was not on main yet.

## Tools (all in `Temp/`)
`holes-same.cjs <commit>` cell for cell beside a commit; `holes-times.cjs <commit> [--off 1]` the times; `holes-memory.cjs on|off` with `--expose-gc`.
