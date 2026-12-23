# THIRST: what was done

Between grass and bare ground there is now a pattern where the ground slopes: green with holes, then bands across the slope like the lines of a map, then lone spots, then nothing.
**The switch is `GROWN.thirst` in `terrain/grown/thirst.ts`, and it is off.** It does nothing unless `GROWN.on` (who lives where) is on too. Nothing on the site changes until both are.

**Cut from `claude/who-lives-where` (dc7bbfe3)** with `main` of 10:31Z merged in: who-lives-where-2 was not READY. Its two missing helper files (`Temp/who-lives-where/`) were taken from there as they stood at 59e32cd3, or the 18 older claims could not have been run.

**See it:** `before-new.mp4` (30 s, readable ground, who lives where on both sides, this only on the right), `still-20s.png`, and from straight above `slopes-off-on.png` (made before the last limit below: it has a few more bands).

## Flat ground: no pattern
Three ways were drawn side by side (`flat-none-maze-spots.png`: none | maze, read softly | holes and spots). The maze still breaks into scraps and drowns the rivers. The spots look like punched cheese. None is the cleanest, so flat ground keeps its ragged edge. No line is drawn between the two: bands thin out into the plain edge.

## How it works
| File | What it does |
|---|---|
| `terrain/grown/thirst.ts` (new) | the switch and the pattern: short trains of waves, 0.0065 radians long, each running uphill, about twenty added up at a place |
| `terrain/grown/life.ts` | where grass and bare ground live nearly as well as each other, the pattern says which |
| `biome.ts`, `planet.ts` | one line each: ask for it; a world keeps the switch it was made with |

**Moved from the bench's law, and why:**
- The trains stand in a grid of space, not one on each of the cube's six faces. So a cube's edge is nowhere, and the bench's one miss (9 quick turns against 7) is gone: 0 and 0.
- Crumpled ground, which turns within a band's width, has no bands. At first it had, and only 66% of the bands lay across the slope.
- The pattern comes in at tiles 7 deep, where a band is three samples wide.

## The proof
`Temp/check-thirst.cjs`: 12 claims in about a minute, 12 planted faults, each seen red.

| Claim | Found |
|---|---|
| Bands within 25 degrees across the slope, eight worlds | 90% of 318 places (85% wanted). See the note |
| Less rain, less green | 98%, 80%, 68%, 38%, 18% green; 94 holes and no spots at the wet end, 56 spots and no holes at the dry |
| Quick turns over a cube's edge | 0 in 82,000 steps; 0 in open ground |
| The same place asked in another order | the same to the bit |
| From orbit (tiles 3 and 6 deep) | not one sample changed |
| Nearer | only grass and bare ground change places, only inside the belt (2 samples of 22,090 were crumbs swept) |
| A band as one comes nearer (tiles 7 and 9 deep) | 9 of 2420 shared samples differ, 7 without it |
| In a river's or lake's own green | none of 5320 samples changed |
| Crumbs under 4 samples | 0.022% of the land, the same without it |

**Note on the 90%:** that is where bands plainly show, against the ground's fall taken over one band's width (at `BIOME_FOOTPRINT`). Against the fall at the single point it is 79%: the ground itself turns that much within a band.

**One line of the brief is not met to the letter.** In a slow drag 1.29% of the ground changes a picture, 1.19% without it (wanted: no more). Away from edges it is no more (0.73%, 0.74%). The rest is on edges: there are more of them, and green against sand shows where grass against wood shared one ink. Nothing blinks. The fall in 4 s: 4.42%, 4.41% without.

- **Switch off:** the base branch, sample for sample (416,160 on eight worlds: kinds, heights, slopes). With it on no height moves.
- **`same-sky.cjs` against `main` (8e606066):** 26 of 27 scenes the same, picture for picture, STARFIELDPLUS among them. The 27th, `edit`, can't be judged: it stops with the same error on `main` against itself.
- **Who lives where's own check with this on** (`THIRST=1`): all its claims hold. `check-terrain-readable` with both on (`GROWN=1 THIRST=1`): all hold.
- **A fresh clone of the pushed branch:** both checks and all 12 plants, as above.
- **A build with both switches on,** in that clone and by hand, as `switch-on.cjs` runs only on GitHub: it builds, all 866 built files read as JavaScript, the page starts and draws its sky, no error. Then off again: the switches were never put on in this branch.
- **The laws check, in real browsers:** @@LAWS@@
- `npm run verify` passes (a fresh clone wants `npx next typegen` first).
- **The 148 checks this change can reach:** 142 green, one not judged (`check-build-trace`, it wanted a build), five red, none of them this change's:
  - `check-floating-player`, `check-starfieldplus-descent`, `check-starfieldplus-grand`: red with the same words on `main` here.
  - `check-starfieldplus`: speed limits this machine misses, 5 times of 5 on `main` as well, by as much.
  - `check-cyclical`: a speed limit missed while other work ran; green three times when run by itself through the runner, red once run directly.

## What it costs
Asked only in the belt. This cloud machine only, a pointer and not the laptop's truth:

| | On | Off | `main` |
|---|---|---|---|
| A picture, low over a belt | 9.7 ms | 10.0 | 9.8 |
| A picture, slow drag | 12.6 ms | 12.8 | 14.1 |
| A tile in the belt, once, in a helper | 2.3 ms | 2.1 | 1.8 |
| A tile outside | 2.7 ms | 2.9 | 2.2 |

On and off are the same within the noise but for the tile in the belt, 0.2 ms more. For the laptop: `node Temp/thirst/laptop.cjs`.

## What still looks wrong
- **On most worlds he will hardly see it on the readable ground.** Many worlds have one ink for green and dry alike, and savanna shares the desert's ink everywhere. There the bands are only a change in the clumps. The film's world (temperate 16) is one with two inks. It wants the inks of PAPER LAND.
- Where two slopes meet, bands join into forks and hooks.
- A few holes far inside the green stand alone, as small ovals.
- Streams across a belt break into dashes, as they did.

## Not checked
- Speed on Luke's laptop.
- Moons, and night on the ground.
- Worlds with SPIN or AXIS edited.

No free models or helpers were used.
