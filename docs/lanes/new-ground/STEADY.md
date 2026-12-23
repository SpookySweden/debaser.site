# STEADY: why paper glitches when it moves, and the one way of drawing in which it can't
For piece A: read it whole. The law, the limits and the costs in force are in BRIEF.md; this is the why, the faults to look for, and what of the old code stays.
Bench, to read and run, never to merge: `Temp/paper-steady/` on `claude/think-paper-steady-853335`, 0161a419 or later (`net3.cjs` the drawing, `run.cjs` and `meter.cjs` the motion, `kept.cjs` one land at every height). Its `README.txt` says what each file is.

## 1. What the eye sees in film 4 (green 0 to 10 s, sand 10 to 17 s, evening 17 to 25 s)
Worst first. "Part" is how much of the picture it lies in.

| # | When | Where | What the eye sees | Part | How bad |
|---|---|---|---|---|---|
| 1 | 11 to 12.6 s, 15 to 16 s; also 1 to 3 s | the whole sand plain | whole lines slide over the land, two melt into one, one splits into two, while the land under them stands still | a third to half | worst |
| 2 | 18.77 s, and again going up | the night side | from black to dark blue with white lines on it, in one picture | 15% of the land | worst, but one line of code |
| 3 | 3.5 to 6.8 s | every wall round the lake | a wall is cut in blocks, lit pink beside near black; the blocks come, go and swap places | 5 to 10% | very bad: it is in the middle and all the time |
| 4 | 4 to 6.8 s, 21 to 23 s | the far shore of the lake | the wall's foot has teeth, posts and notches, others in each picture | 2% | very bad |
| 5 | 3.3 to 4.5 s, 6.3 to 7.3 s | the mountains | they grow out of the ground, get another number of steps and another outline | 10% | bad |
| 6 | 3.4 to 3.6 s | the peak | its bands are pink, grey, cream in one picture and cream, pink, red in the next | 3% | bad |
| 7 | 6.5 to 6.8 s | the second peak | another hill in every picture: a box, a bowl, a chimney | 2% | bad |
| 8 | 2.8 to 3.3 s, 7 to 7.5 s, 19.4 s | the ring of land under the horizon | black and dark red dashes that flicker | 3% | bad |
| 9 | 4 to 6.8 s | the skyline, left | green and blue crumbs, brown dots | 1% | middling, but against the sky it is seen at once |
| 10 | 4.5 to 6 s | ends of the green walls by the water | upright slivers of light one cell wide; a hairline that breaks up | 1% | middling |
| 11 | 5 to 6.5 s | the near island, right | a dashed line on flat grass; the shade over the wall has teeth; blue flecks beside the shore | 2% | middling |
| 12 | 0 to 3 s, 8 to 12 s, 16 to 18 s | from orbit | one line is white, then black, then white with hard cuts, and the cuts wander; small loops flash up and go | all of it | middling, but it is most of what one sees from far off |

## 2. Why (each shown on the bench or in the code; `terrain/` 217d24d2)
**The meter.** Film 4's three flights are flown again; the land under every cell is followed from one picture to the next. POP: the cell's ink is nowhere within one cell of where that land was a picture ago. BLINK: a pop that is gone again a picture later. A line that crawls by a cell with the land is neither. Then one thing at a time was taken out of today's drawing.

| Green flight, % of the land: pop / blink | orbit to 0.3 | 0.3 to 0.05 | under 0.05, moving | sliding low |
|---|---|---|---|---|
| today | 1.28 / 0.46 | 1.26 / 0.32 | 2.43 / 0.82 | 0.38 / 0.06 |
| land asked every 3 cells, not 6 | 0.79 / 0.23 | 0.97 / 0.22 | 1.41 / 0.37 | 0.41 / 0.08 |
| every 2 | 0.64 / 0.17 | 0.91 / 0.20 | 1.19 / 0.31 | 0.46 / 0.11 |
| one step between sheets, always | 1.18 / 0.39 | 0.92 / 0.16 | 2.06 / 0.68 | 0.30 / 0.04 |
| no beds | 1.28 / 0.46 | 1.09 / 0.29 | 2.10 / 0.67 | 0.36 / 0.05 |
| every wall one light | 1.10 / 0.39 | 1.19 / 0.30 | 2.30 / 0.77 | 0.35 / 0.05 |
| no shadows | 1.27 / 0.45 | 1.25 / 0.31 | 2.35 / 0.79 | 0.30 / 0.04 |
| far land not read broader | 1.27 / 0.46 | 1.27 / 0.32 | 2.74 / 0.97 | 0.46 / 0.07 |
| finer land not faded in over time | 1.31 / 0.47 | 1.26 / 0.32 | 2.42 / 0.82 | 0.38 / 0.06 |
Sand, orbit to 0.3: today 2.07 / 0.74, every 2 cells 0.81 / 0.23, one step 1.35 / 0.47.

**Is it "a height read a hair differently moves an edge by a cell"? Half.** The heights in the tiles are steady. What differs is the net of samples: it is pinned to the SCREEN, six cells apart, and the land between is a curve drawn through whatever sixteen samples lie round a block. When the view moves, the net lands on other places, the curve is another curve, and every edge cut from it moves. That is half of all pops and 60% of all blinks (faults 4, 6, 7, 8, 9, 12). The other half are decisions that depend on the view:

| Cause | Where in the code | Makes |
|---|---|---|
| A. The land is asked on a net fixed to the screen, and drawn in blocks of it | `PAPER_STRIDE` 6, `patchOf`, `crestBlock`, `kindsOf` | 4, 6, 7, 8, 9, 12; the bricks in the sea at the horizon (haze by the block) |
| B. A new edge LEAVES an old one and walks across the land to its place | `split`, `cellAt`: `middle = low + turn * thin` | 1 (the whole of it) |
| C. A wall is decided along the SCREEN: which columns are one run, whose middle sheet, whose light; lit or dark by a sign, so near nought it flips | `drawWalls`, `middleOf`, `wallInk`: `lean < 0 ? LIT : DARK` | 3, 12's hard cuts |
| D. A wall's bed is its SHEET's number, so when sheets fork a wall changes colour | `bedAt(base)` | 6, and half of 3 |
| E. The picture is painted on smooth land and each cell then set down some whole rows (`drops | 0`), column by column | `paperStand` | 4, 10, 11 |
| F. The land itself grows as the camera comes down | `paperRise`, 0.1 to 0.015 radii | 5 |
| G. Every fifth line is thick, counted in steps: when the step halves it is another line | `NUMBER % HEAVY` | part of 12 |
| H. A thing switched on, not brought in: the night's inks | `starIn > 0 ? starPal : nightPal`, and `darkInks` | 2 |
| I. A line drawn although it is too weak or too thin to be one | `lineOf`, `STANDS_FROM` | 10, 11 |
Not causes that count: tiles arriving late, shadows.

## 3. THE ONE WAY OF DRAWING: the net lies on the land
Today a net of samples hangs on the SCREEN, and the land is drawn through it. Move the view and the net lands on other places. That net is also why today's drawing is affordable: it asks 1 cell in 36. So it is not thrown away. **It is laid on the land instead.**

The land's own tiles (`tiles.ts`, as they are) are cut in sixteen patches a side, about five to ten cells each. They are set down from the nearest to the farthest:
- A patch with no edge in it is one flat piece of paper. Four corners, one ink.
- A patch with an edge is **snipped straight through** where the edge crosses its sides. A height's step, a shore, a shadow's border, a light's border are all the same thing: a number that lies smoothly over the land, and a value where the paper is cut.
- Every column of the picture is filled upward once. What is nearer hides what is behind; where the land rises, the gap is a wall. No second pass, nothing set down by whole rows.
- The snips are kept with the tile. A picture only sets them down.

### Five laws
1. **AN EDGE IS A PLACE.** Where it lies comes from the land alone: never from the camera, the screen, the column, or what is drawn beside it.
2. **NOTHING WALKS.** A new sheet rises where it belongs, from nothing: the wall between two old ones grows while theirs shrinks. (`rise`; it takes the place of `split`.)
3. **ONE MAP GLIDES INTO THE NEXT, by how far off the land is and by nothing else.** Every tile keeps its parent's heights at its own places. Between the two it is a part of each, evenly over most of a doubling. An edge moves by the couple of cells the two maps differ by. Never two maps at once: I drew that, and it is a double picture.
4. **WHAT CAN'T BE DRAWN STEADILY TAKES THE INK ROUND IT, by degrees.** A wall under a row is its sheet's ink, under two rows half its own. Never a dash, never a hair.
5. **AT REST NOTHING CHANGES** but what the world itself changes: the sun (shadow and light are cut anew a few tiles at a time) and life.

### What each old fault becomes
| Fault | Law | How |
|---|---|---|
| 1 lines slide | 2, 3 | no `split` |
| 2 the night jumps | 5 | the night's ink comes in by how much starlight there is |
| 3 walls swap pink and black | 1 | a wall's light is its patch's, off the land's broad lie, in five tones: it turns round a hill step by step |
| 4 teeth, posts | 1 | walls are the gap between two pieces, not columns decided one by one |
| 5 peaks grow | 1 | the land is as tall from everywhere. From orbit that is two cells, so it was never needed |
| 6 bands swap | 1 | a bed's colour goes by its own height in the land, whatever sheets there are |
| 7, 8, 9, 12 | 1, 4 | no net on the screen, no blocks |
| 10, 11 slivers, dashes | 4 | |

### What I tried and threw away
| | Steady? | Cost | Why not |
|---|---|---|---|
| Every cell asks the land, two maps gliding (`cured.cjs`) | yes, prettiest from above | 2 to 3 times what there is | cost |
| Two whole maps fading into each other (`maps.cjs`) | walks least from above | the same | a double picture while they fade, and in a dive the fade is so quick it blinks |
| Edges with no firm place drawn fainter | no: more come and go | | |
| Big blocks of the screen asked once (`lean2.cjs`) | yes | 2 to 3 times | the screen's blocks and the land's edges don't agree |
| **The net on the land (`net2.cjs`)** | **yes, but for the night line from orbit (5)** | **two thirds of today's near the ground at 600 x 323, about the same at DOT 5** | this is the one |

### Two traps, each cost me an hour
- **The order of the patches goes by the place the picture's columns run from**: where a line from the eye straight down the SCREEN meets the land. Not the place under the camera. By that one, columns at the sides cross two patches the wrong way round, and every shore has teeth.
- **Which side of a snip is nearer is asked of its LINE** (carry the number on, straight, to that same place: over the cut, the high side is nearer), not of the slope. On a cube's face lines through the world's middle are straight, so it is exact.

## 4. What I took from others
- **Tonal art maps** (Praun and others, 2001): every stroke of a lighter tone is also in the darker one, in the same place. Law 2.
- **Smooth vario-scale maps** (van Oosterom and Meijers, Delft): a small change of scale must give a small change of map; steps in the scale are what jumps. Law 3.
- **Geomorphing by distance** (CDLOD and what came before it): each finer net knows where it lay on the broader one. Law 3, how.
- **Temporal coherence** (Benard, Bousseau, Thollot, 2011): flat look, motion with the thing, and nothing sudden pull against each other; one must say what is given up. Given up here: detail as fine as the cells.
- **Lit contours** (Tanaka's maps, from memory, not looked up): a line's strength goes with how squarely it faces the light, so it never flips from white to black.
- **Pixel art in 3D** (forum answers, and "Texel Splatting", arXiv 2603.14587): in perspective no snapping of the camera keeps cells still; what stays still must be a place in the world. Law 1.
I read the papers' summaries, not all of them whole.

## 5. The twelve, against `paper-fast`'s last code (by eye, but where a number stands)
| # | Fault | In the newest code |
|---|---|---|
| 1 | whole lines slide over the sand | **there** |
| 2 | the night side lights up in one picture | **there, the same** |
| 3 | wall blocks swap light and dark | **cured** (its own count: 1.31 to 0.13%). A few blocks of another colour stand still |
| 4 | teeth and posts at the lake's wall | milder, there |
| 5 | peaks grow and change shape | there |
| 6 | a peak's bands swap colour | there |
| 7 | the second peak another hill each time | milder, there |
| 8 | broken dark ring under the horizon | there |
| 9 | crumbs on the skyline | there |
| 10 | slivers and hairlines | one-cell slivers gone by its count; pale upright strips and the hairline still there |
| 11 | dashes and teeth on the near island | there; the wall now has upright stripes too |
| 12 | orbit lines flip white to black | there |
Measured from film 4's code to the newest: under 0.05 radii POP 3.12 to 2.43 on green, better; above 0.05 worse (1.02 to 1.28, 0.92 to 1.26): the wider samples, as its report says.

## 6. WHAT OF PAPER FAST STAYS
**Stays**
- `paper-sheet.ts`: the smooth ground over a tile (height, kind, how wet). The net is cut from it. (`COVER` too: the door for what covers the land.)
- `paper-shadow.ts`, whole: how high the shadow stands over a place, a row at a time inside a fixed share of the picture, again only when the sun has moved it a cell. The net reads it as one more number to cut at.
- `tiles.ts`, the helper threads, the asking ahead (`paperAhead`).
- `inkOf`, `cool`, the beds' inks, the haze, until FITS' inks take their place. The lake's three depths: the net has one tone, take theirs.
- The switch, `trip.cjs`, and the checks: `check-paper-fast`'s count of the work, the sun, the lake; `check-paper-land`'s claims on night, cloud, depth. Its claims on slivers, tones and the rise are then the meter's.
**Goes, once Luke has said yes to the new film:** `samplesOf`, `paperHeights`, `patchOf` and its curves, `landBlock`, `sheetsBlock`, `mixedBlock`, `waterBlock`, `crestBlock`, `shoreWall`, `paperStand`, `drawWalls`, `split`, the fifth heavy line, `paperRise`. That is the painting, the heights and the walls: the dear part.
**Careful:** clouds, glints and the second sun read the engine's six-cell samples. They keep them; the ground no longer asks.

## 7. Piece 0, by itself: the night
`globe.ts` takes `starPal` the moment `starIn > 0`, and drops `darkInks` at the same moment: 15% of the land in one picture (film 4 at 18.77 s, still so). Mix one into the other by `starIn`, wherever the two are chosen between. Look whether the ground that is live has it too.

## 8. Left in the bench's pictures: don't copy
- A thin fence of dark posts on the far right shore, low down, for a few pictures at 5.6 s.
- The night's line in small squares. Lakes in one tone. No glints, no clouds, no second sun, no moon.
- A kind's border goes by whole patches (snow from orbit has square teeth): snip it like the rest.
- Shades of blue-grey where a stream meets the lake.

## 9. One land at every height: what was tried
The count over three falls (green, sand, ice), `kept.cjs`: 10 large pieces go and 11 come from nowhere, 10 of these water. STEADY's reading, not shown: a broad tile isn't made from the finer ones, it asks the world's formula by itself, more broadly, and a small lake is there in one answer and not in the other.
For the side of a step two cures were drawn and thrown away, at no other cost and as steady: one map read only by the tiles as fine as it (`net4`: broader tiles still show the tower), and the side handed down from the broadest map (`net5`: nothing small can grow in, the peaks' tops are gone). What stands in BRIEF.md, one function of the place for EVERY tile, is not drawn yet.
