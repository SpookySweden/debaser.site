# THE SAME LAND AT A QUARTER OF THE WORK (for the builder of LAND GROWN BY RAIN, part 2)

Code: `Temp/living-ground/steady.cjs` (the new laws, 120 lines), `round2.cjs` (made from `round.cjs` by `make2.cjs`, so the differences are all in that file), `second.cjs` (proofs and stopwatch), on `claude/laughing-tesla-a81b0e` (a181e60a). A cloud lane can read that branch.

## The finding
**Don't rain. Solve.** The rain's law is `h = (h + lift + F x h of where it drains) / (1 + F)`, a round at a time. Taken nine rounds at once (lift x 9, F x 9), one pass from the lowest place up goes straight to where the rain was heading. Two such solves, the water's way looked for anew before each, carve more than ten rounds did. Then three finenesses are enough, and VALLEY, half of all pieces, goes.

| One landing, two busy threads beside, the gaming PC | First chain | Second |
|---|---|---|
| Pieces | 6 REGION, 12 COUNTRY, 17 VALLEY | 6 REGION, 12 COUNTRY |
| A piece | 157 to 210 ms | 94 to 98 ms |
| The rain in it | 81 ms | 20 ms |
| All pieces | 6.3 s of work | **1.7 s (27%)** |
| WORLD | 2.0 s | 0.5 s |

**Not measured on the laptop:** the queue gave the run to the gaming PC. Your `laptop.cjs` is the judge.
(These pieces hold who lives where too, 21 ms; yours don't yet.)

## What to take, dearest first
1. **No VALLEY.** Under COUNTRY lies today's own fine noise, rougher where the land is steeper. Looked at from 1.014 and 1.005 radii beside the four: as much to see, and better mountains. Rivers must then be drawn by their own width and not by COUNTRY's samples: mine came out too fat close by.
2. **`solve`**, 2 a piece, each worth 9 rounds, 0.4 of the lift; WORLD 8 solves worth 6 instead of 44 rounds.
3. **`flood`: no heap.** Places wait in 2048 rows by height, first come first served. The same guarantee (every place drains, none runs up), about a third of the time.
4. **The last solve's water is the piece's water:** don't look for it again after (12 ms to 4).
5. **Margin 24 instead of 32.** 16 is too little: I tried 20 and the joints broke.
6. Still dear and untouched: roughness (23 ms), the parent's land (12). Read the parent's heights in straight rows, ask roughness at every third sample.

## The scratches, and why "RAIN CUTS A TREE" has none
A finer piece begins from a smooth, even slope. There water that chooses among eight neighbours runs in parallel lines, and a few weak rounds scratch them in before any two can join. That scene had about a hundred rounds and the full lift, so no even slope was left. The cure is three things together:
- **The true fall** (`flood`): the steepest of eight triangles round a place gives the way down between two neighbours; it goes to one of the two, by a number fixed to the place, as often as the fall leans to it (Fairfield and Leymarie, 1991).
- **Enough roughness to turn water** before the first solve: about three times mine in the first chain, seven samples long.
- **Soil creeps** where little water comes (1.7 of the old creep, over all eight neighbours), hardly in the beds. It fills lone dents and lets gullies fade out uphill.

| COUNTRY piece | First | Second |
|---|---|---|
| Gully places along the net over six steps (chance alone: about 22%) | 38% | 25 to 30% |
| Lone dents | 27 | 0 |
| Places where water runs up | 32 | 0 |
| The parent's rivers in the child | 95% | 96 to 100% |
| The same land in another order | yes | yes |

Not all gone: here and there a straight dotted line is left on an even slope.

## What is worse, and you must judge
**The joints.** Carved land differs more from piece to piece, where a gully crosses the joint and only one piece has it. Before the blend: 0.007 to 0.011 in the mean (your limit 0.02: kept), but **the worst place 0.2 to 0.27 (your limit 0.1: broken)**. After the blend a step across a joint is 0.016 in the mean where open ground has 0.011; the steepest 0.093 against 0.053; with no blend 0.157. No line can be seen in my pictures. It grows with the relief: at half the lift the worst place is about 0.1. Two ways to better it: lower doors (let in the parent's water from 16 of your samples up, not 40), or a wider blend on steep ground.
**The land is stronger:** about its own broad shape three times the first chain's relief at one spot, the same at another. One number: `left`.
My one-solve try (worth 20) was no better at the joints and left crumbs on peaks.

## What can be known before the fall
WORLD, then in orbit REGION under the view (6 to 9) and COUNTRY under its middle (12): 1.7 s of one thread there, so with one quiet helper about 2 to 3 s of looking. If he falls elsewhere, REGION is already there and COUNTRY is one thread's second. Then nothing at all need be grown in the fall or in the first second on the ground.

## Keeping pieces between visits
Worth it after that, not before: a piece is a pure function of world, place and code, so it can be kept in the browser's own store (IndexedDB) under the world's seed and the code's version. As whole numbers of 1/10240 of height and one byte of cover about 90 KB a piece, 1.6 MB a landing. It only helps the second visit, and a wrong key shows old hills: put the fingerprint of one small piece in the key.

## Order I would build it in
`flood` and the true fall (cures the scratches, visible at once), `solve`, then drop VALLEY, then the quiet helper in orbit. After each: joints, rivers, `laptop.cjs`.

