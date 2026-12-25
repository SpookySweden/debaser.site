# Does everybody who asks for a height get the same land?
**No, and not today either.** `Temp/bones-day/6-four-ways.cjs`: 1,008 places at levels 2 to 7 on `temperate:8`, `temperate:3` and `ocean:1` (497 with the switches off, 490 with them on, lie on rivers, walls or shores: a few squares had fewer than were asked for), and beside them 42 at METRE and 56 at REGION. One height: within a hundredth of that sample's own width. Each state chooses its own places, by its own rivers and walls.

## What isn't right
**New with the switches, to be mended before the day**
1. **The door has no bones at COUNTRY and REGION.** `grown/ground.ts` `groundAt` reads a piece's `top`/`h` as the rain left them. The ladder reads the same piece through `deep.ts` `ofCountry`, and `boned` cuts the valleys and raises the ridges there. So the page's camera and globe stand on another COUNTRY than the new ground: over a hundredth at 18 of 168 places of COUNTRY (up to 210 m) and 2 of 56 of REGION (518 m); read by the same curve, over 10 m at 26 of the 168 (off: 1, by a lake). Proven: at each of the 20 the door is the unboned piece exactly (difference 0). From DISTRICT down it isn't so. *Cure, not built:* one reading of a COUNTRY piece for both. If the helper lays the boned heights beside `h` when it grows the piece, the page pays nothing.
2. **All of `public/land` is old land.** With the switches on: 75 of 84 places wrong at levels 2 to 7, up to 240 m at FIELD; at METRE 14 of 14, up to 221 m. With them off it is right (below).
3. **The bench hands out old land under the new.** `Temp/round-ground/out/squares/<world>/` has the world's name for its key and nothing of the land. Squares made with the switches off, asked again with them on: 344 of 602 wrong, up to 2,907 m. So a rehearsal in a folder that has squares already mixes two lands and says nothing.

**There already, switches off or on**

4. **A visitor's door knows no ladder at all.** `by-rain.ts` and `deep-switch.ts` are off in the files, so `land-at.ts` gives the world's own land: another height at 913 of 1,008 places (on: 915). `peaks-switch.ts` alone changes that land too. Whatever stands by the door stands on another land than the prepared world's.
5. **The door ends at FIELD.** Asked for METRE it gives FIELD: 15 of 42 places wrong, up to 9.9 m (at the town); on, 19 of 42, up to 3.5 m.
6. **The door reads by a curve, all others straight from sample to sample:** 81 places off, 102 on, all finer than COUNTRY, on walls most often; middle about 1 m, most 67 and 80 m (DISTRICT, 1.5 km a sample).
7. **Water at the door isn't the ladder's** (110 places off, 107 on): table below. The great one: in cold country the door has no river where the pieces have one.
8. **By a lake the door holds the land just over the lake's face;** the pieces let it dip. Under 0.7 m at most places, 4.2 m at the most.
9. **REGION in `ball.bin` is another thing than a REGION piece:** a mean of sixteen COUNTRY samples (`world.cjs` `above`), meant so. 15 of 56 places differ beyond the file's rounding, up to 1,872 m on a high range.

## The numbers
Heights other / places (the most, metres); water other.
| | Off: height | Off: water | On: height | On: water |
|---|---|---|---|---|
| **Levels 2 to 7** | | | | |
| door / pieces | 89 / 1,008 (67) | 110 | 143 / 1,008 (210) | 107 |
| pieces / kept squares | 0 / 1,008 | 6 | 0 / 1,008 | 6 |
| door / kept squares | 89 / 1,008 | 116 | 143 / 1,008 | 113 |
| packed / pieces | 1 / 84 (0.64: its rounding) | 0 | **75 / 84** (over 400) | 19 |
| packed / door | 19 / 84 | 2 | 72 / 84 | 20 |
| a visitor's door / pieces | 913 / 1,008 | not asked | 915 / 1,008 | not asked |
| **METRE** | | | | |
| door / pieces | 15 / 42 (9.9) | 0 | 19 / 42 (3.5) | 0 |
| pieces / kept squares | 2 / 42 (0.05) | 0 | 2 / 42 (0.01) | 0 |
| packed / pieces | 1 / 14 (0.05) | 0 | **14 / 14** (221) | 0 |
| **REGION** | | | | |
| door / pieces | 0 / 56 | 0 | 2 / 56 (518) | 0 |
| packed / pieces | 16 / 56 (1,872) | 1 | 16 / 56 (4,859) | 4 |

A helper's piece is the page's byte for byte: 0 of 765 other with the switches off, 0 of 780 on.

**Why the door's height isn't the piece's** (places, METRE and REGION with them): curve against straight 81 off, 102 on · no METRE 15, 19 · by a lake 8, 23 · no bones 0, 20. Nothing is left without a cause.

**Why their waters differ, door / pieces**
| | Off | On |
|---|---|---|
| none / river: cold country. The door takes tundra, ice and snow for frozen (`biome.ts` `frozenAt`). 19 of the 58 and 25 of the 70 are tundra, which is only always frozen while WHO LIVES WHERE is off | 58 | 70 |
| COUNTRY's rivers: the door has the eased line, the pieces go from sample to sample | 15 | 11 |
| a river over 24 samples wide at FIELD: `deep-at.ts` `REACH` looks no more than 12 samples to either side, so its middle has no water | 10 | 0 |
| a shore: the door goes by the height, a piece by its nearest sample's word | 14 | 11 |
| a lake: COUNTRY's pieces have no word for one; finer, the shore's line or the nearest sample | 9 | 10 |
| a river's very edge, or a brook beside a great river | 4 | 5 |

The kept squares differ from the pieces by 6 waters each time: COUNTRY's coast, which asks DISTRICT on purpose, and rivers' edges.

**The packed files, off, one by one** (places, wrong beyond the file's own rounding): `ball.bin` 70, 15 (all REGION) · `far` 28, 0 · `middle` 28, 0 · `low` 14, 0 · `near` 14, 1 (5 cm: a bed's edge). On: 19 of 70, 28 of 28, 27 of 28, 14 of 14, 14 of 14. They round to a 64th of a sample, half of it either way. That alone is 0.8 of the hundredth allowed in a face's middle, and over it toward a corner, where samples are narrower.

**Planted faults, both seen red**
- *The switches on in the helper, off on the page:* 70 of 70 pieces other, 67 of 84 heights without a cause, up to 431 m.
- *One old packed file:* all packed anew on the new land, 0 of 84 wrong; then `middle.bin` alone put back, 27 of its 28 wrong and no other file's.

## Who KEEPS something of the land, and under what key
"Changes": would the key be another one when the land changes?

**In the visitor's browser, for good: nothing of the land.**
| Where | What | Changes |
|---|---|---|
| `starfieldplus/atlas.ts:26`, `cyclical/omega-atlas.ts:18` (IndexedDB) | numbers of systems and galaxies seen | no need |
| `cyclical/home-store.ts` `HOME_KEY` (same database) | a home: system, planet, name, colour, layout | no need: no place on the ground |
| `cyclical/scenes.ts:285` (IndexedDB) | a sandbox: knobs, clock, bodies, sky | no need |
| `backdrops/store.ts`, `theme-pref.ts`, `seeing/seen-in.ts` (localStorage) | knobs and choices | no need |
| `public/sw.js` (Cache API) | the asleep page alone; no data passes through it | no need |
| a hand's strokes, called-up lakes | **no lasting store in this copy.** `round/hand.ts:100` to `128`, `call-up.ts:185`, `pool.ts:28` and `fell.ts:39` live with the page | when a store is built, its key needs the land's number |

**Files that are sent**
| Where | Key | Changes |
|---|---|---|
| `public/land/*.bin`, asked for at `fly-the-land-on.ts:40` | the bare name | **NO** |
| `shared/bake-cache.ts` (server: memory and disk) | `kind--v<number>-<rest>`; its one kind (`bakers.ts`) is a stand-in, no land | the number is raised by hand |

Next's own guide says files in `public/` go out with `max-age=0`: a browser asks each time, so it doesn't keep an old one for good. Two dangers stay. The six files are fetched one after another, so a new version going live in between gives half of each land. And nobody compares a file's land with the code's.

**In memory, gone with the page** (all of `terrain/`)
| Where | Key | Changes |
|---|---|---|
| `grown/live.ts:168`, `grown/helper.ts` `land`, `grown/deep.ts:51,113,494`, `grown/ground.ts:83`, `grown/deep-at.ts:23`, `grown/banks.ts:35,62`, `grown/flow.ts:335`, `metre/lines.ts:30`, `metre/read.ts:9`, `round/bed.ts:26` | the world, the piece or its array ITSELF | yes: new land is new objects |
| `grown/pile.ts:30`, `grown/bones-beds.ts:14`, `grown/strata.ts:55`, `grown/dry.ts:538`, `metre/kinds.ts:30`, `tiles.ts:335`, `biome.ts:189`, `salt.ts:64`, `drowned.ts:114`, `finish.ts:85,211`, `read.ts:36`, `ground-inks.ts:111` | the world itself | with a new world; not if a switch were turned under a living one |
| `grown/thirst.ts:75` to `79` | the world and `landUnder.turn` | yes |
| `grown/ground.ts:186`, `grown/pieces.ts:271`, `metre/net.ts:87` | a piece's name: only who lies beside or above it | no need |
| `globe.ts:90,107` (worlds, tiles) | `<galaxy>:<body>`; tiles are baked again by `landCame` | not by the key; the page's life is its end |
| `fly-the-land-on.ts:86,87`; `round/round.ts:78`; `round/land-helper.ts:43` to `92`; `round/hand.ts:110` to `128` | a square's name, `l/f/i/j` | **no**, not even the world is in it. Safe while a page has ONE prepared world and one land; not when a second comes |

**The benches' files**
| Where | Key | Changes |
|---|---|---|
| `Temp/round-ground/world.cjs:3` `KEPT`: `.bin .raw .wide .told .lay .lay0`, `river.json` (`:106`); `land-record/record.cjs:6,40,59,89`: `.sh .cut .top ball-*.sum`; `ball-map/courses.cjs:5` `rivers.bin` | the world's name | **NO** |
| `Temp/round-ground/out/things.bin .json .water` (`things.cjs`), `out/fall-squares.json`, `calm-squares.json` (`check-calm-meadow.cjs:68,69`), `Temp/ground-shadows/out` (`stage.cjs:15,20`) | none, or the views | **NO** |
| `Temp/land-record/out/*.json` (`sample.cjs`, `dug.cjs`, `bones-day/2-sample.cjs:31`), and `2-tables.sh` skips what is there | the world's name | **NO**: empty it before the tables are measured |
| `Temp/land-board/board.cjs:13` `landKey` | a sum over all files that make land, switches with them | yes. A round is the commit's: a switch turned and not committed isn't in it |
| made from the old land and written down: `grown/steep-table.ts`, `land-board/views.cjs` `LANDING`, `bones-day/places.cjs`; `measure*.html` in `Temp/round-ground`, `dig`, `call-up`, `ground-shadows` | none | **NO**: made anew by steps 2 and 4, or old pictures |

## The smallest changes of key (proposed, not built)
1. **`public/land`:** one number, `LAND`, beside the switches, raised on the day. `pack.cjs` writes it into the head of all six files; `file()` asks for `/land/<name>?<LAND>` and gives up ("TODAY'S GROUND", as it does for any other failure) if the head has another. That is a line in each, but it needs all six packed anew first, so it isn't one line today.
2. **The bench:** the state of the three switches and a sum of `terrain/grown` and `terrain/metre` into `KEPT` (`world.cjs:3`), as `landKey` has it already. Until then: **delete `Temp/round-ground/out` and `Temp/land-record/out` each time the switches are turned.**
3. **The squares' names on the page:** the world and `LAND` before `l/f/i/j`, when a second landing or world comes, not before.

## How it was asked
- *Door:* `landAt`, over pieces a real helper thread grew (`makeLandHelper`), wired as `live.ts` has it. A piece's neighbours are always in. Toward one that isn't, the door goes out to coarser land over 44 samples; that was not measured.
- *Pieces:* grown again in the page's thread. *Kept:* the bench's squares, written and read back. *Packed:* the site's own words, cut out of `fly-the-land-on.ts`.
- One rule for a river's width for all four, the door's own.
- Squares were made with `LAND_RECORD=0`: heights and water don't ask the record, and it would sum a whole ball.
- The check is green while every difference has a cause from the list; `--strict` is red while there is any. Today that is red.

**Times,** one process, the machine busy with others (load 9 to 15): 78 to 91 s a world off, 107 to 140 s on, 57 and 65 s for the planted ones; some 13 minutes in all. At most 1.3 GB.

**Not checked:** a browser, the live site, what headers it or Cloudflare really sends; the ice, reefs, deltas, dunes and life laws (the bench has rain and seas on, as the board); worlds with a dried sea's floor; `door / pieces` beyond 12 ways down; the near things in `things.bin` against the land; what the record makes of the kinds.
