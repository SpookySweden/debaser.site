# THE LINE: report
Newest join first. "Same" for a view means: no cell differs by more than 6 of 255 from the round before, and looked at in full size. Boards: `boards/`.

## Where each branch stands
| Branch | |
|---|---|
| `main` | in |
| `claude/choose-land` | **in** (6871cd558, the lane without the record's fifth step) |
| `claude/land-record` | **waits**: at 944, 367 and 143 m the gorge's left wall is bare yellow where dark wood and rock stand in the line. Its files are in, its land is switched off (below) |
| `claude/dig` | next |
| `claude/ball-and-map` | after it |

## 1. Joined `main` and choosing the land
**Kept:** all ten views, to the cell: 0 of 100 cells changed in every row. **Better:** who turns sees nothing late, a walk makes 51 skins where it made 355, and the page's thread does a third to a half of its work (the lane's bench; the small chip hasn't timed it). **Worse:** nothing.

**How it was joined**
- `main`: three files clashed. A world's kinds are counted in small bites (main's) on the bare land (the line's); the frost stays in `globe.ts` and `read.ts`; the dusk's check looks from main's new place over the line's old sun.
- `claude/choose-land` as 6871cd558. In `Temp/check-round-ground.cjs` its three planted faults, for the lines they aim at have moved to `round/choose.ts`.
- **That commit still brings the record's steps 1 to 4 along, and with them the lost wall.** So one line at the head of `Temp/round-ground/world.cjs` leaves the record's land off unless `LAND_RECORD=1` is asked for. 889 squares lay beside the line's own: in 3 of them four samples lie otherwise, all else is the same to the bit. Whoever joins the record strikes that line.

**Checks over the joined whole:** types, lint, tokens and the build are green. `check-choose-land` (16 claims and its faults), `check-metre`, `check-terrain-dusk-sea`: all hold. `check-round-ground`: all 17 planted faults are seen.
**Red, and whose:** `check-call-up` BESIDE, DIG and PEBBLES at 25 degrees. They measure against the light before the shadows came in and were red in the line before this join (the shadow lane's report, 11). Its other claims hold.
