# HOW fall-1 TO fall-5 WERE MADE
From the code as it stood that minute: commit `6ad813b0a` on `claude/think-whole-1224-c49399`, files `Temp/WHOLE/fall.cjs`, `nested.cjs`, `fabric.cjs`, `paint.cjs`, `stills.cjs`. **Repainted today from the kept maps: all five the same, byte for byte.** Later versions of the files differ a little: use that commit.
```
node --max-old-space-size=8000 Temp/WHOLE/fall.cjs   <out> --dots 1024 --M 512 --steps 32 --w 1152 --share 4 --deep 5 --patch 4261
node                           Temp/WHOLE/stills.cjs <out> woven <out>/w 384 4        # still-1 to still-5 are fall-1 to fall-5
```
Cycle 456, minute 27. Same command, same picture.

## The short of it: four things carry these pictures
Picture `HOW-THE-FALL-1.png`: fall-4 whole, and with one thing after another taken out.
1. **Rose, cream and white are the GALAXIES, not the web.** Without them fall-4 is yellow, copper and purple. There are **50,663** of them on it, most too faint to be seen as points. They tint the rope; some 1,350 are full white.
2. **The net in the hollows is CLOTH, not points.** It lies at 0.06 to 0.4 of the even thickness. There is only about one dot to five cells there; the light is spread over the piece of cloth between the dots, so **no cell of any of the five is empty.**
3. **The scale is long:** 8 doublings of thickness at depths 1 and 2, 12 at 3, 13 at 4 and 5. Read from each picture for itself.
4. **Hot gas stands wide about ropes and knots** (the skirt). In fall-4 it gives more than half as much light again as the rope itself: the rose-brown ground and the soft edge.

## 1. The matter
**Ripples** (`power` in the site's `rails.ts`, `k0 = 2 pi 6`), made steeper from 25 waves a map on. No smoothing of the finest:
```js
power(k) = k / (1 + (k / k0) ** 2) ** 2
g = by * Math.sqrt(R.power(kk) * (1 + (kk / k1) ** 2) ** (hairs.more / 2));      // more 1.8, k1 = 2 pi 25
```
**Six lattices, each a quarter as wide as the last,** about one place; every finer one has the coarser one's push and adds only the waves that one could not hold (`|kx|` or `|ky|` over its limit). The coarse dots under a finer patch go on falling, without weight.
| Lattice | Width (maps) | Dots | Even gap |
|---|---|---|---|
| 0 | 1 x 0.5 | 1024 x 512 | 1/1,024 |
| 1 | 1/4 | 512 x 512 | 1/2,048 |
| 2 | 1/16 | 512 x 512 | 1/8,192 |
| 3 | 1/64 | 512 x 512 | 1/32,768 |
| 4 | 1/256 | 512 x 512 | 1/131,072 |
| 5 | 1/1,024 | 512 x 512 | 1/524,288 |

1.8 million dots for all five pictures together. Pictures: 1, 1/4, 1/16, 1/64 and 1/256 of a map wide, 384 cells. So a patch reaches one quarter finer than its picture needs.

**Gravity, 32 steps** of equal ratio from growth 0.03 to `0.2 * growthAt(27 min)` = **0.18: the gentle law ONCE.** Per step: half a drift, thickness laid on a mesh for every lattice, push, stick, half a drift.
```js
const mid = Math.sqrt(g * to), keep = (g / to) ** 1.5, by = (1 - keep) / mid;     // v = v * keep + by * push
// a mesh follows its patch as that draws together: as wide as nine in ten of its dots, never wider than it began
s = Math.min(1.5 * l.side, 2.4 * c.reach), G = 2 * M (1,024 squares);  rs = 1.4 * s / G;   // coarse and fine pull meet at rs
// what meets is slowed to its neighbours' common speed, on EVERY mesh in turn: so a thread is thin at every width
holds = Math.exp(-stick * over * Math.min(1, (m1 - 1.5) / 3));                    // stick 4, over = ln(to / g), m1 = thickness
hot += speed lost squared;  hot *= Math.exp(-0.5 * over) each step
```
Nothing weakens the pull where much lies (the lane's `tame` 0.4 has no counterpart here).

## 2. The light: cloth, not points
`lay` in `fabric.cjs`, on 1152 x 648 squares, three to a cell each way. **Each dot owns the piece of cloth between itself and its three neighbours.** That piece is laid down whole, in as many parts as it is LARGE ON THE SCREEN, each part an equal share of its matter:
```js
nu = Math.min(64, Math.max(1, Math.ceil(1.3 * longer of the two sides across)));  nv = ... down;   // in squares
each = (weight * there) / (nu * nv);                                             // laid between four squares by share
if (most > 60) patchOver(...)                                                    // larger still: its two triangles, square by square
```
So a hollow gets some fifteen parts a cell, each nearly weightless, and a rope gets them from many pieces lying over each other. The light goes by thickness (1 = even), never by a count.

| Thickness, share of cells below | 1 in 100 | 10 | 25 | half | 75 | 90 | 99 | 99.91 |
|---|---|---|---|---|---|---|---|---|
| fall-1 | 0.16 | 0.25 | 0.35 | 0.52 | 0.87 | 1.6 | 7.5 | 50 |
| fall-2 | 0.11 | 0.18 | 0.26 | 0.39 | 0.66 | 1.3 | 11 | 53 |
| fall-3 | 0.06 | 0.13 | 0.20 | 0.34 | 0.67 | 2.7 | 29 | 283 |
| fall-4 | 0.03 | 0.06 | 0.13 | 0.43 | 3.9 | 13 | 60 | 380 |
| fall-5 | 0.01 | 0.04 | 0.08 | 0.18 | 0.94 | 8.2 | 46 | 275 |

## 3. The scale and the inks (`woven` in `paint.cjs`)
Averaged into 384 cells, then for each cell, `m` thickness, `about` = `m` run together three times over 5 squares each way (1.7 cells), `heat` = how unlike the speeds in it are, plus `hot`:
```js
thin = log2(1st in 100 + 0.02);  thick = log2(99.91th in 100 + 0.02);  cold, hot = log2(heat) at 25 and 99.7 in 100
t     = clamp((log2(m + 0.02) - thin) / (thick - thin))
fine  = clamp((log2(m + 0.02) - log2(about + 0.02)) / 3.2)                       // how far it stands out: the hairs
warm  = clamp((log2(heat) - cold) / (hot - cold))
skirt = clamp(log2(1 + 1.6 * gas) / 7)
ink   = along(SCALE, 0.2 * warm + 0.9 * t ** 1.55)
part  = min(1, 0.055 + 1.02 * t ** 1.6 + 0.3 * fine * (1 - t))                   // 0.055: the hollows' floor
glow  = 0.78 * skirt ** 1.7 * (1 - 0.7 * part)
all   = 1 - (1 - part) * (1 - glow);   colour = mix(ink, mix(mix(VIOLET, ROSE, 0.6), AMBER, 0.9 * skirt), glow / (glow + part))
all  *= 1 (falls 1 to 3), 0.75 (fall-4), 0.42 (fall-5);   then 20 tones, by the 4 x 4 pattern, on the ground (3, 7, 5)
```
| `thin` to `thick` (log2) | fall-1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|
| | -2.5 to 5.6 | -3.0 to 5.7 | -3.7 to 8.1 | -4.4 to 8.6 | -5.0 to 8.1 |

**SCALE,** seven inks, evenly spaced: (88, 65, 168) (136, 69, 169) (191, 76, 161) (232, 86, 136) (255, 128, 110) (255, 240, 0) (250, 248, 242).
Out of the site's dyes: royal-blue (29, 60, 166), orchid (177, 73, 170), light-red (255, 92, 122), tangerine (255, 147, 104), daffodil (255, 240, 0), vellum (250, 248, 242), light-blue (126, 166, 255).

**The skirt** (`skirts`), before averaging: what is hot spreads, the hotter the wider. `top` = the 99.95th in 100 of heat; three classes, each run together three times over its reach:
| Heat, share of `top` | 0.015 to 0.06 | 0.06 to 0.25 | over 0.25 |
|---|---|---|---|
| Reach each way, share of the picture's width | 0.0022 (0.8 cells) | 0.0055 (2) | 0.013 (5) |

Mean light in fall-4: body 0.19, skirt 0.11, hairs 0.008. In falls 1 and 2 the skirt is a tenth of the body.

## 4. The galaxies (falls 4 and 5 only)
**Dealt by weight, onto the cloth:** one for so much matter, its place anywhere on its piece of cloth, by a number of its own. Hence strung along threads. Gap where even: 12/93,000 of a map, on the flat sheet.
| | dealt | in cells | half fainter than | over 0.25 | over 0.5 | full white |
|---|---|---|---|---|---|---|
| fall-4 | 50,663 | 17,189 of 82,944 | 0.10 | 7,549 | 3,174 | 1,354 |
| fall-5 | 2,233 | 1,426 | 0.23 | 956 | 401 | 170 |
```js
great = luck ** -0.8;                        // luck: 0 to 1, its own. Few are great, very many small
lit   = clamp(0.1 * great * (0.55 in fall-4, 1.3 in fall-5));
old   = 1 - clamp(left / 0.9);               // left: how much its place has left to burn. Middle: 0.45 in fall-4, 0.66 in fall-5
ink   = old < 0.35 ? light-blue to vellum : old < 0.7 ? vellum to tangerine : tangerine to light-red;
now   = was + (ink - 0.4 * was) * lit;       // ONE cell. ADDED to the web, each one on top of the last, up to 255
```
With 0.45 left to burn the ink is half way from vellum to tangerine: **that is the cream.** Three galaxies to a lit cell, most of them faint, added up: **that is the rose bloom over the rope.** The blue ones in the hollows have much left.

## 5. What this says about today's picture in depth (read in `web-hairs`, dde817b77)
1. **The hollows are cut away on purpose.** `HAIRS.bare` is `[0, 0, 10, 35, 70, 100]` by depth, and below 0.6 of it (`none`) a piece of cloth gets no point at all: at depth 4 nothing thinner than some 42 times the even is drawn, before `sees` shifts it. The net of the originals lies at 0.03 to 0.4. **Take that out first;** it costs one line, and nobody has seen the picture without it.
2. **The points already lie in the cloth** (`strew` picks them inside each piece). What is wrong is only how many each piece gets: `many` goes by its matter. Let it go by its size ON THE SCREEN (1 to 2 for each cell it covers, one for less), and each carry its share of the matter. That is `nu * nv` above.
3. **The ink goes by thickness alone** (`cold`, `hot`: 10 to 11.5 doublings, starting at 1 to 8 times the even). Start it at `thin` above.
4. **The gas's skirt is missing.** The heat is there, the fourth number of each dot.
5. **Galaxies are too few and too white.** They need the faint many, added to the web and not laid over it, in the ink of their age. In depth: as many as give the numbers above in a picture; that is about one for every (1/2,300 of a map)³ of even matter.
6. **It gathers by the law twice** (`GROW` 2), these pictures once. Twice eats the feeders, and with them the net.

## 6. What can't be taken over as it is
- **A sheet has one layer, depth has many.** Hollow over hollow fills the gaps with even haze. So the layer in full light must be thin (a sixth to a third of the picture's width: a third worked for one knot on the bench), and standing out from what lies about (`fine`) must count for more than 0.3.
- **The scale was read from each still by itself.** On a moving picture that pumps. Take the table's `thin` and `thick`, straight between depths.
- **The rope's woven body is a folded sheet,** seen from above. In depth it is a bundle, so it can come close, but never be the same cloth.
- **Fall-4 has a soft, empty corner at the lower right:** there the finer patch ended. That is a fault, not a look.
- The place was picked: among hairs, beside a rope, on the heaviest small crowd near it.
