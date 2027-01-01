# A HAND ON THE LAND: report

**Kept:** the land's and the near things' own programs, byte for byte those of the line (4ef79fa20), for whoever raises no rock and for every piece of land no rock or lake touches. **Better:** somebody raises a rock across a river, and a lake grows behind it, from the bank to the map; the river below falls dry and comes back. A lake is one number a picture: while it rises no skin and no corner is made.

## What isn't right
1. **Not on the page yet (step 7).** `claude/fly-the-land` isn't in the line, and its feedback says to wait for that. The keys, the words, the ring and the clock are done and driven by a script (`hand-keys.ts`, `Temp/hand-on-the-land/keys.cjs`); "Joining it to the page" below has what the page must call.
2. **Not timed on a real card: please time.** `Temp/hand-on-the-land/measure.html` (20 MB, a double click, two minutes) draws the land with no rock, with one and its lake, with three, in turns, from the shore, 160 m and 3 km, and says how long the second program took to make. By software, which says little of a card, a lake adds up to 45 in 100 to the bare land, the most from 3 km. If it is too dear, begin with the rock's three lights (each block worked out at every look: `standsHigh`), then the sixteen places a far look counts (`lakeIn`).
3. **Making that program stands still for a moment** when the first rock rises (0.3 s by software), unless it was asked for before: `round.readyRocks(gl)`, best when the hand is taken up. It isn't translated in the background yet, as the line's own programs now are to be.
4. **One claim is red, by a hair:** with one rock, 10.76 hours in, 10 m of the river below count as dry between two wet places at one moment of 436, where it leaves the 6 m map for the 24 m one. Left as it is, as told.
5. **A valley with a flat floor holds little.** One rock 220 m wide holds 3 hectares and 2 m of water here, three hold 20 hectares and 24 m: the water goes round a single one.
6. **Running water close by (step 4) is for small rocks alone,** under 45 m across and near the prepared landing, where the river has a face of its own. A wall is told by its level from the first moment. That running water goes by our seconds and doesn't follow a hurried clock.
7. **The stream over the sill is painted on the ground:** it cuts no bed, and it is a plain band up close.
8. The sill is as exact as a map of 6 m places: read a few metres aside it came out up to half a metre lower.
9. A hollow larger than 25 km from the rock isn't a lake: nothing is shown there, and nobody says so in words. Eight lakes at once; the ninth is left out.
10. Lakes the land had already don't count as water that is there; a new lake that reaches one simply covers it.
11. Taking back takes one to two seconds a rock, and new strokes wait for that.
12. Rock in a coarse square is one mean for all rocks: within 2 in 100 on the whole, single ones up to 9 off.
13. Tried on one world and one landing. No wind on the water, no waves.

## What is seen
| Step | |
|---|---|
| 1. The rock | blocks broken along beds, rubble at its foot, each face wholly lit, plain or dark (`stills/9-three-inks-broken-rock.png`; `stills/1-*` show the first, smooth one) |
| 2. The lake | four moments from 160 m and 3 km (`stills/2-*`), then in three inks: pale shallows, open water, a step darker over 12 m |
| 3. Below | dry gravel, the overflow, the river back: `films/rock-and-lake.mp4`, ten seconds |
| 4. Close by | a rock in the river at the landing, the water standing up behind it (`stills/4-*`) |
| 5. Far off | from 40 and 110 km, and three cells on the paper map; the page shut and opened again gives the same lake, not one number of the picture different |
| 6. Two and back | one lake above another, each fed by what truly reaches it (`stills/6-*`); taken back, the land is as before |
| 7. Keys | RAISE ROCK, LOWER, TAKE BACK, HURRY THE CLOCK, the wheel for the width, a ring on the ground (`stills/7-*`) |
| 8. Later | trees that stood in water for a season are bare and grey and throw no crown's shade; reed comes to a shore that stands still (`stills/8-*`) |

## Proved
`node Temp/check-hand-lake.cjs` (20 s, no browser) and `--plants`: all twelve planted faults seen red.
| Claim | Found |
|---|---|
| What stands is what ran in | within 0.01 in 100 at ten moments, by a flood of the check's own |
| Nothing over the sill, nothing beyond the rim | the same sill to the millimetre; 1 cm under it the river below is dry, 10 cm over it the lake runs over |
| The same for everybody | 17 orders and late strokes: to the last bit |
| Time | backwards as forwards; the level never falls, also when a later rock comes |
| A lake above another | within 0.03 in 100 |
| Taken back | 724 skins, nodes and tiles: to the last bit, in four cases; in the browser 0 cells of 193,800 differ (`back.cjs`) |
| Fits at every level | see 12 |
| Nobody raised a rock | programs byte for byte, squares the very same objects, no lake's words put together |
| The river never in two pieces | red, see 4 |

In a browser, drawn by software (`Temp/hand-on-the-land/`): `holes.cjs` no cell without land from five stands at three levels (with the fault 46,159); `keys.cjs`; `tomorrow.cjs`; `back.cjs`; `thread.cjs`: with the water in its thread the page pays 0.15 ms a picture in place of 3 (at the most 1.1, on a busy machine 3.4), and goes on alone if the thread fails.
`npm run verify` passes. The dig's own check over the joined code, before the newest line (4ef79fa20) came in (`check-dig`, on a clean copy): PIT, DRY, SAME, TREE and TREE2 hold. **FILL and HELP are red, and red with the very same numbers on the bare line (989688ec0):** they came with the new land, not with this lane. Run it from a clean copy: a folder that still has the packages of the older land mixes the two and goes red all over. AWAY, HEAP, LOW, SUN, FALL, FIVE, LONG, HELPED and BACK held before the last join and weren't run again; nor were the checks of the other lanes or the board's ten views.

## Joining it to the page
Once the hand is taken up, and not before:
- `K = new HandKeys(round, raw, at, high, browserHandStore(), place)`; `K.on = true`; `round.readyRocks(gl)`; `await K.back(clock)` when the world opens, for what was done before.
- After the page's `round.hand` is there: `new WaterThread(hand, river, startWater).on()`; `river` is the near things' `water`, or null.
- Keys: `K.down(key)`, `K.up(key)`; the window loses them: `K.drop()`. The wheel: if `K.wheel(steps)` says true it was the hand's.
- Each picture: `now = K.step(gl, eye, dt, clock, px, py)` before `round.prepare`; `K.draw(gl, eye)` after `round.draw`; `K.words({ raise: 'R', ... })` into the panel. `now` is the world's time, hurried: whatever else goes by the clock should take it.

## Files, and lines in others' files
Mine: `raise.ts`, `lake.ts`, `lakes.ts`, `lake-words.ts`, `water-helper.ts` and its worker, `hand-store.ts`, `hand-keys.ts`.
- `hand.ts`: a stroke's `rock` and `at`; `floor`; rock in `heightAt`, `lower`, `tile`; `live`, `rise`, `letGo`; `takeBack`, `haunt`, `unmake`, `count`, `standing`, `newest`; `tellRocks`, `with`, `frame`, `width`, `water`; `madeNode` and `sink` tell the lakes; `helperOf` may hand over a table and begin anew.
- `round.ts`: `programOf`; `readyRocks`; in `prepare` the water before the hand's keeping; in `draw` a lake that moves isn't eased in; in `land` two parts more (a rock's or lake's pieces, and such pieces of the map), there only once `hand.lakes` is.
- `words.ts`: `lakePrograms`, a function. `near.ts`, `near-words.ts`: `held`, `drained`, `drowned`, made when needed.
- `pool.ts`: `rock`, `letGo`, `again`, `steady`, `fill`, `shown`, `see`; 96 tiles for 64; dry cells passed over sooner.
- `far.ts`, `shade.ts`, `fell.ts`: the word `rock`: every net of the far shade is told anew, not the finest alone. `land-boot.ts`: `startWater`.
- `Temp/round-ground/build.cjs`: more files in the bench's bundle.
