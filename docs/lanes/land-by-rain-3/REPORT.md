# LAND GROWN BY RAIN, part 3: report (2026-12-23)

**The mountains stay, and the valleys are cut into them. It is still off** (`GROWN.rain` in `terrain/grown/switch.ts`; nothing Luke sees has changed). `film.mp4`, 40 s, BEFORE beside NEW: a world with a range, then a sand world. Four stills beside it.

**What he will see:** the same brown peaks and snow as today; between them green valleys with a river on the floor, one side lit, one dark; ribs and snow gullies on the slopes. In the sand, rivers with green banks in broad valleys.

## My own look: which would I rather stay in?
NEW, in all four stills and in both halves of the film, from low flight and standing. Three things where BEFORE has something NEW lacks:
1. **The lakes are gone.** Today's worlds have wide lakes, also a high one under this range; grown land has rivers only (part 2's default, kept). This is the first thing he may miss, and worth asking him about. I'd build lakes as the next piece.
2. Peaks seen from afar have a little less brown rock and more snow than today's.
3. Low sand plains are still plain: where the world itself lies flat, no deep valley can be cut without going under the sea.

## The six points
1. **Ranges stand at their own height.** On ten worlds the three highest peaks of each stand at 1.01 of today's in the middle, nine in ten at 0.87 or more. Peaks too narrow for the coarsest net, which rivers used to run straight through: half at 1.02, nine in ten at 0.69 or more. Ridge lines: 98% where today's are. Low hills are as in part 2, evenly over.
2. **Valleys from the ground.** At 17 of 18 places beside a river a side valley, lit on one side and dark on the other, takes a tenth of the picture's height or more; at 16 the river has a floor and two sides. (Measured from the light in the drawing itself, `valleys.cjs`. Today's ground, counted the same way earlier in the work, at the places picked then: 6 of 18.)
3. **The joints' law:** a step may be 0.02 on flat land, and on a slope four times what the slope falls in a sample. 35 of 13,272 places are over it; in meadows the mean is 0.0007. A step of 0.05, planted, is seen. **One rule changed:** part 2 held the steepest step across a joint to the steepest in open ground beside it. On a range that only says where the cliffs stand (0.162 against 0.130), so now it is asked how much steeper the *blend* makes a step: 0.010 at the most.
4. **Steps in a slanting gully:** better, not cured. They came from the coarser land being read far off; the finer one is read sooner now. Thin dark gullies in the sand still show as rows of dots far off (film, second half): there they are narrower than a dot. Today's ground has them too.
5. **The page's own files:** with motion off no picture is drawn until the land's files are here (`landFiles`, `Engine.files`, `CanvasBackdrop`).
6. **Looked at,** see above. The first film I made failed this: a sharp peak was nearly gone. Mended, and made a claim.

Mended on the way: a river that left a piece and came back in had its way out shut, and its valley filled like a bath; stubs of brooks with no beginning or end.

## What it costs
On this cloud machine, alone: a COUNTRY piece 139 ms (part 2: 68), REGION 92 (63), WORLD 586 (284). **About twice the work for land with ranges**, since today's own peaks are asked for sample by sample. It is grown from orbit, before the fall; a fall aside will find its land later than in part 2. **Not run on the laptop.** Please: `node Temp/land-by-rain/laptop.cjs origin/main`, alone.

**Shimmer:** less than today's in a fall on all three worlds; in a slow drag on the ocean world a little more (0.81 cells in a hundred against 0.69). The meter now takes three places a world. At one of the nine, on the ocean world, a fall shimmers more than today's (4.36 against 3.07) and would fail part 2's one-place limit.

PROOFS

## Defaults I took
- What a range is: today's coarse height from 0.14 to 0.38, evenly over (`rangeOf` in `rough.ts`, the one place). Stronger or gentler: `STRONG_RANGE`, `RIBS_RANGE` there.
- Rock and snow are told by the slope of the finer land.
- No lakes, and no more rivers than part 2 draws, but for COUNTRY's small ones, seen a little sooner.
