# THROUGH THE WEATHER: report

## Pushes 7 and 8: the sky kept on the ground, longer strides, whole pieces from space
**Kept:** the look the feedback of 14:03Z let rest; the land; a clear sky to the last bit, over the line's newest (the great shadow). **Better:** on the ground, near the deck, and from space.

- **On the ground (under 250 m over it, below the clouds) the sky is a picture of its own by direction,** 1,024 x 1,024 cells in 256 tiles. Six tiles are made anew a picture, the oldest in sight first. What comes into sight is made at once, all of it. **Turning fast, one sees nothing missing:** at 180 degrees a second no picture of 32 needed more than six tiles after the first three. The first picture under a new sky makes all that is in sight (39 tiles here) and costs about what the sky as it is seen costs, once, and the very first one its programs' making too (1.5 s by software: they should be made while one still falls, which is not done); so does a jump of the sun or a step of its light. Software's clock: 50 to 64 ms against 270 to 390 for the sky as it is seen.
- What one pays for it: beside the sky as it is seen 1 of 100 cells is cloud for none or the other way, 2 to 4 have a neighbour light: each cell is taken whole, half a cell aside. The wind and one's own going count alike: after 1.5 m a tile is made anew.
- **Longer strides beside a cloud:** turns that found one, from 3.3 / 5 / 8 / 15 km: 17 / 26 / 18 / 13 before, 9 / 18 / 12 / 12 now, and mostly truer, for the looks no longer run out.
- **From space:** no piece and no hole under 18 samples stands alone, and the climate's reading is bent by up to some 60 km, so its map no longer shows in straight sides. Great bands and a storm that turns are **not** there: the climate's grid is 16 x 32 and knows none; inventing one would be a second weather.

**The board's ten stands** (`board.png`: left the line, right under clouds, a third of the sky covered). In a clear sky 0 cells of any of the ten differ from the line. Under clouds none lost its shape to my eye; from 700, 160 and 17 m, on the bank and by the river most of the picture lies in a cloud's shade, which is that hour's chance and no fault. The board's own tool wasn't run: it draws a branch without clouds, for nothing calls them yet. Drawing them so showed a fault of mine: trees and stones stood in the sun on shaded ground, for they asked two heights of a cloud and the shade's map nine. Now both ask nine (`Temp/weather-way/agree.cjs`: 9 of 213 places say otherwise at edges, 39 the old way).

**For the keeper: what clashes with 11ba0d8db.** `build.cjs`: put `clouds` into the newer list. `round.ts`, five places: `lost` (add `this.sky?.lost()`); the programs, now loaded one by one (hand `UNDER` over beside `PROGRAMS`); `prepare` (the sky's `prepare` last); `draw` (`drift` in `now`, and `close`); `land` (`cloudy` when a program is chosen). **One is real work:** the lakes took unit 4, the only free one, which the clouds' shade reads. Either a laked piece goes without a cloud's shade at first, or two of the land's pictures share a unit. The clouds' programs should be translated ahead by the new `programs.ts` too, which would also end the hitch of the kept sky's first picture. After the join: all of `check-weather-way.cjs`.

`npm run verify` passes on this branch.

## Push 6: the three things that cost most, built another way (please time it again)
**Kept:** the clouds as they looked, the land, a clear sky to the last bit. **Better:** the walk, the shade and the maps are cheaper by their make; the shade is right in 127 of 129 cells (114 of 123 before); the line's newest is merged in, and over its paper map a cloud's shade is the map's own darkest light.

**What the timing of push 1 said, and what came of it**
| | |
|---|---|
| **My own reckoning by readings was wrong** | it said 1 to 3 ms where the chip took 4 to 13. Software's clock, which said more, was the nearer one. I reckon by it now, and still trust only the chip |
| The walk through empty air (6 to 8 ms) | **one walk for 4 x 4 cells**, as wide as the block, says from where to where any of them may meet a cloud. And **the free air**: a small volume for each map says for every place how far off the nearest cloud is, so a look leaps that far in one reading, whichever way the cloud lies. It replaces the picture of the highest cloud and its halving. All of a turn is sums along the look; the map is chosen once |
| 96 turns at the most | found cloud: 12 to 22 turns in the middle, 6 to 22 of them looks into it. Found none: 14 from 3 km, 32 to 60 toward the skyline |
| The shade on the land (2.4) | **one reading** out of a map of 1,024 x 1,024 made once for each map and sun. It falls by the TRUE heights, however tall the land is drawn, as the country's does |
| A map laid on the card (8 to 18 ms) | **in 27 strips, one a picture;** the old map is shown until the new is whole. Its tops are no longer made on the card at all |

**What isn't right**
1. **THE 3 ms ARE NOT SHOWN. Nothing after push 1 has been timed on the chip.** Software's clock beside the timed stand-in says 2.1 to 2.7 ms from 3 km, **5 from 8 km and 7 from 15 km under much cloud** (the shade not counted). If that holds, high up is still about twice too dear. From 15 km the walk is two thirds of it, the rim's search and the looks to the sun a seventh each. What I would try next: the lights for a quarter of the cells, the rim for all.
2. The free air costs the helper: 0.3 to 0.6 s a map here instead of 0.2, four maps; the ball's more again since its reading is bent.
3. Beside a picture with 400 looks 2 to 6 of 100 cells differ from 3 to 8 km, up to 8 from 15 under a full deck: torn rims and thin slits along far crests.
4. The climate steps ten times a second of the sky's clock, a new map takes half a second to lay on: when time runs fast the clouds change in small jumps. Not solved.
5. From 8 to 20 km with the sun behind one the tops are mostly the two pale lights: flatter than the aim.
6. Clouds come as fields with the climate: over this landing it is often all or nothing. Three sizes of gaps between groups (52, 23 and 11 km) are mine, not the climate's; they only take away, and close again when seen from high up or very flat.
7. What stands close by (trees, grass, water) takes a cloud's shade all at once, by nine places round the eye, not each at its own place: from 160 m trees on a lit bank beyond the edge are as dark as those in the shade.
8. The clouds are drawn 3 of 100 nearer in depth from over 150 km: the land's skirts showed through in dots.
9. **It does not join the line's newest (11ba0d8db) by itself.** This branch holds the line as of 989688ec0. See "For the keeper".
10. Under a cloud the ground close by is paler and bluer than the grass on it: the ground takes the paper's shade ink, near things lose only the sun. One of the two has to give way near by.

**For who times it:** `makeMap` takes the lumps' picture as its third argument and gives `free` beside `map`; `map` has a fourth number (the gaps). `Clouds.put(card, map)` still lays one on all at once; `card.roof` is gone, `card.free` is in its place; `draw` wants the frame it draws into as its last argument, `prepare` the sun. `Temp/weather-way/count.cjs` counts turns and looks, `parts.sh` takes one part out at a time.

**Seen in push 1, now:** inside a cloud lumps open and close as sheets (`cloud.mp4`, 6 to 7 s) · a deck from below has two or three greys, lighter where little cloud stands over it (`below.png`) · clouds near the skyline close to strips instead of breaking.

`gap.mp4`, `cloud.mp4`: 40 km to 500 m in 12 seconds, straight down, past a white wall through a gap; into a cloud and out under its floor with a third of the sky covered · `falls.png` moments of both · `still-2.png` beside the aim, four hours of this world's climate · `upward.png` sun 12, 38, 65 degrees high · `below.png`.

## Proof: `node Temp/check-weather-way.cjs [name] [--fault]`, each fault seen red
| | holds | with its fault |
|---|---|---|
| ONE WEATHER, 201 places of three worlds, as the climate says from space / 110 km / 3 km | 100 / 100 / 96.5 of 100 | a drift of its own: 63 / 63 / 62 |
| THE SHADE, a second eye on the ground looks to the sun | 2 of 129 wrong | straight under it: 34 of 116 |
| STILL, asked twice / maps made anew 5 km off, edges moved by over a cell | 0 / 0.12 of 100 | lumps tied to the map: 32 |
| THE FALL, edges moved by lumps being born | 0.17 of 100 | born at once: 4.4 |
| A CLEAR WORLD, numbers that differ from the line | 0 | 15,081 |
| CRISP, steps done within one cell | 82 of 100 | lights blended: 9 |

How I count, so nobody is misled: in ONE WEATHER 14 places where the climate itself is of two minds (3 to 7 of 10 cloud within 40 km) are left out, and from 3 km one looks down and up. THE SHADE leaves out cells within two of an edge and lets 8 of 100 be wrong. In STILL up to 1 of 100 cells changes by one cell when maps are made anew.

## How it is built
- `clouds.ts`: four square maps round the eye (60, 600, 3,000 km, the ball) in air that drifts with the wind; `makeMap` is the helper's work. **Nothing on the site calls it yet:** who joins it starts the helper and hands `Clouds` the climate's step (`tell`).
- `cloud-words.ts`: the card's words: the block's walk (`aheadF`), the cell's (`cloudF`), the shade's map (`shadeF`), and the land's words with one question more in them.
- **Floor:** out of the climate's heat and wet, 125 m a degree, what air holds growing 6.5 in 100 a degree. Chosen: never under 700 m, and no higher than over ground of 5,000 m.

**Lines outside my two files.** `round.ts`: two imports; `cloud` in `Look`; `sky`; `LENS` and `UNDER` (the land's three programs with the shade in them); one call each in `lost`, `prepare`, `draw` (with `close`, the light for near things) and `land` (`cloudy`), one word in `start`. `look.ts`: the four lights before `lookOf`, its last two lines. `Temp/round-ground/build.cjs`: `clouds` in the list. Of the card's sixteen units the land had one free (4): the shade has it.
