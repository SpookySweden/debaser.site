# THE LINE: report
Newest join first. "Same" for a view means: no cell differs by more than 6 of 255 from the round before, and looked at in full size. Boards: `boards/`.

## Where each branch stands
| Branch | |
|---|---|
| `main` | in |
| `claude/choose-land` | **in** (6871cd558, the lane without the record's fifth step) |
| `claude/land-record` | **in** (989818ace). Owed: rock on the lit side of the gorge |
| `claude/dig` | **in** (87afffa7a) |
| `claude/ball-and-map` | **in** (174205052) |
| `claude/calm-meadow` | **in**, switched on (48f9ebef1) |
| `claude/country` | next of the big ones, as soon as its lane says it may |
| `claude/great-shadow` | points 1 to 3 are joined on this machine and drawn: no view worse. Next push |
| `claude/things-anywhere` | after it; it clashes with it in three files |
| `claude/land-bones` | step 2 joins without a clash and is switched off; after that |

## 4. Joined the land's record (989818ace, READY) and the ball and the map (174205052, READY)
**One view is worse, and it goes in all the same, by the coordinator's word (13:12Z) and not as a habit:** from 3 km the gorge has lost its lit rock face; one wall lit, one dark was its form. `claude/country` draws just that view anew and is the next big thing to go in; the rock itself is asked for in the record's lane.
In one push, for the map stands on the record. Views: all.
**Kept:** heights, rivers and coasts; the water, the banks and their gravel. **Better:** ball, map, coast, mountains, valley. **Same:** country, 17 m, bank, river. **Worse:** 3 km. Drawn anew with both lanes' READY over the calm meadow, so "better" is against section 3.

| View | Than last round | What changed, and what is still wrong |
|---|---|---|
| 1 Ball | **better** | a printed map: hard edges, a pale rim, three seas. Woods in shade beside the snow go nearly black; light green specks in the woods |
| 2 Map | **better** | lines of height, whole rivers, no crumbs at the rim any more. A light green speckle in the woods |
| 3 Coast | **better** | crisp, pale rims in the far half. The dry land right by the lakes is still wrong; nearer than some 230 km the coast has no rim yet |
| 4 Country, 15 km | same | won: edges. Lost: the great wood's rim (right) is torn to shreds, and the left half is one green |
| 5 From 3 km | **WORSE** | the gorge is found at once by its wood; but its lit rock face is a flat dark green, like the wall opposite |
| 6 Mountains, 700 m | **better** | woods lie by the streams with whole edges, one sees why they are there. The left wall shows a tenth of its former grey rock |
| 7 Valley, 160 m | **better** | a crisp wood by the river, a dark wall. The same loss of rock, and here it was the lit face |
| 8 From 17 m | same | won: woods by the river. Lost: the pale rock of the hill behind |
| 9 Bank | same | a young tree stands before the bend (the board's stand, as its feedback says) |
| 10 River, close by | same | a tree's shadow on the water. The great stones by the near bank lie elsewhere now, and none is in sight |

**Looked at and kept out before it was right:** the record as of 8bd202ba7 (17 m, bank and river worse); the map alone with the line's own land under it (a straight cut through the dry land at the coast, for the land itself changed there); the map with the record down to its next level (the country at 15 km lost its woods' edges).

**How it was joined**
- Shares, cuts, shadows, the choice, the hand, the map's sheets and the calm: all stand in one `round.ts` and `words.ts`. The map's early end for levels 0 and 1 and what is remembered of a skin go through `choose.ts` (`made`); a helper's square carries the map's inks, its rivers and the cuts too.
- **The calm meadow is switched on.** Its eight places stand in `round.ts`, `squares.ts` and `choose.ts` (`calmed`), and `JOIN` is gone from its check. Only squares from 6 m a sample down are made again when the eye goes up or down: the coarser ones have no calm.
- **One line mended while joining, for the record's lane to look at** (`words.ts`, `landF`): along a torn edge the kind was looked up a little aside and its ink wasn't, so two kinds were multiplied into a colour neither has: a lilac and orange hem along the pale sand on the far bank. Now both are read at the same place. **A faint hem one cell wide is left:** between two samples of different kinds the ink, kept as so many times its kind's, is still a mixture.
- A clean copy makes the ball's sums by itself (`Temp/land-record/record.cjs`); before, every bench stopped there.

**For the record's lane, in this order:** the rock on the gorge's wall (views 6 to 8: scraps where a grey face was); the great wood's torn rim at 15 km; dry land beside lakes.

## 3. Joined the calm meadow (48f9ebef1, READY), switched on
**Kept:** ball, map, coast, 15 km, 3 km, bank and river, to the cell. **Better:** mountains, valley, 17 m. **Worse:** nothing.
- 700 m: the flecks are gone from the meadows. 160 m: one floor with a dry side and a wet one, each with an edge and a place. 17 m: the long streaks are gone.
- The lane left eight places for the line's keeper to take over. They stand in `round.ts`, in `squares.ts` (`Skin.calm`) and in `choose.ts` (`calmed`), since the choice keeps the skins now; `JOIN` is gone from its check. Made again are only squares from 6 m a sample down: the coarser have no calm.

**Checks over the joined whole:** types, lint, tokens, the build; `check-choose-land` whole; `check-calm-meadow` and its planted faults: all hold. `check-round-ground` was still running as this was pushed.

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
