# LAND GROWN BY RAIN, part 2: report (2026-12-23)

**The picture reads the grown land, and it is off** (`GROWN.rain` in `terrain/grown/switch.ts`; nothing Luke sees has changed). `film.mp4`, 40 s, is for him: BEFORE beside NEW, a green world, then a sand world. `gullies.png`: part 1's ground, the first cure, his "RAIN CUTS A TREE" (made before the second chain; the film shows the land as it is).

**What he will see:** rivers that join and come to the sea, with green banks in dry country; ridges and side valleys where the ground was flat. From orbit to the ground, always the same place.

## What looks wrong, or is his to judge
1. **Peaks are gentler.** Today's sharp snow peak beside the first river of the film is a green hill now. The land stands at two thirds of its own height and COUNTRY has 0.66 of the page's relief, as decided. Stronger: `STRONG` (`rough.ts`: hills) and `STANDS` (`pieces.ts`: whole mountains). The joints are at 0.014 to 0.018 of 0.02, so there is little room before they need work.
2. Far off, where only REGION is read, a gully that runs aslant shows small steps (film, 18 s, on the right).
3. The ocean world shimmers a little more in a slow drag than today: 0.52 cells in a hundred against 0.37. The other five cases shimmer less.
4. After landing the last tile is in 1.2 s late (`main`: at once): land a little farther out is still coming, and eases in.
5. With motion switched off, the first picture of a world may still have today's ground: the land's files are loaded by that picture. Not tried in a browser.

## The land: the second chain is in (08:28Z), behind the one door `pieces.ts`
Taken: the flood without a heap, the true fall, `solve`, no VALLEY, margin 24, 8 solves for WORLD. Mine beside it: water is shared between two ways for the cutting, hills fixed to the place, beds that open into valleys, dents filled, and a bound on what rain may change, which keeps the joints.
| | Part 1 | Now |
|---|---|---|
| In a thousand samples: in a straight scratch, lone dents | 15.9, 7.4 | **2.0, 0.09** |
| Ridge or side valley | 43% | **59%** |
| Joints before the blend: worst mean, worst place | 0.015, 0.084 | 0.018, 0.086 |
| A parent's rivers in its child | 1816 of 1818 | all 1077 |
| WORLD, a piece (this machine, alone) | 867 ms, 86 to 113 | **265 ms, 51 to 58** |

After the blend no step across a joint is steeper than the steepest in open ground beside it. **How scratches are measured changed:** the share of ways within 5 degrees of the grid's eight could not tell a scratch from a brook (over three samples about four in ten lie so by chance; part 1 and the cure came out alike). So the ground is asked: beds one sample wide that run straight, and dents.

## Proved
- `node Temp/check-land-by-rain.cjs`: 17 claims, half a minute; `--plants`: 18 faults, all red. New fingerprints are in it. CHOICE now asks only of slopes: over a drowned hollow the flood's order decides, the same on every machine.
- `node Temp/check-land-in-the-picture.cjs`: 9 claims, 50 s; `--plants`: 9 faults, all red. Off is `main`'s tiles number for number; the same tiles by three roads, on two pages, with helpers and without; no height moves by more than 0.017 from picture to picture (a fifth of a sheet is 0.02); coasts within one WORLD cell; no river begins and ends in nothing.
- `node Temp/land-by-rain/flicker.cjs`: a fall of 4 s and a slow drag on three worlds, the limit a tenth over today's or half a cell in a hundred; `--plant` red.
- `same-sky.cjs` against `main`: 1604 pictures, all the same. The laws: 726 cells, none otherwise than listed. All 13 terrain and ground-word checks; `npm run verify`.
- **In a fresh clone of the pushed branch:** both checks, all 27 faults, `npm run verify`.
- **Switch ON (in that clone; the branch has it off):** `next build` passes, `next start` serves a page, and the packed helper gives the source's own land (9 pieces) and tiles (5), bit for bit. In Chromium (development server): 14 pieces, those compared are Node's. **Not done:** the packed site itself driven in a browser with the switch on.

## Time: NOT on the laptop
`laptop.cjs` on this cloud machine (4 cores), one fall of each, so a pointer only. Orbit 4 s, then down.
| Middle picture, ms (`main`) | down in 2 s | down in 3 s |
|---|---|---|
| Coming down | 7.7 (7.6) | 6.9 (6.7) |
| The first 2 s down | 6.7 (7.4) | 6.5 (7.2) |
| A slow drag | 8.9 (9.4) | 8.5 (9.2) |
| COUNTRY whole, from touching the ground | 1.9 s before | 3.0 s before |

No kind of picture had more over 33 ms than `main`'s, but one in a drag takes 28 to 30 ms where `main`'s slowest is 13 to 14. **Please run it on the laptop, alone:** `node Temp/land-by-rain/laptop.cjs origin/main` (`--dot 5` for his other size; `--why` with `--one` names what a slow picture was busy with).

**The 20 ms picture in a fall:** the ones I found were on landing: new land was taken in after the helpers had been asked, so for one picture the page baked tiles itself (up to 34 ms). Ended. The slowest picture while falling (42 to 52 ms) is in `main` too.

## How it works now
- **When it grows:** in orbit WORLD, REGION and COUNTRY under the view, by one helper; in a fall one piece at a time with 40 ms of rest; in the first second down only what lies under him. WORLD still begins with a world's first picture as a globe, not on entering the system.
- **Land that comes late:** the tiles it changes are baked again and all begin to ease together, over 0.8 s.
- **Without helper threads** the page grows it itself: 3.9 ms of a picture in the middle, 11 at 95%.
- **An EDIT of the spin** makes the land anew and eases over. That way is written, not tested by itself.

## What PAPER LAND has to know
Read the tiles and nothing else: `height`, `slope`, `raw` and `biome` are the grown land's, and change a little in each picture while a tile eases, so keep no copy for longer than a picture while `landTurns(wt)` is true. A river is `SHELF` with a height over 0.

## Defaults I took
- Rivers run on over bare rock and are not drawn under snow, ice or tundra; today's lakes are not on grown land.
- A river's bank in the readable look had a fringe of bright dots (`main` has it too): cured only where the switch is on, so that off stays `main`'s.
- WORLD is stretched to two thirds of its own mean height, since solved rain left some worlds at under half.
- The small streams of today's net are not drawn on grown land.
