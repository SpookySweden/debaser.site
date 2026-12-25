# REEFS AND RINGS: report

**Nothing is on `main`, and the switch is off** (`GROWN.reefs`, `terrain/grown/reefs.ts`). The branch stands on LANDS TOGETHER BASE with the newest `main` merged in.

## For Luke (in this folder)
- `reefs.mp4`, 40 seconds: a sea world from orbit, down to a string of islands, along it from the green peak to the empty ring at one height, low over the last lagoon; then a warm coast.
- `1-from-orbit.png`, `2-the-young-end.png`, `3-the-old-end.png`, `4-a-warm-coast.png`: large stills.

## What a person sees
- **From orbit** a string of small islands on open water: green with a grey top, then green in a pale ring, then a speck of green in a pale disc, then the disc alone.
- **From about 1.4 radii down** the pale rim of the reef draws itself round each. It is there from the height at which it is over two cells wide; higher up it is part of the pale water.
- **Low down** the old rims carry banks of sand, with a few ways through. The lagoon is flat pale water.
- **In cold seas** the same strings, some with snow on top, simply go under: no ring.
- **Along warm open coasts** a pale line a little way out, quiet pale water behind it, from about 1.04 radii down.
- **DROWNED worlds** keep their shape. The shallow parts of their rings, in warm water, have the same reef ink, so it reads as one thing at two ages.

## Which worlds
All 48 ocean worlds have up to five strings, about a third of the temperate ones up to two. On an ocean world the first string is looked for in warm water, so that the whole story is on show where a world has room for it: my choice.

## The faults of the bench
| Fault | Now |
|---|---|
| specks of reef from afar (122 of 183 pieces) | 9 of 234, counted on the tiles as they are drawn, orbit to 0.02 radians |
| a dark moat in half-warm water | none: there the coral is low and thin, its lagoon as pale as its rim |
| rings too round, all alike | each has its own raggedness and is drawn in one way by its own amount |
| strings running into land | a string ends where the sea gets shallow; one with fewer than six islands is not laid at all |
| hills are plain cones | still, with valleys and ridges in them |

## Where I left the brief
- **The coast's depth is not read at 0.012.** The line broke up into dots there: the ground has creases where its plates meet. It is read at the corners of a lattice 0.02 apart, kept per world, and run smoothly between them.
- **The coast's reef is a line of one width (0.0056 radians),** only where the open sea lies before it. By the depth alone a flat shelf was a field of blotches. So it covers 0.7% of the shallow floor, not the bench's 7%.
- **No river of the coarse grid runs on a string's island:** the islands are a few of its cells wide, and rivers lay across them as bars.
- **With LAND BY RAIN on** the islands keep their own shape: the grown land's net is too coarse for a rim, and wore it off. Seen in pictures (`Temp/reefs/with-rain.cjs`), no claim of its own yet.
- **How warm the sea is stands twice,** in `biome.ts` and here, because the climate is made from the heights. A claim holds the two together.

## Proof
On my own machine.
- **Off, it is `main`:** `same-sky.cjs origin/main .`: 1,604 pictures in 27 scenes, cell for cell the same, STARFIELDPLUS among them. The ground of 36 worlds is as DRIED SEA made it, to the bit.
- **`Temp/check-terrain-reefs.cjs`:** 14 claims, about a minute; 15 planted faults, each seen red.

| The brief's claim | Measured |
|---|---|
| no more hill than the younger island before | 0 of 500 |
| the hill, of its island's square, by age | 23, 16, 10, 6, 1, 0% |
| reef in water under 19 degrees | 0 of 670 places |
| rings sliced | 0 of 143; each met on 79% of the ways out or more |
| coastline moved | 0 of 99,571 places |
| slope is the height's own | wrong at 2 of 10,164 places |
| pieces of reef under 8 samples | 9 of 234 |
| another kind from a height than on the ground | 0.8% of places from orbit, 0.2% at 0.0015; no hilltop missing at any height |
| a fall in 4 s, the worst picture | 5.3 and 5.9% change, 4.3 and 5.6% over the bare sea |

- `npm run verify`: passed. The laws check: 726 cells, none off its list.
- **A build with the switch on** (in a fresh clone, on the final code): it builds, every built file is good JavaScript, it starts and draws 60 pictures with no error. In the branch it is off.
- **A fresh clone of the pushed branch:** the check and its plants run there and hold.
- The other ground checks (22 besides this one, all run one at a time): 19 hold. **Three are red, and not from this lane:** the same claims fail with the same numbers without my code.
  - `check-land-by-rain` VALLEYS: 13 of 18 places. LANDS TOGETHER BASE alone has 17; with today's `main` merged in and nothing of mine, 13.
  - `check-terrain-drowned-salt` and `check-terrain-shattered`, OTHERS: they hold five worlds' frames to a print of an older `main`. The tip of `claude/lands-together` fails them alike.
- `check-land-by-rain` OFF keeps a list of the other lands' files; `reefs.ts` is on it now.

## Speed
`node Temp/reefs/laptop.cjs` (about a minute, a quiet machine; `384x216` for his size), for the coordinator. My own machine is only a pointer. Milliseconds a picture at 600 x 323, in brackets the slowest of twenty:

| | orbit | fall of 3 s | drag along the string | drag along a coast | a tile: orbit, 1.05, low | a world made |
|---|---|---|---|---|---|---|
| on | 4.5 (6.2) | 17.4 (52.2) | 21.8 (24.5) | 18.5 (20.1) | 0.75 / 1.08 / 1.67 | 13.9 |
| off | 4.1 (5.2) | 15.9 (31.1) | 15.8 (26.7) | 18.9 (23.2) | 0.53 / 0.56 / 0.94 | 6.9 |
| on, 384 x 216 | 2.7 (3.6) | 10.6 (33.6) | 12.3 (16.4) | 10.3 (11.8) | 0.74 / 1.10 / 1.58 | 13.5 |
| off, 384 x 216 | 2.7 (3.8) | 8.4 (24.9) | 8.9 (10.8) | 10.0 (11.9) | 0.57 / 0.54 / 0.55 | 5.8 |

- **The one to time first is the drag along the string.** Off, that way goes over empty sea, the cheapest ground there is; on, there are islands to draw. A tile low over an island takes about twice as long to make, up to a millisecond more, on a helper.
- Making such a world takes some 7 ms more, once, in small steps.
- Two runs differ by a fifth and more. With today's `main` merged in, a low picture costs about twice what it did here on the base, with the switch off as well.

## What looks wrong still
- **From orbit the oldest islands are pale discs, not rings:** their rim is thinner than a cell there. The age still reads, by how much green is left.
- **The coast's line comes in at once,** as each tile dissolves in, not by growing.
- **On worlds drawn wholly in their own colour** the sand banks are that colour too, and stand out less from the reef.
- From high up the outline of a small island steps in squares, as every coast does at that height.
- Clouds hide a good part of a string from orbit. The film has none, so the ground can be judged.

## Not done, not proved
- **Nobody has seen it on the real site.** The build with the switch on starts and draws without an error, but its picture shows the web of galaxies. I tried to fly there (`Temp/reefs/real.cjs`): it finds a sea world with five strings and says it is low over it, but the picture stays open space, over a desert world as well. So the tool is at fault, not this ground, but it proves nothing either way.
- **Luke's laptop:** no time from there.
- `checks:changed` as a whole was not run; the checks named above were.
