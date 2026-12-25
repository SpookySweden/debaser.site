# THE COUNTRY: report

**Kept:** the line's ground, rivers, near things and everything under some half a kilometre off; the map above 700 m a cell. **Better:** from 160 km down to 160 m one falls onto one land in one hand: every valley with a light side and a lee side, wood along its stream, one blue shade with a hard edge, a light sky, and one meadow and one wood on both sides of the border to the line's own drawing. **On the board no view is worse** (`stills/board-17/`, drawn at ce3b3c115; since then 15 km, 700 m and 160 m were looked at again and are the same).

| View | against the line without the country (36930d6ca) |
|---|---|
| ball, map | same (0.2 and 4 cells in 100 differ, single ones along borders) |
| coast | better: a pale shore, rivers whole, kinds told apart |
| 15 km | better: each side valley has a light and a dark side; crisp; wood along the streams |
| 3 km | better: the gorge with one wall lit and one in blue |
| 700 m | better: calm floor, two clean rivers, rock |
| 160 m | better: one meadow, one wood, no border; rock as one face |
| 17 m | better: rock on the lit hill, a light sky |
| bank, river | same |

- `stills/7-fall.png`, `7-fall.mp4`: the fall again, twelve moments from 100 km to 300 m, to lay beside `6-fall.png`. Sun 11 degrees high, no near things.
- `stills/7-both-suns.png`: left the low sun, right 38 degrees: 15 km; the canyon world from 15 and 5 km; 160 m.

## What isn't right
1. **From 700 m it is dearer than the brief allows: by software 1.8 times the line's own drawing there** (allowed 1.5; two runs with nothing beside gave 1.78 and 1.81, two others 1.71 and 1.93). From 40 to 4 km it costs the same (0.9 to 1.06 times). A square's sheets take 27 ms for 14 when the sun has moved. No one part is to blame (`Temp/country/dear.cjs`, of 853 ms, the line 434): woods 130, form 93, the trees' shadows 88, broad water 80, rivers 61, crowns 40. Two savings that change at most 9 cells of a picture were tried and gained nothing, so they aren't in. **Please time it,** `country-switch.ts` true and false in one build: only a card can say it.
2. **WOODS isn't met on the canyon world:** of the places with wood from 5 km 81 in 100 are wood from 1,500 or 700 m (asked: 90; it was 73; the fall's place has 96). The check holds at 70, so that it gets no worse.
3. **`check-choose-land` is red on ten claims, and so is the line without the country (e44bbe57c), with the same numbers to the digit:** on its stand-in card the drawer never comes to rest. What came of the country is mended (next heading but one).
4. **`check-round-ground`: PLACES is red** (5.8 places in 100 over half a cell off between the corners of far land from 160 m, limit 4; 4.1 before me; the rest is the height law), and **STILL is red on its inner count** (from 4 km 1,150 cells in a million change by over 8 steps while land comes in, limit 200: a cell goes from one ink to another and never through a mixture; as it is SHOWN none does).
5. **Two claims of mine are asked in another way than before.** CLUMPS looks at 96 x 96 cells and not at 32, for a grove seen from high up is 10 cells wide now and not 3.4; and its sum is thrown eight times. MEADOW leaves a fold's lee side out, and reckons off that its light side is softer from afar.
6. **On the canyon world the near woods' edges are soft round spots** from 1,500 m down, and the river has little teeth along its lower bank there.
7. **The near wood is speckled** from 12 m a cell down until `over-the-crowns` stands its trees there (`crowns` in `COUNTRY`; it is nought where the line's own drawing takes over).
8. **From 300 m a steep wall in shade goes from blue into the line's near black** at the lower right, where the line's own drawing begins.
9. **No range closes the picture:** the land has none at these places.
10. **A raised rock and its lake** aren't told by the country's own drawing.
11. **On the site the sky must be taken from here** (`SKY`, `skyShare`, `skyMuch` in `paper-country.ts`); only the bench paints it so far (`hour.cjs`).
12. **Who gives a cell the hills' shade must be settled with `great-shadow`:** here it is the country's own sheet from 1.2 m a cell up, and nobody else.
13. The calm light's "stepping stones" at a wall's foot (feedback of 17:23Z): looked for from 700 and 300 m under the low sun, not seen, so the cure isn't in.
14. The canyon world was looked at without near things. The first three pushes can't be built (`paper-country.ts` was missing until 885f1fab5). The site itself draws none of this yet.

## New since push 11
- **Folds** (`COUNTED`): counted steeper by 6 at 700 m a cell, 4 at 150, 3 at 50, 1 from 20 down, evenly by the logarithm; the calm border is 0.1 of the slope so counted. Asked were 5, 2.5 and 1.5: with those the front third of 15 km stayed one green. A sun over 30 degrees is counted as at 30.
- **The lee side** (`LEE`), a fourth light from 14 m a cell up: under 0.87 of what level ground gets a slope is a darker ink of its own, long before it throws a shadow. The light side is softer there, a wood a little darker.
- **Woods by the streams** (`HEM`): where a river is drawn and the record has a fifth of wood beside it, wood stands there whole. Groves are 10 cells wide from 45 m a cell up, with torn edges; each size comes and goes evenly, so the fall is as still as it was.
- **One meadow, one wood** on both sides of the border (`MEADOW`, `WOOD_OVER`); side streams come sooner (`RIVER` 70).
- **One law of day** for map and country from 160 km down (`daysAt`): full inks until the sun is six degrees up. The ball and the map from 1,800 km keep their own light.
- **A switch of its own,** `country-switch.ts`. Off: nothing under 700 m a cell is country, no sheet of its levels is made and `lands` holds one layer; the line's own look, light and sky are back. The height law stays, for everything stands on it.

## For whoever keeps the line
1. **`claude/the-line-waiting` has lost the grain's gate.** `words.ts` `landF` reads the ground's grain at every height there; the line ends it at 160 m (`if (uGrain > 0.0) {` and `* uGrain`). It was gone in 4e15b1edf already (with my push 9, whose merge had lost it); push 11 had it back, and I lost it again by taking your side. It is back here; `check-round-ground` GRAIN holds again. **Whatever was timed with the country in it paid for that in every view over 160 m.**
2. **Memory: counted, as asked, and cut** (`Temp/country/count.cjs`, finished pictures):

| From | pieces held | show a sheet | show their skins | both | a sheet and any skin (fine slopes) |
|---|---|---|---|---|---|
| 15 km | 228 | 113 | 0 | 0 | 0 |
| 4 km | 300 | 125 | 0 | 0 | 7 |
| 700 m | 400 | 156 | 0 | 0 | 49 |
| 300 m | 400 | 173 | 10 | 7 | 65 |
| 160 m | 400 | 168 | 20 | 6 | 62 |
| 17 m | 400 | 131 | 75 | 8 | 57 |
| 1.7 m | 400 | 126 | 119 | 8 | 56 |

So two stores are a way out: at most 8 pieces are drawn both ways, 65 want a sheet and their fine slopes. **Done here:** sheets, ways and lands are 256 each and no longer 400 (`SHEETS`): 144 x 204 KB = 29 MB less. With the switch off: the line's own 200, and no lands at all. When places run short a fine piece goes first and the coarsest three levels never (`choose.ts` `roomForMap`; by age alone a whole face was thrown away for a picture, and BEHIND saw it). **Not done:** the skins' own store. A piece that is wholly country and over 17 m a cell needs no skin, but every piece is still given one: that is yours, or the next step. If squares are asked for from 0.85 of today's distance on, some 235 will show a sheet, and 256 is tight: count again.

## What a cell asks (readings of a picture, the dearest first)
Counted out of the words, not measured. A cell on a square that has just come in asks the parent too: up to twice as many, while one turns or falls.
| Part | Readings | Where |
|---|---|---|
| The trees' own shadows (`sunOn`) | the near shade's own, as the line's drawing asks them | under 5 m a cell, sunlit cells only: at 160 m most of the picture |
| What kind it is and how it leans (`ask`, then `under`) | 4 + 4 | everywhere |
| Where the wood stands (`clumpAt`) | 2 to 3 chances, 4 to 6 from 12 m a cell up | where a sample has some wood and some open ground |
| Rivers (`uWays`, `uW`, a place) | 3 | on land |
| Shade and woods (`uLand`), form (`uFine`), crowns | 1, 1, 1 | all; under 17 m a cell; woods under 12 m a cell |
From 160 m the first line is what is left to save: `sunOn` could be asked by woods and their rims alone.

## Proved: `node Temp/check-country.cjs` (some eight minutes, two worlds; `--plants`: each with its fault, all seen red)
| Claim | The fall's place | Canyons |
|---|---|---|
| CRISP: of 100 edges done within one cell, from 5 and 14 km (limit 55; `aim.png` has 70) | 72, 76 | 73, 63 |
| INKS: cells between two inks before light and air | 0 of 338,949 | 0 of 327,039 |
| SHADOW: shade from 15 km with none like it from 1.5 km, in 1,000 (limit 30; fault 304) | 26 | 0 |
| CLUMPS: off in 100 for shares of 0.1, 0.3, 0.6: middle window; the whole | 1.7, 2.3, 3.7; 0.1, 1.0, 1.3 | 2.5, 4.1, 3.7; 1.4, 1.0, 1.2 |
| WOODS: wood from afar that is wood close by, in 100; open ground | 96; 99 | **81**; 99 |
| CALM: level cells with another light than the plain one | 0 | 0 |
| SPECKS: loose shade under seven cells, in 1,000 cells | 0.32 | 0.24 |
| MEADOW: one meadow from 3, 1.5, 0.7, 0.3 km: plain; shade; sunlit | 1.00; 1.00; 0.98 to 1.00 | 1.00; 0.99; 1.00 |
| STILL: of 1,000 cells whose border moved by over a cell, the worst of 299 pictures: kinds; shade (limit 3) | 2.4; 1.0 | 2.2; 0.2 |
| RISE: how far three peaks come down in a fall, degrees a picture | 0.000 | 0.000 |
| LEVEL: a far peak in 20 km of level flight, cells a picture | 0.022 | 0.019 |
| TRUE: within 3 km a place is drawn as high as it is | exact | exact |

**Of the neighbours, on the joined code:** `check-ball-map` INKS, FAMILY, CRISP, SAME, LIGHTS, SHEETS, RIVERS hold. `check-round-ground` SKYLINE, SKIRTS, BUDGET, BEHIND, SQUARE, GRAIN, LOST, DOOR, FLOWERS, FACES, BED, GROUND, AIR hold; the red ones are no. 4 above. `check-choose-land` BED, CHOICE, PIECES, LENT, SPARE, PICTURE hold; CHOICE and PICTURE were red through the country and are mended. `npm run verify` passes. `check-land-record` wasn't run.

## What is in, besides
- **Calm ground:** the leading kind without its woods, read over five samples; pieces of 22 samples and fewer go; seen flat the parent says it.
- **Shadows** by the true land and the true sun: a sample at a time in the square itself, then in the four above it, so every height asks the same far hills.
- **Form** from 17 to 3 m a cell: fine slope against broad, by half on what grows. Shade opens over the same way.
- **The height law** `standAt`, each corner by its own way to the eye; `restAt` is the broad height round one, read evenly out of level 3.
- **Tone and air go by the eye's height** (20 to 110 km), never by the cell. **Daylight:** what the line itself draws is brightened in one place (`Round.lit`), so near and far agree under a low sun.
- **The line's own drawing keeps what is nearer than 1.2 m a cell** (half a kilometre). Its shade, its wood and its meadow are the country's at the border.

## Every line touched, for the lanes beside this one
It stands on `claude/the-line-waiting` at 37fb29a34; that merge had **one clash, one line:** `round.ts`, the uniforms of the paper program (theirs, with `uDays` added).
- **`paper-country.ts`, `country-switch.ts`:** new, all mine. **`paper.ts`:** `countryWords` before `main`; a cell under 700 m goes to `countryLook`; `dayOf`; one line before `LAST` for the air; `STEEP_END` and the first step of `steepWords`; the glide to the line's inks is gone; on the country's squares a sheet's slopes go up to 1.5 and are divided by what was truly weighed; `nearOf`.
- **`round.ts`:** `woods` in `Look`; `lands`, `calm`, `calmFrame` in `card`; `country(...)` in `bake`; a second row in `mapPlaces`; `SHEETS` places for sheets; `onMap`; `lit`; `brooks`; `uAirs`, `uDays`, `uWoodBy`; near things are left out only where every cell covers 12 m and more; `GLIDE` and `tallAt` are gone.
- **`squares.ts`:** `STAND`, `standAt`, `drawnHigh`, `restAt`, `drawnIn`, `Eye.rest` for `Eye.tall`; `nearest`, `unhidden`, `meshFor`; `Square.calm`. **`words.ts`:** the corner's words; `woodBy` in `kindInk`; the slope, `WOOD_OVER` and `SHADE_OVER` in `landF`; `country`, `calmed` in `PROGRAMS`. **`look.ts`:** `woods`. **`choose.ts`:** `eye.rest` for `eye.tall`; `roomForMap` (see above); else the line's own rule.
- **Bench:** `stage.cjs`, `world.cjs`, `fall.cjs`, `off.cjs`, `hour.cjs`, `grain.cjs` in `Temp/round-ground/`, and `check-ball-map`, `check-round-ground`. **`Temp/choose-land/` `land.cjs`, `sim.cjs`, `browser.cjs`:** no height law on either side (`LEVEL`), and the country's inks.

## To run it
`node Temp/country/still.cjs '{"a":{}}'` (the other world: `ROUND_WORLD=temperate:2` before it; `--things` for the near ones; `--sun 330,38` for the board's sun). The land is made once, some four minutes a world. After the record's laws change: `Temp/country/anew.sh`. Heavy jobs one after the other: two at once run out of memory on 16 GB.
