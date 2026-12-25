# THE LAND'S BONES: report
Branch `claude/land-bones`, from `claude/world-ladder` (137e5eb46) with `main` merged in. The switch is off.

## Where it stands
| Step | |
|---|---|
| 1. The measure, before anything is changed | done |
| 2. The river's height told once, its depth and width | **STANDS: `claude/land-record` may take it, see the next section** |

## For `claude/land-record`: what you may read now
Switch: `GROWN.bones` in `grown/bones-switch.ts` (off; it needs the ladder's own `GROWN.deep`). With it on:
- **`cutsOf(land, name, least)`** in `grown/deep.ts`: two numbers for each stretch of `riversOf(land, name, least)`, in the same order: how deep the river lies in its cut, and how wide the cut is from edge to edge, in metres. `riversOf` keeps its eight numbers a stretch, so nothing that reads it breaks.
- Both are told once, by the level that first hands the river down, and stay the same number on every finer level. They are the wall by the river, not the whole valley: beyond that edge the land goes on rising, more gently. On 239 stretches in ranges the grown land at the told edge stands at 0.76 of the depth told in the middle one, a tenth under 0.27, a tenth over 1.67. Good for a dark wall of the right size, not for a height.
- **A sample's `h` is now the mean of the ground in it**, bed and slopes. The river's own height is its line: z in `riversOf`, or `Deep.line` at a sample. Under 6 km it lies up to some hundred metres below `h` in a range. So take a river's height from the line, never from `h`.
- `Deep.up` is as before: height over the water.
- The heights between the rivers will still change in steps 3 to 5; the lines' form won't.

## What isn't right
1. **"Within 2 m" holds where a river falls gently, not on steep brooks.** Of 1,599 beds on finer levels 528 are more than 2 m off their line, read bare. The middle one is 0.8 m off, one in a hundred 45 m, the worst 129 m. Most of it is place, not height: a finer river bends aside of its line by up to a few hundred metres, and on a fall of 7 in 100 a tenth of a sample along the river is 10 m. So the check allows 2 m, what the line falls in as far as the river lies aside of it, and a tenth of a sample; 34 are off by more than that.
2. **Those 34 are mostly joints of COUNTRY's pieces.** Two of them can tell one river up to a hundred metres apart, and the finer river cuts down to go on falling (`claude/world-ladder` report, 4). Not cured.
3. A place in 30 of those followed (46 of 1,599) was taken up by a greater river or led elsewhere.

## 1. The land as it is (`measure/1-before.txt`, `stills/1-before.png`: a range left, dry high land right, from 15 km, 3 km and 300 m)
`node Temp/land-bones/measure.cjs`: ten worlds, five places in ranges each, and three anywhere. Two minutes on four cores.

| | Today | Asked for |
|---|---|---|
| Relief within 5 km, the middle one of 50 places in ranges | 859 m (a tenth under 342, a tenth over 1,477) | 1,200 |
| Ground over 0.36, over 0.7 there | 5.8 and 0.8 in 100 | |
| Passes in 50 by 50 km there (both summits 100 m over it) | 1 in the middle one; 16 places have none | |
| Anywhere on land: relief within 3 km; ground over 0.36 | 27 m; 0.0 in 100 | hardly changed |
| A river's bed, sunk since 6.2 km a sample: at 1.6 km, 389, 97, 24, 6 m | 28, 47, 46, 52, 52 m in the middle, 243 at the worst | 0 |
| The same river under the land 1 km beside it, level 2 to 7 | 139, 160, 179, 170, 178, 166 m | one number |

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
