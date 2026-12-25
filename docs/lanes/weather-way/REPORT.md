# THROUGH THE WEATHER: report

## Pushes 2 to 5: the shade, the fall, upward, from below
**Kept:** the land as it was; in a clear sky the picture is the line's own to the last bit and nothing of the clouds is asked. **Better:** there is weather between, and one falls through it.
`gap.mp4` (past a white wall, through a gap), `cloud.mp4` (into a cloud, through it, out under its floor; about a third of the sky covered), both 40 km to 500 m in 12 seconds, straight down · `falls.png` moments of both · `still-2.png` beside the aim · `upward.png` from space and 110 km, sun 12, 38 and 65 degrees high · `below.png` from 1.7 and 200 m.

**What isn't right**
1. **Not timed on the small chip.** Reckoned only, from the readings a cell takes beside the stand-in that was timed: 0.9 to 1.7 ms from 3 km, 1.7 to 2.8 from 8, 2.2 to 3.3 from 15, the shade not counted (0.2 to 0.3). So under much cloud the 3 ms are at their edge from 8 km and may be passed from 15. By software's own time ours is dearer than that, up to twice; which of the two the chip follows only the chip can say.
2. Looks run out where they graze a cloud's crest from close by: thin slits and torn rims there, 3 to 4 of 100 cells beside a picture with 400 looks. More looks near the deck (40 at the most instead of 24) halved it for a tenth more readings.
3. From 8 to 20 km with the sun behind one the tops are mostly the two pale lights: flatter than the aim.
4. Clouds come as fields with the climate: over this landing it is often all or nothing. Three sizes of gaps between groups (52, 23 and 11 km) are mine, not the climate's; they only take away, and close again when seen from high up.
5. What stands close by (trees, grass, water) takes a cloud's shade all at once, by nine places round the eye, not each at its own place: a shade's edge crossing a meadow is right on the ground and too even on the trees.
6. Inside a cloud the sheets are large and few. Never one even white for a second, but calm.
7. The clouds are drawn 3 of 100 nearer in depth from over 150 km: the land's skirts showed through in dots. A mountain's top just under a cloud may be hidden by it there.
8. From space the climate's patches have straight sides here and there: they are its map's own samples.
9. The board's views were not run through the board's own tool.

**The feedback of 12:56Z**
- Shade: the paper's ink now (0.52 of the deep blue, the ground's own under it), river and slope can be read in it. It lies over the line's green, so it is greyer than on straw.
- Crumbs: small lumps ride on great ones and never make a cloud of their own. In crumbs under 4 cells: 0.25 of 1,000 cloud cells. Pieces of some 40 cells still occur beside a cloud's side, they are real lumps coming near.
- An hour with a third of the sky: `cloud.mp4`, `below.png` left.
- Lumps of several sizes, fewer toward the foot: in.

## Proof: `node Temp/check-weather-way.cjs [name] [--fault]`, each fault seen red
| | holds | with its fault |
|---|---|---|
| ONE WEATHER, 201 places of three worlds, as the climate says from space / 110 km / 3 km | 100 / 100 / 96.5 of 100 | a drift of its own: 63 / 63 / 62 |
| THE SHADE, a second eye on the ground looks to the sun | 9 of 123 wrong | straight under it: 44 of 111 |
| STILL, asked twice / maps made anew 5 km off, edges moved by over a cell | 0 / 0.04 of 100 | lumps tied to the map: 29 |
| THE FALL, edges moved by lumps being born | 0.11 of 100 | born at once: 4.3 |
| A CLEAR WORLD, numbers that differ | 0 | 15,554 |
| CRISP, steps done within one cell | 82 of 100 | lights blended: 9 |

How I count, so nobody is misled: in ONE WEATHER 14 places where the climate itself is of two minds (3 to 7 of 10 cloud within 40 km) are left out. THE SHADE leaves out cells within two of an edge, and I let 8 of 100 be wrong: the ground there is read coarser than it is drawn, and the shade takes two looks along the sun's way where the second eye takes all. In STILL up to 1 of 100 cells changes by one cell when maps are made anew.

## How it is built
- `clouds.ts`: four square maps round the eye (60, 600, 3,000 km, the ball) in air that drifts with the wind; `makeMap` is the helper's work, some 0.2 s a map here. **Nothing on the site calls it yet:** who joins it starts the helper and hands `Clouds` the climate's step (`tell`).
- `cloud-words.ts`: the card's words. How high and low any cloud reaches is worked out on the card once a map and halved five times; a look leaps over empty squares.
- **Floor:** out of the climate's heat and wet, 125 m a degree, what air holds growing 6.5 in 100 a degree. Chosen: never under 700 m, and no higher than over ground of 5,000 m.

**Lines outside my two files.** `round.ts`: two imports; `cloud` in `Look`; `sky`; `LENS` (the depth's two numbers under a name); one call each in `lost`, `prepare`, `draw` (with `close`, the light for near things) and `land`, and the program `under` in `start`. `look.ts`: the four lights before `lookOf`, its last line. `Temp/round-ground/build.cjs`: `clouds` in the list.
