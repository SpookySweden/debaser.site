# A METRE PIECE, exactly
For whoever draws the ground one stands on, or digs in it: what one is, how a place finds its spot in it, what may be asked of it. The code is `app/lib/backdrops/starfieldplus/terrain/metre/`. **If this page and the code differ, the code is wrong: tell me.** Version 1; what changes is noted at the foot. Read `docs/lanes/world-ladder/PIECE.md` first: all it says of names, places and joints holds here.

## 1. Level 8 of the ladder
| level `l` | name | pieces along a face's side | a sample, at a face's middle | a piece |
|---|---|---|---|---|
| 7 | FIELD | 16,384 | 6.08 m | 780 m |
| **8** | **METRE** | **65,536** | **1.52 m** | **195 m** |

- **Its name** is PIECE.md's: `((8 * 6 + f) * 65536 + i) * 65536 + j`. A face holds just as many pieces as the name has places: there is no level 9 under this law. `nameOf(8, f, i, j)`, `whereIs(name)` and `pieceAt(8, x, y, z)` are the ladder's own (`grown/ball.ts`).
- **Kept are 160 x 160 samples:** its own 128 and 16 more all round. Sample (x, y) lies in the array at `y * 160 + x`, and on the ball at `a = a0 + ((x - 16) / 128) * side`, b alike. Every fourth sample is a FIELD sample's place.
- **Near a joint** blend as everywhere on the ladder, 10 samples to either side: `whoAt(8, x, y, z)`.
- **All in metres on a ball as large as the Earth** (6,371,000 m to a radian).

## 2. Samples lie askew
Toward a cube's corner a sample is down to half as wide, and its two sides are not square to each other. **Never take a step in samples for a distance.** `metric(f, a, b)` gives `ee, ff, gg`: a step of (dx, dy) samples is `sqrt(ee*dx*dx + 2*ff*dx*dy + gg*dy*dy)` metres. `toSamples(m, east, north)` turns metres along two square ways into samples: draw a stone, a tuft, a bank with it, or it is an egg there. (Over one piece the metric may be held for one: it is off by a hundred-thousandth.)

## 3. What is kept, for each sample
```ts
type Metre = {
  name: number;
  h: Float32Array;       // 160 x 160  the ground's top, METRES over the sea, its lines' beds NOT yet cut in (see 4)
  gravel: Uint16Array;   // 160 x 160  how deep gravel or broken stone lies on the rock, MILLIMETRES
  sand: Uint16Array;     // 160 x 160  ... sand on that
  soil: Uint16Array;     // 160 x 160  ... soil on that: its top is h
  wet: Uint8Array;       // 160 x 160  how wet the ground is, 0 to 255
  sun: Uint8Array;       // 160 x 160  how much sun its slope gets over a year, 0 to 255
  lies: Uint8Array;      // 160 x 160  what lies on top (below); 128 more where the river made it
  lines: Float64Array;   // 12 numbers a knot: rivers and brooks (4)
  stones: Float64Array;  // 6 numbers a stone: the great ones that rolled (5)
  trees: Float64Array;   // 10 numbers a tree (5)
};
```
- **The rock's top** is `h - (gravel + sand + soil) / 1000`. From the rock up: gravel, sand, soil. Whoever digs takes from the top.
- **`lies`:** the valley's own numbers: 0 rock, 1 gravel (round, a river's), 2 scree (broken), 3 sand, 4 bare soil, 5 grass, 6 dry grass, 7 heath, 8 sedge, 9 reed, 10 snow, 13 ice, 14 lava, 16 dust, 17 mats of life, 18 sea, 19 lake. **`lies & 127` is the kind; bit 128 says bed, bank or gravel bar:** there, and only there, `h` may differ from what FIELD says.
- **Held to FIELD:** four by four (from sample 16 on, as the ladder has them) `h` means what FIELD means there, but where bit 128 stands.

## 4. Rivers and brooks: `lines`
Twelve numbers a knot: **x, y, level, half, deep, turn, fall, water, next, up, bank, own**.
- `x, y`: samples of this piece, with fractions, also past its rim (as far as they reach into it). `level`: height of the low water, metres; from a knot to its `next` it only falls.
- `half`: half the width in metres from bank to bank, by the ladder's `channelOf` (`0.0021 * sqrt(water)` across, wider here and narrower there), 100 at the most. `deep`: the water's depth at the deepest there, metres. `turn`: -1 to 1, how sharply it bends; under 0 the outer bank is on the right going down (left is from +x toward +y of the piece's own net). `fall`: metres a metre. `water`: PIECE.md's. `next`: which knot comes next, -1 none. `up`: the greatest that comes into it, -1 none: only that one goes over evenly into its width; a brook that runs into a river keeps its own to the end. `bank`: how high the brim stands over the low water, metres. `own`: this knot's own number, the same in every piece.
- **The bed is a function, not samples:** `channelAt(piece, x, y)` finds the nearest line (into `CH`: how far aside, how deep, how high the water), `bedAt(CH)` says how high bed or bank are there. The ground one sees is the lower of `h` and `bedAt`; water stands where that is under `level`. A brook of half a metre so has its bed though a sample is three times as wide.
- Brooks begin at 30,000 square metres of land at full rain. What has less is wetness in a hollow. The ladder's bends and side arms are in it as `riversOf` tells them.
- A river so has the same width, depth and level in every piece. In ground of kind `ice`, `bare` (below) there are none.

## 5. Lists
- **`stones`:** x, y (samples), z, size (metres across), own number, how far it rolled (metres). Its number is the place it broke from: the same in every piece that has it, and in no other stone.
- **`trees`:** x, y, z, high, wide (metres), years, kind (0 to 3: the valley's `KINDS`), dead (0 no, 1 standing, 2 lying), how well it does there (0 to 1), own number. `trees.cjs`' `grow` takes them as they are.
- **Every piece lists all that stands in its 160 x 160.** Who draws each once takes those with x and y from 16 to under 144. `z` is this piece's own ground: near a joint read it anew from the blend.

## 6. Smaller than a sample
Stones of a hand's breadth, tufts, ledges in a face, ripples: functions of the place, as in the valley's `land.cjs`. The place is the point on the ball times 6,371,000, all three numbers in metres; and a net of places counts along a face in samples of this level (`X = (a + 1) / 2 * 8,388,608`), never from a piece's corner. Then it is one land, whoever asks.

## 7. What it reads, and what may be read of it
Its FIELD parents (`metreParents(name)`: four in a face's middle, six to twelve toward its rim, for there samples are smaller and 300 m are more of them), their rivers' lines, the world's noises, the place. No neighbour, nothing above FIELD. **On one face two neighbours have the same numbers to the last bit wherever both keep a sample;** over a cube's edge their nets lie askew to each other, and what one sees of the ground agrees to within 0.1 m.

## 8. Other worlds
`kindOf(world)`: **wet** (grass and trees), **dry** (a desert: thin soil, sand on the floors, grass only by the water, no trees), **mats** (a wet world younger than 0.1: no roots, crusts by the water). **ice** and everything else are **bare**: `h` is FIELD's own land, `lies` says ice, snow, broken stone or dust, and there are no layers, lines, stones or trees. Worlds the ladder doesn't grow (no sea: airless, lava) have no FIELD, so no METRE either.

## 9. Asked for in a helper thread
`makeMetreHelper` (`metre/helper.ts`), in a worker `metre.worker.ts`: `metre-init` with the world, `metre-have` with FIELD pieces, `metre-make` with an id and a name. Back comes `metre-piece`, its arrays handed over, or `metre-lacks` with the FIELD pieces that must be there first.
