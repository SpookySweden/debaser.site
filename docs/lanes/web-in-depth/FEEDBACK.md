# Feedback 1: the shape has been drawn from one true web, and two things in the brief change
Pictures: `look/true-shape.png`, `look/true-shape-turned.png` (20 degrees on), `look/true-room.png`. Bench: `Temp/WHOLE/room.cjs` on `claude/think-whole-1224-c49399` (newer than `start/room.cjs.txt`), `--views shape,room --turn 0,20 --set side=2`.

1. **The box: 2 map widths a side, not 4.** Tried at 4, 3 and 2: at 4 and 3 there are so many hollows that the shape is a busy haze at 216 cells high; at 2 it has long threads and real hollows. So two lattices will do: `A` the whole box, 128 a side (try 256: look and time); `B` the block and a margin about it, 256 x 128 x 128. Without `B` the room is out of focus: `true-room.png` is `A` alone, at 256.
2. **A deep web turns into violet fog.** Added up over its whole depth, the thin stuff between the threads outshines the threads. In the shape a layer's light must rise steeply with how much lies there (about the third power of the look's own scale), and each layer must hide much of what is behind: `steep`, `bright`, `veil` in the bench. `true-shape.png` is still about a third too bright: gold belongs to the knots alone, and hollows must be dark. The look to reach is still `look/21`.

What held, in one universe, at 27:00: one web, no repeat, no line at the edge, thinning out all round; it turns as a thing with depth; the centre hardly shows. At 36:00 it shows as a dim glow. Not tried: the block's own ripples inside the box (the bench deals free ones), cut open, 6 ms, a browser.

# Feedback 2: the first stills and the film, looked at
**The room is right.** Threads, knots, black hollows, near before far: keep it. **The way in holds:** it never cuts. The shape has no line round it. What to mend, most important first:

1. **The centre gives itself away in the shape at 27:00:** the one bright yellow spot, dead in the middle. In the whole it must be hardly to be found at 27:00 and a dim glow at 36:00; only cut open is it plain. Cap how bright anything deep in the shape can get (`a.cap` in the newer bench), so that several knots are its equals.
2. **The shape is crumbs, not threads.** The smaller box (feedback 1) should cure most of it: longer threads and real hollows. If crumbs stay, read more finely between the dots.
3. **A dead straight upright thread** at the left of the shape, whole and cut, at 15:00, 27:00 and 36:00 (turns sheet). It looks like a side of a lattice. Find which one it is, and let your check for lines catch it.
4. **The screen filled:** rows of single dots at the lower left of `fill-27`, and one hair-straight level line at the top. Same cause as you name: read more finely where the cloth is stretched.
5. **Coming near, some threads go soft like a photograph out of focus** (film, about 0:23 to 0:25: a great yellow blur in the middle). Nothing out there is out of focus: let what is that near thin away sooner.
6. **5:00 is almost black.** The web is cold and dim then, but one should see that it is there: about twice the light.
7. The turns sheet cuts the shape off flat at its foot. In every picture the whole must have black round it on all sides.
8. The corner: `1 BILLION LIGHT-YEARS ACROSS`, not `1050 MILLION`: two figures at most.

From the coordinator, on both: the look wants what is folded two and three times (long thin threads violet, knots gold), sheets nearly nothing; a wall is never brighter than a thread.

# Feedback 3: threads and knots, not walls
**This is very good work.** The filled screen and the room can stay as they are. `carry`, one web in every browser and the grains instead of stacks are better than what the brief asked for. What is left is the shape's own look: it still shows torn pieces of wall where the eye wants long threads. The cure is found on the bench: `look/true-shape-2.png`, `look/true-shape-2-turned.png` (`Temp/WHOLE/room.cjs` on `claude/think-whole-1224-c49399`).

1. **Light a place by how many of its three directions have fallen in** (`foldsOf`): from the cloth's own stretch there, one number for "two of three" (a thread) and one for "all three" (a knot). A wall, fallen in one way, gets nearly nothing (0.04), a thread 1, a knot 2 more. Gold goes by the knot's share alone; threads stay violet to rose.
2. **Then there are too few threads,** because the gentle map's growth folds this cloth only once in most places. In three directions it has to gather about **twice as far** (`grow=2`; 1.6 was still thin, 2.3 already heavy), with the finest ripples calmed (0.007 of a map). Then the threads are long and unbroken.
   **What this touches, so say it in the report:** the block's own cloth would gather further than the block's galaxies do today. `carry` takes the galaxies along, so they stay on their threads, but they would stand elsewhere than in `?block=1`. Try it first on the light of the shape alone (the same places, further gathered only as one goes out), and look whether the way in still holds; if it doesn't, one growth for all three lattices.
3. **Fewer layers, each sharp:** 18 in depth instead of 44, no blurring but one cell. A small glow round knots only.
4. **A mist one hardly sees** (`mist`): what lies thin, run together widely, in the darkest violet, 9 in 100 of full light. By it the whole reads as round, even where few threads reach the edge.
5. The drawn part ends well inside the box's faces (0.41 of its width, uneven by 6 in 100): so the box no longer shows in the outline.

The set that made it: `--N 512 --minutes 27 --views shape --set side=2,seen=0.06,hair=0.3,calm=0.007,grow=2,wall=0.04,knot=2,lift=1.9,steep=2.6,bright=3,mist=0.09`.

**Your questions.** 1: right for now: bending the way gently to the map's own piece is fine; a fine web wherever one goes is a later step. 2: yes, for a model that is all right; it says itself that it is drawn larger than life.
**Known weak:** the bench has free ripples and not the block's; a few loose crumbs near the edge; one universe looked at, at 27:00 only.

# Feedback 4: one list for the next round (goes with feedback 3)
Read in the code and seen on the stills of `fed13daab`; nothing was run. **The room, the way in, one web in every browser and the grains stay as they are.**

## A. Before the galaxies can stand on it (the next lane, J3)
1. **How far the web gathers is decided first** (feedback 3, point 2). It moves every thread, so every galaxy: not after they stand.
2. **A door for places.** `carry` and the two cloths live in the helper; the page gets grains alone. Let the helper be asked for a list of places (`q`, three each: the block's galaxies and holes) and hand back where they are at both moments, with the grains and of the same moment, transferred. The page runs between the two. Give the light along too (`lit`): `movedBy` leaves it out, and the ending will need it.
3. **Knots have no body in the room.** `KEEP.room` (0.33) stands in `web-cloth.ts` but nothing uses it: every lattice gathers with `KEEP.far`. A crowd of galaxies would be one point. Use it for the block's lattice, or let it rise as one comes near.
4. **Galaxies among the threads, not on top of them.** What hides a grain must hide a galaxy. Simplest: they go through the same caster as a list of their own, one cell each however near, in their own inks. Leave room for such a list in the kernel and in `Shown`.
5. **The way in ends at `SIZES.least`** (about 480 million light-years across). The flight to one galaxy begins there: name the one place where the next lane takes over the eye.
6. **The block goes round by itself, the box about it doesn't there.** A galaxy that leaves the block's face goes on into the box and does not come in at the other side. Say in `carry`'s comment that places come back unfolded.

## B. The picture
7. The shape's look: feedback 3 (threads and knots, gold for knots alone). At 27:00 the whole has no gold at all now.
8. **What comes very near goes soft and yellow.** Two causes, as I read it: a near grain keeps the light of its thickness while it covers more and more cells, and `SOFT` lets it go only when it is 3 to 5 cells wide. Let it begin to go at about 1.5 and be gone at 3; and let gold fade before the light does.
9. The shape may fill more of the screen: black all round, but about nine tenths of the height.
10. **5:00 is a few violet scraps.** Early on hardly anything has fallen in twice. There let the thin cloth itself be seen, dim and even, and the threads come out of it by 10:00.
11. Words: `A MODEL. NOBODY CAN STAND HERE`, once. `WEB DRAWN LARGER THAN LIFE` goes.
12. The comb of short upright strokes in `fill-27` (your point 5).

## C. Safari: an idea, not tried
- **The memory.** Once a cycle the ripples need many great lists for a moment (`makeFields`, `blockWaves`, `deal`, `into`, `agree`: by my reading well over 500 MB in turns, 33 MB and more each). Chrome gives them back at once; Safari may let them lie. **Try: a helper of its own for the once-a-cycle part.** It makes ripples and centre, hands them over (transferred) and is ended. What a thread leaves behind goes with it, in every browser. First measure: memory after the ripples, after the centre, after the first cloth, after the grains. If it does not jump at the ripples, this idea is wrong.
- **The slowness.** `grainsOf` is one very long function, called three times a moment, whose innermost row Safari may never get to make quick. Try: the innermost row (over `x`) as a small function of its own, called for each row. If that does nothing, the grains go into the kernel, which every browser runs alike; `Temp/FAST/web.c` on `claude/think-fast-1224-e6a391` lays 4.2 million dots in 0.2 s.

## D. Still open from the brief
Motion off: seen in a browser, and a claim. 6 ms on the gaming PC (`speed.cjs`). The whole suite.
