# THE WEAVE, C: the sheets themselves
**One rope, one matter, from depth 1 to 5, and the same law at places thrown by dice.** `Temp/WEAVE-C/stills/`:
`five.png` and `3-and-4.png` (original left, this right, enlarged below each) · `sides.png` (0, 30, 60, 90 degrees and from near its end) · `five-from-45.png` (original, the same rope from 45 degrees, **an ordinary place**) · `ten-by-dice-3.png`, `ten-by-dice-4.png` · `film.mp4` (20 s: past the rope to depth 5, then once round it) · `numbers.txt`.

## What isn't right
1. **Inside a great knot depth 5 burns out white** (`five-from-45.png`, lower right; 4.5 white cells in 100 against 0.2), and such a picture took a minute and a half to draw, with other work beside it. The ink's scale ends far below what lies there. Not mended.
2. **At three of ten places by dice depth 4 runs out of cloth** (below).
3. **Not for the page as it is:** Python on a bench, far too slow (below). Lane A's kernel gathers; nobody lays down fast yet.
4. **Depth 1 has too many threads:** 0.89 in ten cells against 0.57. They come from the page's own block of ripples; the cloth's `calm` can't reach them (tried: no change). It would take a change in what the page has.
5. **Depth 2:** the rope is several strands side by side now, but mostly rose where the original's is gold. At the ordinary place it is gold.
6. **Depth 3 is an exception to the law of the cloths** (below), set by eye. Its threads are thinner than the original's, it has hardly any full white, and some loose dots are left below the rope.
7. **From near its end** depth 4 is over-lit (5.1 white cells in 100 against 2.2) and the gathered piece ends in black at the left.
8. **Its planes come from one rope looked for,** or from where the dice and the steering led; not yet from a list the web makes itself (lane B's).
9. **At depth 5 only 0.6 of the matter is there:** much of what lies there began outside the innermost cloths.
10. **One ripple has two strengths:** the cloths have the finer ones stronger (`fine` 1.15 a step), the coarse web that pushes them does not.
11. Cloths don't feel one another's fine threads, only through the coarse web, four to six cells wide. A true limit of this way.
12. A flight straight through a cloth was not tested.

## The laws, for the page
1. **Which cloth at which depth.** At a depth one sees that depth's own cloth. The finer one's dots set out from their places in it there, and have arrived half a depth on (lane B's glide). Any earlier is wrong: at depth 2 it draws the rope's strands into one line, at depth 4 it leaves loose dust in the rope. **That was the dust.** Exception, by eye: at depth 3 the finer one is there already, for with its own alone the rope is one smooth stroke. (`COMES` in `fall.py`.)
2. **How much a cloth counts** for the eye: by the tenth power of how squarely it faces it, all shares summing to one. So one or two of the six carry a picture; the rest need not be drawn (under 0.004).
3. **A dot's weight** goes by how far from the rope's middle it began: root of (1 + x²) over (1 + (x / 3)²), x = pi / 3 times that distance over 0.6 of a picture.
4. **Galaxies:** 0.8 for each original one, times that weight; that makes 44,000 to 53,000 in a picture of depth 4 (reckoned from 33,000 to 40,000 counted at 0.6; the original 50,663). Between 3 and 4 their light grows by the square of nearness.
5. **`calm`** at depths 1 and 2: ripples under 0.003 of a picture (one cell) are smoothed away before they fall in. More, and the hollows go empty (0.007 tried).

## The numbers
Lane A's ruler (`ruler-a.cjs`; mine beside it in `numbers.txt`). **Bold:** more than a fifth off.
| | threads in ten cells | width | gaps | followed | over 0.9 in 100 |
|---|---|---|---|---|---|
| depth 1: original / C | 0.57 / **0.89** | 3.4 / 2.8 | 0.56 / 0.54 | 18 / 16 | 0.12 / **0.06** |
| 2, from 60 | 0.90 / 0.89 | 2.9 / 2.6 | 0.56 / 0.58 | 32 / **24** | 0.15 / **0.11** |
| 3, from 0, 30, 60, 90 | 0.93 / **1.17**, 1.10, 0.87, 1.07 | 4.1 / **2.7, 2.9, 3.3, 3.2** | 0.62 / 0.60 to 0.61 | 39 / 42, 42, 33, **30** | 0.14 / **0 to 0.02** |
| 4, from 0, 30, 60, 90 | 1.28 / 1.25, 1.10, 1.39, 1.35 | 2.4 / 2.2, 2.2, 2.0, 2.1 | 0.57 / 0.59 to 0.66 | 24 / **34, 53, 47, 48** | 2.21 / **1.5, 1.3,** 1.8, 1.8 |
| 5 | 0.68 / 0.71 | 2.7 / 2.4 | 0.57 / 0.56 | 24 / 26 | 0.20 / 0.22 |

At depth 4 threads can be followed twice as far as in the original. The two rulers find different axes and differ in the count; neither beats the eye.

## Ten places by dice
Dots of all the matter there is, thrown once, none left out; then steered as somebody does who goes for the thickest he sees (`dice.py`). One cloth each, the one that faces the eye.
- **Depth 3: all ten stand:** ropes of gold strands, knots with their glow, a closed net. Threads in ten cells 0.59 to 1.09 (original 0.93), white 0.01 to 0.14 in 100 (0.14).
- **Depth 4: seven of ten.** At places 1, 5 and 9, the greatest ropes, **the cloth runs out:** ragged edges and black beside them. What lies there came from farther than the cloth was wide (4.4 pictures, the same everywhere). Counted: of the cloth's long edges 0.55, 0.55 and 0.77 lie inside the picture there, and 0.00 at the other seven; that is a test the page can make as well. It needs a width that goes by where the matter came from; `frame` in `cloths.py` already tells it (`far`), it isn't used yet.

## The film
480 pictures, drawn one by one. `jumps.py` (lane B's check): the change from one picture to the next is never more than 1.04 times its neighbours'; the whole light's biggest step is 0.91 of 255. A planted flash gives a step of 17.2 and is found at its picture. It found a real one: the galaxies came on within a few pictures at depth 3.2 (steps of 1.4 on end). Now they grow as things do that come nearer, by the square of the distance.
0.8 cells in 100 flash for a single picture (1.9 at most): the galaxies are single cells and hop from cell to cell as one moves. Not tested: a flight straight through a cloth.

## What it costs
The better of two passes, one thread, nothing beside it (`costs.py`). 76 million dots in all cloths.
| ms a picture | depth 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| 384 cells wide | 670 | 520 | 1,480 | 2,110 | 3,210 |
| 600 | 1,060 | 1,140 | 2,460 | 3,400 | 5,390 |

The page can bear 12. Gathering a cloth: 18 s (depth 1) to 100 s (depth 5) with three at a time on four cores. Lane A's kernel has it at 3.1 s on one core.

## How it is made
1. `web.cjs`: the page's own coarse web (`web-zoom.ts`, growth 1) about a place on a rope. Its push and its flow at every step are written out. 15 to 32 s for a depth.
2. `cloth.py`: one flat piece of the even beginning, one and a half to three million dots. The coarse web pushes it all three ways: that bends, tilts and gathers it in real space. What that web's mesh can't hold, the cloth's own gravity does, on a mesh about half a cell wide. The ripples are the web's own.
3. `nested.py`: the same planes at every depth, a finer piece set into each coarser one. Six contain the rope, 30 degrees apart, one goes straight across it.
4. `fall.py`: draws all of it from anywhere, with true perspective. `look.py`: the originals' own laying down of cloth, scale, inks, hot gas and galaxies.

## What was found
- **Strips.** What fell into a rope from far apart lies at different heights in it. One flat gravity drew all of it together: short bars, seen along the plane. So a cloth pulls in overlapping strips along the rope, half a picture wide, and what lies close draws together in height as well. After that no bars were seen from the sides looked at.
- **Threads, fewer beads:** what lies thicker than one and a half times the even pulls by its logarithm. It stands for the push back of pressed gas; the number is taken by eye.
- **The close net comes from strong finest ripples,** which gather first and are then drawn out.
- **A plane seen edge on makes a false rope.** At depths 1 and 2 it looked grand and was wrong. A cloth stands for those beside it, so it weighs by how squarely it faces the eye; the shares add up to one, and to the same from every side round the rope.
- **The matter** (`adds-up.py`): a dot weighs the wedge of the beginning that is nearer to its cloth than to any other. Against the coarse web itself, nothing set by hand:

| | whole | rope's share | hollow's share |
|---|---|---|---|
| depth 3: six by the wedge / three / six at equal shares (the fault) | 0.98 / 1.04 / 0.86 | 1.02 / 1.07 / 1.20 | 0.88 / 0.39 / 0.53 |
| depth 4 | 0.95 / 0.89 / 0.50 | 1.04 / 1.10 / 1.30 | 0.90 / 0.23 / 0.41 |
| depth 5 | 0.59 / 0.58 / 0.13 | 0.81 / 0.85 / 0.99 | 0.56 / 0.40 / 0.33 |

  Lane B found the same at depth 3 by its own sum. **The picture is not that sum:** there a dot's weight is held between 1 near the rope's middle and 3 far out, and the cloth that faces the eye counts for most. With the bare wedge the rope's middle and depths 1 and 2 went dark.
- **The first weighing of the galaxies was wrong:** 72,000 to 90,000 in a picture washed the gold threads to cream.
- **How many walls meet** (`walls-meet.py`, twenty cuts, rings at two and three times the rope's thickness): three at depth 3, two at depth 4. Dots dealt evenly round show none on most cuts. Lane B's own count: four and three at depth 3, two at depth 4.

## Whose is what
**Lane B:** that a finer cloth's dots GLIDE from their places in the coarser one to their own (before, they faded in and threads stood double); that six cloths are needed, not three; the check of a film for leaps. **Lane A:** the ruler that finds the rope's axis.
