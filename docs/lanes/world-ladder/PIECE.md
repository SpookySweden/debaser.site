# A PIECE, exactly
For whoever builds on the land under COUNTRY: what one is, how a place finds its spot in it, what may be asked of it. The code is `app/lib/backdrops/starfieldplus/terrain/grown/`: `ball.ts` (names and places), `deep.ts` (the piece, how it grows, how it is read). **If this page and the code differ, the code is wrong: tell me.** Version 2; what is new is noted at the foot.

## 1. The levels
A world is a cube's six faces blown up to a ball. Each level cuts every face into a square of pieces, each piece 128 samples a side.

| level `l` | name | pieces along a face's side `ACROSS[l]` | a sample, at a face's middle | a piece |
|---|---|---|---|---|
| 0 | WORLD | the whole ball as one net, 96 cells a side | 133 km | |
| 1 | REGION | 4 | 25 km | 3,200 km |
| 2 | COUNTRY (`FINEST`) | 16 | 6.2 km | 800 km |
| 3 | DISTRICT | 64 | 1,555 m | 199 km |
| 4 | VALE | 256 | 389 m | 50 km |
| 5 | PARISH | 1,024 | 97 m | 12.4 km |
| 6 | FARM | 4,096 | 24 m | 3.1 km |
| 7 | FIELD (`DEEPEST`) | 16,384 | 6.1 m | 780 m |
| 8 | METRE | 65,536 | 1.5 m | 194 m |

- `FINEST` stays 2 and means COUNTRY, as the deltas, the beds and the fire read it. The last level made here is `DEEPEST`. This page is about 3 to 7; METRE has its name and its place in the net, its land is another lane's.
- `SIZE[l]` is a sample in radians: `2 / ACROSS[l] / 128`. Toward a face's corner samples lie closer: at (a, b) on the face one is `SIZE[l] * sqrt(1 + b*b) / (1 + a*a + b*b)` radians along a, and with a and b changed over along b. So 6.1 m is the most; in a corner it is 2.9 m the long way.
- **Metres.** All is worked out as if every world were as large as the Earth: `RADIUS = 6,371,000` metres to a radian. A world of another size is the same land at another scale: multiply every length (heights, widths, samples) by its radius over `RADIUS`, every water by the square of that. A small world so needs fewer levels: `deepestFor(radius in metres, sample in metres)` says which is the first that is fine enough.

## 2. Its name
`nameOf(l, f, i, j) = ((l * 6 + f) * 65536 + i) * 65536 + j` from level 3 on: level, face 0 to 5, place along a and along b (REGION and COUNTRY keep the small numbers they always had, with 64 in place of 65,536: so always go through `nameOf` and `whereIs`). A whole number under 2^38: **not an int32**: no `|`, no `Int32Array`, only `Math.floor` and `%`. `whereIs(name)` gives `{ l, f, i, j, a0, b0, side }` back; `WHO.name` is a `Float64Array`.

## 3. A place on the ball, a place in a piece
KEPT are 160 x 160 samples (`KEEPS`): its own 128 (`CORE`) and 16 more all round (`EDGE`). (It grows with 24 all round, `PAD`, and throws the outer 8 away.) Sample (x, y), 0 to 159, lies in the array at `y * 160 + x`.

- **From the piece to the ball:** `a = a0 + ((x - 16) / 128) * side`, `b = b0 + ((y - 16) / 128) * side`, then `facePoint(f, a, b, P)`: a unit vector.
- **From the ball to the piece:** `faceOf(p)` gives face, a and b; `i = floor((a + 1) / 2 * ACROSS[l])`, j the same of b; then the first line turned round. `pieceAt(l, x, y, z)` gives the name, `onFace` a and b also past the face's edge.
- **A sample is a point, not a square.** Sample 16 of a piece is sample 144 of the one to its left. A parent's sample is every fourth of the child's: on one face the nets lie exactly on each other.
- **Near a joint two pieces have a say, at a corner up to four,** 10 samples to either side (`BAND`): `whoAt(l, x, y, z)` gives how many, and in `WHO` their names, places and shares, which add up to 1. Always read through it, or a joint shows. Whoever wants one piece only: its own 128 are right by themselves, with a small step at the rim (a middle river lies there to the sample alike, the ground between the rivers doesn't).
- Use doubles for places: 6 m is a millionth of a radian.

## 4. What is kept
```ts
type Deep = {
  name: number;
  h: Float32Array;       // 160 x 160  height, METRES over the sea's level
  water: Float32Array;   // 160 x 160  land that drains through here, square metres, each times its rain
  rec: Uint8Array;       // 160 x 160  way down: 0..7, 8 = nowhere (the sea, or out of the piece)
  ground: Uint8Array;    // 160 x 160  what kind of ground
  up: Uint16Array;       // 160 x 160  height over the water it drains to, DECIMETRES, 65,535 at the most
  heat: Float32Array;    // 5 x 5      degrees at the sea's height, every 40th sample
  wet: Float32Array;     // 5 x 5      rain, 0 to 1, the same
};
```
**307,400 bytes** (12 a sample). Everything is a flat array: it goes through `postMessage` and may be handed over whole.

- **`h`.** The bench's one number: `METRES = 6100` metres to one height of the world's own land; `h / METRES` is what the rest of the code calls a height. **Sea** is where `ground` says so: there `h` is 0 or less, the sea's floor. In a **lake** it is the water's own level, flat. In a **river** it is the river's surface: how deep it is below that belongs to whoever draws the bank (see 5).
- **`water`.** Land above times rain (0.08 in a desert to 1.08). At a river handed down it is the parent's figure, to the last bit but for rounding, so it is one amount on every level.
- **`rec`.** The eight ways: `DX = 1, 1, 0, -1, -1, -1, 0, 1`, `DY = 0, 1, 1, 1, 0, -1, -1, -1` (`grid.ts`). Next sample: `x + DX[d], y + DY[d]`. Following it never climbs in `h` and always ends: in the sea, in a pool, at ice or at the piece's rim.
- **`ground`:** 0 SLOPE, 1 SEA, 2 LAKE, 3 BED (a river the level above handed down), 4 FLOOR (the flat a river has worn beside itself, laid by this level or one above), 5 BROOK (this level's own rivers, from 16 samples of land), 6 ICE (a body of ice: `h` is its surface, no river runs on it; one that comes to it ends, and begins again at its foot). A brook that isn't handed down yet (under 4 of the parent's samples) is each piece's own: at a joint it may break off. Rock, soil, wood and grass aren't in it: they follow from slope, `up`, `heat` and `wet`, by the laws that stand in `life.ts`.

## 5. Rivers as lines
`riversOf(land, name, least)` (`least`: from so many samples of land, 4 if nothing is said) works them out of `rec`, `water` and `h`; they aren't kept twice. One flat `Float64Array`, eight numbers to a stretch: **x0, y0, z0, x1, y1, z1, water, floor**.
- x and y are samples of the kept piece, with fractions; z in metres, never climbing from 0 to 1. **It is the very line the next finer level lays its bed along**, so whoever draws from it draws the same river as everybody below.
- **It bends.** On the floor it has worn a river swings: a wave some eleven of its widths long, up to 2.6 widths to either side. The level under the one that laid the floor decides it, `riversOf` of the one that laid it already tells it, and every finer one takes it over. From a fall of 4 in 1,000 on it swings less, from 30 in 1,000 on not at all. A stretch that swings comes as six short ones.
- **It has arms.** Here and there, by a slow noise along the river, a side arm runs three and a half widths off for some way, with three tenths of the water, and comes back: ordinary stretches, whose water is the arm's. The main river keeps all of its own.
- **Small water joins soon.** Water of under 24 samples of land that runs a sample or two beside greater water goes over to it, and any water to one of six times its size. So `riversOf` isn't `rec` followed step by step; use `riversOf`.
- **Its width:** `channelOf(land, water, x, y, z)`, metres from bank to bank at a unit point: 0.0021 times the root of the water, a third wider here and narrower there. Please all take that one.
- `floor`: half the width, in metres, of the flat beside the river: `0.0165 * sqrt(water) * (1 + 0.4 * noise at the place)`.
- **The law of floors:** a floor is laid by the ONE level where half of it is first a sample wide or more and less than a sample of the level above. Finer levels take it over as it lies. (DISTRICT lays the wider ones too, at the most 9 km to either side.) A place belongs to the river it is nearest to for that one's size, and between two rivers that don't join a sill of the old ground is left. **Under 6 m, half width, nobody has laid it: that is yours.**

## 6. What is read of it
- **A child** (four times finer, sixteen to a piece) reads, through `whoAt`, the heights of every piece that has a say in its 176 x 176; and of the same pieces, each its own 128, the rivers with four samples of land or more. Nothing else of the level above, and nothing of any level above that but the lakes and the sky.
- **A neighbour reads nothing.** Two neighbours never see each other: they agree since they read the same parents. So a piece is the same whoever asks for it and in whatever order. `parentsOf(name)` lists what must be there first (one to four).
- **What the child may do to it:** its heights mean what the parent's say (four by four); it adds only what is narrower than two of the parent's samples; a river handed down keeps its way and its water, and only falls. So what you read from a piece will still be true one level down, to within its own sample.

## 7. For the lanes that go below 6 m
Take a FIELD piece as your parent and treat it as above: hold your own four by four to its heights, take its rivers from `riversOf(land, name, 4)`, leave them where they are. What it doesn't have: bridges between the 6 m samples, banks, stones, a river's bed under its surface. All of these are in `deep.ts`:

| ask | and get |
|---|---|
| `neededFor(name)` | the pieces that must be there first: itself and all that have a say on its own ground |
| `landOver(land, name)` | its own land as it is read: 129 x 129 metres (`Float32Array`), its neighbours blended in, so no rim moves later; sample 128 is the next piece's 0. **Null while one of `neededFor` isn't in** |
| `shapeOf(name)` | its true shape in metres: `far`, the eight ways' lengths; `area`, a sample's ground; `xx`, `xy`, `yy`: a step of x along and y across is the root of `xx*x*x + 2*xy*x*y + yy*y*y` long. A circle on the ground is that set equal to its radius squared |
| `wetness(up, rain, steep)` | one number, 0 to 1, for how wet the ground is: `up` in metres (`Deep.up / 10`), rain as in `wet`, steep in metres a metre. A bank is wet in a desert too; a flat holds what falls on it; a slope sheds it |
| `channelOf`, `floorOf`, `riversOf` | rivers: see 5 |

**Files to try with:** `pieces/` beside this page: three pieces one inside the other, DISTRICT, PARISH and FIELD, and how to read them in `pieces/README.md`.

## New in version 2
Names, arrays and bytes from level 3 on are as they were. New: METRE in the net; REGION's and COUNTRY's names are their old small numbers again; ground 6, ICE; bends, arms and early joining in `riversOf`; `channelOf`, `landOver`, `neededFor`, `shapeOf`, `wetness`. The three files are made by the law as it is now.
