# LAND GROWN BY RAIN, part 2: report (2026-12-23)

**The picture reads the grown land, and it is off** (`GROWN.rain` in `terrain/grown/switch.ts`; nothing Luke sees has changed). For him, made anew after 10:15Z: `film.mp4`, 40 s, BEFORE beside NEW, the same first world with its range, then an ocean world's valleys from near; and four stills each at standing height, `standing-1-range.png` and `standing-2-valleys.png`.

**What he will see:** today's ranges as they are, peaks, rock and snow, with river valleys cut through them; below them rivers that join and come to the sea, in valleys with a lit and a shaded side. From orbit to the ground, always the same place.

## Read first: LAND BY RAIN 3 does the same rework
Lane 3 was cut from this branch's first READY (49ef162f) at 10:22Z to put the mountains back. This branch did the same after the feedback of 10:15Z, and saw lane 3 only at the end. **Take one, not both:** they change the same places and collide in nine files (`pieces.ts`, `rain.ts`, `rough.ts`, `doors.ts`, `ground.ts`, `ask.ts`, `tiles.ts`, the check, the film tool). My advice: lane 3, whose stills the coordinator has already accepted (11:24Z). What may be worth carrying over from here: COUNTRY whole before the ground in a fall (`live.ts`, ab52ce9d), and the numbers below to hold lane 3's against. I did not compare the two pictures, nor touch its branch.

## After the feedback of 10:15Z
1. **Ranges stand at their own height:** 0.92 to 0.99 of it, their peaks 0.99 (before: 0.45 and 0.43). High over its water a range is the world's own land, and the tiles read its peaks as finely as today. It goes over evenly to the low country between heights of 0.16 and 0.4. Claim RANGES, with a plant.
2. **Valleys with two sides:** the lower side of a river's valley rises 0.040 within ten samples for half the rivers' length (before: 0.015). Claim SIDES, with a plant. The stills are at 1.008 radii.
3. **The joints needed no looser limit:** worst mean 0.009, worst place 0.071. A flaw of part 1's was behind the worst of them: a river that left a piece and came in again farther on had its way out shut.
4. **Steps in a slanting gully:** a few are left, far off, where only REGION is read. Not cheap to end: it takes a finer REGION.

## What looks wrong, or is his to judge
1. Small lakes of today's net, such as the high one in the first world, are not on grown land; nor is the wide sheet of shallow water in the ocean world, where there are rivers now.
2. **Shimmer:** in a fall and a slow drag on three worlds the grown land changes less than today's on the first world, and a little more on the other two (cells in a hundred; desert fall 4.3 against 3.9, ocean fall 3.8 against 3.5, ocean drag 0.7 against 0.4). My limit is a tenth or half a cell over; the brief's "no more" is not met there.
3. After landing the last tile is in 1.2 s late (`main`: at once): land a little farther out is still coming, and eases in.
4. With motion switched off, the first picture of a world may still have today's ground: the land's files are loaded by that picture. Not tried in a browser.

## The land: the second chain is in (08:28Z), behind the one door `pieces.ts`
Taken: the flood without a heap, the true fall, `solve`, no VALLEY, margin 24, 8 solves for WORLD. Mine beside it: water is shared between two ways for the cutting, hills fixed to the place, beds that open into valleys, dents filled, a bound on what rain may change, which keeps the joints, and ranges left standing.
| | Part 1 | Now |
|---|---|---|
| Low country, in a thousand samples: in a straight scratch, lone dents (part 1: all land) | 15.9, 7.4 | **0.6, 0.5** |
| Joints before the blend: worst mean, worst place | 0.015, 0.084 | 0.009, 0.071 |
| A parent's rivers in its child | 1816 of 1818 | all 1564 |
| WORLD, a piece (this machine, alone) | 867 ms, 86 to 113 | **259 ms, 76 to 87** |

In the ranges scratches are not counted against us: today's own mountains have 137 in a thousand by this measure, the grown ones 58.
After the blend no step across a joint is steeper than the steepest in open ground beside it. **How scratches are measured changed:** the share of ways within 5 degrees of the grid's eight could not tell a scratch from a brook (over three samples about four in ten lie so by chance; part 1 and the cure came out alike). So the ground is asked: beds one sample wide that run straight, and dents.

## Proved
- `node Temp/check-land-by-rain.cjs`: 19 claims, half a minute; `--plants`: 21 faults, all red. New fingerprints are in it. CHOICE now asks only of slopes: over a drowned hollow the flood's order decides, the same on every machine.
- `node Temp/check-land-in-the-picture.cjs`: 9 claims, 50 s; `--plants`: 9 faults, all red. Off is `main`'s tiles number for number; the same tiles by three roads, on two pages, with helpers and without; no height moves by more than 0.006 from picture to picture (a fifth of a sheet is 0.02); coasts within one WORLD cell; no river begins and ends in nothing.
- `node Temp/land-by-rain/flicker.cjs`: a fall of 4 s and a slow drag on three worlds, the limit a tenth over today's or half a cell in a hundred; `--plant` red.
- `same-sky.cjs` against `main` (37daf8a6): 26 of its 27 scenes the same, picture by picture. **The 27th, `edit`, cannot be judged: it fails on `main` by itself** ("no card opened"; `main` against `main` is red too), since one of the merges between 09:55Z and 11:00Z. Before that all 27 were the same. Not this lane's; somebody should look. The laws, run again on the final code: 726 cells, 710 hold, 16 red and already listed as known, none otherwise than listed. All 13 terrain and ground-word checks; `npm run verify`.
- **In a fresh clone of the pushed branch:** both checks, all 30 faults, `npm run verify`.
- **Switch ON (in that clone; the branch has it off):** `next build` passes and the packed helper gives the source's own land (9 pieces) and tiles (5), bit for bit. In Chromium (development server): 14 pieces, those compared are Node's. `next start` served a page (200) on the build before the mountains were put back; not asked again on the last one. **Not done:** the packed site itself driven in a browser with the switch on.

## Time: NOT on the laptop
`laptop.cjs` on this cloud machine (4 cores), one fall of each, so a pointer only. Orbit 4 s, then down.
| Middle picture, ms (`main`) | down in 2 s | down in 3 s |
|---|---|---|
| Coming down | 7.4 (6.7) | 6.9 (6.9) |
| The first 2 s down | 7.5 (7.1) | 7.2 (7.2) |
| A slow drag | 9.4 (9.1) | 9.2 (9.1) |
| COUNTRY whole, from touching the ground | 1.3 s before | 2.1 s before |

In a fall 4 pictures took over 33 ms where `main` had 3; on the ground none. One in a drag takes 25 to 27 ms where `main`'s slowest is 13. **Please run it on the laptop, alone:** `node Temp/land-by-rain/laptop.cjs origin/main` (`--dot 5` for his other size; `--why` with `--one` names what a slow picture was busy with).

**The 20 ms picture in a fall:** the ones I found were on landing: new land was taken in after the helpers had been asked, so for one picture the page baked tiles itself (up to 34 ms). Ended. The slowest picture while falling is 45 to 47 ms, `main`'s 39 to 42.

## How it works now
- **When it grows:** in orbit WORLD, REGION and COUNTRY under the view, by one helper; in a fall one piece at a time with 40 ms of rest, high up the ring round the landing too, in the last of it only what he will see; in the first second down only what lies under him. WORLD still begins with a world's first picture as a globe, not on entering the system.
- **Land that comes late:** the tiles it changes are baked again and all begin to ease together, over 0.8 s.
- **Without helper threads** the page grows it itself: 3.9 ms of a picture in the middle, 11 at 95%.
- **An EDIT of the spin** makes the land anew and eases over. That way is written, not tested by itself.

## What PAPER LAND has to know
Read the tiles and nothing else: `height`, `slope`, `raw` and `biome` are the grown land's, and change a little in each picture while a tile eases, so keep no copy for longer than a picture while `landTurns(wt)` is true. A river is `SHELF` with a height over 0.

## Defaults I took
- Rivers run on over bare rock and are not drawn under snow, ice or tundra; today's lakes are not on grown land.
- A river's bank in the readable look had a fringe of bright dots (`main` has it too): cured only where the switch is on, so that off stays `main`'s.
- The low country stands at two thirds of the world's own mean height (`STANDS` in `pieces.ts`; `STRONG` in `rough.ts` is how strong its hills are).
- The small streams of today's net are not drawn on grown land.
