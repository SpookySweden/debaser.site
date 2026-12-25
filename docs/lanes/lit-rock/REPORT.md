# LIT ROCK: report

Kept: the gorge's place, its heights and rivers, the dark wall opposite, the flat land, every view from 16 km up. Better: the sunny wall is pale rock again, in some ten ribs that run from top to foot with green in the gullies between, rubble under them and beds running level round the hill; from 3 km down to 17 m the same wall, and a first piece of it from 6 km.

**Pictures** (`stills/`; left before, right now): `last.png`, the fall from 6 km to 17 m by the final law; `5-three-worlds.png`; `7-with-over-the-crowns-300m-143m.png`, the same wall with its trees; `3-trees-143m-17m.png`; `4-beds-enlarged.png`; the others are the pushes on the way. Left is the base below with `claude/country`'s push 7, right has its push 10: **the quieter meadow and the darker woods are the country's, not mine.**

## To take it over
**`for-country.patch`** is all of this lane as one change onto `claude/country` 77461ceba (its push 15): `git apply --index docs/lanes/lit-rock/for-country.patch`. Applied, types green, and the gorge drawn there from 700 m: the same wall. **Take that and not a merge of this branch:** by a mistake of mine some 17 MB of measurements (`Temp/land-record/out`) were in its history for an hour; they are out of the tree again.
- The ball's sums (`Temp/round-ground/out/squares/<world>/ball-*.sum`) hang on `steep-table.ts`, and METRE's kept squares (`8-*`) on the woods: delete both, or land made before is drawn.
- **Whoever makes a square's calm ground on the site must hand `countryOf` the hard beds** (`hardIn` in `round/rock-words.ts`), or walls have no beds. The bench asks in ONE place, `hardOf` in `Temp/lit-rock/beds.cjs`: there `rockAt` of `claude/land-beds` goes in on the day the bones are on.
- **On the card: not one reading more.** Beds and rubble are two numbers (14, 15) in a sheet that is read already.

## What isn't right
1. **From 6 km there is one piece of rock, from 16 km none.** At 97 m a sample the law sees half of what grows (0.4 of 0.6 in 100 of the land). I tried to promise more there: then every smooth hill gets some rock that no finer level can place, and it lies about as scraps.
2. **The law costs more on the processor:** 3.9, 5.5 and 7.7 ms a square on levels 5, 6 and 7, where it was 1.8.
3. **Less wood on the valley floor right of the river** (143 m). The old sums promised half as much hanging wood again as grows (1.61 for 1), and what found no wall was laid on the floor. The strip by the left bank and the trees along both banks stay.
4. **Very steep walls are rock all over** (temperate:5): no gully there is gentle enough for wood. On the snow world sunny rock has lost some of its snow patches.
5. **The dry world's place is a green one:** its steepest hillside in the sun lies in wet hills. How rock looks between sand hasn't been looked at.
6. Beds are drawn by the country's hand only; where the line draws itself (cells under 1.2 m) rock is one ink. A hard bed and rubble are nearly the same ink, as the brief has them.
7. **Pieces of under 40 cells are fewer, not gone** (a handful at 143 m).
8. Not taken from the feedback of 15:49Z: `juts` by a 7 by 7 mean, and the wish for wood going down on ribs. Here a rib is told along the wall, 48 m to both sides, and followed up and down it; it gave the ribs asked for, and wood gives way where rock stands.
9. The board (`Temp/land-board`) hasn't been run over it. The crowns' picture is from the law one step before the last (gullies held their green a little less long).

## The base this branch stands on, and why it isn't only `claude/country`
`claude/country` and `claude/round-ground` had both rewritten how land is chosen and drawn. `claude/the-line-waiting` (the line with the record 989818ace, the map and the calm meadow, held back for just this lane's mend) had most of that joined already. So: `country` + `the-line-waiting` + `round-ground` + `main`. Joined by hand in `round.ts`, `squares.ts`, `words.ts`, `choose.ts`, `land-helper.ts` and `Temp/round-ground/stage.cjs`: country's changes were carried over one by one, the height law (`standAt`) went into the new choice (`within`, `nearest`, `moved`, `leave`), and a helper's square carries the calm ground.

## The law (`grown/leads.ts`: `bareAt`, `hangsAt`, `wallsOf`)
**Rock** is told first, by how steep the hillside is and which way it looks; wood takes its share of what is left, less of it in the sun and past 0.45. Soil lets go at 0.5 in the sun and 0.75 in shade, as the brief has it, of the ground under one's feet. Read over 48 m a third of the ground is over 0.5 at 0.4, and half of it over 0.75 at 0.65 (measured, `Temp/lit-rock/fine.cjs`): those two are the borders. **On a rib rock begins 0.1 sooner, in a gully 0.2 later** (`ribAt`: against the ground 48 m to both sides along the wall, followed up and down it). Then what lies some 60 m up and down the slope decides for a place, so ribs hang together and crumbs go. A step that lies back by itself is no face.
**Rubble** (`RUBBLE`): told once, at 24 m a sample. From a slope that lies back (0.24 to 0.6 over 48 m) one goes up the hill, 150 m at the most: is there a face, and is it as high as that? Then a fan lies there, begun at the foot of a gully, broader the farther down. Level 7 is dealt it.
**Beds** (`bedsOf`, `hardIn` in `round/rock-words.ts`): the law of `Temp/geography/beds.cjs` (322043786), by METRE's own pile. Rock in a hard bed is a number of its own among the ground's inks (15, free on the map), so its edge is as crisp as every other; a bed is told where it is a sample and a half wide. A tenth lighter and darker, gone from 20 to 60 m a cell.
**The far land's sums** (`steep-table.ts`: `ROCKS`, `SOILS`, `HANGS`, and `DUG_BARE` times 1.58): summed anew by `Temp/lit-rock/fit.cjs` over the ground of twelve worlds, a mean over all the ways a slope may look. On four worlds it never saw: rock told 0.60 for 0.71 grown (before 0.49), hanging wood 4.22 for 4.51 (before 7.30), in 100 of the land. Rubble is told as 0.18 of the rock.

## Proved: `node Temp/check-lit-rock.cjs` (`--plants`: each with its fault, all seen red)
| Claim | Now | Its fault |
|---|---|---|
| WALLS: of ground over 0.6, read at 6 m, rock leads on so many in 100 in the sun; in shade | 48; 18 | sun and shade swapped: 22; 39 |
| WET: ten wet worlds, rock where the hillside falls by under 0.32 (that is 0.4 under one's feet) | 0 | rock from 0.4 on: 1,036 of 45,724 on the first world |
| RUBBLE: five worlds, rubble without a face over it; on a top | 0; 0 | the face not asked for: 1,032 of 2,184 |
| SUMS: parent and children over 25 km, levels 2 to 7, in 100 of the land | 1.82 at the most | finer levels with a law of their own: 5.55 |
| PROMISE: told for one that grows, four worlds never seen | rock 0.73 to 0.85, wood 0.89 to 0.94 | the old `HANGS`: wood 1.61 |
| FLAT: where nothing falls by 0.1 the walls say nothing | 0 of 40,659 | rock wherever nothing falls: all |

**The old `HANGS` is no fault for SUMS,** as the brief had it: dealing makes every sum come out, and what was promised too much lands on the floor. So it is asked for in PROMISE. FLAT is the walls' word, not the whole share: woods on flat land did change with the sums (no. 3).
**Trees and faces:** of 48,844 trees by the landing 392 stand where rock leads (`Temp/lit-rock/on-rock.cjs`, on `claude/over-the-crowns` with this lane laid on it).

**The others' checks over this branch**
- `check-land-record`: all eight faults seen; seven of eight claims hold. **GREEN is red** (70 in 100 of cool dry grass is straw), and just as red with the old law on the same squares.
- `check-country`, both worlds, all but STILL (not run): **red on the canyon world are CLUMPS and WOODS,** as red with the old law there (WOODS 68 now, 67 then), **and INKS** (511 cells; with rock's own ink taken out 0): its table should learn rock's inks from `rock-words.ts`.
- `check-choose-land`: 12 of 16 red. **It can't judge this join:** it holds the choice against kept copies (`Temp/choose-land/old`) that know only the old height law, and its land has gaps here. I haven't shown that nothing else is behind it. My join of `choose.ts` and `squares.ts` says the same as `claude/over-the-crowns`', made by hand apart from it.
- `check-round-ground`: not run.
- `verify`: lint, colours and types are green. **The build doesn't finish on this machine:** it can't fetch the fonts from Google (its only complaint).

## Lines touched in shared files
- `grown/shares.ts` (`deal`): `walls` has a fifth part, rubble; `loose`, `scree`, and the sums that count them. Nothing else in it.
- `round/paper-country.ts`: the import; `rockWords` before `lightOf`; one line before the three lights: `rockInk`; where the calm ground gets its ink, `rubbleOr` and `bedOr` (numbers 14 and 15 of the ground's inks, which the map has free). `countryOf` takes `hard` as a last, optional word.
- `round/words.ts`: the import, and in `skinF` where a kind's ink is taken: `kind == 8` and `kind == 18`.
- `Temp/round-ground/stage.cjs` hands `hard` over (`Temp/lit-rock/beds.cjs`); `world.cjs`: `planted` takes several faults at once. `Temp/land-record/record.cjs`: rubble in `firstParts`, and its last line also gives `L`, `world` and `land`.
- `Temp/land-record/sums.cjs`: rubble counts among what walls hold of their own.
- `docs/lanes/country/FEEDBACK.md`: a note of what I touched there.
