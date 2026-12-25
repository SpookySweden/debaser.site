# LAND WITHOUT WATER: report

**Kept:** with the switch off (`LAND_WITHOUT_WATER.on`, `app/lib/backdrops/land-without-water.ts`, off in every push) nothing is fetched, no thread starts, 336 pictures of two journeys are main's to the last cell; a world's own hue; metal worlds' own inks; the past as `past.ts` tells it, height for height. **Better:** on any dead world of any hour, with no key and no file, one rolls from the system to the foot of a wall and it is one land by one hand all the way: ringed basins and drowned ones, one hue, the hand's blue shade, a black sky, dust that lies calm, blocks with faces, and a landing chosen for its wall.

## What isn't right, or not known
1. **Memory is over what is allowed.** At the foot the browser holds 0.62 GB more than before (0.62 and 0.73 over today's page at the same place, second and first fall; allowed 0.5). Of it 290 MB are the drawer's sheets on the card, 97 its two helpers, 52 my two. My own squares went from 60 to 30 MB. The rest is the line's: its limit over all threads is taken here as soon as it is there. A minute after leaving, some 0.15 GB more than today's page keeps are not given back yet; no thread, square or sheet of ours is left, so it is what the browser hasn't cleared. Ten falls one after another are not measured.
2. **No real card has seen it.** Here the card is imitated. Once, where the ground's camera takes over, one picture waits 13 s for it: the door that hands the picture on waits while the card translates. The page's own work is 16 ms at the most in any picture of a fall. How long a real card takes there must be timed.
3. **A square costs 24 ms with one helper, 30 with two;** 34 and 40 on a world with three rays (`rayAt` asks two waves for each ray at each sample). It was 20 before worlds-2 aged its craters. The six kept dead worlds go the plain way, 80 ms: they have today's brushes and no past.
4. **The great shade across a basin from high up is still missing** (18:43Z, 4): the map tells light by slope alone. The line has it (`GREAT`), off for its cost on the small card.
5. **At a low sun level ground leans to the blue,** up to 18 degrees off the world's own hue at 8 degrees of sun; map, land and foot agree with each other within 1. Floods part from the map by 27 there.
6. **Moons:** the page lets nobody visit one as a world (only planets have ground), so there is nothing to put the land on. `isDead` takes them as they are.
7. Blocks don't lie at the end of a track, strings of craters don't point home, no stand is chosen for a breach in a wall or for a gorge's edge by name: the skyline alone decides.
8. In the films the page's time goes by the picture, so they show the look and not the waits; those are measured apart (below).

## Step 1: what a square costs
On the page's own helpers in a browser, four cores, quiet, everything in it that is there now; two runs of each, within 4 in 100 of each other. Before: each sample asked for by itself (one run, other work beside it).
| | one helper before | now | two before | now |
|---|---|---|---|---|
| a square | 68 ms | 24 ms | 71 ms | 30 ms |
| the ball stands (54 squares) | 3.1 s | 2.3 s | 2.0 s | 1.7 s |
| ...and the map (64 more) | 7.1 s | 3.6 s | 4.0 s | 2.4 s |
| all 224 of a view down to level 8 | 15.3 s | 5.7 s | 8.1 s | **3.6 s** |

The first second is code being compiled; it goes by while one flies there. **How** (`round/dead-fast.ts`): what is smooth over a square is reckoned at every second or fourth sample and laid between; what happened to the world is laid over the whole square, one thing after another; each small crater is looked up once. **Its judge:** each helper holds three squares against `sample` before a world's first one, and where they disagree makes that world the plain way: slower, never another land. `Temp/land-without-water/guard.cjs` asks all 279 dead worlds at a dozen squares each; **run it whenever `past.ts`, `planet.ts` or `finish.ts` changes.**

## Rolling down in real time (`waits.cjs`, a small picture, four cores)
From a point in its system to 1.7 m: the ball stood after 8.5 s of rolling, most of it the card's programs; the fall waited for its land 0.28 s at the longest; the page's own work 16 ms at the most in a picture; the card see 2 above.

## Pictures (600 x 323, the page's own thread)
| | |
|---|---|
| `films/dead-film.mp4`, `dead-film-b.mp4` | 22 s in one go, by the wheel alone, the world turning: from a point to a floor of blocks under a stepped wall; from a point to calm dust before a wall in the sun. Beside each its moments |
| `stills/foot-wall.png`, `foot-blocks.png` | two of those moments, large |
| `stills/way-down.png`, `metal-8000-km.png` | the edge of night on the way; a world of metal in its own inks, with its scarps |
| `stills/basin-*.png`, `flood-1800-km.png`, `today.png` | the first push, before the craters aged; and the same world today |

## Your points, one by one
Horizon: mended (`dead-place.ts`: walls within reach, so far off that they stand some ten degrees up, one looks along them, lit from the side, in the light just outside the shade; of these the best skyline; asked for the sun as it will stand, and once more lower down). Who points somewhere falls there. · Even paint at 1 km: swells of 56 to 1,500 m, more soft hollows than sharp ones, in clumps and gaps. · Smeared foot: blocks with faces from a fist to a house; dust between them five times smoother. · From 400 km: see 4 above. · Lines of height: gone on dead worlds. · Hole or hill: the shade is now worlds-2's blue, and falls on one side. · A square of another tone: it was the near ink of a flood without the map's floor; the two are one now.

## Proved: `node Temp/check-land-without-water.cjs` (`--plants`, `--only`)
| Claim | Found | Its fault, planted |
|---|---|---|
| OFF | as above; of 376 worlds with a sea none taken for dead | a sea world taken: seen |
| SAME | 20 squares, levels 0 to 11, two helpers, another order: 0 of 1.1 million numbers differ | a throw that hangs on what was asked: seen |
| HEIGHT | 2,070 places of ten worlds: 0.002 of a step at the most; neighbours, and the cube's faces over their edges, 0 m; 1,920 places between levels, no step | the lift forgotten; a level by its own noise: both seen |
| RIMS | 108 rims within 0.6 of a sample from ball to map to country | one level's event moved: seen |
| HUE | ball, map and near ground 1.0 degrees apart; in the page's pictures, 2,000 to 10 km, 7.0 (the brighter half of the lit ground; all that is lit, half shades with it: 11) | green land's inks: 18.9 |
| SMALL | each half as wide 3.1 to 4.2 times as many, 40 m down to 1.25 | all of one size: seen |
| GUARD | 14 of 14 | the rim's height: seen |
| DOOR | `land-at.ts` answers with the shown land, its lift taken off; dust and craters lie 14 m on `sample` at the most | the lift left on: seen |
| LET GO | left, gone on to a living world, card lost, helpers dead, pictures too slow: today's ground, no thread | `end()` that ends nothing: seen |

The faults were run on the state of 18:42Z; the claims after the last change. HUE's measure on pictures was changed when the shade became blue on purpose: the plain mean is printed beside it.

## Files
Mine: `land-without-water.ts` (switch, who watches), `land-without-water-on.ts` (the hand), `terrain/round/dead-land.ts` (source, helper, look), `dead-fast.ts`, `dead-square.ts` (its judge, and what lies there), `dead-pock.ts` (swells, small craters, blocks), `dead-place.ts` (where one lands), `dead-land.worker.ts`, `dead-land-boot.ts`. **Lines in others' files:** `fly-the-land-on.ts` (`Files.dead`, `fallsTo`), `fly-the-land-boot.ts` (1), `backdrop.worker.ts` (3), `finer.ts` (4: `P.bare`), `squares.ts` (`bare`), `round.ts` and `paper.ts` (`uLined`), `afar.ts` (1).

## FOR LAND FOR EVERYBODY
`land-without-water-on.ts` is your hand (`land-for-all-on.ts` of 18:32Z) for a world without files, almost word for word, by your RULES, light and door. When yours takes a world it has no file for, mine can go: it needs `files.dead(world)` in place of `grow`, `deadLook` round your look, `DEEP_AND_HIGH` for the roots' bounds (a living world's bounds hide lifted land close by), `LIFTED` off in the door, and `files.fallsTo` for a landing.

## FOR WORLDS 2
1. `export` before `wander`, `basin`, `ring`, `dome`, `gullies`, `line`, `smalls`, `wallOf`, `W`, `B`, `FLOWS`, and the numbers `BROKEN`, `GULLY`, `DROWNED`, `GONE`, `SMALL_FROM`, `SMALL_STEP`, `SMALL_LAYERS`: then `dead-fast.ts` says nothing twice. `wander` with a first and last octave.
2. `rayAt(p, x, y, z, tear?)`: let the two waves be given; a third of a square on worlds with rays.
3. `deadTable` for seven given inks (metal): I had to say it again (`tableOf`).
4. The small craters over 40 m lie evenly; `dead-pock.ts` `rough` has clumps and gaps, the same field would do.
5. The inner ring's straight stretches with corners come from the wander's coarse waves: one more between 7 and 23.

## FOR THE LINE
On the ball a hard edge ran along the evening: `paper.ts` tells shade only while the sun is over 0.01, and mixes 0.7 of the plain ink in there. Dead worlds have 1.0 now (`uLined` 0); green ones would gain by it too.

## PLEASE TIME, on the small chip and a good one
Ball, map, the fall, the wall's foot, turning there; and the first picture after the ground's camera takes over. Put `LAND_WITHOUT_WATER.on` and `PASTS.on` to true and roll to any grey world.
