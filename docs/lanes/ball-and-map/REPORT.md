# THE BALL AND THE MAP: report

**Kept:** the line's ground, heights, kinds and coasts; its shading toward night; its rim of air; everything below 700 m a cell. **Better:** from space down to some 230 km the land is a printed map: sixteen inks, three lights, hard edges, a pale rim round every coast, lines of height, rivers whole to the sea; and it falls without a pop.

- `stills/1-ball.png`, `stills/2-map.png`: left the bar, right now, cell for cell. (Another world than the bar's, so other coasts: the board's own world, landing and hour.)
- `stills/3-fall.png`: twelve moments of the fall, 8,000 to 100 km. `films/fall.mp4`: all ten seconds.

**Newest: the bettered brief and the feedback of 12:06, 12:09 and 12:17Z are in.** Steepness against the TRUE land, told in one place (60 times at 25 km a cell to 10 at 3.5, evenly over to the line's by 900 m) · the slope read some three cells each way, with a round weight, for by a plain mean the ribs broke into crumbs · rivers by rained land from 16 cells · lines of height from 23 to 3.5 km a cell, which stand decided on the ground · the pale line in whatever water lies there · shade near the night side gives way by up to 70 in 100, so one sees into it · the rim's glow is a line · islands of one ink under some sixteen cells gone, and they come in from their middle. **Whole in this push:** ball, map, fall, handover, check.

## What isn't right
1. **The strip of meadow beside rivers in dark woods is missing** from the ball and on the map. The shares have it only from level 3 on (a cell under some 1,800 m); there it shows. I drew none of my own.
2. **From 8,300 to 4,600 km small meadows come into the woods** (some 3 in 100 of the ground): a sample of level 0 is 100 km wide and has one ink. With shares that say more than their leader it can't be better.
3. **Over this world's steepest snow there are few lines of height:** by the brief's own rule none stands where the next is under 18 km off, and these ranges are steeper than the bar's. A line shorter than 14 cells isn't looked for: a look can't count a line's length. The heavy fifth line is as thin as the others and only darker, as the brief says ("a cell wide"); in the bar's pictures it looks wider.
4. The rim of air is a little wider than the bar's one row of cells: it is the line's own, less what lies straight under one.
5. **No time from a card.** By software the map takes 0.5 to 0.8 of what the line takes for the same land; reckoned for the small chip in "Cost".
6. **`origin/main` of 12:05Z is not in.** It clashes with `land-record` in `terrain/globe.ts`, `terrain/read.ts` and `Temp/check-terrain-dusk-sea.cjs` (two ways of counting a world's kinds). Both are other lanes' work, and I didn't guess. In are main of 11:37Z, `land-record` of 12:01Z (f42e8b453), `round-ground` of 11:34Z.
7. Tried on one world, one landing, one sun. The board (`claude/land-board`) had no branch yet when I looked.
8. 70 MB more on the card (sheets and ways 28 each for 400 squares, though only levels 0 to 3 have any; the broad land 13): a smaller store of their own would save some 35.

## Proved: `node Temp/check-ball-map.cjs`, `--plants` (a minute and a half each)
| Claim | Found | Its fault, planted |
|---|---|---|
| No cell's ink lies between two | none of 419,881 on ball, nearer and map | inks averaged where they meet: 308 in 1,000 |
| Family first, then kind; no crumbs | 35 meadow, 33 broadleaf, 32 needle is broadleaf | the leading kind alone: meadow |
| Three lights by the eye's count | 1.5 lighter, 1.65 darker, none over 250 | 1.8 |
| Edges done within one cell, of 100 | ball 62, map 58 (the bar 70 to 73, the line before 21 and 34) | inks averaged: 58, 43 |
| A kind has one ink on ball and map | one table, and the pale line in the water | a tenth lighter below 9 km a cell |
| The rim is two cells or more | 3 in the middle, 344 places | 1 |
| Rivers are there, whole | 2,697 of 2,697 stretches | 84 |
| The fall: no border moves by over a cell | 300 pictures: at the most 1.7 cells in 1,000 | the tear hangs on the screen: 15 |
| The joins above the handover, in 100 | 2.7, 3.4, 3.8, 2.6 | one level names its own kind: 28 |

- **The brief's "15 of 100 edges" names no rule I could find**, so CRISP counts its own way (`Temp/ball-map/edges.py`: of the places that change by over 40 of 255 within four cells, those where one step holds nine tenths of it). Compare within this table only.
- **The joins** let an edge lie a cell off. Cell by cell they are 12.8, 15.2, 12.6 and 12.9; the line's own, from the same eyes, 12.2, 6.7, 8.1 and 4.7 (with an edge a cell off 3.1, 0.6, 1.2, 1.0). So **they are inside the brief's 5 only by the softer count, and worse than the line's by both, but for the first.** The coasts' rim and the rivers are as wide on the screen at every height, so they never lie alike; and snow beside needle wood is a wider step than two soft greens.

## Where it ends
From 1,700 to 800 m a cell each kind's ink goes evenly to the line's own ink for that kind, deep sea and shallows to its sea, and the air comes back. At 700 m a cell a node goes over whole. No square shows any more. **What is left:** the line has no pale rim, so it fades there; and the three lights become the line's one soft one, which shows on steep ground, not on plains.

## The line's own older check
`Temp/check-round-ground.cjs` over this branch: FACES, BED, AIR, GROUND, LOST, GRAIN, SQUARE hold. PLACES is red by a hair (from 160 m 4.1 in 100, its bound is 4) and **was red before my first line**, on the bare join of the two branches. RESTOF_CHECK One line of that check is mine: PLACES catches its corners out of one program, so the map's is left out there.

## Cost
| By software, the land alone | ball | 4,600 km | map | 700 km | 270 km | 106 km |
|---|---|---|---|---|---|---|
| the map against the line | 0.75 | 0.62 | 0.57 | 0.58 | 0.52 | 0.82 |

**Reckoned for the small chip, by its price of 0.13 to 0.15 ms a reading** (`docs/lanes/round-ground/TIMES.md`): 10 readings a cell, 15 while a finer square comes in: 1.3 to 2.3 ms on top of the bare 1.3 to 1.4 ms of the land, so **some 2.7 to 3.7 ms for land and map together** (6 allowed; the stand-in took 3.3 to 3.8). While all of it is map each cell is looked at once instead of four times, which should save more; that isn't counted in. Making a skin costs what it did or less; at the most two in a picture, as before.

## How
- `terrain/round/paper.ts`: the table (turned with the sun's heat by `litBy`), family first and then kind out of a sample's shares, two inks a sample, for afar and for near, with detached crumbs of eight and of two samples gone, a second skin (the sheet: ink, broad slope, way to the coast) for levels 0 to 3, and the look.
- An ink is a number and is never averaged: a look weighs the four samples round it and the parent's four, and takes the leader. Edges are torn by moving the place that is asked, so a border bends and never breaks into crumbs.
- The three inks of a kind are worked out beforehand; the look only picks one.
- Light and shade come out as the bar has them: on open ground 16 to 19 of 100 cells in shade, 64 plain, 17 to 19 sunlit (the bar's soil: 14, 73, 13), counted before the ribs were made finer.
- **Rivers:** a square keeps the step from each sample to its nearest river, which goes evenly through nothing at the river's middle, so one smooth reading finds a line far narrower than a sample. Levels 0 and 1 had no rivers at all: they are collected once from level 2 (`Temp/ball-map/courses.cjs`, 35 s for a world).
- **Lines of height** are all told from level 1, read over some 90 km, so a line is one curve for good.

## Every line touched, for the lanes beside this one
- `words.ts`: one import; `patches` moved, unchanged, into a constant `PATCHES` just before `landF`; in `PROGRAMS` two entries, `sheet` and `paper`.
- `round.ts`: one import; in `Look` `paper`; in `card` `sheet`, `sheets`, `sheetFrame` and where they are made; in `bake` the fourth byte of the kinds and the block before "The skin itself"; the new `onMap`; in `land` the sorting (nodes by drawing, then by mesh) and the loop over the two programs, in which the line's own part stands unchanged.
- `round.ts`, since: `ways`, `wayFrame`, `broad` beside the sheets, `broadAt`, the fourth number of `places`. `words.ts`: `ways` and `broad` in `PROGRAMS`; the map's own corners hand on `vLie`.
- `round.ts`, last: in `draw` the two lines that choose where it is drawn (`map`, `on`); in `bake` levels 0 and 1 make the sheet alone, and a sheet isn't made again for the sun; `Skin.map`; the grain's picture has two numbers a place (`chancePairs`), of which the line's words read the first, as it was.
- `look.ts`: one import, `paper` in what `lookOf` gives. `squares.ts`: `Square.paper`, `Square.courses`.
- `Temp/round-ground/world.cjs`, `stage.cjs`: the bench hands each square's inks over.
- **How the two lines were joined** (`land-record` and `round-ground`): both sides kept; the kinds and cuts of the one, the shade square, the small grain picture and the looked-up squares of the other.

## To run it
`node Temp/ball-map/eyes.cjs` once (the land; four minutes), then `node Temp/ball-map/still.cjs ball,map [--was]`, some ten seconds.
