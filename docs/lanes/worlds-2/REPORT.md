# WORLDS 2: report

**Kept:** with every switch off this is `main`, cell for cell: the fifty from orbit, ten of them from near, and every body there is (`Temp/worlds-2/off.cjs`, run on both at each push: 60 of 60 pictures the same). The 71 kept worlds don't move with everything on. Air by cause is off and wasn't touched. **Better:** both lanes run together in one code; a dead world has craters of every age, shade in the hand's blue, and a gorge, a mountain, a scarp or a cap one can see; a frozen world has cracks one can follow; cloud lies in belts and leans the other way south of the equator.

All switches are off: `PASTS.on`, `PASTS.wet`, `PASTS.dry`, the six of `CLIMATE_FIRST`, and `PALE.ice`, `PALE.storm`. The clean ice came on `main` while I worked and is joined in its newest form; its lines ask `isSeaIce(...)` now, so old and dusty ice get its flat tones too. That is the one thing touched in them.

## The second round (FEEDBACK of 19:33Z to 21:04Z), in short
| Asked | Done |
|---|---|
| Walls first | in, and told to `land-without-water` below. No wall has one cross-section from end to end any more |
| Clouds: the best of both sets of numbers | set as the table of 21:04Z has them (finer patches 0.5, `RAGGED` 0.3, `PARTED` 0.08, `PATCHES_A_BELT` 1.5, `RISING` and `LIFTS` 0.1, `LEANS` 2.2, and as much cloud as in the second push). Mine beside them: fine lanes cut along the wind into a sky that is nearly shut; one wholly shut stays so. Cover of the fifty, in hundredths: 5 18, 11 11, 13 15, 18 45, 20 19, 33 48, 36 35, 42 17, 44 11 |
| The four makers of cloud | all four, each by its cause: heaps on the line, small flecks where air sinks, three to seven lows in each half with a tail and a clear bay (`lows-large.png`), one great storm with ONE eye (the second was a gap in the wound noise) |
| Which way do they turn | as you thought: with the code's +y up the near side goes to the LEFT for a spin over nought (`planetFrame`, two moments, the page's own cameras). So the sheets have the other pole up now, the one a world turns anticlockwise about, as ours does, and streaks in the upper half trail from lower left to upper right. The law of lean was right. **What the code calls north is the lower half of these sheets** |
| Green out of the ice | a crack holds the deep sea's ink where it is open, dark blue where it froze, rust with dust. Dust is weathered rock, never green, on any of the 114 frozen worlds (`frozen-24.png`) |
| 8 and 9 | dust in a torn belt where most ice is taken and down the wind from bare land; long cracks between, for a crack opens where the ice is still whole |
| No sea: on paper | `PASTS.dry`, a switch of its own, off: sea under a tenth of the ball, or under a fifth and frozen through. The six inks come from the land each world shows TODAY (`landColour`), a sea in its own ink, shade softer the thicker the air (`dry-on-paper.png`) |
| 35's pink specks | gone: a world's own colour was dotted in sample by sample, and ends in a border now |
| 47 and 31, 49 and 3 | looked up and left: 47 has floods and nothing great, its one rayed crater lies on the far side; 49 is young. One fault in the reading mended: rays had the ink of sunlit high ground |
| The cake's slices | torn (`tornLight`), in the bench; the drawer has to ask it |

## The pictures (`docs/lanes/worlds-2/pictures/`), north up
| Picture | What it is |
|---|---|
| `fifty-both-upright.png` | THE SHEET: the fifty, both lanes together (air by cause off); worlds without a sea on paper, as the line will draw them |
| `fifty-off-upright.png` | the same with all switches off |
| `known-20.png`, `known-20-today.png` | THE TRUE TEST, both halves upright: twenty turned by 40 degrees (the other way than last time) and lit from the other side, shuffled anew; keys in `known-20-key.txt`, `known-20-today-key.txt` |
| `fifty-both-3.png`, `fifty-off.png` | lying on their side as the first sheets did, to hold against those |
| `walls.png`, `scarp-steps.png` | walls before (above) and after, from 100 km, 20 km, the foot; from near orbit |
| `great-things.png`, `craters-large.png`, `dry-on-paper.png` | the round before above, now below; the last with today on top |
| `frozen-large.png`, `frozen-24.png`, `cap.png` | today, the round before, now; every so-manieth frozen world; two turned to a pole |
| `clouds-large.png`, `lows-large.png`, `crumbs-large.png` | the rounds beside each other; the lows from further north; water in crumbs, before and after |

## FOR LAND WITHOUT WATER: the walls are in (`past.ts`), and which sums changed
Your `dead-fast.ts` says these sums over again; until it has them your guard sends every such world the plain, slower way. All you asked to import is exported now (`wander`, `basin`, `ring`, `dome`, `gullies`, `line`, `smalls`, `wallOf`, `W`, `B`, `FLOWS`, the numbers), and `scarp`, `slid`, `S`, `E`, `SLID`, `PUSHED`, `BENT`.
1. `pastAt`: scarps are reckoned first (`THROWN`, 12 at most), each added at its own turn; older `basin`s are asked at `x - e + PUSHED * height * pole`, with the chain rule in the slope.
2. `line()` is cracks only; `scarp()` is new (`piecesOf`, `HEIGHTS`, `slid`, `spurs`): three to six pieces, overlapping.
3. `wander`: 8 octaves: 12.7, 23, then times 2.7; calm 0.2, 0.4, then times 0.68; faded from 0.4 to 0.8 of a wave a sample.
4. New `varies()`: `VARIES` 0 to 3 height, 4 to 7 width, 8 to 11 brow; scarps and a basin's steps ask it.
5. `basin()`: a step is 19 numbers, `E` is 9 long, the rim has a lip on both sides of q = 1; its q is shifted by `spurs` between the foot and just past the rim; steps use `ramp`, not `step`, and lie at 25 degrees (`LIES`).
6. `ring()` has new arguments and stands in arcs.
7. All least widths are 2.5 samples (`DRAWN`), cracks and cones too. `lineAt` follows the pieces and is for ball and map only.
8. A scarp's bend is `BENT` 0.45 (0.7 before), a gorge's 0.36 (0.5). New field `Past.mid`.
9. Unchanged: floods, small craters, `dome`, `gullies`.
10. **Who is dead:** a past, not metal, and `past.dead || (PASTS.dry && noSea(w.water, w.first?.global))`. Hand `deadKind` a square's step as its last word (`cell`), take `underMountain` for a mountain's shade, `tornLight` for the borders of light.

Proved: 50 walls cut every 20 km, 538 neighbours: one pair alike within a tenth, the middle pair differs by 56 in 100; slopes 13, 20 and 33 degrees (a tenth, half, nine tenths), over 37 at 5 in 100 places. Picture: `walls.png`, by your own bench, on the scarp of `s98p1` (not the world of `dead-film-2b`: which that is I couldn't tell). A height costs 5.7 thousandths of a millisecond on a scarp (4.6 before) and 8.3 on a basin's wall (5.0 before): that one is dearer.

## Found on the way: the sheet's camera lies on its side
In all fifty pictures east is up and south is right, so the equator stands upright, a third of the way right of the middle, on every world. That is a cause of two things the strangers said: "most cloud on the right" and "all streaks lean the same way" are in good part the equator's belt, seen lying. (The weather's own fault, cloud in the evening, was there too and is mended.) No law of the weather can mend the picture. The poles lie at the left and right edge, which is also why nobody saw a cap. From now on every sheet has north up.

## What was done
| Step | How | Measured |
|---|---|---|
| Craters age | each hit's wear out of what fell after it and its own size (`wornBy`); the rim goes first and breaks, then terraces, peak and ring, then the depth. Nothing new is dealt | the oldest third beside the youngest: rim 0.11 and 0.25 of what it was made with, steepest place 2.4 and 14.5 |
| Small ones | six sizes down to the edge of seeing, by the law | some 2,600 on the half one sees, each size within 13 in 100 of the law |
| Rays | left as they were: at most six, from the last 900 million years | |
| Shade | an ink of its own, the map's blue (30 36 84) with a breath of the ground in it; the card's table has it too | blue on all 73 colours tried, never nearer than 38 of 255 to a dark flood |
| Gorge, scarp | asked of the event itself where it is narrower than a cell (`lineAt`), or it falls between two samples | 12 of 12 gorges one line over 84 in 100 of their length and more |
| Mountain | steeper to the top, ribs and gullies, dark lava down them, its shade cast on the plain | ribs under 5 in 100 of its height |
| Cracks in the ice | long arcs that end where they meet an older one, some double, never drawn thinner than 1.3 samples | on each of 10 worlds one line of 1.57 radians and more in one piece; from near within two cells at all but 48 of 5,716 places |
| Kinds of ice | white, blue, dark by warmth inside, bare land and the cold side; inks further apart | each step 1.2 to 1.3 times in light |
| Streaks | drawn out by the turning: from south-west to north-east in the north, mirrored in the south, the other way round on a world that turns backwards | 30 degrees one way in one half, 30 the other way in the other; before: no lean as a mean |
| Belts | cloud where air rises (the line, the middle latitudes), a drier lane where it sinks, wandering with the season | on six of eight worlds the lane has less than half of what lies beside it |
| Evening | air holds its warmth; under a quick day it hardly feels the hour | evening 1.02 times the morning over 30 worlds (over 45 today 2.7) |
| Water in crumbs | the teal was lakes: every hollow was filled to the brim. Now a lake keeps what its rain pays for (`rivers.ts` `paidLakes`) | on ten worlds 197 crumbs, now 48 |

## What one more world costs
`node --expose-gc Temp/worlds-2/cost.cjs`, 48 worlds spread over all, the middle one, machine quiet:
| Once a world | all off | all on |
|---|---|---|
| the world made | 6.1 ms | 7.5 ms |
| its year | 18.9 | 11.2 |
| its clouds' map (only with air) | 35.1 | 49.6 |
| its seas for the weather (only with air) | none | up to 12, in small pieces |
| **in memory, as a mean** | **762 KB** | **506 KB** |
| of that: a world without water | 831 | 178 (its past 37) |
| a world with air, without its clouds' map | 205 | 231 |
| its clouds' map | 512 | 512 |

A height on a dead world costs 3.2 to 5.3 thousandths of a millisecond (today 5.9 to 7.8; on a basin's wall up to 8.3), on a wet one 2.7 to 4.0 (2.5 to 3.5): on wet ground some 9 to 14 in 100 dearer, over the 5 the brief allowed. The clouds' map is 14.5 ms over today's, 15 were allowed. A dry world's own colour takes some 5 ms, once. What one stands on, baked as one looks, is the same either way and isn't in this.

## What isn't right
- **24 lost its great round lake** and is bare but for its rings, by the law; it stays so, as decided.
- **The colours of dry worlds under air** are within 10 degrees of today's with the pasts alone. With climate by cause on too, 4 of 57 are not (`s133p0`, `s204p0`, `s205p0`, `s279p1`): there the climate puts other ground where today is green, sea or lava.
- **One scarp on 37 breaks into short dashes** from orbit.
- **19 is a mountain, and always was.** The strangers named it as "one enormous basin". Now it looks like what it is, and may be known for that, or no longer.
- **Water in crumbs is less, not gone:** seven worlds of the check have 84 pieces of water in place of some 400, and 51 of those are still smaller than twelve cells: small pools under the sea's level that are joined to no sea.
- **Not every world has its dry lane:** on two of the eight the check looks at, the lane is as cloudy as the line beside it.
- **Clouds:** 11 and 44 are still thin, in small patches; 22 and 29 had longer bands in your second sheet, for heaps lie on the line now where those ran; 18 has one broad sheet on the line still, with holes in it. Mean cover is 0.15 over 45 worlds: a third of all are frozen and have next to none. Lows lie fast in the clouds' map and drift with it; none is born or dies. The kept worlds have the old law and hardly any cloud on this side.
- **A scarp is the weakest of the four great things:** a thin line, best seen with the light across it. Gorges are 3.2 cells wide on some worlds, not one or two.
- **The dead worlds' faces are the bench's.** The site's own drawer passes no `cell`, so there is no black line for a gorge there, and the mountain's cast shade is only on the bench. For `land-without-water`: hand `deadKind` a square's step as its last word (`cell`), and take `underMountain` for the shade. The card draws the new craters and the blue shade as it is.
- **The ball's mean hue** is within 10 degrees of today's in plain and full light. With the blue shade counted it goes up to 12 degrees off: that comes of the shade being blue, as was asked.
- Claims that ask for less than before, because the law changed: WALLS 6 tenths of a rim's height (7 before: old rims are broken), ICE 1.3 times more cracks warm inside than cold (2 before: cold seas tear wider now), COVER (it had asked for the smears).
- How strongly air rises and sinks, how fast lakes dry and how much of a day the air feels are my numbers, not looked up.
- Nothing was looked at on the page itself, and nothing ran on the fleet.
- **The sheet's own count of twins, upright: 18 now, 16 today.** It weighs colours; the strangers' word counts, not this.
- **Two of the older checks are red, and are so on `main`:** `terrain-reefs` (its OFF: the ground's fingerprint is the same there and here, `cd50b954d23b06e8`) and `lands-together-2` (its DOOR names `fly-the-land-grow.ts`, which I didn't touch).

## Proved
- `Temp/check-world-pasts.cjs`: 27 claims, `Temp/check-climate-first.cjs`: 40, each with its fault planted and seen red. New: AGED, SHADE, SMALLS, GORGE, GULLIES, NOSEA, HUE_DRY, SECTIONS and more on the walls; LINES, FACES, STEPS; LEAN, PARTS, SIDES, CRUMBS, COVER; NO_GREEN, DUST, BORDER; HEAPS, LOWS, ONE_EYE.
- `Temp/worlds-2/off.cjs` on `main` and here: the same.
- Older checks of ground, weather, seeing and edits: 42 after the first round, all green but the two above; 36 of them once more in the second round, before the last clouds and the last walls; the six that these touch once more at the very end (terrain, the clean ice, clouds, broken cloud, world clock, snow). Six had planted faults or a claim that no longer fitted: five are aimed at the lines as they are now (`turns-ground`, `pale-ice`, `r8-look`, `snow`, and the climate's own OFF, which leaves out a body's `tide`), and old ice got a little more mint, for its lit tone no longer leaned to its sun (`starfield-terrain`). `omega-ground-words` reads the clock: red once with twelve others beside it, green alone.
- `npm run verify` passes; types clean, lint without errors. After the last joining of `main`: types, lint and the same 60 pictures with all off, once more.

## For whoever joins
- New here beside the two lanes' own lists: in `past.ts` `wornBy`, `deepNow`, `rimNow`, `lineAt`, `underMountain`; in `rivers.ts` `paidLakes`; in `climate.ts` `swingOf`, `riseRows`; in `globe.ts` `leanRows`; `docs/omega-files.md` two rows.
- The order I'd turn them on: `seas` alone at any time, then `on`, `winds`, `storm`, `ice` and `PALE` together, `PASTS.on`, `PASTS.wet` and `PASTS.dry` beside them. The dead worlds' faces are only as good as here once `land-without-water` draws them.
- The bench: `sh Temp/worlds-2/fifty.sh <folder> <all | none | switches> [plain | turned | upright | upturned]`, one world large: `draw.cjs`; where cloud lies: `winds.cjs`; crumbs: `crumbs.cjs`.

## What dealing small planets would take (nothing changed; for the day that air by cause gets)
1. **Where they come from:** `universe.ts` `universeSteps`: `radius = 0.14 + ...`, so none under 1.75 Earths wide. An Earth is 0.08, a Mars 0.043, a Mercury 0.031; the moons are 0.05 to 0.12 and have their ground already, so the land's code bears that size.
2. **How many and near which suns:** some one to three to a system, 0.03 to 0.09 wide, half of them inside the first planet's way (it goes round at 2.6 and more). By `airByCause` those near a hot sun lose their air, those far out keep a thin one: so dead worlds come back by law.
3. **One chain of throws makes everything.** A single throw more inside that loop moves every system after it: every planet, place and name. They have to be dealt from a seed of their own, after the universe stands, as the giant's added moons are (`bodies.ts`, `ringed-giant`).
4. **Names are places in a list.** `s16p0` is the first of its system's list; put in by distance, a small one would push all others on: kept worlds, visited worlds, homes. They must be added at the END of the list, whatever their distance.
5. **Then the list is no longer in order of distance.** Two places take the last one for the outermost: `reachOf` in `universe.ts` and `system-dust.ts`; both would have to ask for the farthest.
6. **`bodies.ts` deals three numbers a planet from one stream for all systems** (`drawnFor`, by `madeOf`), and says who may be locked by place in the list (`at < madeOf / 3`): the added ones need their own there too, or all metal worlds and patterns move.
7. **Neighbours in step:** `past.ts` `tideOf` reads all planets of a system, so an added one may knead an old one: the kept ones must not hear of it.
8. **Who else reads a planet's size:** its air (`closeup.ts` `airOf`: a throw by its tone, not its size), its moons' room and scale (`whereabouts.ts`), how near a flight goes and how it is framed (`flights.ts`, `framing.ts`), its way's drawn ring (`draw-orbits.ts`), the powers' push (`powers.ts`), a galaxy's crowd of light, where a planet pulls by its size (`cyclical/crowd/light.ts`), DESCENT's sorts, EDIT's card. None has a least size set; framing and flight want a look, for a world a fifth as wide stands five times as near.
9. **Places counted by sixteens** (`system * 16 + planet`, some fifty of them): seven planets at the most today, so three more fit.
10. **The land:** heights are in shares of the radius and `past.ts` has worlds under 1.75 Earths only as moons: the great mountain's size and the depth of craters are held there by hand (`wide2`), and want a look for a Mars. Then a sheet of a hundred systems from afar: does a small one read as a planet, not a moon gone astray?
