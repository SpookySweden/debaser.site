# METRE: report

**What there is to see.** The ground one stands on, made piece by piece out of the ladder's real FIELD land: `stills/bank.png` (by the river from standing height, and from 160 m over it), and three places on three worlds chosen by number (`temperate:6`, `desert:5`, `ocean:3`; of each the first river spot the bench finds): `stills/place-1-*`, `place-2-*`, `place-3-*`. Drawn by the valley's own `draw.cjs`. What a piece keeps: `METRE.md`.

## What isn't right, first
1. **Three kinds of world are made in full: wet, dry, and wet without roots (mats).** Ice gets FIELD's bare land. Airless and lava worlds get nothing, for the ladder has no FIELD piece of them. The desert has no dunes. Every world on the site is of middling age today, so mats were only tried by calling a world young.
2. **No picture of mats or ice:** the valley's first drawer (`draw.cjs`) doesn't know them; the card's page does, and METRE pieces haven't been shown on it. They were tried in numbers only.
3. **Trees in the stills are drawn by a small addition of this bench** (`Temp/metre/draw.cjs`); the valley's drawer has none. They are roughly shaded.
4. **The outer bank of a bend can stand too straight and too much of gravel** where the river cuts into rising ground: a grey wall some metres high.
5. **Older beds behind a bend are faint** (0.2 m), or they would break the law of FIELD's heights. One sees them as wetter grass from above, hardly on foot.
6. **Where a bend is so tight that its inner side is as near to one limb as to the other,** the gravel bank still has a low step there, up to some 0.2 m from one sample to the next.
7. **Rock faces are lower than in the valley:** held to FIELD's six metres, a face is a ledge of up to about three metres, not a cliff in one. Cliffs are as steep as FIELD has them.
8. **Scree goes at most 8 samples (12 m).** It gathers under ledges; the great fans at a mountain's foot are only as FIELD shaped them.
9. **A tree's shade is asked twice, not to the end,** so that no tree hangs on one far away: here and there two stand closer than in the valley.
10. **Along a cube's edge our own small shapes sink to a quarter,** over some 70 m, for the two nets lie askew there. The land is a little smoother in that strip.
11. **Rivers wider than 200 m are dug as 200 m,** and one wider than 40 m bends less than its line does: no piece reads far enough along it (`place-2`, 128 m wide, a river of 4,000 square km the bench ran into on its way to a small one). Its gravel banks end bluntly. Side arms and brooks may begin or end bluntly where the ladder begins or ends them.
12. **Parents:** the brief hoped for one to four. It is four in a face's middle, six to twelve toward its rim, where samples are smaller and the 300 m a piece reads round itself are more of them. In the bench all are grown first; a page must have them.
13. **In the stills the land beyond the METRE pieces is FARM's (24 m), drawn as the valley draws its wide land:** in the desert one sees that as a green tone at the horizon.
14. **On flat wet ground, from above, the moist lines make a net finer and more even than real ones** (`place-1`): they follow FIELD's small waters.
15. From 160 m a narrow brook looks like a row of pools: the drawing's mesh is coarser there than the brook, its water is unbroken.
16. Same bits were proved in one engine (Node 22), in two threads. Another browser follows from the sums (+ - * / and the root) and wasn't tried.

## Proved: `node Temp/check-metre.cjs` (about 70 s), and `--plants` (about 40 s: all six faults seen red)
| Claim | Found |
|---|---|
| The same piece in another order and another thread | 40 of 40 to the last bit |
| Joints, on five worlds | 255, of them 15 over a cube's edge: 4,574 river knots, 4,275 places in beds, 312 stones, 4,772 trees, all the same from both sides; the ground at most 0.09 m apart (on one face: not at all) |
| Means of FIELD | 99 in 100 within 0.04 m, the worst 2.6 m; beds and banks, 17 in 100 of all near these rivers, are counted apart |
| The river | the farthest 3.8 m from the ladder's line (a FIELD sample is 6.1); no climb in 8,808 knots; none of 3,997 stretches missing |
| No earth lost | all that was shed lies there |
| Round in a corner | stones are as wide as long to under one in 100; they roll 77 m on average in a corner, 84 in a middle, on the same made-up slope; a bed is as wide whichever way it runs |
| Off | nothing on the site reads the folder |

"The ground" in the joints is what one sees: where a bed is cut in, the bed.

## Speed: `node Temp/metre/time.cjs` (about a minute)
On a rented machine, one thread: **58 ms a piece on the wet world (one in 20: 93, the longest 110), 39 in the desert.** Fourteen: 0.8 s. The longest single step 29 ms. A piece keeps about 340 kB. FIELD parents aren't in these times. A laptop wasn't measured.

`npm run verify` passes (lint, tokens, types, build); no page was changed, so none was looked at.

## How it differs from the valley's maker
The river's line comes from the ladder, bends and side arms included; bank, gravel, sand and older beds follow from how sharply it bends. No floor of 6 m or more is laid; a brook's own narrow one is. Stones roll on FIELD's heights, at most 145 m, each from a place that has its own number. Rock's beds are one pile through the whole world. Every step reads only a few samples round it and counts along the whole face: that is why two neighbours on one face agree to the bit without knowing of each other.

## After the feedback of 04:14Z
1. The stripes across the slope came from the ladder as it was then; on its newest, small water joins and runs down, and the moist green with it (`bank.png`, another reach than before, for the ladder's rivers moved).
2. Gravel lies inside the bends, broad here, none there, by the bend and a slow noise.
3. The ground between the tufts: strands of old grass and earth going over evenly from dry to moist, in this bench's drawing (`Temp/metre/draw.cjs`). Valley-3's own meadow is in the card's page, not in `draw.cjs`; it isn't taken over.
4. Room for two million faces on the weak chip: not used yet, for nothing of METRE is on the card.

## If it goes on
Pieces on the card's page; dunes, ice, and what the ladder would need for airless and lava worlds; cliffs that go through more than one FIELD sample.
