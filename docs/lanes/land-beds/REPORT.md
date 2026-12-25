# THE LAND'S BEDS: report
Branch `claude/land-beds`, with `claude/land-bones` READY (7208c5bb) and `main` merged in. All four steps are in. Switch `GROWN.pile` in `grown/pile-switch.ts`, off. It needs `GROWN.deep` and `GROWN.bones`. Everything is measured with rain and seas, no ice, as decided at 14:41Z.

**Kept:** the bare land under the beds, to the last bit, on twelve worlds: rivers, their ways, water and depth. Flat land stays flat. With the switch off the ladder's land is what it was. **Better:** dry high land has tables with whole tops and one crisp rim, walls of 100 to 350 m, loose stone in cones at their feet, bays and side gorges of which no two are alike; ranges have a wall, a ledge and a second wall behind it; beds dip, come up again and break.

## TO BE DECIDED, not by this lane: two lanes have written the beds
The bones' FEEDBACK gave steps 4 and 5 to this lane at 12:46Z and told the bones to "go on with 4 and 5" at 13:25Z. Both did. **`stills/4-none-theirs-these.png` shows both on the same land from the same stands:** left no beds, middle theirs (`bones-beds.ts`), right these (`pile.ts`).
- Theirs: many low hard beds, the tallest some 90 m, laid into the land that finer land grows from, only where it falls already. In the pictures they are hardly seen, and dry high land has no tables.
- These: few great beds among many thin ones, laid last.
- Nothing of theirs was changed. With `GROWN.pile` on, theirs are not laid, or beds would lie on beds; with it off, all is as their lane has it. **My advice: these on, theirs out.** Whoever draws rock must then ask `rockAt` (`pile.ts`), not `rockIn`.

## What isn't right
1. **Cost: over the 40 ms on two levels.** The beds' own time for a piece, the middle one, at two places: 33 and 34 ms (1.6 km a sample), **44 and 66** (389 m), **46 and 48** (97 m), 30 and 35, 29 and 31. One in ten takes up to 77. And some 600 KB more a piece in memory; much of that could be had in half.
2. **The mean over 25 km** moves by 0.15 in 100 of the land's spread in the middle one of 88 windows, but 1.8 at one in ten and 7.9 at the worst. Asked for: 1.
3. **596 of 1.19 million stretches of river hang** more than 3 m over all ground round them; none without beds. None climbs.
4. 373 joints go on higher than the stretch before ended; the land without beds has 590.
5. **Joints between pieces:** one place in a hundred is 0.32 of a sample apart, 0.14 without beds. Asked for: no larger than today's. The middle one and nineteen of twenty are as good.
6. **The new place of tables (`temperate:8`) has tables, but no river 600 m below them.** How deep a river lies is the bones' to say. Ground over 0.36 within 5 km there is 3.5 in 100; the bench has 35.
7. Two of the twelve walls (`stills/4-twelve-worlds.png`, third row, middle and right) have fine pleats, a sample or two wide. On the plain before the new tables one thin straight line can be seen from 3 km (`stills/4-wall-and-table.png`, left): not looked into.
8. From 15 km the green wall is still restless.
9. **Law 2 asks a hard bed to stand three times as steep.** In wet land it may be up to 3.2 times, but never steeper than 2.4; on ground that is steep already it is therefore less than three times. In dry land it is far more than three times, up to 85: with three, land that rises 4 in 100 has no wall at all.
10. The three other places of tables named at 14:30Z (`temperate:16`, `4`, `17`) were not looked at.
11. **Not looked at in the site's own picture, in a browser or with a helper thread:** only in plain drawings, in Node. `npm run verify` passes (lint, tokens, typecheck, build). Of the site's own checks only the bones' OFF was run.

## A fault far above this lane: some worlds are far too high
In the whole-world net, before any ladder, `temperate:3` has land at 28,280 m and `temperate:0` at 17,148 m, over 9 km on 0.5 and 0.2 in 100 of the land; COUNTRY's tops there reach 31,695 and 20,321 m. Ice or none, bones or none. The bench picks the highest ranges, so it stands there often; the flat-cut skylines in `stills/4-twelve-worlds.png` (1 and 3) are the drawing's own ceiling at 9,500 m. Not touched.

## The pictures
- `stills/4-wall-and-table.png`: one table (the place agreed on at 14:30Z) and one wall (the green place) from 15 km, 3 km, 300 m and from the foot, sun 10 degrees high from the side. `1-` and `2-`: the same as the work went on, at the old dry place; `0-before.png`: without.
- `stills/4-twelve-worlds.png`: each world at the tallest wall about one of its places.
- `stills/4-folds-and-breaks.png`: four cuts of 160 km, heights ten times too tall, great beds dark, the land before the beds red.

## The proof (`node Temp/check-land-beds.cjs`, twelve worlds, 45 walls, three and a half minutes; `--plants`, `--ice`; `measure/4-all.txt`)
| Claim | The land | With its fault planted, seen red |
|---|---|---|
| **UNEVEN**: a wall's outline against itself, shifted | 8 of 241 stretches have a peak that comes back at twice its shift; by chance 12 would | niches 250 m apart: 24 of 127 |
| **LEVEL**: how much height alone tells of how steep the ground is | 45 in 100; without beds 22 | a pile bowed by 100 m every 1.5 km: 27, without 25 |
| **MEAN** over 25 km | as above | nothing given back: 26 in 100 |
| **RIVERS** | as above | a river left at its old height: 19,009 hang at one place |
| **FLAT**: ground that rises and falls by under 60 m | 0.00 in 100 of it moved by 2 m | beds everywhere: 42 |
| **UNDER**: the land beneath | 120 pieces, 0 differ | finer land grown from the beds: 8 of 10 |
| **JOINTS** | as above | each piece its own pile |

How high a peak may be isn't a figure of mine: it is what one in twenty lines of the same length has that wander at random. The measure was tried on lines made by hand as well: an even wave is found in 120 of 120.
With old ice on, all seven hold on four worlds.

**Three earlier forms of these proofs were thrown away,** for they didn't tell the land from the fault: the outline's tracer had gone round closed rings, and that alone had made a planted fault look caught; and LEVEL was asked in three ways that came out nearly the same for both.

## How it is built, and why
- `grown/pile.ts`, asked once in `deep.ts` where a height is final. A piece keeps the bare height (`Deep.bare`) for finer land to grow from, and hands out the bedded one (`Deep.h`). So no level lays beds on beds.
- **What made rows of windows:** walls that followed every gully. They follow a calm height now: all of a valley, little of what is narrower than a wall is tall. Spurs and bays come from the land's own valleys and four waves of unequal length, strong here and nearly absent there.
- By a great river's floor the land stays as it lies, and the wall begins at the floor's edge.
- What the beds take is measured on the two first levels and given back over 25 km and 6 km.
- A river with 12 square km of full rain lies where it lay. A lesser one goes with its ground, falls where a wall falls, and cuts through where its ground rises.
- No wall is narrower than two samples of the level that draws it, or its rim goes in beads.
- Under a wall lies loose stone at 33 degrees, in cones some 400 m apart that bury up to a third of it; the lip stays level. **`rockAt(world, x, y, z, height)`** tells what lies at a place: wall, loose stone or soft rock, and which bed.
- How dry it is is the bones' own count (`dryAt`), so both agree on it.
