# E IN NUMBERS: the hour
For piece E: dusk, night, moonlight, several suns. Bench, to read, never to merge: `Temp/paper-fits/hour.cjs` (the whole law, some sixty lines) and `light.cjs` on `claude/think-paper-fits-48e9d8`. FITS.md part 8 is the ground E stands on: every ink by its sun at noon.

**Nothing of the evening is invented anew.** SECOND SUNS has it: `sunair.ts` and `nightlight.ts`. E lets the new ground hear it.
**The rule behind all of it:** a shadow is as strong as the light it blocks. After sunset only a moon, a great planet or the galaxy's heart throws one.

## 1. What is asked, and at which door
| Asked | Door | There today? |
|---|---|---|
| where each sun stands, how bright | `SUNLIGHT`, or `LIGHTS_THERE` | yes |
| **each sun's HEAT,** for its light's colour | the world's `sunHeat` for the first | the first yes; **the second hands on only its dye: one number more** |
| how strong a sun is, by its height | `sunlightAt(...).strength` | yes |
| how red | `through(ink, air, depth)` | yes |
| how strong its shadows | `shadowBy(up)` | yes |
| how far the land, the water has gone over to the light that is left | `duskLand(up)`, `duskSea(up)` | yes |
| the whole sky's light on level ground | the `sky` that `globe.ts` works out for `darkFrame` | **worked out, not handed on: one line** |
| the night's strongest light | `LIGHTS_THERE`; `leads`, `upBy` | yes |
| each ink by kind and sun | piece D's one door | yes |
| which side of a hill, and what lies in shadow, for EACH light | the ground's own light map, one a light | for the first sun only |

## 2. In which order
For a place and its kind. `level` is the day ink on level ground, `lit` the day ink as one sun's side and shadow make it.
1. **Each sun:** `up`, the sine of its height THERE. Its colour: `through(LIGHT of its heat, air - 1, depth)`, where air = 1 / (up + 0.025). (Minus 1, for the noon ink has one air in it already.) `through` gives a hue and no strength: scale it so that every sun gives as much as one like ours at that height, times 0.6 + 0.4 x smooth(up / 0.42).
2. **Its day:** level + (lit - level) x `shadowBy(up)`, times that colour.
3. **Several suns:** the days added by their share of `strength`. Each has its own sides and shadows, so one hill has two colours. Leaves and water have ONE ink: that of the suns' mean heat, by how much light each gives.
4. **What is left:** the day ink without its sun's colour (divide by LIGHT), 0.22 of the way to land's middle colour (122 124 98), greyed by `dullBy` x 0.75, times [sky x 1.2 + `STARLIGHT` + moon x 0.9 x how much of the moon it has].
5. **How much of the moon:** turned away or in its shadow 0; level 0.6; facing it 1. Near the ground five steps: 0, 0.3, 0.62, 0.86, 1.
6. **The eye opens in the dark, place by place:** that light, if under 0.5, times (0.5 / it)^0.55, at the most 2; with no moon a third more. So a moon's shadow is strong and one still sees the ground in it.
7. **Over from 2 to 4** by `duskLand`, water by `duskSea` (sooner).
8. **Water** shows the very sky that is drawn, where the look goes on from it (blocks of 8 x 4 cells are fine enough; where that way leaves the picture ask the sky's own function there, not one colour for all the rest: on the bench that left a line across the river), 0.5 of it from above and 0.95 seen flat. **In the dark it is never under 1.55 times open grass:** the river holds the last light. With a moon 0.6 of the way to its silver (168 192 240).
9. Then haze, as by day: the sky's lowest colour, so it follows by itself.

**Two heights of one sun, and they differ.** The land goes by its height over LEVEL at the place itself. The sky goes by its height over the horizon that is SEEN, which lies lower the higher one is: 5 degrees under level from 0.004 radii up, 10 from 0.016 (`dip`; the evening's code minds it already). So from high up a sun can stand in the sky while the land below has had its sunset. That is right; don't mend it.

## 3. The numbers, for a check (air 0.55 deep, a sun like ours)
| Height, degrees | 90 | 40 | 25 | 15 | 10 | 6 | 3 | 1 | 0 | -3 |
|---|---|---|---|---|---|---|---|---|---|---|
| strength | 1 | 1 | 1 | 1 | 1 | 1 | 0.68 | 0.17 | 0.03 | 0 |
| times red | 1.00 | 1.00 | 1.00 | 0.87 | 0.75 | 0.67 | 0.62 | 0.60 | 0.60 | |
| green | 1.00 | 0.98 | 0.96 | 0.81 | 0.66 | 0.54 | 0.43 | 0.30 | 0.19 | |
| blue | 1.00 | 0.96 | 0.91 | 0.72 | 0.54 | 0.40 | 0.25 | 0.11 | 0.04 | |
| its shadows | 1 | 1 | 1 | 1 | 0.80 | 0.40 | 0.12 | 0.01 | 0 | 0 |
| land gone over | 0 | 0 | 0 | 0 | 0.03 | 0.31 | 0.60 | 0.79 | 0.86 | 1 |
| water gone over | 0 | 0 | 0 | 0.04 | 0.35 | 0.67 | 0.87 | 0.96 | 0.99 | 1 |

Light on level ground as the eye has it, 1 a full day: a full great moon 0.85, in its shadow 0.31, a night without one 0.42.

## 4. What it costs: COUNTED, NOT TIMED
- **Never cell by cell.** All of part 2 is one table: kind x tone x the sun's height in steps of 0.004. Near the ground the whole picture has a few of those heights; from orbit there are about 170 between day and night. Made again only when a sun has moved a step or the sky's light has changed. A cell then reads one number.
- **Water** asks one block of the drawn sky a piece, not a cell.
- **The dear part is the light maps.** A second sun and a moon each need their own sides and shadows, as the first sun has: once a tile, on the helpers. Ask for one only while that light is over the horizon and gives more than 0.05, and never more than two maps at once. By full day no moon needs one.
- **By day with one sun E should cost nothing:** `duskLand` is 0 over about 12 degrees, and the table is D's own.

## 5. In which order to build, each to look at by itself
1. One sun, dusk to dark, without a moon (steps 1, 2, 4, 6, 7). 2. Water (8). 3. The moon with its own map (5). 4. The second sun (3). 5. The day sky's turn (FITS.md, part 8).

## 6. Proof, each with a planted fault
- **Noon is noon:** over 25 degrees with one sun, of any heat, every ink within 3 percent of D's in red and green, 6 in blue (the law's own: 2.2 and 5.8). Plant: air instead of air - 1.
- **No shadow without a light:** all suns 3 degrees down, no moon: a slope facing where the sun was and one turned from it have the same ink. Plant: `shadowBy` left out.
- **The moon's shadows are strong:** lit against shadow at least 2 times the light. Plant: its map taken from the sun.
- **Nothing jumps:** a sun going from 20 degrees over to 14 under the horizon in 200 steps: no ink of land moves more than 6 of 255 in one step (the law's own worst: 3.8, sand under a red sun). Plant: the land goes over at one height.
- **The river can be read** at every height of the sun: 1.5 against open grass. Plant: step 8's floor left out (1.03 without a moon).
Noon and the steps were worked out on the law, four suns, seven inks; the river was measured in the bench's stills. The other two are proposed.

## 7. Known
- An orange sun's glow is the red one's: suns have six dyes there, and all under a heat of 0.167 share one. The land differs, the sky does not. A question for later, not E's.
- With a red first sun and a yellow second the evening's clouds turn green. Told to its makers.
- Not drawn: the night side and the clouds over the land from orbit, clouds' shadows, worlds other than one mild green one, heights between 5 and 20 degrees.
