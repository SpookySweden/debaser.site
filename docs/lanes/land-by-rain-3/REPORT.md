# LAND GROWN BY RAIN, part 3: report (2026-12-23)

**The mountains stay, and the valleys are cut into them. It is still off** (`GROWN.rain` in `terrain/grown/switch.ts`; nothing Luke sees has changed). `film.mp4`, 40 s, BEFORE beside NEW: a world with a range, then a sand world. Four stills beside it.

**What he will see:** the same brown peaks and snow as today; between them green valleys with a river on the floor, one side lit, one dark; ribs and snow gullies on the slopes. In the sand, rivers with green banks in broad valleys.

## My own look: which would I rather stay in?
NEW, in all four stills and in both halves of the film, from low flight and standing. Three things where BEFORE has something NEW lacks:
1. **LAKES: not built** (feedback of 11:24 and 11:39). It is a session of its own: in all four stills the place where BEFORE has a lake has a river. What I know for it is at the end.
2. Peaks seen from afar have a little less brown rock and more snow than today's.
3. Low sand plains are still plain: where the world itself lies flat, no deep valley can be cut without going under the sea.

## The six points
1. **Ranges stand at their own height.** On ten worlds the three highest peaks of each stand at 1.01 of today's in the middle, nine in ten at 0.87 or more. Peaks too narrow for the coarsest net, which rivers used to run straight through: half at 1.02, nine in ten at 0.69 or more. Ridge lines: 98% where today's are. Low hills are as in part 2, evenly over.
2. **Valleys from the ground.** At 17 of 18 places beside a river a side valley, lit on one side and dark on the other, takes a tenth of the picture's height or more; at 16 the river has a floor and two sides. (Measured from the light in the drawing itself, `valleys.cjs`. Today's ground, counted the same way earlier in the work, at the places picked then: 6 of 18.)
3. **The joints' law:** a step may be 0.02 on flat land, and on a slope four times what the slope falls in a sample. 35 of 13,272 places are over it; in meadows the mean is 0.0007. A step of 0.05, planted, is seen. **One rule changed:** part 2 held the steepest step across a joint to the steepest in open ground beside it. On a range that only says where the cliffs stand (0.162 against 0.130), so now it is asked how much steeper the *blend* makes a step: 0.010 at the most.
4. **Steps in a slanting gully, and the rows of dark dots** (feedback, still 4): better, not cured, and the cause is found. `why-dots.png`: the same place read finer and finer from right to left. The land itself is clean there; read as coarsely as a far tile reads it, a gully narrower than a sample falls apart into dots. Four ways of smoothing the land changed nothing, and today's ground has the same rows (film, second half, BEFORE). The cure is in how far tiles are sampled (`tiles.ts`, for either ground), dear and not this lane's. The steps of part 2's film (18 s) came from the coarser land; the finer one is read sooner now.
5. **The page's own files:** with motion off no picture is drawn until the land's files are here (`landFiles`, `Engine.files`, `CanvasBackdrop`).
6. **Looked at,** see above. The first film I made failed this: a sharp peak was nearly gone. Mended, and made a claim.

Mended on the way: a river that left a piece and came back in had its way out shut, and its valley filled like a bath; stubs of brooks with no beginning or end.

## Luke's words of 12:51: both laws hold, and are claims now
- **One land at every height.** Coming down, tiles give way to tiles twice as fine; what pops in is what the finer ones have and the coarser had not. Over 84 such steps at 12 places on four worlds nothing wider than 5 cells is other ground at once, and never more than 15% of the ground. Today's ground: 6 cells and 33%, mostly rivers. A river once seen stays: 46,411 of 46,470 samples.
- **Rivers one can reason about.** 327 rivers on ten worlds: all end in the sea, none crosses another, none shrinks on its way; 296 rise in high or wet land. The other 31 rise in low dry land, all on the desert worlds; none dries up on the way yet.
- **What this doesn't ask:** I measured from tile to tile, not picture by picture over a fall as asked. Light and shade are not in it (his "fine grain turns into great patches"), nor land that comes late, which eases in over 0.8 s. Look at those two in the film.

## What it costs
On this cloud machine, alone: a COUNTRY piece 139 ms (part 2: 68), REGION 92 (63), WORLD 586 (284). **About twice the work for land with ranges**, since today's own peaks are asked for sample by sample. It is grown from orbit, before the fall; a fall aside will find its land later than in part 2. **Not run on the laptop.** Please: `node Temp/land-by-rain/laptop.cjs origin/main`, alone.

**Shimmer:** less than today's in a fall on all three worlds; in a slow drag on the ocean world a little more (0.81 cells in a hundred against 0.69). The meter now takes three places a world. At one of the nine, on the ocean world, a fall shimmers more than today's (4.36 against 3.07) and would fail part 2's one-place limit.

## Proved, in a fresh clone of the pushed branch, newest `main` merged in
- `check-land-by-rain.cjs`: 21 claims, three minutes; 25 planted faults, all red. `check-land-in-the-picture.cjs`: 10 claims; 11 faults, all red. New: RANGE, VALLEYS, FIRST, the joints' law; rivers in the picture are looked at in three places a world (49 bodies, none begins or ends in nothing). `npm run verify` (a fresh clone needs `npx next typegen` first).
- **Switch ON:** builds, starts, 120 pictures drawn, no error. (`switch-on.cjs` can't turn this switch itself, it looks for `on:`; I set `rain: true` in the clone by hand and gave it `-`.)
- **Motion off, that built site, a real browser** (`first-picture.cjs`): the land's files held back for 6 s, no picture till they came, then one. Switched off: the picture at once, nothing fetched.
- **Same sky with the switch off:** 1604 pictures in 27 scenes, all `main`'s.
- **The laws:** 726 cells, none otherwise than listed (run before the two last claims were written; no file of the site changed for them, but a later merge of `main` did bring some). WHO LIVES WHERE's check and the terrain checks pass.

## Defaults I took
- What a range is: today's coarse height from 0.14 to 0.38, evenly over (`rangeOf` in `rough.ts`, the one place). Stronger or gentler: `STRONG_RANGE`, `RIBS_RANGE` there.
- Rock and snow are told by the slope of the finer land.
- No lakes, and no more rivers than part 2 draws, but for COUNTRY's small ones, seen a little sooner.
- **WHO LIVES WHERE came in with `main`.** With both switches on, life on grown land is told of no river (its `water.ts` knows today's rivers, which don't run there), so woods don't follow the new rivers yet. `grown/ask.ts` has what it needs. Both on together was not looked at.

## For whoever builds the lakes
- Where hollows are cut open: `downhill` (`way.ts`) cuts every way out to the floor behind it, in WORLD (`worldSteps`) and twice in a piece; `fillUp` (`rain.ts`) fills what is shallow. A lake has to be spared in both.
- `way.filled` is the level a hollow would fill to, before either is called: compare it with `h` in the first `round()` of WORLD. Its water is `area` at the way out.
- The level must come from WORLD, once, and be handed down like a bed (`beds.ts`), or two pieces give one lake two levels.
- A tile draws water where `UNDER[4] < UNDER[5]` (`grownRiver`, `tiles.ts`): a lake needs one more number there, and its surface flat. A river leaves off at a pond only where `sea` says so (`pieces.ts`).
- The claims it will meet first: DOWN, RIVERS, COAST, JOINTS.
