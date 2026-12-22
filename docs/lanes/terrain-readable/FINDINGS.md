# TERRAIN READABLE: what is wrong with today's ground, measured

Today = `main` at 416c272. Films of it: `today-ice.mp4`, `today-temperate.mp4` (down from orbit, a slow drag low, a drag higher up, standing still).

## How it was measured
`Temp/terrain-readable/` draws a world with the site's own ground code and its own weather, 480 x 270 squares (1920 x 1080, DOT SIZE 4), one picture
every sixtieth of a second. `flicker.cjs` takes two pictures running, follows every square of ground back to where that same bit of ground stood in
the first, and counts the squares whose colour changed. Only ground that stood square on a cell both times is asked. Its own zero: a black and white
pattern painted on the ground in squares 4 / 8 / 16 cells wide scores 5.5 / 2.8 / 1.4%, all of it at the pattern's edges.
(A first table was thrown away: the site draws small hidden pictures to warm its code up, and the meter was reading those.)

## How much of the ground changes colour from one picture to the next
| | slow drag, low (1.012) | slow drag, higher (1.05) | coming down from orbit | the worst single picture | standing still |
|---|---|---|---|---|---|
| ice | 5.9% | 1.9% | 26.0% | 56% | 0.5% |
| temperate | 2.1% | 0.4% | 39.4% | 64% | 0.7% |
| desert | 2.2% | 3.0% | 30.3% | 50% | 0.4% |
| airless | 1.4% | 1.3% | 14.8% | 36% | 0% |

Coming down is by far the worst: a quarter to two fifths of the ground is another colour every sixtieth of a second.

## What makes it (coming down; what is left with that layer switched off)
| | all of it | no screen dither | no sample grid | neither | no cloud shadows | no clouds | no biome dither | no haze | no grain | no tiles arriving |
|---|---|---|---|---|---|---|---|---|---|---|
| ice | 26.0 | 15.2 | 17.8 | **5.6** | 24.7 | 26.2 | 25.8 | 26.5 | 25.9 | 26.6 |
| temperate | 39.4 | 16.2 | 30.8 | **6.9** | 38.6 | 38.5 | 39.2 | 39.4 | 39.2 | 39.6 |
| desert | 30.3 | 19.3 | 20.3 | **7.2** | 29.5 | 28.0 | 30.1 | 30.2 | 29.9 | 30.6 |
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
6. **Cloud shadows** (the pass after the samples): read off the nearest sample, so they move in steps of three squares; none at all on
   the sea; and where the step to the sun is longer than 8 samples the shadow is left out, so coming down it goes while its cloud is still there.
   They are also the same thing as a slope's shade (1.4 tones darker), so neither can be told from the other.
7. **Clouds are one flat colour** with a wide band of dots round them, as bright as snow. Standing still they are all the flicker there is.

## What makes it hard to read (still)
- **Near-black patches in full sun: a known fault, as thought.** The site never gets its white (`#fff` isn't read; lane `missing-white`), so sunlit tones are
  mixed toward black. Mended here with the same one line in `engine.ts` (`pixelFromHex` reads `#rgb`). It isn't live yet.
- **Too many colours**: up to 27 kinds of ground, each its own ink, and on a "graded" world each twice (natural and the world's own).
- **Weak steps between lit and shaded ground**, and four things drawn as the same dots: slope shade, cloud shadow, haze, kinds.
- **Haze never moves anything** by itself: it can stay as it is.

## The ICE world that is green and brown
The two disagree. The ground's own ICE worlds (sunlight under 0.33, `planet.ts` `kindOf`) are ice, frozen sea and cold desert, nothing green: checked on three.
The card's word comes from elsewhere: colder than 150 kelvin (`edit-model.ts`, `ICE_BELOW`), with no air counted. A world between the two lines, as
his is, says ICE on its card and has an ordinary mild ground. One of the two rules should follow the other; that is the card's file, not this lane's.

## Seen on the way, left alone
Low down the ray caster (`raycast.ts`) sets tall ground down a few squares to the side of where it truly stands, up to 18 at the lower corners. It is steady, so it
isn't flicker; mending it would move the shapes he likes.
