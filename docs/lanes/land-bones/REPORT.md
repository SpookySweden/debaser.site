# THE LAND'S BONES: report
Branch `claude/land-bones`, from `claude/world-ladder` (137e5eb46) with `main` merged in. Steps 1 to 5 are in; 6, ice, is not begun. The switch, `GROWN.bones` (`grown/bones-switch.ts`), is off; it needs `GROWN.deep` too.

**Kept:** every river's way but 63 of 85,036 stretches; lakes; the empty plain is still empty; with the switch off the ladder's land is what it was, to the last bit. **Better:** a river's bed is one bed from 6 km to 6 m a sample; ranges have walls, valley floors and ridges behind ridges; 7 passes in the middle place where there were 2; gullies run the whole wall down, unequal; hard beds stand out, level, round the hills.

## What isn't right
1. **Coasts don't lie to the last bit where they lay.** Over 16,099 places on a shore the middle one lies 0 m aside (6 m at the finest level), nine of ten within 200 m, the rest farther. Each finer coast is drawn through the heights by the shore, and those follow the rivers' mouths, which lie otherwise now. Exact coasts would need every coastal piece grown twice. 113 samples in lakes stand at another height.
2. **The ranges are hardly steeper than today's: 7.9 in 100 over 0.36 (today 6.2), 1.4 over 0.7 (0.9).** After step 3 it was 11.5. It fell when slopes began to hold by their water, as asked: wet ground gives way sooner.
3. **The green place is still too steep:** 36 in 100 over 0.36 and 6.9 over 0.7, where the bench has 13 and 0.2. Soil's share (0.8) alone doesn't cure it: the land above says how high the ground stands so near the river, and that asks for steepness.
4. **It has a gorge, no range:** its tops stand 0.7 degrees over the middle of the skyline, before 0.8.
5. **Few places have all three sizes: 3 of 50.** A wall 36 have, a middle size 43, tops of 3 degrees only 4. That last one is what the land lacks.
6. **Tops move on the way down.** The most that one of three high tops moves between two levels is 87 m in the middle place, 234 in nine of ten, 440 at the worst; of its height over the river 4.1 in 100, 11.7, 34.8. **Under a thirtieth in 20 of 50 places only.** I measured no table's rim.
7. **Fit is 1.1 to 3.2 in 100 of the land's spread, not 0.5** (the worst single piece 16).
8. **Hard beds stand about one and a half times as steep as soft ones on grown land, not three times** (0.59 against 0.39 at 24 m a sample, ten worlds). The law lays them two to four times as steep; rain, roughness and samples wider than a bed take the rest.
9. **"Within 2 m" holds where a river falls gently, not on steep brooks.** 499 of 1,603 beds are more than 2 m off their line, read bare; the middle one 0.7 m, one in a hundred 41 m, the worst 156 m. Most is place, not height: a finer river bends aside. The check allows for that; **28 are off by more (34 after step 2).** 44 places were led elsewhere.
10. **Joints:** in 100 of the land's spread 0.43, 0.40, 0.18, 0.32, 0.28 at the five levels; without the bones 0.53, 0.81, 0.11, 0.40, 0.06. Smaller at three, larger at 97 m and 6 m.
11. **DISTRICT costs 44 ms more, 4 over the 40.** The others 14 to 37.
12. In 17 of 50 places the highest ground 20 to 50 km off stands lower than today, in 24 higher.
13. The comb is broken up on steep walls; on long gentle slopes the brooks still run side by side. That is in their ways.
14. **Not done:** ice; rubble at a cliff's foot (nothing lays it); a dry place without a lake for 200 km down its river (not looked for); the bench's place of tables stays a plain, for its river ends in a lake.
15. **Not looked at in the site's own picture or in a browser,** nor with a helper thread: only in my plain drawings, in Node. The site-wide checks weren't run.

## The three best of the 50 (`stills/5-best-three.png`, from 900 m, top to bottom)
| World | Place | Look to | Wall by the river | 4 to 15 km off | Tops over the eye / over the middle of the skyline |
|---|---|---|---|---|---|
| `temperate:6` | 0.4432714, -0.5749096, -0.6877423 | 90 | 967 m | 2,924 m | 4.0 / **4.6** degrees |
| `ocean:1` | -0.5641883, 0.1181045, 0.8171554 | 225 | 716 m | 2,391 m | 1.7 / 3.1 |
| `temperate:0` | 0.7025263, -0.7115598, -0.0118130 | 180 | 601 m | 2,794 m | 4.6 / 3.0 |

The third picture doesn't show its range: it lies beyond the near rise.

## For `claude/land-record`
- **`cutsOf(land, name, least)`** in `grown/deep.ts`: two numbers for each stretch of `riversOf`, in its order: how deep the river lies in its cut and how wide that is from edge to edge, metres. Told once, the same number on every finer level. `riversOf` keeps its eight numbers. It is the wall by the river, not the whole valley: on 239 stretches in ranges the grown land at the told edge stands at 0.95 of the depth told in the middle one, a tenth under 0.19, a tenth over 1.81.
- **`h` is the MEAN of the ground in a sample now.** A river's height is its line: z in `riversOf`, or `Deep.line`. Whoever draws water reads the line. `Deep.up` is as before.
- **`rockIn(world, x, y, z, height)`** in `grown/bones-beds.ts`: what rock looks out at a height of the finished land: how hard (0 to 1), and where its bed begins and ends (`ROCK`). By height and place alone, so whoever draws can ask it for each cell.
- **Your tables of steep ground and of cuts were measured on the old land.** Whoever is READY second makes them anew with the bones on.

## What was done, step by step
**1. The measure** (`measure.cjs`, `skyline.cjs`, `best.cjs`, `cliffs.cjs`, `cuts.cjs`, `time.cjs`, `look.cjs` in `Temp/land-bones/`): ten worlds, 50 places in ranges clear of ice and lakes, 30 anywhere.

| | Today | Now |
|---|---|---|
| Relief within 5 km: a tenth / the middle / nine tenths | 342 / 926 / 1,488 m | 324 / 940 / 1,584 m |
| Over 0.36; over 0.7, at 97 m | 6.2; 0.9 in 100 | 7.9; 1.4 |
| Passes in 50 by 50 km, the middle place; places with none | 2; 15 | 7; 17 |
| Highest top over the middle of the skyline | 1.0 / 1.5 / 2.9 degrees | 0.9 / 1.9 / 3.2 (higher in 24, lower in 9) |
| Highest ground 20 to 50 km off | 0.8 / 2.5 / 4.7 degrees | 0.8 / 2.7 / 5.4 |
| Towers | 0 | 0 |
| Anywhere: relief within 3 km; over 0.36 | 27 m; 0.0 | 24 m; 0.8 |
| A river's bed, sunk from 6 km to 6 m a sample, the middle one | 52 m | 2.3 m |
| A brook's, from 1.6 km | 6.3 m | 0.5 m |

**2. A river's height told once.** From the sea up it falls no more steeply than its water lets it (0.4 at a square km of rain, by the power of -7/16, which roots alone can give), and only cuts down. The level that first hands it down tells it; all below lay their beds along it. Above a steep stretch the gorge goes on, and closes slowly.

**3. Ridges and give-back.** What a river takes goes to the ground beside it, held to squares of 25 km; no ground stands higher over a river than it holds; where rivers run too close for that, they float up with it. A slope holds by its water: 0.8 where it rains as much as the warmth can drink, up to 1.5 where it is dry. Waves of 830, 310 and 130 m, told at the foot of a slope and the same up the whole of it, make gullies and buttresses. **The pock marks were the ladder's own roughness,** which grows with steepness and laid small pits over the gullies; on this land it is a quarter of that.

**4. Beds and tables.** 24 pairs of beds, unequal (45 to 235 m, most of them low), each thinning out over some 7 km. The height is drawn through one rising curve; each level lays only what its own samples can show and the one above could not. In flat dry land no brook under 14 square km of rain cuts.

**5. Folds and breaks.** The pile leans, is bowed by up to 420 m over 90 km, and is broken along steps of 230 m.

## Proved: `node Temp/check-land-bones.cjs` (some nine minutes on four cores; `--plants` one and a half), ten worlds
| Claim | Count | Its planted fault, seen red |
|---|---|---|
| LINE | 1,603 beds, see 9 | laid at the next lower sample again |
| RIVERS | 0 of 5.9 million steps climb, 0 of 2.2 million lines, 0 of 2.2 million joints from one stretch to the next; none ends on dry land | one stretch lifted |
| GIVEN | squares of 25 km off by 0.55 in 100 of the land's spread | nothing given back |
| FIT | see 7 | what a finer level cuts not given back |
| JOINTS | see 10 | a piece that sees its neighbour |
| SHORES | see 1 | a coast moved |
| CLIFFS | see 8 | the pile told by each piece for itself |
| SAME | 150 pieces in another order, by copied parents: the same to the last bit | a piece that sees its neighbour |
| OFF | 36 pieces, six depths: as before this lane | a millimetre added while off |

FIT, SHORES and LINE hold to marks of my own, wider than the brief's. After the ten-world run I only made the code faster: 45 pieces on three worlds have the same fingerprint before and after, on and off; SAME and OFF ran after it. `npm run verify` passes. Of the ladder's own check OFF, READ, NAMES and WANT ran and hold.

**Cost,** milliseconds a piece, one thread, the middle one: DISTRICT 71 to 115, VALE 64 to 78, PARISH 63 to 98, FARM 60 to 87, FIELD 85 to 122. The longest single step 48 (41 before). 150 KB more a piece.

## Lines touched outside my own files
`pieces.ts`: REGION and COUNTRY keep how deep their water would cut (`sunk`), only with the switch on. `deep.ts`: throughout, each place behind the switch. `live.ts`, `deep-switch.ts`: what a piece weighs.
