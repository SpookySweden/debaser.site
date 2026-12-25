# THE LAND'S BONES: report
Branch `claude/land-bones`, from `claude/world-ladder` (137e5eb46) with `main` merged in. The switch is off.

**Kept:** seas, coasts and lakes; every river's way but 53 of 83,691 stretches; the ladder's land to the last bit while the switch is off; the empty plain is still empty. **Better:** a river's bed is one bed from 6 km to 6 m a sample; ranges have walls, valley floors and ridges behind ridges; seven passes where there was one or two.

## Where it stands
| Step | |
|---|---|
| 1. The measure, before anything is changed | done |
| 2. The river's height told once, its depth and width | **stands: `claude/land-record` may take it** |
| 3. Ridges and give-back | done |
| 4. Beds, tables. 5. Folds and breaks | the code is in; its proofs are running, their numbers come with the next push |
| 6. Ice | not begun |

## For `claude/land-record`: what you may read now
Switch: `GROWN.bones` in `grown/bones-switch.ts` (off; it needs the ladder's own `GROWN.deep`). With it on:
- **`cutsOf(land, name, least)`** in `grown/deep.ts`: two numbers for each stretch of `riversOf(land, name, least)`, in the same order: how deep the river lies in its cut, and how wide the cut is from edge to edge, in metres. `riversOf` keeps its eight numbers a stretch, so nothing that reads it breaks.
- Both are told once, by the level that first hands the river down, and stay the same number on every finer level. They are the wall by the river, not the whole valley: beyond that edge the land goes on rising, more gently. On 239 stretches in ranges the grown land at the told edge stands at 0.76 of the depth told in the middle one, a tenth under 0.27, a tenth over 1.67. Good for a dark wall of the right size, not for a height.
- **A sample's `h` is now the mean of the ground in it**, bed and slopes. The river's own height is its line: z in `riversOf`, or `Deep.line` at a sample. Under 6 km it lies up to some hundred metres below `h` in a range. So take a river's height from the line, never from `h`.
- `Deep.up` is as before: height over the water.
- The heights between the rivers will still change in steps 3 to 5; the lines' form won't.

## What isn't right
1. **The place of tables and gorges is still a plain** (`temperate:2`): 258 m of relief, no steep ground, as today; the bench has 844 m and 33 in 100 over 0.36. The great river there runs into a lake 40 km on, at 1,531 m, and falls more gently than its water would allow, so by the law it cuts nothing. The bench doesn't know the lake and cuts through to the land below it. Lakes stay where they are, so I left it. A place of tables with no lake below it would show more.
2. **The green place has a gorge, not a range.** Relief 98 to 997 m, but its tops stand 0.7 degrees over the middle of the skyline at the best, as before (0.8): it is a high plain, cut. I gave no ridge a push of its own.
3. **There the slopes are too steep:** 39.5 in 100 over 0.36 and 6.1 over 0.7, where the bench has 13 and 0.2.
4. **The comb is still there.** On long even slopes the brooks run side by side, one width. It is in their ways, not in the heights.
5. **Fit is 1.6 to 2.8 in 100 of the land's spread, not 0.5** (the worst single piece 26). Where a level's bed lies half a sample aside of where the level above drew it, the ground there can't mean what was said of it without standing steeper than it can. Letting it stand steeper brought 1 in 100 and needles; I chose the slopes.
6. **"Within 2 m" holds where a river falls gently, not on steep brooks.** Of 1,599 beds on finer levels 512 are more than 2 m off their line, read bare; the middle one is 0.8 m off, one in a hundred 69 m, the worst 321 m. Most of it is place, not height: a finer river bends aside of its line by up to a few hundred metres. So the check allows 2 m, what the line falls in as far as the river lies aside, and a tenth of a sample; **41 are off by more than that (34 after step 2).** The worst ones I followed are at one spot of `temperate:2` where ice has worn the ground below its own lakes: there COUNTRY's rivers climb.
7. 49 of 1,599 places followed were taken up by a greater river or led elsewhere.
8. **Joints:** 0.45, 0.20, 0.40, 0.09, 0.11 in 100 of the land's spread at the five levels; without the bones 0.53, 0.81, 0.11, 0.40, 0.06. Smaller at three, larger at two (97 m and 6 m).
9. In 11 of 50 places the highest ground 20 to 50 km off stands lower than before, in 30 higher. You asked for none lower.

## 1. The land as it is (`measure/1-before.txt`, `stills/before.png`: the green place left, the dry one in the middle, the empty plain small, from 15 km, 3 km and 300 m; `before-900m.png`: from 900 m, looking to 120 above and 240 below)
`node Temp/land-bones/measure.cjs`: ten worlds, five places in ranges each, and three anywhere. Two minutes on four cores. (The 50 places were chosen anew after step 2, clear of ice and lakes; these are today's land at the new ones.)

| | Today | Asked for |
|---|---|---|
| Relief within 5 km, the middle one of 50 places in ranges | 926 m (a tenth under 342, a tenth over 1,488) | no less |
| Ground over 0.36, over 0.7 there | 6.2 and 0.9 in 100 | clearly more |
| Passes in 50 by 50 km there (both summits 100 m over it) | 2 in the middle one; 15 places have none | |
| Anywhere on land: relief within 3 km; ground over 0.36 | 27 m; 0.0 in 100 | hardly changed |
| A river's bed, sunk since 6.2 km a sample: at 1.6 km, 389, 97, 24, 6 m | 33, 47, 46, 52, 52 m in the middle, 243 at the worst | 0 |
| The same river under the land 1 km beside it, level 2 to 7 | 139, 167, 188, 176, 184, 178 m | one number |

**The bench beside it** (`record.cjs`, the known place alone, on temperate:3): rise within 5 km 635, 696, 718, 722 m before and 655, 858, 854, 891 m after, at 1.6 km, 389, 97, 24 m a sample. So at that place the bench itself doesn't reach 1,200 m; it isn't a high range.

**The known place** isn't quite the brief's table (0, 33, 115, 175, 178 m): its river has 42 square km of rain, too little for COUNTRY to hand it down, so I follow it from DISTRICT: 142, 150, 146, 147, 143 m under the land beside it. How the brief's figures were taken isn't written anywhere I found; mine are the river's own line against the land 1 km to either side.

## 2. The river's height told once (`measure/2-river.txt`)
What is told: from the sea up a river falls no more steeply than its water lets it (0.4 at a square km of rain, by the power of -7/16, which roots alone can give; the brief's is -0.45), and it only cuts down. COUNTRY's rivers get their line when COUNTRY grows (REGION says how deep a river lies that leaves the piece), each finer level tells the lines of the brooks it hands down for the first time, and all below lay their beds along them. A river can't lie deeper than the ground between two of them can stand: what it would cut beyond that floats up with the land.

| Sunk since the level that told it, the middle one of 50, in metres | 6.2 km | 1.6 km | 389 m | 97 m | 24 m | 6 m |
|---|---|---|---|---|---|---|
| a river, before | 0 | 28 | 47 | 46 | 52 | 52 |
| **now** | 0 | 3 | 2 | 4 | 4 | 4 |
| a brook (told at 1.6 km), before | | 0 | 6 | 6 | 6 | 6 |
| **now** | | 0 | 0.4 | 0.5 | 0.5 | 0.5 |

`node Temp/check-land-bones.cjs` (three minutes; `--plants`): LINE as told above; RIVERS: no step of 5.9 million climbs, 52 of 84,114 stretches not where they were, none stops on dry land; OFF: 36 pieces on three worlds are the ones from before this lane, to the last bit. Each has a fault planted and seen red: laid at the next lower sample again, a stretch lifted, a millimetre added while off.

**Cost** (`Temp/land-bones/time.cjs`, one thread, middle one): DISTRICT 74 to 103 ms, VALE 71 to 86, PARISH 69 to 88, FARM 64 to 88, FIELD 87 to 113; COUNTRY and REGION the same. 150 KB more a piece.

## 3. Ridges and give-back (`measure/3-ridges.txt`, `3-skyline.txt`, `stills/3-ridges.png`, `3-ridges-900m.png`)
What a river cuts is given to the ground beside it, held to squares of 25 km; no ground stands higher over a river than its rock holds; where rivers run so close that the ground between them can't take it all, they float up with it. A coarse sample holds less slope than a fine one, for it doesn't see narrow ridges: 0.4 at 1.6 km, a third more at each level.

| 50 places in ranges | Today | Now |
|---|---|---|
| Relief within 5 km: a tenth / the middle / nine tenths | 342 / 926 / 1,488 m | 309 / 954 / 1,675 m |
| Ground over 0.36; over 0.7 (97 m a sample) | 6.2; 0.9 in 100 | **11.5**; 1.0 |
| Passes in 50 by 50 km, the middle place; places with none | 2; 15 | **7**; 14 |
| Highest top over the middle of the skyline, degrees | 1.0 / 1.5 / 2.9 | 1.0 / **2.0** / 3.0 (higher in 23, lower in 9) |
| Highest ground 20 to 50 km off, degrees | 0.8 / 2.5 / 4.7 | 0.8 / 2.6 / 5.3 (higher in 30, lower in 11) |
| Towers (389 m a sample) | 0 | 0 |
| Anywhere on land: relief within 3 km; over 0.36 | 27 m; 0.0 | 25 m; 1.0 |

Proved on ten worlds, `check-land-bones.cjs`, each with its fault seen red: GIVEN, squares of 25 km stand off what they were by 0.98 in 100 of the land's spread; FIT and JOINTS as above; RIVERS, no step, no line and none of 2.1 million joints from one stretch to the next climbs, none stops on dry land. What an even slope looks like from 300 m: look at the lowest picture on the left; the wall does stand over one's head.
