# THE LINE: report
Newest join first. "Same" for a view means: no cell differs by more than 6 of 255 from the round before, and looked at in full size. Boards: `boards/`.

## P1: the first parcel for `main` (branch `claude/the-line-p1`), 25 December
Cut as FEEDBACK 15:40Z asks: `main` with the line at c2fcecb64 merged in, and nothing after it. **In it:** choosing the land's newest step; the dig's words only where somebody digs (the cure for turning, 18.3 ms to 12.7 as timed at c2fcecb64); the calm meadow, **told off** (`CALMED` in `round/round.ts`). No films, stills or measuring pages: they are on `claude/round-ground` at a2079d1fc.
**Without the key:** nothing: only files of the land behind its key, their checks and words. **With it:** the land board's ten views against the line as the dig joined it (which is what `main` draws): **0 cells differ in any of them.**
**Checks:** types, lint, build, tokens and `npm run verify` green; `check-choose-land` all sixteen hold. `check-dig`, `check-calm-meadow` (it switches the calm on for itself), `check-round-ground` and `check-fly-the-land` run on the fleet as this is pushed; the dig's and the ground's held at c2fcecb64 itself. What they say is written on `claude/round-ground`.
**To take it:** merge the branch; it clashes with nothing on `main` of 16:00Z.

## Where each branch stands
| Branch | |
|---|---|
| `main` | in |
| `claude/choose-land` | **in** (6871cd558, the lane without the record's fifth step) |
| `claude/land-record` (989818ace, READY) | **goes in next**, by the coordinator's word: from 3 km the gorge loses its lit rock face, `claude/country` draws that view anew. The rock is asked for in the record's lane |
| `claude/dig` | **in** (87afffa7a) |
| `claude/ball-and-map` (174205052, READY) | **goes in with the record,** on which it stands. Tried without the record's land under it: the land itself changes where the map ends, as a straight cut through the dry land at the coast |
| `claude/calm-meadow` | **in**, switched on (48f9ebef1) |
| `claude/great-shadow` | points 1 to 3 are joined on this machine, its board is being drawn |
| `claude/things-anywhere` | after it; it clashes with it in three files |
| `claude/land-bones` | step 2 joins without a clash and is switched off; after that |

**The record and the map are joined already, with everything above, on `claude/the-line-waiting`, and are the next push.** Its report has the ten views, a table, and two things found while joining: a lilac hem along torn edges (two kinds multiplied into a colour neither has; mended but for a faint line one cell wide), and that a clean copy couldn't make the record's land by itself (mended).

## 3b. The cure for the chip: the dig's words only where somebody has dug
Asked for at 13:40Z (turning cost 18.3 ms of 16). **Kept:** all ten views, 0 cells changed, not one. **Better:** nothing is handed on by a corner of the land any more for the dig as long as nobody digs. **Worse:** nothing. Not timed on the small chip yet: that is done at home.
- `check-dig` over it so far: PIT, FIVE, FALL, HEAP, AWAY, LOW, SUN, HELP and HELPED hold; a pit is right in the first picture to 100 in 100, a heap to 96.6. Its other claims, its planted faults and `check-ground-shadows` still run and are told at the next push. Types and lint are green.
- There are two of each program that draws the land (`words.ts`, `landV` and `landF` with `dug`), and round.ts asks for every piece by itself, picture by picture: does a stroke lie on it, or reach it by its shade, that its colours or heights don't hold yet (`hand.ts`, `lacks`)? Only such pieces get the heavy words. **So also after a dig:** once the strokes are taken into what is kept, some pictures later, every piece is light again.
- The two heavy programs are made with all the others at the start, so the first stroke waits for none.
- **By the new rule: nothing more is handed on by a corner in this push.** What is: `vUV, vWas, vR, vHow, vSun, vVeil, vDown`, as before the dig.

## 3. Joined the calm meadow (48f9ebef1, READY), switched on
**Kept:** ball, map, coast, 15 km, 3 km, bank and river, to the cell. **Better:** mountains, valley, 17 m. **Worse:** nothing.
- 700 m: the flecks are gone from the meadows. 160 m: one floor with a dry side and a wet one, each with an edge and a place. 17 m: the long streaks are gone.
- The lane left eight places for the line's keeper to take over. They stand in `round.ts`, in `squares.ts` (`Skin.calm`) and in `choose.ts` (`calmed`), since the choice keeps the skins now; `JOIN` is gone from its check. Made again are only squares from 6 m a sample down: the coarser have no calm.

**Checks over the joined whole:** types, lint, tokens, the build; `check-choose-land` whole; `check-calm-meadow` and its planted faults: all hold. `check-round-ground`: 11 of its 15 claims, all hold; SKYLINE, SKIRTS, BUDGET and BEHIND still run. `check-dig` stands in section 3b.

## 2. Joined the dig (87afffa7a, READY)
**Kept:** all ten views, to the cell: where nobody digs nothing has changed. **Better:** a stroke is in the very next picture, with its shadow; a tree falls when its ground is gone; water runs into a pit. **Worse:** nothing.

**How it was joined**
- **A trap, for whoever merges that branch elsewhere:** when it took `main` in, it kept `main`'s whole side of `globe.ts`, `read.ts` and `Temp/check-terrain-dusk-sea.cjs`. Merged plainly it takes 310 lines of the line's work out again without a word: the frost, the fire, the lands one stands on. Here those three files are the line's.
- Choosing the land and the dig had both rewritten the same function. The choice stays the new one, and the hand hangs on it: a stroke wakes the choice (it changes how low and high a piece is), and every square and corner goes through the hand.
- **Not proved, and dearer: the land's helpers while somebody digs.** A helper knows of no stroke, so from the first stroke on the page makes its land itself, as before there were helpers. On the site the page's source would then need the finer squares. To be built by whoever takes the dig to the site: tell the helpers the strokes (`hand.ts`, `helperOf`, has the sums already).
- `Temp/round-ground/ways.cjs` draws the old ways past the dig's new numbers.

**Checks over the joined whole:** types, lint, tokens, the build; `check-choose-land` whole; `check-round-ground` whole, and all 17 planted faults: all hold. `check-ground-shadows` whole: all hold. `check-call-up` as in section 1. `check-dig` was still running on a runner as this was pushed (it held whole on its own branch); what it says stands here with the next push.

## 1. Joined `main` and choosing the land
**Kept:** all ten views, to the cell: 0 of 100 cells changed in every row. **Better:** who turns sees nothing late, a walk makes 51 skins where it made 355, and the page's thread does a third to a half of its work (the lane's bench; the small chip hasn't timed it). **Worse:** nothing.

**How it was joined**
- `main`: three files clashed. A world's kinds are counted in small bites (main's) on the bare land (the line's); the frost stays in `globe.ts` and `read.ts`; the dusk's check looks from main's new place over the line's old sun.
- `claude/choose-land` as 6871cd558. In `Temp/check-round-ground.cjs` its three planted faults, for the lines they aim at have moved to `round/choose.ts`.
- **That commit still brings the record's steps 1 to 4 along, and with them the lost wall.** So one line at the head of `Temp/round-ground/world.cjs` leaves the record's land off unless `LAND_RECORD=1` is asked for. 889 squares lay beside the line's own: in 3 of them four samples lie otherwise, all else is the same to the bit. Whoever joins the record strikes that line.

**Checks over the joined whole:** types, lint, tokens and the build are green. `check-choose-land` (16 claims and its faults), `check-metre`, `check-terrain-dusk-sea`: all hold. `check-round-ground`: all 17 planted faults are seen.
**Red, and whose:** `check-call-up` BESIDE, DIG and PEBBLES at 25 degrees. They measure against the light before the shadows came in and were red in the line before this join (the shadow lane's report, 11). Its other claims hold.
