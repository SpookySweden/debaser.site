# THIRST: what was done

Between grass and bare ground there is now a pattern where the ground slopes: green with gaps, then many narrow bands one behind the other across the slope, like the lines of a map, then lone spots, then nothing.
**The switch is `GROWN.thirst` in `terrain/grown/thirst.ts`, and it is off.** It does nothing unless `GROWN.on` (who lives where) is on too. Nothing on the site changes until both are.

**One land at every height** (Luke, by your feedback of 13:00Z): from orbit the belt is a middle tone, three even steps from green to bare. One tile depth nearer it has a soft streaking the bands' own way, then bands half made, then whole ones. As much of it is green at every height.

**See it:**
- `before-new.mp4`: 30 s on the readable ground, who lives where on both sides, this only on the right. World: temperate 28. The bands grow in from 8 to 12 s.
- `the-fall.png`: those seconds, twelve pictures.
- `still-17s.png`; `luke-600x323.png`: his own canvas at 1.1, 1.05, 1.02 and 1.012 radii.
- `slopes-off-on.png`: from straight above.

Cut from `claude/who-lives-where` (WHO LIVES WHERE 2 wasn't READY yet); that lane's READY and `main` (0a4423b8) are merged in since.

## The feedback of 10:48Z and 10:57Z
All seven numbers are in. What differs:
- **0.0028 or 0.0040:** 0.0028, seen from standing height. It is the one with a rhythm.
- **Rivers (7), changed after trying it.** Rivers of size keep a clear bank of one wave, well fed or not, as asked. The thin brooks, which are drawn only from low down, run through the bands. With their banks kept clear too only scraps of the pattern were left: `brooks-through-or-cleared.png`, right half. One constant in `water.ts` `runHere` turns it back.
- **No ragged edge inside the belt (3):** and it comes back smoothly where the pattern fades, so no joint shows.
- **Crater rims and lone dashes:** ground that turns within a band's width has no bands, and the faintest 8% of the pattern is left out. Both are fewer, not gone.
- **The brown ground's dark flecks (your 3 of 10:48Z):** still in the film. No world I looked at has both a long belt and two inks without them.

## Flat ground: no pattern
Three ways side by side (`flat-none-maze-spots.png`, made with the first, longer wave: none | maze, read softly | holes and spots). The maze breaks into scraps and the spots look like punched cheese. None is the cleanest, so flat ground keeps its ragged edge, and bands thin out into it.

## How it works
| File | What it does |
|---|---|
| `terrain/grown/thirst.ts` (new) | the switch and the pattern: short trains of waves, 0.0028 radians long, each running uphill, about twenty added up at a place |
| `terrain/grown/life.ts` | where grass and bare ground live nearly as well as each other, the pattern says which |
| `terrain/grown/water.ts` | how far the nearest river is, asked only where a band might stand |
| `biome.ts`, `planet.ts` | ask for it; a world keeps the switch it was made with. `biome.ts` has six new kinds of ground at its end: three quarters, half and a quarter green, cool and hot (BIOMES is 33, was 27) |
| `palette.ts`, `read.ts`, `seeing/looking.ts` | the new kinds' inks and clumps, mixed of the two they lie between |

`globe.ts` isn't touched: how plainly the bands show goes by a tile's depth, so nothing is asked per picture. **For other lanes:** anything that lists the kinds of ground must have the six new ones; with the switch off none is ever on a world.

The trains stand in a grid of space, not one on each of the cube's six faces: so a cube's edge is nowhere, and the bench's one miss (9 quick turns against 7) is gone.

## The proof
`Temp/check-thirst.cjs`: 14 claims in about two minutes, 13 planted faults, each seen red.

| Claim | Found |
|---|---|
| As much green at every height (tiles 3 to 10 deep) | 44 to 46% of the belt, at every depth; at most 5.3% of the places change by more than half from one depth to the next. Planted: today's hard border, then whole bands at once |
| The bands grow in, in a fall from 2.2 to 1.003 radii in 4 s | 0.93 to 1.00 s from the first streak to whole, at most 40% of the way in one picture. Planted: whole at once |
| Bands within 25 degrees across the slope, eight worlds | 91% of 320 places (85% wanted) |
| Less rain, less green | 81%, 69%, 52%, 32%, 13% green; 72 holes and 3 spots at the wet end, 77 spots and no holes at the dry |
| Quick turns over a cube's edge | 0 in 82,000 steps; 0 in open ground |
| The same place asked in another order | the same to the bit |
| What changes | only grass and bare ground, only inside the belt |
| A band as one comes nearer, once whole (tiles 9 and 11 deep) | 5 of 2478 shared samples differ, 4 without it |
| In a river's or lake's green, or within a wave of a river as it is drawn | 2 of 9438 samples changed |
| Flat ground | none of 18,198 samples changed |
| Crumbs under 4 samples | 0.008% of the land, 0.007% without it (patches of the in-between tones aren't counted) |

**Three lines of the brief aren't met to the letter:**
- **"No more ground changes a picture than on the base branch."** In a slow drag at 1.012, bands filling the view, 1.51% of the ground changes a picture and 1.00% without. Where colours meet 3.51% of the cells change against 3.48%, so no line is less steady than any other; elsewhere 0.14% against 0.07%. The fall in 4 s: 15.48% and 15.33%. There are more lines for the cells to pass over. The claim allows for that and goes red when the edges are made ragged.
- **"Nothing is added to a picture."** Nothing is worked out for it, but a view full of bands takes 1.0 to 1.4 ms longer to draw here (see below).
- **The slope of the 25 degrees** is the one the trains read (0.012, your point 4) over one band's width, where bands plainly show, not the one at BIOME_FOOTPRINT. With the first numbers it was 90% so measured and 79% against the slope at the single point.

**The rest:**
- **Switch off:** `main`, sample for sample (416,160 on eight worlds: kinds, heights, slopes). With it on no height moves.
- **`same-sky.cjs` against `main`:** all 1604 pictures in 27 scenes the same, STARFIELDPLUS among them.
- **Who lives where's own check with this on** (`THIRST=1`) and `check-terrain-readable` with both on (`GROWN=1 THIRST=1`): all claims hold.
- **A fresh clone of the pushed branch** (188502cf, all but this line): both checks and the 13 plants, green and red as they should be.
- **A build with both switches on,** in that clone and by hand, as `switch-on.cjs` runs only on GitHub: it builds, all 865 built files read as JavaScript, the page starts and draws its sky, no error. The switches were never put on in this branch.
- **The laws check, in real browsers:** switches off, 726 cells: 710 hold, 16 red and all on the known list. The 114 ground cells with both on: 107 hold, 7 red and known, nothing new.
- `npm run verify` passes (a fresh clone wants `npx next typegen` first).
- **The 150 checks this change can reach,** on the final code: 146 green, four red, none of them this change's:
  - `check-floating-player`, `check-starfieldplus-descent`, `check-starfieldplus-grand`: red with the same words on today's `main` on this machine.
  - `check-cyclical-nbody`: a race between two ways of counting, lost while other work ran; green three times of three alone.
- **Mended on the way:** `check-terrain-readable.cjs` and `terrain-readable/shadows.cjs` had the number of kinds written out as 27; they ask the code now. Every claim holds with the switches off, with who lives where, and with both. (Its INKS allows four land colours in view and finds four with this on, three without: a belt close by may well show five.)

## What it costs
This cloud machine only, a pointer and not the laptop's truth. For the laptop: `node Temp/thirst/laptop.cjs`.

| | On | Off | `main` |
|---|---|---|---|
| A picture, low over a belt (three runs) | 11.2 to 11.8 ms | 9.8 to 9.9 | 9.9 to 10.6 |
| A picture, slow drag (three runs) | 14.5 to 14.9 ms | 13.5 to 13.8 | 13.2 to 13.6 |
| A picture, fall of 3 s | 18.0 ms | 18.7 | 15.9 |
| A tile in the belt, once, in a helper | 3.2 ms | 2.6 | 2.0 |
| A tile outside | 2.8 ms | 3.0 | 2.4 |

**The picture's extra is real:** a block of cells with an edge between two colours in it is drawn the careful way, and a view full of bands is full of edges. It is what any border costs. Less of it means work in `globe.ts`, which I left alone. If the laptop is short, fewer bands in sight (0.0040) is the cheap way out. The pictures here bake their own tiles; on the site helpers do.

## What still looks wrong
- **From one tile depth to the next the bands' strength steps** (0, 0.4, 0.65, 1), and where two depths meet on the ground a faint straight line can be found. The last step is the plainest, as the bare ground's flecks come with it.
- Crumpled slopes show the middle tone from afar though they have no bands below: the trains aren't asked from there, it would cost too much. That is the 5% above.
- **On many worlds he will hardly see it on the readable ground:** those have one ink for green and dry alike, and savanna shares the desert's ink everywhere. There it is only a change in the clumps. It wants the inks of PAPER LAND.
- Where two slopes meet, bands fork and hook, and round a hilltop they close into odd rings.
- On his canvas whole bands show from about 1.012 radii down, half made ones from about 1.02.

## Not checked
- Speed on Luke's laptop.
- Moons, and night on the ground.
- Worlds with SPIN or AXIS edited.

No free models or helpers were used.
