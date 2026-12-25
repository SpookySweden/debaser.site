# LIT ROCK: report

Kept: the gorge's place, its heights and rivers, the dark wall opposite, the wood on the river's left bank, every view from 16 km up. Better: its sunny wall is pale rock again, in pieces, with rubble in fans at its foot and beds running level round it, from 6 km down to 17 m.

`stills/`, left the base below, right now; sun 10 degrees up, the country's evening. `3-*`: the fall at 16, 6, 3 km, 700, 370, 143, 55 and 17 m. `4-beds-enlarged.png`: the wall four times enlarged. `1-`, `2-`: the pushes before.

## What isn't right yet
1. **The floor at 143 and 55 m has less wood, right of the river.** The old sums promised half as much hanging wood again as grows (told 1.61 for 1), and dealing laid what didn't fit the walls onto the floor. The board had called the wood by the river right; the strip on the left bank stays.
2. **At a 97 m sample rock is told by the law itself, but only half of what grows there comes through** (0.3 of 0.6 in 100 of the land): the gorge is found as rock from 6 km, not from 16.
3. **Beds are drawn by the country's hand only;** the line's own drawing (cells under 1.2 m) has rock in one ink.
4. **A hard bed and rubble are nearly one ink** (128 against 134). As the brief has it; they are told apart by their form.
5. The check reads the slope of a hillside over 48 m, so the brief's "no rock under 0.4" is asked at 0.32 there: the same ground (see the law).
6. Not run yet over the join below: the country's and the line's own checks.

## The base this branch stands on, and why it isn't only `claude/country`
`claude/country` and `claude/round-ground` had both rewritten how land is chosen and drawn. `claude/the-line-waiting` (the line with the record 989818ace, the map and the calm meadow, held back for just this lane's mend) had most of that joined already. So: `country` + `the-line-waiting` + `round-ground` + `main`. Joined by hand in `round.ts`, `squares.ts`, `words.ts`, `choose.ts`, `land-helper.ts` and `Temp/round-ground/stage.cjs`: country's changes were carried over one by one, the height law (`standAt`) went into the new choice (`within`, `nearest`, `moved`, `leave`), and a helper's square carries the calm ground.

## The law (`grown/leads.ts`: `bareAt`, `hangsAt`, `wallsOf`)
**Rock** is told first, by how steep the hillside is and which way it looks; wood takes its share of what is left, less of it in the sun and past 0.45. Soil lets go at 0.5 in the sun and 0.75 in shade, as the brief has it, of the ground under one's feet. Read over 48 m a third of the ground is over 0.5 at 0.4, and half of it over 0.75 at 0.65 (measured, `Temp/lit-rock/fine.cjs`): those two are the borders, so a face is one piece and not wood with specks.
**Rubble** (`RUBBLE`): told once, at 24 m a sample. From a slope that lies back (0.24 to 0.6 over 48 m) one goes up the hill, 150 m at the most: is there a face, and is it as high as that? Then a fan lies there, begun at the foot of a gully, broader the farther down. Level 7 is dealt it.
**Beds** (`bedsOf`, `hardIn` in `round/rock-words.ts`): the law of `Temp/geography/beds.cjs` (322043786), by METRE's own pile. Rock in a hard bed is a number of its own among the ground's inks (15, free on the map), so its edge is as crisp as every other; a bed is told where it is a sample and a half wide. A tenth lighter and darker, gone from 20 to 60 m a cell.
**The far land's sums** (`steep-table.ts`: `ROCKS`, `SOILS`, `HANGS`, and `DUG_BARE` times 1.58): summed anew by `Temp/lit-rock/fit.cjs` over the ground of twelve worlds, a mean over all the ways a slope may look. On four worlds it never saw: rock told 0.60 for 0.71 grown (before 0.49), hanging wood 4.22 for 4.51 (before 7.30), in 100 of the land. Rubble is told as 0.18 of the rock.

## Proved: `node Temp/check-lit-rock.cjs` (`--plants`: each with its fault, all seen red)
| Claim | Now | Its fault |
|---|---|---|
| WALLS: of ground over 0.6, read at 6 m, rock leads on so many in 100 in the sun; in shade | 59; 29 | sun and shade swapped: 32; 51 |
| WET: ten wet worlds, rock where the hillside falls by under 0.32 | 0 of 430,000 samples | rock from 0.4 on: 394 of 45,724 |
| RUBBLE: five worlds, rubble without a face over it; on a top | 0; 0 | the face not asked for: 1,133 of 3,089 |
| SUMS: parent and children over 25 km, levels 2 to 7, in 100 of the land | 1.29 at the most | finer levels with a law of their own: 4.41 |
| PROMISE: told for one that grows, four worlds never seen | rock 0.73 to 0.85, wood 0.89 to 0.94 | the old `HANGS`: wood 1.61 |
| FLAT: where nothing falls by 0.1 the walls say nothing | 0 of 40,659 | |

**The old `HANGS` is no fault for SUMS,** as the brief had it: dealing makes every sum come out, and what was promised too much lands on the floor. So it is asked for in PROMISE.

## Lines touched in shared files
- `grown/shares.ts` (`deal`): `walls` has a fifth part, rubble; `loose`, `scree`, and the sums that count them. Nothing else in it.
- `round/paper-country.ts`: the import; `rockWords` before `lightOf`; one line before the three lights: `rockInk`; where the calm ground gets its ink, `rubbleOr` and `bedOr` (numbers 14 and 15 of the ground's inks, which the map has free). `countryOf` takes `hard` as a last, optional word.
- `round/words.ts`: the import, and in `skinF` where a kind's ink is taken: `kind == 8` and `kind == 18`.
- `Temp/round-ground/stage.cjs` hands `hard` over (`Temp/lit-rock/beds.cjs`); `world.cjs`: `planted` takes several faults at once. `Temp/land-record/record.cjs`: rubble in `firstParts`, and its last line also gives `L`, `world` and `land`.

**For whoever takes it over:** the ball's sums (`Temp/round-ground/out/squares/<world>/ball-*.sum`) hang on the table; delete them, or the coarse land goes on promising by the old one. On the site, whoever makes a square's calm ground (`countryOf`) must hand it `hardIn(...)`, or walls have no beds.
