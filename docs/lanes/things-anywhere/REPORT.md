# THINGS ANYWHERE: report
**Kept:** the look of the near ground, its laws to the last bit, the land under it. **Better:** stones, grass, trees and water stand wherever one lands on a world with METRE's layers, not at one landing only; whoever comes back finds the same stone. **It is in the line already,** put there by its keeper at `ac014b00c` behind `round/things-switch.ts`, off until its turn; the checks here switch it on for themselves. All numbers are from the joined line.

## What isn't right
1. **After a very fast fall it isn't all there.** From 4 km in 7 s everything within 80 m stands on arrival, not within the 100 asked, and 5,548 of 193,800 cells still differ. In the line's own standing fall (13 s) and in 10 s not one cell does. On the way down, from some 200 m, up to 28,592 cells are late: far-off trees.
2. **The page's thread is over the millisecond in one falling picture of ten** (7 to 10 in 100 in 10 s, 16.6 in one run on a busier machine, 15 in 7 s; middle 0.5 ms; walking 0 to 0.4 in 100). The dear pictures are those that hand a helper its copy of a great square, close to a megabyte. The land's own wishes hand the same squares to the same helpers, so in the finished drawer part of it should fall away; the bench makes its land without them and counts all of it. This machine's four cores were full: a ruler (0.4 ms of fixed work) beside it had single pictures of 5 to 20 ms too. Not in these numbers: unpacking a helper's message, which a browser does outside the picture. Nothing was timed on the small chip.
3. **Where a wood is thick the bound is reached** (1.9 million things: the 1.43 of the packed landing the brief was written by, and a third). Then the farthest goes first: far-off trees past some 200 to 450 m, stones past 170. The worst I met was an earlier place on `ocean:4`, before the join: pebbles within 22 m only, small stones within 53, trees to 128. At the river landing too the woods are thicker now: its packed lists hold 3.4 million things, the made ones keep to 1.9 and look the same (step 1).
4. **The hand can't dig yet where things are made.** `hand.ts` counts its strokes by a fixed list of tiles, and a pool's list changes; and a square made again knows of no stroke. `fell.ts` needs to know which wood is of which tree, which a made square doesn't say. Until somebody joins them: a landing with a hand keeps its packed lists.
5. **A square that has just come shows its things one by one, the largest first, in 0.9 s, each at its full size.** To grow out of the land's mean they need a number in the things' shader, which is another lane's.
6. **Along a cube's edge** the dice change over: nothing stands twice or is missing, but a patch of rank grass or gravel can end there in a line. Not looked at in a picture.
7. **At the border of two great squares (190 m) the ripples of a river begin anew**, a line across it. Bed, banks and level go on without a crack.
8. **A tree that fell across such a border** lies by the ground up to 6 m beyond it, farther on straight.
9. **The sea and lakes** stay the land's flat paint. Worlds of ice, lava and without air get nothing: METRE lays no layers there.
10. I didn't draw the ten fixed views; the line's keeper did at the join: none has a changed cell, for nobody asks for these things yet. **The checks of the lanes beside this one,** each red claim run again on the line without my work, on the same land: `check-choose-land` TURNING is red on the newest line (one picture in twenty with 82 cells late, the worst 109; bound 0), cell for cell the same on the line just before my work (`599562eb3`), and green on `claude/choose-land` alone, so another join brought it: for the line's keeper. Its other 15 hold. The rest I ran before the newest merge, not again since: `check-dig` (FIVE, AWAY, LOW, SUN, HELP, HELPED, BACK, FILL, LONG), `check-ground-shadows` (ARRIVE, FELLED, TREES 2/2) and `check-round-ground` (PLACES, STILL, BEHIND 4/4) are as red there, nearly all with the same numbers. HILLS 2/2 (4.1 in 100, 4 allowed) goes by the heights the check once kept in its folder: on mine the line's own code is just as red.

## Step 1: the one landing, square by square
`stills/landing-1.7.png`, `landing-17.png`: left from the packed lists, right made by two helper threads.
**Kept:** the laws, to the last bit. On the same ground with the same dice `things-made.ts` and the bench tool's lists give the same 46,026 things, none unlike. **Changed on purpose:** the dice are fixed to the ball, not to the landing, or nobody could come back to the same stone. So single stones and tufts lie elsewhere.

| Cells of 193,800 that differ by more than 24 of 255 | 1.7 m | 17 m |
|---|---|---|
| packed and made | 36 in 100 | 7.5 |
| the same helper with another throw of the dice (chance alone) | 29 | 2.2 |
| without trees, before the join: packed and made / another throw | 28 / 27 | |
| mean colour, packed / made | 85 108 71 / 85 107 73 | 77 106 67 / 76 105 69 |
| roughness from cell to cell | 16.4 / 15.8 | 11.3 / 11.1 |

**Why the rest differs: the trees' crowns.** They are the same trees: 54 of 54 within 60 m, each grown alike. But the bench tool moved every leaf by how far the drawn ground lies off the valley's under that leaf (5 to 12 cm for one in ten), which bends a crown by a cell or two; here a tree stands as one piece.


## Step 2: ten places by dice
`stills/places.png`: each pair left as before, right with what the helpers make, water and all; from 12 m up. All ten came to rest: 696 to 797 squares, 1.3 to 1.9 million things, no helper failed; at eight of them the pool was full, and 1 to 6 far squares were turned away. All of it, 640 m round, takes two helpers some 15 to 35 s, the nearest first.

## Step 3: what is late, in cells one sees
Sixty pictures a second in real time with real threads; at eight moments what lay there was kept and drawn beside the finished picture from the same eye (over 8 steps of 255; of 193,800 cells).
| | at each eighth of the way | on arrival |
|---|---|---|
| falling, 4 km in 7 s | 0, 0, 29,591, 42,454, 37,707, 25,448, 7,689 | **5,548** |
| in 10 s | 0, 0, 28,592, 21,538, 14,448, 6,168, 929 | **0** |
| in 13 s | 0, 0, 13,226, 2,305, 543, 0, 0 | **0** |
| walking 20 s | 0, 0, 0, 0, 0, 0, 0 | **0** |

**A kilometre at 10 m a second,** seven times walking pace: at eight moments nothing was lacking within 86 to 145 m; the page's thread 0.2 ms in the middle, one in a hundred over 1.4.

What is late from some 200 m is far-off trees. **How it is kept:** squares are begun from 2.2 km down, where one WILL come down (told from how one falls), whole trees from 800 m, pebbles only from 130, for higher up one doesn't know the place yet; near rims before far trees; what a helper has begun it finishes; one class looked round for in a picture.

## Step 4: water
Every line of METRE has its own face within 300 m: seven corners across, a row a metre, laid square by square into a pool of its own. **The land's river paint gives way only as far round as all water has come,** so a late square is flat paint and never a dry bed. A stream in a greater one's bed has no face of its own; a stretch without a bed in the ground as drawn has none, as before. At the landing it is the same river as the bench tool's (`stills/landing-17.png`).

## Step 5: three other worlds
`stills/worlds.png`, each bare and with what is made, from 1.7 m and from 12 m; each world from nothing (its ball, its rivers, its land). **The same code and laws, no number set by hand.**
| World | what one sees | squares | things |
|---|---|---|---|
| `desert:3` | a bar of gravel sorted by size, sand, no trees, hardly any grass: METRE gives it no water for them | 1,188 | 0.71 million |
| `ocean:4` | a wooded bank over a cut wall, reeds at the water | 633 | 1.89, full; far trees past 192 m and stones past 169 turned away |
| `temperate:11` | open wood, a stream with shrubs | 922 | 1.78 |

## How it is made
- `round/things-made.ts`: the valley's sums, asked of the ground as it is drawn (METRE's layers and the river's bed); one square's things as finished rows, tiles, roof and water.
- `round/land-helper.ts`: the land's two helpers take these squares too, a slice between two pieces of land. No second set of threads.
- `round/things-held.ts`: the page's side: what is wanted, in which order, where it lies in the pool, what goes. `round.helpers = new LandHelpers(...)`, `round.anywhere = true`, and near things begin by themselves wherever one comes down, in a new frame if that is over 15 km off.
- Ten classes, each in squares of its own size and as far as it is told: far-off trees and great stones 640 m; whole trees in three shares, by how far off a branch or leaf is told, 128, 82 and 56; stones and tufts by size 215, 118, 62, 32 and 18 m; water 300.
- **The frame's directions go along with the eye** (`stand`): only its counting of metres is the place's own. In a frame that stays as it was, the ground 8 km off lies 5 m too low, and no shadow is right there.
- Where the pool is full one limit says what isn't asked for, so who stands still in a thick wood comes to rest.
- A fallen tree rolls until it lies: the valley's law laid it by foot and tip alone, and over a hollow it hung up to 1.7 m in the air. This is the one law I changed.
- **Whoever hands over a square of level 8 must hand METRE's trees and great stones with it** (`Square.stands`: two lists, life, dry, the world's number). Without them its ground stays bare.

## Lines touched in files of other lanes
- `round.ts`: the import of `landHere`; the field `anywhere`; in `draw` one statement before `if (this.near !== null)`.
- `near.ts`: `Part.come`; `Things.water.index`; the imports; the field `held`; `card.index`; `takes`, `end`, `flowed` new; first line of `prepare`, and `E` there (`held.stand`); `shaded` (takes the roof of `held`); in `start` the two lines of the water's index; in `face` and `water` one condition each.
- `call-up.ts`: in the constructor the size of `ages` and `loose` (a pool has more room than tiles just now); in `list` the line `need *= 0.9995` (over `come`); in `begin` an empty pool isn't sent; `rowsLaid`, `end` new.
- `shade.ts`: `roof` is no longer readonly; in `tell` the roof's middle (`uRoofAt`) and no bending of the ball where `axes` are given; `axes`, `end` new; in `prepare` the line of `this.eye`.
- `roof.ts`: the field `middle`; in `ROOF_WORDS` the uniform `uRoofAt` and the reach (0.43 of the sheet's width, was 0.498: 275 m instead of 319).
- `bed.ts`: `among` is exported. `squares.ts`: `Square.stands` and its import.
- `land-helper.ts`: the imports; `LandAsked.things`, `LandMade.things`; in `LandHand` all from `things` to `goOn` (what was `goOn` is `piece`); in `LandHelpers` `onThings`, `got`, `saidThings`, `wishThings`, two lines in `hear`.
- Bench: `Temp/round-ground/world.cjs` and `stage.cjs` hand on METRE's trees and great stones (after all that was in the file before); `build.cjs` three files more, `stage.cjs` the script at `/code.js`.

**Joined:** `origin/main`; `claude/choose-land`'s helpers; and at the end the newest `claude/round-ground` (`b88dc8033`). By hand: in `near.ts`, `round.ts`, `squares.ts` and the bench's `stage.cjs` both sides had added a line at the same place: theirs stands, mine beside it. Earlier: `globe.ts` (both imports), `read.ts` (`kindsSteps` counts with `sampleBare`, as the line does).

## Proved: `node Temp/check-things-anywhere.cjs` (three and a half minutes), `--plants` (six): ten claims, 19 faults
| Claim | Found | Its fault, planted (each seen) |
|---|---|---|
| PORT: the sums are the valley's | 46,026 things by both, 0 unlike | gravel by another size; a branch lets go later |
| SAME: among others, all alone, in the other order, byte for byte; no neighbour asked | 38 squares, 76,261 things, 0 unlike | a tree shaded only by those grown before; two trees with one number; a neighbour read |
| BORDER: a great square and its sixteen | 28,659 things, 0 twice, 0 lost | the far side counted in; a strip nobody's |
| STANDS: each foot on the ground as drawn | 36,256 feet, 99 in 100 within 7 cm; 54 in the air, 0 in deep water, 0 on a wall; 49 fallen trunks, the worst 55 cm off | the river unheard of; a fallen tree by foot and tip alone |
| WATER | 837 rows: 0 on dry ground, 0 edges in the air, no crack where a river goes on in the next square, none broken off | each stretch laid across by itself; a stretch counted by its lower end |
| LOST: helpers gone | from the first: no cell unlike the bare land, river paint and all; half way: 42 squares stand, no hole, no error | the land leaves its rivers to water that never came |
| SEEN: beside the packed landing | mean colour 62 88 45 and 62 87 46, roughness 12.9 and 12.7 (bare 3.4) | the list knows only the tiles there were at the start |
| BACK: off by itself to another place and back, in another frame | 1.2 cells in 100 differ | the old frame kept; a frame that stays level; dice by the frame; what was turned away wished for again |
| LATE: the line's standing fall; a walk | nothing lacking within 201 m; within 297 m | far trees first |
| THREAD | walking 0.1 ms, one in a hundred over 0.6; falling 0.5, 7 in 100 over 1. The claim allows 17 in 100 falling: the brief's millisecond isn't kept there | all classes looked round for in each picture |

**What the claims found in my own work:** SAME: two different trees can have the same short number, and a helper that remembered grown trees by it gave one the other's crown, by the order they were asked in. LOST: with the helpers gone the page still spoke to them, and broke. BACK: the shadows of a frame far off, and a page that never came to rest in a thick wood, wishing again for what it had just turned away. And one that none of them saw, so SEEN was added: after joining the line everything made was counted as drawn and nothing was there.
`claude/choose-land`'s own check on this code: 15 of 16 claims hold, TURNING is red (point 10).

## To run it
Once, some five minutes on four cores: `node -e "const W=require('./Temp/round-ground/world.cjs');require('./Temp/land-record/ball.cjs').ready(W).then(()=>process.exit())"`, `node Temp/round-ground/fall.cjs`, `node Temp/round-ground/things.cjs`. The pictures also want `Temp/round-ground/out/fall-squares.json`, the names of all squares made. Then `node Temp/things-anywhere/landing.cjs`.
`late.cjs FALL10` (or FALL7, FALL13, WALK, RUN), `places.cjs`, `ROUND_WORLD=ocean:4 node Temp/things-anywhere/world.cjs`. One at a time: they are timed, and a crew that grows land takes the whole machine.
