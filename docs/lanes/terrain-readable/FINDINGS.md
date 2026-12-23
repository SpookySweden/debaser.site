# TERRAIN READABLE: what is wrong with today's ground, measured

Today = `main` at 416c272. A film of it in a real browser, 1920 x 1080, DOT SIZE 4: `real-browser-before.mp4` (ice, temperate, desert, airless; each down from orbit, a slow drag
low, standing still). What was done about each fault, and what is left: `RESULT.md`.

## How it was measured
`Temp/terrain-readable/` draws a world with the site's own ground code and its own weather, 480 x 270 squares (1920 x 1080, DOT SIZE 4), one picture
every sixtieth of a second. `flicker.cjs` takes two pictures running, follows every square of ground back to where that same bit of ground stood in
the first, and counts the squares whose colour changed. Only ground that stood square on a cell both times is asked. Its own zero: a black and white
pattern painted on the ground in squares 4 / 8 / 16 cells wide scores 5.5 / 2.8 / 1.4%, all of it at the pattern's edges.
(A first table was thrown away: the site draws small hidden pictures to warm its code up, and the meter was reading those.)

## How much of the ground changes colour from one picture to the next
| today | slow drag, low (1.012) | slow drag, higher (1.05) | coming down from orbit | the worst single picture | standing still |
|---|---|---|---|---|---|
| ice | 5.9% | 2.8% | 30.3% | 52% | 0.04% |
| temperate | 2.1% | 1.2% | 39.8% | 71% | 0.6% |
| desert | 2.2% | 3.9% | 35.1% | 61% | 0.7% |
| airless | 1.4% | 1.3% | 14.8% | 36% | 0% |

Coming down (three seconds from orbit to the ground) is by far the worst: up to two fifths of the ground is another colour every sixtieth of a second.
(Measured again with the same weather in every run: the first table in this file's history had fewer clouds. At DOT SIZE 5 the numbers are much the same.)

## What makes it (coming down; what is left with that layer switched off)
| | all of it | no screen dither | no sample grid | neither | no cloud shadows | no clouds | no biome dither | no haze | no grain | no tiles arriving |
|---|---|---|---|---|---|---|---|---|---|---|
| ice | 30.3 | 18.3 | 19.2 | **6.4** | 28.9 | 26.2 | 30.1 | 30.7 | 30.2 | 31.1 |
| temperate | 39.8 | 18.1 | 30.3 | **6.3** | 39.0 | 38.5 | 39.4 | 39.8 | 39.6 | 40.1 |
| desert | 35.1 | 20.1 | 24.7 | **7.6** | 33.6 | 28.0 | 34.9 | 35.1 | 34.8 | 35.3 |
| airless | 14.8 | 13.7 | 7.8 | **7.0** | 14.8 | 14.8 | 14.8 | 14.8 | 14.6 | 16.0 |

## The faults, the biggest first
1. **The dots are fixed to the screen, not to the ground** (`globe.ts`: every `BAYER4[(x & 3) ...]` and `screenBayer` in `general`, `generalBlock` and
   the block loop). Tones, kinds of ground, clouds, the line into night all choose by a square's place on the SCREEN, so the land slides
   under a fixed sieve. Half or more of the flicker on a world with air.
2. **The ground is read on a grid fixed to the screen, coarser than what it reads** (`sampleRow`: a sample every 3 squares, from tiles whose own
   samples are 1.5 to 3 squares apart). Small things are met by a sample now and missed the next picture, and every edge jumps in steps of three
   squares. A third of the flicker on a world with air, nearly half on an airless one.
3. **Edges between kinds of ground are nets of single dots** (`tiles.ts` `jitter`, `globe.ts` `groundBayer`). They do sit on the ground, but dots of about
   one square come and go as the squares pass over them: 1.7 of ice's 5.9% low down, 1.2 of desert's 3.0%. This is also his "camouflage".
4. **The finest grain is about one square across** (`crispBlock`): the same fault, small (0.3%), only close in.
5. **A finer level of detail comes in as a ring** (`want` in `sampleRow` rounds to a whole level): the ground changes colour along a line that sweeps
   over the land as you come down. Part of what is left once 1 and 2 are gone. (Tiles ARRIVING make none of it: without their
   dissolve it is a little worse.)
6. **The clouds' shadows go as you come down** (Luke, 2026-12-22: "its just the shadow they cast can seem to be buggy"). The share of a temperate world's
   ground by day that is in a cloud's shadow, today:

   | height | 2.2 | 1.3 | 1.1 | 1.05 | 1.035 |
   |---|---|---|---|---|---|
   | land | 20.5% | 23.9% | 10.8% | 1.9% | 0.3% |
   | sea | 1.3% | 0.8% | 0.1% | 0% | 0% |

   The clouds are still there at every one of these heights. The cause (the pass after the samples in `terrainDraw`): a shadow was looked up on the SCREEN, a step toward the sun, and
   left out where that step is longer than 8 samples, which nearer the ground it always is. It never fell on the sea at all, so it was cut off at every coast. It moved in
   steps of three squares, and it was drawn as a slope's shade is, so the two could not be told apart. It does fall the right way from the sun.
7. **The view starts and stops with a jolt**: samples three squares apart at rest, four while moving fast (`STRIDE_FAST`), so a quarter of the ground (24%) is drawn anew in one
   picture at the start and the end of every quick move.
8. **A world's own colour goes out all at once** as the close look comes in (0.045 radii up): the hue rule's half of the colours was left out there.
9. **The weather steps ten times a second** and the clouds give a small jolt at each (a fifth farther than their even drift).

## What makes it hard to read (still)
- **Near-black patches in full sun: a known fault, as thought.** The site never gets its white (`#fff` isn't read; lane `missing-white`), so sunlit tones are
  mixed toward black. Mended here with the same one line in `engine.ts` (`pixelFromHex` reads `#rgb`). It isn't live yet.
- **Too many colours**: up to 27 kinds of ground, each its own ink, and on a "graded" world each twice (natural and the world's own).
- **Weak steps between lit and shaded ground**, and four things drawn as the same dots: slope shade, cloud shadow, haze, kinds.
- **Haze never moves anything** by itself: it can stay as it is.

## The ICE world that is green and brown
The two disagree. The ground's own ICE worlds (sunlight under 0.33, `planet.ts` `kindOf`) are ice, frozen sea and cold desert, nothing green: checked on three.
The card's word comes from elsewhere: colder than 150 kelvin (`edit-model.ts`, `ICE_BELOW`), with no air counted. A world between the two lines, as
his must be, says ICE on its card and has an ordinary mild ground. One of the two rules should follow the other; that is the card's file, not this lane's.

## Seen on the way, left alone
Low down the ray caster (`raycast.ts`) sets tall ground down a few squares to the side of where it truly stands, up to 18 at the lower corners. It is steady, so it
isn't flicker; mending it would move the shapes he likes.
