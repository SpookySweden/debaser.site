# THIRST: what was done

Between grass and bare ground there is now a pattern where the ground slopes: green with gaps, then many narrow bands one behind the other across the slope, like the lines of a map, then lone spots, then nothing.
**The switch is `GROWN.thirst` in `terrain/grown/thirst.ts`, and it is off.** It does nothing unless `GROWN.on` (who lives where) is on too. Nothing on the site changes until both are.

**See it:**
- `before-new.mp4`: 30 s on the readable ground, who lives where on both sides, this only on the right. World: temperate 28. Best from 13 s on.
- `still-17s.png`; `luke-600x323.png`: his own canvas at 1.03, 1.02, 1.015 and 1.012 radii.
- `slopes-off-on.png`: from straight above.

Cut from `claude/who-lives-where` (WHO LIVES WHERE 2 wasn't READY yet); that lane's READY and `main` (ac867c9d) are merged in since.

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
| `biome.ts`, `planet.ts` | ask for it; a world keeps the switch it was made with |

The trains stand in a grid of space, not one on each of the cube's six faces: so a cube's edge is nowhere, and the bench's one miss (9 quick turns against 7) is gone.

## The proof
`Temp/check-thirst.cjs`: 12 claims in about a minute and a half, 12 planted faults, each seen red.

| Claim | Found |
|---|---|
| Bands within 25 degrees across the slope, eight worlds | 91% of 320 places (85% wanted) |
| Less rain, less green | 81%, 69%, 52%, 32%, 13% green; 73 holes and 2 spots at the wet end, 77 spots and no holes at the dry |
| Quick turns over a cube's edge | 0 in 82,000 steps; 0 in open ground |
| The same place asked in another order | the same to the bit |
| From orbit (tiles 3 and 7 deep) | not one sample changed |
| Nearer | only grass and bare ground change places, only inside the belt (6 samples of 54,176 were crumbs swept) |
| A band as one comes nearer (tiles 8 and 10 deep) | 9 of 2474 shared samples differ, 7 without it |
| In a river's or lake's green, or within a wave of a river as it is drawn | 4 of 5735 samples changed |
| Flat ground | none of 15,243 samples changed |
| Crumbs under 4 samples | 0.030% of the land, 0.022% without it |

**Three lines of the brief aren't met to the letter:**
- **"No more ground changes a picture than on the base branch."** In a slow drag at 1.012, bands filling the view, 1.45% of the ground changes a picture and 1.00% without. There are more lines for the cells to pass over. Where colours meet, 3.9% of the cells change against 3.5%; elsewhere 0.14% against 0.07%. The claim allows for that and goes red when the edges are made ragged. The fall in 4 s: 15.40% and 15.33%.
- **"No crumbs over what is there without it":** eight thousandths of a percent more.
- **The slope of the 25 degrees** is the one the trains read (0.012, your point 4) over one band's width, where bands plainly show, not the one at BIOME_FOOTPRINT. With the first numbers it was 90% so measured and 79% against the slope at the single point.

**The rest:**
- **Switch off:** `main`, sample for sample (416,160 on eight worlds: kinds, heights, slopes). With it on no height moves.
- **`same-sky.cjs` against `main`:** all 1604 pictures in 27 scenes the same, STARFIELDPLUS among them.
- **Who lives where's own check with this on** (`THIRST=1`) and `check-terrain-readable` with both on (`GROWN=1 THIRST=1`): all claims hold.
- **A fresh clone of the pushed branch:** both checks and the 12 plants, green and red as they should be.
- **A build with both switches on,** in that clone and by hand, as `switch-on.cjs` runs only on GitHub: it builds, all 865 built files read as JavaScript, the page starts and draws its sky, no error. The switches were never put on in this branch.
- **The laws check, in real browsers:** switches off, 726 cells: 710 hold, 16 red and all on the known list. The 114 ground cells with both on: 107 hold, 7 red and known, nothing new.
- `npm run verify` passes (a fresh clone wants `npx next typegen` first).
- **`check-terrain-*`:** 11 of 11 green, switches off.
- **The 148 checks this change can reach** ran on the first numbers, before the feedback, and not again since: 142 green, one not judged (`check-build-trace` wants a build), five red, none of them this change's:
  - `check-floating-player`, `check-starfieldplus-descent`, `check-starfieldplus-grand`: red with the same words on `main` here.
  - `check-starfieldplus`: speed limits this machine misses, 5 times of 5 on `main` as well, by as much.
  - `check-cyclical`: a speed limit missed while other work ran; green twice when run by itself through the runner, red once run directly.

## What it costs
This cloud machine only, a pointer and not the laptop's truth. For the laptop: `node Temp/thirst/laptop.cjs`.

| | On | Off | `main` |
|---|---|---|---|
| A picture, low over a belt | 10.6 ms | 9.8 | 9.6 |
| A picture, slow drag | 13.7 ms | 13.3 | 13.2 |
| A picture, fall of 3 s | 15.7 ms | 15.7 | 16.7 |
| A tile in the belt, once, in a helper | 3.4 ms | 2.6 to 3.2 | 2.0 to 2.2 |
| A tile outside | 3.0 to 3.1 ms | 3.0 to 3.3 | 2.4 to 2.6 |

Nothing is worked out per picture. The pictures here bake their own tiles; on the site helpers do. Two runs differ by as much as on and off do, but for the tile in the belt: 0.2 to 0.8 ms more.

## What still looks wrong
- **Far off the bands end along a straight line,** where the finer tiles end: beyond it the belt is all green or all bare, whichever has more, as there is no kind of ground for a middle tone. Letting them in one tile depth sooner broke them into blocky scraps.
- **On many worlds he will hardly see it on the readable ground:** those have one ink for green and dry alike, and savanna shares the desert's ink everywhere. There it is only a change in the clumps. It wants the inks of PAPER LAND.
- Where two slopes meet, bands fork and hook, and round a hilltop they close into odd rings.
- He must be low: on his canvas they show from about 1.02 radii down.

## Not checked
- Speed on Luke's laptop.
- Moons, and night on the ground.
- Worlds with SPIN or AXIS edited.

No free models or helpers were used.
