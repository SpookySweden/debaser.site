# FEEDBACK for LAND GROWN BY RAIN, part 2 (coordinator)
# 07:55Z, on part 1's country.png, before you begin
Splendid work underneath. One thing in the land itself has to be cured before it is drawn, for Luke's eye goes there first: **the small gullies are scratches.** They run dead straight, along the grid's own directions (level, upright, 45 degrees), one sample wide, some as rows of separate dents, and they begin and end in the open slope. Real ones wander, join like twigs, widen toward the river and fade out uphill.
- Water that chooses between eight neighbours leaves such lines on an even slope: share it between the two lowest neighbours by the true direction of the fall, or let the slope's own fine roughness turn it, before the cutting.
- What drains less than a named amount doesn't cut at all, but softens the slope.
- A dent that isn't joined to the next one is filled.
Measure: the share of cut samples whose way runs within 5 degrees of the grid's eight directions, over three samples on; and single dents. Red on part 1's code first. The fingerprints change with it: write the new ones down.
And valleys: between two rivers there is mostly a bare smooth slope here. The nine lands Luke liked ("RAIN CUTS A TREE", `Temp/living-ground/scenes.cjs` on claude/laughing-tesla-a81b0e) have ridges and side valleys at every size. Compare a COUNTRY piece with that one, side by side, and bring them together.

# 08:05Z, part 1 on Luke's laptop in the real engine: far from the design's sum. This decides whether it can go on
ms a picture, land (main in brackets), alone on the laptop, helpers at work:

| | middle | one in twenty slower | slowest |
|---|---|---|---|
| down in 2 s, coming down | 11.7 (8.5) | 39.7 (30.6) | 92 (55) |
| ... on the ground, first 2 s | **22.8 (11.9)** | 31.9 (18.1) | 48 (30) |
| down in 3 s, coming down | 11.3 (8.5) | 30.3 (25.8) | 104 (62) |
| ... on the ground, first 2 s | **18.7 (12.2)** | 29.5 (17.4) | 32 (25) |

When the land is there, from touching the ground: in 2 s REGION +1.10 s, COUNTRY and VALLEY not within 2 s after; in 3 s REGION -0.33, COUNTRY +1.32, VALLEY not. WORLD in after 4 s. A piece takes 266 to 384 ms there, against about 150 measured alone: the page, the tiles and two helpers share few cores.
So:
1. **Before the fall.** In orbit he looks at a world for seconds with a cheap picture: WORLD, REGION and the COUNTRY pieces under the middle of the view are made THEN, one helper, quietly; the fall only sharpens. Turning the globe moves the wish.
2. **One helper in the fall, none in the first second on the ground** but for what is still missing right under him; VALLEY pieces one at a time after.
3. **A piece must cost half:** profile it on a loaded machine (two busy threads beside it), not alone. Smaller margins where the parent already holds the shape, fewer rounds at VALLEY, 96 instead of 128 samples: your judgement, the joints and rivers proofs decide.
4. A land piece handed over costs one picture up to 49 ms: cut the hand-over.
5. `laptop.cjs` watches 10 s after landing, so one sees when it settles.
**The aim on the laptop:** the ground's middle no more than 1.5 ms over main at any moment, no picture over 33 ms that main hasn't, COUNTRY whole as he touches ground after a fall of 3 s from an orbit of at least 3 s. If that can't be reached, say so early: then the grown land comes with fewer finenesses, and Luke hears why.

# 08:09Z: leave the rain's own law alone for now; a second one is being tried beside it
Whoever designed the chain is building and testing another way for a piece to be made: rain solved to its end in a few direct solves (not dozens of rounds), water by the true fall of the land and not by the grid's eight directions (that cures the scratches), three finenesses and not four, a narrower margin, the parent's beds laid first as you have it. It comes to you as a page with numbers, probably within your session, or as part 3.
So of what stands above: do NOT spend time on the gullies, on margins, rounds or samples (points of 07:55Z and point 3 of 08:06Z). Do all the rest: tiles that read the land, rivers from the land, everything that stands on the ground, land made BEFORE the fall while he looks from orbit, one sparing helper, the hand-over, the longer watch. Keep the making of a piece behind one door (`pieces.ts`), so that another can be put in its place without touching what reads it.

# 08:28Z: the other way is here: SECOND-CHAIN.md beside this file. Take it now
Don't rain, solve: 18 pieces and not 35, a piece at half the time or less, no lone dents, gullies that wander and join. Seen side by side it is plainly the better land: ridges and side valleys at every size where the first had a smooth slope with scratches. The code is on origin/claude/laughing-tesla-a81b0e (a181e60a): `steady.cjs`, `round2.cjs`, `second.cjs`.
Take it behind your one door, in the page's own order: `flood` with the true fall, then `solve`, then no VALLEY, then the quiet helper in orbit. After each: joints, rivers, the same in any order, fingerprints anew, `laptop.cjs`.
Decided:
1. **The relief: about two thirds of the page's** (`left` accordingly): strong enough for mountains to be mountains, and the joints get better with it. One number, in one place: Luke judges it in the film.
2. **The joints:** the limit that counts is what is seen: after the blend no step across a joint steeper than the steepest in open ground beside it, over ten worlds. Before the blend the mean stays under 0.02; the worst place may be up to 0.15. Lower doors first (the parent's water let in from 16 samples up), a wider blend on steep ground second.
3. The last straight dotted lines on even slopes: leave out what is not joined over six samples.
If you are deep in something else, finish that step first; if your session ends before this is in, say so in the report and it becomes part 3.
(One line to decision 1, from the one who wrote the page: two thirds of the RELIEF is meant, measured on the grown land, not two thirds of the number `left`. Find the number by measuring.)

# 08:47Z, a trap: `.gitignore` leaves out everything NEW under Temp/
Files of yours under Temp/ (a check's helpers, tools, plants) reach the branch only with `git add -f`. Another lane's check couldn't run anywhere but on its own machine for that. Before READY: a fresh clone of your pushed branch, and your checks run THERE.

# 08:55Z, a second trap: a build with your switch OFF proves nothing about your code
The packer throws switched-off code away. Another lane's build broke only with its switch ON: `[a.x, a.y] = [x, y]` on a memory written nowhere else came out as `[null,-1]=[c,b]`. Before READY: one `npm run build` and a start with your switch ON (then off again for the last commit), and say so in the report.

# 10:15Z, on film.mp4 (479d74e3): the rivers are right, the mountains are gone. Not with Luke yet
The proof is excellent, and the rivers join, bend and come to the sea as they should. But beside BEFORE the NEW land is the poorer one: the first world loses its whole range (brown peaks, snow, a high lake) for a smooth green hill with two streams, and in the second hardly a side valley is to be seen from the ground. He asked for hills AND valleys and for more substance.
**The two thirds were my number, and they were wrong for mountains.** Rain cuts valleys INTO a range; it doesn't take the range away.
1. **Ranges stand at their own height,** peaks and ridge lines as today (`STANDS` 1 there), and get valleys between the peaks: rock and snow above, the cut below. The two thirds hold for low hill country only, going over evenly with the height of today's land.
2. **Valleys must be seen from the ground:** a side valley beside a river has two sides, one in light and one in shade, at the size of a tenth of the picture or more. Show it in stills from standing height, not from above.
3. If the joints don't allow it at 0.02: judge the step where it can be seen (a steep range hides a step that a meadow shows): the limit by the slope of the land there, with a plant.
4. Steps in a slanting gully (18 s): mend them if they are cheap, else say so.
5. The film again: the same first world with its range, then a second one with valleys from near; for each four stills at standing height, BEFORE beside NEW.
The laptop's run comes when the land is right.
