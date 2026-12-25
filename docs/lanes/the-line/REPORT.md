# THE LINE: report, and what waits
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
| `claude/country` | joined and drawn on `claude/the-line-waiting` (61c7f5189): 3 km, 700 m, coast and 17 m better, **15 km and 160 m worse**. Waits, as all looks do, till the line is under 16 ms |
| `claude/great-shadow` | in (68f6b2901), **switched off** since 15:09Z: `round/great-switch.ts` |
| `claude/things-anywhere` | joined and proved on `claude/the-line-waiting` (82b22349f), ten views the same. Waits for the line to open |
| `claude/land-bones` | the same (3bf23e224), switched off, and stays off |

# THIS BRANCH ISN'T THE LINE. It is what is joined already and waits for the line to open
On it, over the line as of 4ef79fa20: `claude/things-anywhere` (82b22349f), `claude/land-bones` (3bf23e224, off) and `claude/country` push 9 (61c7f5189). **For their lanes, and for lit-rock, the crowns and the hand: take this as your base, and nobody has to join them a second time.** The commit 87a981d27 on it is the line of 14:19Z with things and bones alone, without the country.

## WAITS, 2: the country, push 9 (61c7f5189)
Board: `boards/waits-country/` (against things anywhere, sun 32 degrees high; drawn with the great shadow still on). **Two views are worse:**

| View | Than the line | What changed, and what is wrong |
|---|---|---|
| 3 Coast | **better** | a pale rim down to the nearest shore, rivers whole, lighter woods |
| 4 Country, 15 km | **WORSE** | the land's folds are gone and nothing takes their place: at this sun there is no shade yet, so it is one dull olive from edge to edge. The woods lie as loose specks and no longer along the streams, where one saw why. A step of the kinds' ink where a node goes over runs level across the far land |
| 5 From 3 km | **better** | one wall lit, with rock on it, one in blue shade: found at once. Against the first round it has less rock and a duller plain, but the two faces are plainer |
| 6 Mountains, 700 m | **better** | calm floor, two clean rivers, blue shade. The woods are a noise of single dark cells |
| 7 Valley, 160 m | **WORSE** | **two hands in one picture:** a border runs across the meadow some 500 m off, lemon this side and olive that; the wood is smooth dark on this side of it and speckled on that. Won: a great piece of rock on the lit wall |
| 8 From 17 m | **better** | the lit hill has its rock again, the sky is a day's |
| 1, 2, 9, 10 | same | |

**For its lane:** the valley first. The line's own drawing below 0.6 m a cell and the country above it have to say the same meadow and the same wood where they meet; that is one ink each, and the speckle has to go or go on. Then 15 km: woods by the streams, and some form where no shade lies.
**How it was joined:** by way of the lit rock's base (94109e097), word by word; the height law (`rest`, `standAt`) goes through the choice, the dig, the map, the things and the shade. The great shadow is told the true land (its `tall` is 1): what is drawn by those words lies nearer than 3 km. The trees' shades on the country's sheets are asked only where squares of shade are told.
**Not proved yet:** its own check over this join, the cost, and the ten views with the great shadow off.

## WAITS, 1: things anywhere, steps 1 to 5 (82b22349f), and the land's bones (3bf23e224, switched off)
**Kept:** all ten views. Down to 700 m the same to the cell; from 160 m down trees, water, banks and shade stand where they stood, and single tufts and stones have been thrown anew (the dice are fixed to the ball now, no longer to the landing). **Better:** nothing on the board, for it stands at the prepared landing; with `Round.anywhere` the near ground begins by itself wherever one comes down. **Worse:** nothing.
- **How it was joined:** the frame of the near things goes along with the eye now, and the great shadow keeps its own, fixed one; both are told apart. The page's land for things and shade goes through the hand, so a dug pit counts for them too.
- **Three faults of the join, found by the lane's own claims LOST and BACK, and mended:** (1) the dig keeps for each tile how many strokes it has taken, in a list made when things begin; tiles that came later had no place in it, and every stone and leaf of them was drawn as thing nought: nothing stood there at all (`call-up.ts`). (2) The great shadow leaves closed crowns out where single trees stand, round the middle of the frame; after a fall that middle lies 8 km off, and meadows lay in the shade of a wood that isn't closed there. Now it goes by the eye (`far.ts`, `along`). (3) The shade's nets were laid out by the sea's height, 0.85 m aside of their ground at 8 km on land 700 m high (`far.ts`, `lay`).
- **For the great shadow's lane:** a net is told anew after 40 of its samples, so the round without closed crowns may lie as far aside; and land without any things near still counts closed woods, by the record's small patches: close by one sees dark blots on a bare meadow.
- **Not joined yet, and known:** what a hand dug isn't remembered when its square of things is given up and made again (the lane's no. 9).
- The bones: the new land grown beside the old has every height and every river to the last bit. (What lies on 2 in 100 of the 1.5 m samples differs: the board's kept land was partly older than the record's last word. The new one is right.)

**Checks over the joined whole:** types, lint, tokens, the build; `check-land-bones` and `check-world-ladder` whole; `check-choose-land` whole. Of `check-things-anywhere` PORT, SAME, BORDER, STANDS, WATER, LOST and BACK hold; `check-dig` PIT, HEAP, TREE and TREE2 (a pit is right in the first picture, a tree falls when its ground is gone); `check-round-ground` GRAIN, SQUARE, FLOWERS, FACES, GROUND, DOOR, LOST, AIR and BED.
**Red, the lane's own and known there:** LATE (arriving, the nearest square lacks 21 m off, walking 32 m) and THREAD (one picture in twenty 1.2 to 1.4 ms, singles 3 to 5). Measured on a shared machine without a card; its report names both.
**Red as before:** PLACES (4.5 in 100 between the corners, 4 allowed), WOOD and HIGH of the great shadow, STILL, and the three claims about shadows of twice as many trees.

## 6. The great shadow behind a switch, off; and the one word for the nets
Two things in one push, both without a change to the picture; whoever times it times both.
**Kept:** all ten views as they were before the great shadow (the push of 14:08Z): 0 cells differ, not by one step of colour. **Better:** on the card (to be timed). **Worse:** the great shadow's look is gone from the line for now: no shade away from a prepared landing, none thrown by far woods, no opened eye, no gold at a low sun.
- **`round/great-switch.ts`, `GREAT`, false.** Off, the land's shade is what it was before that join, word for word: the old far reach and the old shade's words stand as they were in `far-first.ts` and `shade-words-first.ts`. So nothing of the great shadow is asked, made or bound: no fifth net, no crowns, no frames that move, no work above 160 m that wasn't there before. Whoever switches it on for good takes those two files out.
- **`textureLod` in `farEdge`,** in the old reach as in the great shadow's. There is one level, so the number is the same.
- **`check-great-shadow` switches it on for itself** and goes on proving it; `check-ground-shadows` HILLS counts woods only while it is on.
- **`check-lands-together-2` DOOR** asks whether a file FETCHES the land's numbers, not whether it uses the word. It is shown four faults first, at every run, and must see each.

**Checks:** types, lint; every program of the drawer compiled and linked. `check-ground-shadows` and `check-great-shadow` (switched on) run as this is pushed and are told at the next.

## 5. Joined the great shadow, points 1 to 4 (68f6b2901)
**Kept:** all ten views: ball, map, coast and 15 km to the cell; the six from 3 km down differ in 2 to 10 cells of 100 by a shade nobody sees without looking twice, and none is worse. **Better:** not on the board, for its sun stands high; on the lane's own stills. The land throws shade wherever one is on the ball, with one sharp edge, the eye opens to it, woods throw shade from afar, and the low sun is gold on the lit half. **Worse:** nothing.
- **How it was joined:** the land's shade asks for its squares through the choice's helpers and through the hand, so a dug pit throws shade too. Where all of a picture is map none of it is made. Nothing more is handed on by a corner of the land.
- **The lane's own list of what isn't right** is in its report: nothing is timed, and from 3 and 15 km one sees almost no difference.

**Checks over the joined whole:** types, lint, the build. `check-great-shadow`: GOES, OPENS, RAY and SEES hold.
**Red, by the record's woods:** WOOD finds no place at the town any more that a far wood alone shades (its lane had 45, and 40 were asked): the woods lie along the streams now. HIGH: from 15 km 51 of 146 shaded places are missed, a third is allowed (its lane had 42 of 139). Both want another place to stand; the shade itself is the lane's.
**LOST** (a card lost and given back) went red at first, 41 cells of 100: its first picture was taken before the land's shade had come to rest, for that is told over several pictures now. It waits for that now, and 0.00 of 100 differ.
**Mended while joining:** what the land's helpers lend the page came without its wood, so on the page (not on the bench) far woods would have thrown the shade of whatever square was laid before. Now the wood goes along (`land-helper.ts`, `lend`).
**What `claude/country` will meet here:** it takes `tall` out of the eye and puts `rest` in; the great shadow, the dig's strokes and the choice ask for `eye.tall` in `far.ts`, `shade.ts`, `near.ts`, `choose.ts` and `hand.ts`. And both bring a shade of the land over the same ground from 0.6 m a cell up: one of the two has to go there, or it is dark twice.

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

**Known, and whose**
- **Nothing more is handed on by a corner of the land** (the new rule); the map's own program hands on one pair (`vLie`), and it draws where the line's doesn't.
- **The bank isn't timed on the small chip yet.** By software it takes a third more than before (the record's lane), for twice the wood stands about the landing; it was at 13.5 ms of 16 before the dig. If it goes over: fewer trees first, never the grass at one's feet.
- **Red, the record's: STILL** (`check-round-ground`): the bare land changes by over 8 steps in 670 cells of a million at 4 km while a square comes in, where 200 were asked; as it is shown, eased, none does.
- **Red by a hair, the record's: GREEN** (`check-land-record`): on cool dry land 87 of 100 are straw. It counts the squares that happen to be grown beside the check, so here others than on its lane; its law is the lane's to the letter. The other seven hold. On an empty machine this check has too few squares and says five times red: it wants the bench's land first.
- **Red, by twice as many trees: three claims of `check-ground-shadows`.** ARRIVE: 492,000 faces for the shadows in one picture of the fall, where 330,000 were allowed; **that is a real price, and the first thing to look at when the chip is timed.** TREES at 250 m and FELLED: the shadow of the felled tree stays dark, for its neighbours shade the same ground; there the measure needs a tree that stands alone.
- **Red by a hair: PLACES**, between the mesh's corners from 160 m: 4.1 places in 100 lie over half a cell off, 4 were allowed (3.5 before). The corners themselves lie to 0.000.
- BEHIND's last quarter came back red once from a slow runner (13 halvings behind for a picture); here the same quarter is 0.00 behind.
- Three checks had lost the lines they aim at and are mended: PLACES and the calm meadow's looked for words the choice and the record had rewritten; GRAIN's "as it was" changed the chances of the record's edges too, so other kinds lay there.

**Checks over the joined whole:** types, lint, tokens, the build; `check-metre`, `check-terrain-dusk-sea`, `check-choose-land` whole; `check-ball-map` whole (its ten claims) and `check-calm-meadow` (six): all hold. Of `check-round-ground` SKYLINE, SKIRTS, BUDGET, BEHIND, DOOR, LOST, AIR, BED, GRAIN, SQUARE, FLOWERS, FACES and GROUND hold. `check-dig` over this join still runs; over the cure below it fifteen of its claims hold.

**Looked at and kept out before it was right:** the record as of 8bd202ba7 (17 m, bank and river worse); the map alone with the line's own land under it (a straight cut through the dry land at the coast, for the land itself changed there); the map with the record down to its next level (the country at 15 km lost its woods' edges).

**How it was joined**
- Shares, cuts, shadows, the choice, the hand, the map's sheets and the calm: all stand in one `round.ts` and `words.ts`. The map's early end for levels 0 and 1 and what is remembered of a skin go through `choose.ts` (`made`); a helper's square carries the map's inks, its rivers and the cuts too.
- **The calm meadow is switched on.** Its eight places stand in `round.ts`, `squares.ts` and `choose.ts` (`calmed`), and `JOIN` is gone from its check. Only squares from 6 m a sample down are made again when the eye goes up or down: the coarser ones have no calm.
- **One line mended while joining, for the record's lane to look at** (`words.ts`, `landF`): along a torn edge the kind was looked up a little aside and its ink wasn't, so two kinds were multiplied into a colour neither has: a lilac and orange hem along the pale sand on the far bank. Now both are read at the same place. **A faint hem one cell wide is left:** between two samples of different kinds the ink, kept as so many times its kind's, is still a mixture.
- A clean copy makes the ball's sums by itself (`Temp/land-record/record.cjs`); before, every bench stopped there.

**For the record's lane, in this order:** the rock on the gorge's wall (views 6 to 8: scraps where a grey face was); the great wood's torn rim at 15 km; dry land beside lakes.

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
