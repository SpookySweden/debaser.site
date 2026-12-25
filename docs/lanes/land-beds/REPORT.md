# THE LAND'S BEDS: report
Branch `claude/land-beds`, with `claude/land-bones` up to 58361d18 and `main` merged in. Switch `GROWN.pile` in `grown/pile-switch.ts`, off. It needs `GROWN.deep` and `GROWN.bones`.

**Kept:** the bare land under the beds, to the last bit, on twelve worlds: rivers, their ways, water and depth. Flat land stays flat. **Better:** dry high land has tables with whole tops, walls of 150 to 350 m with loose stone at their feet, buttresses and side gorges of which no two are alike; ranges have a wall, a ledge and a second wall behind it; the beds dip, come up again and break.

## TO BE DECIDED, not by this lane: two lanes have written the beds
The bones' FEEDBACK gave steps 4 and 5 to this lane at 12:46Z and told the bones to "go on with 4 and 5" at 13:25Z. Both did. **`stills/2-none-theirs-these.png` shows both on the same land from the same stands:** left no beds, middle theirs (`bones-beds.ts`), right these (`pile.ts`).
- Theirs: many low hard beds (the tallest some 90 m), laid into the land that finer land grows from, and only where it falls already. In dry high land nothing is seen of them.
- These: few great beds among many thin ones, laid last. They make tables.
- Nothing of theirs was changed. With `GROWN.pile` on theirs are not laid, or beds would lie on beds; off, all is as their lane has it. **My advice: these, and theirs out;** their `rockIn` and this lane's `rockAt` tell whoever draws what rock lies at a place, so only one of the two may be asked.

## What isn't right
1. **Cost:** 23 to 31 ms a piece more on the two finest levels, 24 to 45 on the third, but 46 to 63 on the two coarsest, where the bound is 40. One thread, times go up and down by some 15 ms.
2. **The mean over 25 km** holds to 0.2 in 100 of the land's spread in the middle window of 88, 1.9 at one in ten, 6.9 at the worst. Asked for: 1.
3. **343 of 1.2 million stretches of river hang** more than 3 m over all ground round them (none without beds). None climbs.
4. **397 joints go on higher than the stretch before ended;** the land without beds has 610.
5. **9 of 45 walls don't run level** by the measure: their lip goes up and down by more than half their height within a kilometre. Mostly in wet ranges where three beds stand close; not all looked at.
6. At 97 m a sample one gorge's rim still has small teeth (`stills/2-wall-and-table.png`, 3 km, left).
7. The loose stone lies evenly along a wall's foot; it should lie in cones, and in places not at all.
8. A great bed thins to a quarter of itself every ten kilometres or so (`stills/3-folds-and-breaks.png`): more often than rock does.

## 1. One wall and one table: `stills/1-wall-and-table.png`, on the land before the bones' ridges; `stills/2-wall-and-table.png`, on them
From 15 km, 3 km, 300 m and from the foot, sun 10 degrees high from the side.

## 2. Unevenness proved (`node Temp/check-land-beds.cjs`, twelve worlds, 45 walls, three minutes; `measure/2-twelve-worlds.txt`)
A wall's outline is laid against itself, shifted. What repeats comes back at one shift and at twice that shift. How high such a peak may be isn't a figure of mine: it is what one in twenty lines of the same length has that wander at random.

| | Stretches of wall with such a peak |
|---|---|
| the land, 280 stretches of 6.2 and 1.9 km | 17, 6 in 100 (chance: 5) |
| planted: niches 250 m apart, 105 stretches | 23, 22 in 100: seen red |
| an even wave drawn by hand, though it shifts and the line wanders | found in 120 of 120 |

The measure found three faults of this lane's own on the way: teeth where a gully's height was multiplied by a gorge's wall; a wall round every arm of a river on its own flat floor; and the tracer itself, which went round closed rings. The last had made an earlier planted fault look caught that wasn't.

The other laws, each with its fault seen red: LEVEL, MEAN, RIVERS, FLAT, UNDER, JOINTS (two pieces meet as well as they did without beds for 19 places in 20; one in a hundred is 0.12 of a sample apart, 0.07 without).

## 3. Folds and breaks (`stills/3-folds-and-breaks.png`, `node Temp/land-beds/cut.cjs`)
Four cuts of 160 km, heights ten times too tall, great beds dark, the land before the beds red. Beds lie by some 1 in 100, one place in ten by 3 to 4; 4 to 10 great beds come up along a cut; at the lower left a break of 500 m. Every wall stands where a hard bed comes out, and where beds dip with a hill one side of it is a cliff and the other a slope. Breaks begin, run some tens of kilometres and die out.

## How it is built, and why
- `grown/pile.ts`, asked once in `deep.ts` where a height is final. A piece keeps the bare height for finer land to grow from, and hands out the bedded one.
- A wall follows the valleys, not every gully; by a great river's floor it follows the land itself. The floor stays as it is, and the wall begins at its edge.
- What the beds take is measured on the two first levels and given back over 25 km and 6 km.
- A river with 12 square km of full rain lies where it lay. A lesser one goes up and down with its ground, falls where a wall falls, and cuts through where its ground rises.
- `rockAt` in `pile.ts` tells what lies at a place: wall, loose stone or soft rock, and which bed.

## For THE LAND'S BONES
**Old ice lies on the two places everybody was asked to look at:** `Temp/land-bones/lib.cjs` opens the land with ice; then the dry place, 21 degrees at the sea, 1,500 m up, is a smooth cap: 25,389 of 25,600 samples of its PARISH piece said ICE (at 685c7945). The geography bench has no ice. This lane looks without.
