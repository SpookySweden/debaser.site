# LAND GROWN BY RAIN, part 1: report (2026-12-23)

**The land is there, proved, and off** (`GROWN.rain` in `terrain/grown/switch.ts`). Luke sees nothing new yet: part 2 lets the picture read it.
Two pictures, ours left and the bench's right: `world.png` (the WORLD step from orbit), `country.png` (one COUNTRY piece from above). Plain shading, only the land's shape and its water.

## What it holds to (`node Temp/check-land-by-rain.cjs`, half a minute; `--plants`: its 15 faults, all seen red)
| | Measured |
|---|---|
| The same for everybody | any order, one thread or two helpers: to the bit. With a thousand last digits' error put into every power, sine and arc: to the bit. In Chromium: WORLD and eight pieces are Node's own. Fingerprints of three worlds are in the check |
| Joints before the blend | 173 on ten worlds, 45 over a cube's edge: 0.0011 in the mean; the worst joint 0.015, the worst place 0.084 (limits 0.02 and 0.1) |
| A parent's rivers in its child | of those the parent draws, 1816 of 1818 places within two of its samples; **the other two are between two and three off**, where a hairpin is cut. Of the trickles too small to draw, 99.5% |
| Water runs down | 3.2 million steps, none up |
| The doors | what comes in goes out, exactly; 0.17% of it out again beside its door |
| Coasts | no WORLD cell changed on ten worlds; finer coasts 0.004 radians off in the middle, 0.009 at 99%. The width: **one WORLD cell, 0.021** |
| A piece let go half way | nothing kept, nothing said, and the same land when asked for again |
| Reading it (`ask.ts`) | the finest land that is in answers; coming down, no step in height over a fifth of a sheet |
| Off | `same-sky.cjs` against `main`: 1604 pictures in 27 scenes the same; in Chromium nothing of it asked for or loaded |

Also green here: `npm run verify`; all twelve terrain checks; the laws check (726 cells: 709 hold, 17 red and known, none otherwise. Four of them were not measured in the full run, when a browser lost its connection to the test server, and hold when run again).

## Time (a cloud machine, a pointer only)
| Milliseconds a piece, the same pieces turn about | WORLD | REGION | COUNTRY | VALLEY |
|---|---|---|---|---|
| Ours | 647 | 87 | 63 | 66 |
| The bench, without who lives where | 714 | 94 | 83 | 84 |

`laptop.cjs`, run here in Node with the page drawing and the tiles baking (the middle of three falls; seconds from touching the ground, so under 0 is before it):
| | REGION whole | COUNTRY whole | VALLEY whole | last tile (`main`) | a picture coming down: middle, slow, slowest (`main`) |
|---|---|---|---|---|---|
| Down in 2 s | -1.4 | **+0.3** | +0.6 | 0.27 (0.12) | 4.8, 21.6, 60 ms (4.5, 22.0, 36) |
| Down in 3 s | -2.4 | **-0.6** | +0.3 | 0.18 (0.12) | 4.9, 20.0, 63 ms (4.4, 19.4, 40) |

- **A fall in 2 s is not quite covered here:** COUNTRY is whole 0.3 s after the ground is touched (the design's sum had it 0.5 s before, but counted no tiles). Until then REGION is there. Without tiles to bake it is whole 1.1 s before.
- The last tile comes in 0.06 to 0.15 s later than on `main`.
- **The one slowest picture of a fall is some 20 ms longer than `main`'s.** I did not find why: land's own share of a picture is 1.7 ms at the most.
- WORLD takes about 2 s from the first picture here, the helpers' start and Node's compiling in it; in Chromium 1.3 to 2.8 s.

## Which worlds
Grown: **temperate, desert, ocean** (its islands). As today: **ice** (its valleys are ice's work, a later cause), **EYE** (its ring and its dried pans are its own law), **volcanic, metal, airless**. Shattered worlds are not on `main` yet; a new kind keeps today's land until it is put in `KINDS` (`pieces.ts`). The sea floor is today's everywhere.

## What part 2 has to know
1. **Reading:** `landHand.landOf?.(w)` (`switch.ts`) gives a world's land, or nothing; `landAt(land, x, y, z, wide)` (`ask.ts`) answers into `PLACE`: height, river (radians inside it, under 0 outside), water, height over its water, rain, warmth, and the fineness it came from. It uses the finest that is in and needs no waiting. False: draw today's land. **Ask the sea first** (`h` of 0 or less): a river's line runs on under ponds and bays.
2. **Life:** rain and warmth are `climateAt`'s at the sea's height (take `LAPSE` off by height); `up` and `river` are what `grown/water.ts` of `claude/who-lives-where` looks for on today's net. Its `GROWN.on` lives in `grown/life.ts`, this `GROWN.rain` in `grown/switch.ts`: make them one object when both are on `main`.
3. **The tiles still show today's land and today's rivers.** A tile is baked by a helper, which has the pieces too: `makeLandHelper` keeps them beside `bakeTile`. A tile baked before its piece came must be baked again (`bakeAgain`, as with the rivers).
4. **Without helper threads** (none could start, or one failed) no land is grown and today's is drawn: such a visitor sees other hills than the rest. Growing it on the page's own thread in slices would work (`pieceSteps`), at a price in pictures.
5. **An EDIT of a world's spin** makes a new world object, and its land is grown again.
6. **How tiles and land share:** tiles are sent as before; a helper has two pieces at the most and grows in slices of 5 ms (the longest single step about 10 ms here), a tile at once between two, and where many tiles wait in a row one slice after every third.
7. **Kept:** 120 pieces or 40 MB, the farthest go first, for the two worlds last looked at; each helper holds a copy of what it needs, so up to three times that in all.

## Differences from the bench, and why
- **A coast is held:** no land is cut under the sea's height and what is sea is the world's own word. On the bench coasts moved by about a cell.
- **Old beds** (`beds.ts`): a coarse river's bed is drawn on the finer ground before the rain, and held there. Without it one river in six went another way.
- **A pool that only the finer coast has is a pond**, and its river runs on; on the bench a river ended in it.
- **Water is one amount everywhere:** a sample near a cube's corner is less ground and catches less rain.
- Who lives where is left out, as asked.

## Defaults I took
- The WORLD step starts with the first picture of a world as a globe, which is where the river net is baked now; not for every planet of a system.
- The one line in `globe.ts` and `switch.ts` are in every page's code, as the whole terrain already is: about half a kilobyte before packing. So "no byte more" is not kept to the letter. All the rest is loaded only when it is on.

## Not checked
- **The laptop.** `node Temp/land-by-rain/laptop.cjs` (alone, a minute and a half) tells when COUNTRY is whole in a fall of 2 and of 3 s and what a picture takes against `main`.
- Firefox and Safari themselves (only Chromium, and the last-digit test). Memory in a browser.
- How it looks with his tiles, colours and light: nothing draws it.

`Temp/land-by-rain/`: `browser.cjs` (a real browser, `--off` too), `fall.cjs`, `time.cjs` (beside the bench), `pictures.cjs`, `laptop.cjs`.
