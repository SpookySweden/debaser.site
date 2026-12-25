# SHADOWS FOR THE GROUND: report

One sun throws one shadow now, from the blade to the mountain, and the shade has the sky's light in it. Up the river, with the sun at 12 degrees, 39 cells in 100 were clearly off the truth; now 1 or 2 are.

## What isn't right
1. **Not timed on a real card.** Everything here was drawn by a processor imitating one, so I can't say whether the 2 and 4 ms hold. By software a standing picture takes about a quarter to a third longer than before (reading, at every cell), and the dearest picture for the shadows half to two thirds as long as the old redraw. A picture in which somebody fells everything within 14 m draws 343,000 faces for the shadows, where others have 120,000 at the most. **`Temp/ground-shadows/measure.html` is there to be run:** a double click, about a minute and a half, old and new in turns, with the ruler. If the reading is too dear, the first thing to give up is `nearSun`'s five looks (three will do).
2. **The meadow's shadows are thinner than in truth.** Into the near square go two fifths of a tuft's blades, each as one straight face. I take this to be most of what is still off by the bank at 32 and 60 degrees; I haven't counted it apart.
3. **Beyond 1.4 km the land's shade has a grain of 96 m.** Beside a ray walked step by step 3 to 4 places in 100 fall otherwise at suns of 4 and 8 degrees, nearly all of them lit where the ray says shade. My bound is 4 in 100; it was 3 until I made the claim look out to 9 km.
4. **Woods throw their shadow to 420 m from the eye** (630 from high up). Farther off a tree has none: raising woods in the land's heights (feedback of 09:30Z, point 4) isn't done.
5. **One sun only.** `Look` holds one; a second would need squares and nets of its own. How wide the sun is, is a number (`Shade.disc`), but nobody sets it from the star yet.
6. **No clouds' shadows yet.** They would go into `sunOn` as one more factor.
7. **What no sky reaches gets one light,** the meadow's own green, by a grey cliff too.
8. **The water** has the shadows on its bed and less on its shine, but still mirrors the sky alone: no bank and no trees in it.
9. **The sheet of leaves takes the page's thread some 170 ms, once,** while one is still over 9 km up. A helper could make it with the things.
10. Some 95 MB on the card, reckoned: 50 for the two squares, 37 for the nets, 8 for the sheet; the old square's 4 are gone.
11. **Red in the call-up's check, and left so:** BESIDE, SHADOWS and DIG hold whole pictures against the old light, which is gone on purpose; they need a new measure or an end. PEBBLES: one view of five stands at 5,054 cells, over that lane's bound of 4,900, for pebbles show more in this light.
12. Tried on one world and one landing. Nobody digs the ground in this drawer yet: `change` reads the finest heights anew at once, but only felling is proved.

## What there is to see
`stills/up-the-river.png`: the owner's view, before, now, the truth. `stills/before-now-*.png`: each view at four suns, before, now and the truth. `stills/low-sun.png`: a sun of 14 degrees along the valley.

**Cells clearly off the truth, in 100, before and now** (over 40 steps of 255, the three colours together; `how-far.py`):

| | sun at 60 | 32 | 12 | 4 | 14, along the valley |
|---|---|---|---|---|---|
| up the river | 35 -> 13 | 28 -> 13 | 39 -> 2 | 27 -> 0 | 22 -> 12 |
| the bank | 36 -> 16 | 30 -> 16 | 38 -> 3 | 17 -> 0 |  |
| from 17 m | 19 -> 12 | 17 -> 10 | 38 -> 6 | 20 -> 0 | 19 -> 6 |
| from 120 m | 7 -> 6 | 13 -> 7 | 15 -> 5 | 4 -> 0 |  |

The truth is this lane's own reckoning, with its own law for leaves and blades, which the ground now shares: part of the gain is that the two agree on that law.

## What was proved: `node Temp/check-ground-shadows.cjs`, `--plants`
All hold (five minutes on four cores), and each of twelve planted faults was seen.

| Claim | Found | Its fault, planted |
|---|---|---|
| TREES: at 60 and 250 m, suns of 60, 32, 12 and 6 degrees, six trees each | the shadow lies where the sun's way puts it (2 to 72 m off); felled, none in the next picture | only the near square; nobody told; the square turned about |
| HILLS: 1,500 places out to 9 km, five suns, beside a ray walked step by step | 0.4 to 3.7 in 100 otherwise | a ray too steep; a net that ends where it ends |
| BEYOND: 6,000 places in the free air, out to 6 km | dark nowhere | a square whose rim counts for ever: 1,434 |
| SEAM: the near square moved 5 m any way | up the river at the most 464 cells of 193,800, by the bank 1,008; bounds of my own, 700 and 1,500 | nothing beyond the near square: 1,249 up the river |
| RUNS: a day in a minute | at the most 1,561 cells change in a picture where the running itself changes 2,001; half a degree behind | a new square shown at once: 3,000 |
| FELLED: the very next picture | 30,860 cells change, none otherwise than told from the start | nobody told: 12,143 |
| ARRIVE: down from 1,500 m | at the most 120,000 faces and 6 passes a picture | all in every picture: 905,378 |
| DAY: black cells, four views, three suns | up to 266 of 193,800, up the river at 4 degrees | no light in the shade: 27,948 |
| SAME: two who stand 24 m apart, 4,000 places | 52 otherwise, where one has the near square and the other the middle one | the middle by how far one stands: 99 |

SEAM's bounds were 1,900 at first and let its fault through; so I drew them closer. RUNS measures cells that change, not how far an edge moves: "no shadow jumps more than a cell" is held by that only in this way.

**The neighbours' checks:** the ground's DOOR, LOST, STILL and BUDGET hold; its other claims weren't run. The call-up's TILES, HOLDS, TURN, FALL, LOW, DRAWN and ARRIVE hold; the rest see above, 11. That check still wants `Temp/swift-ground/down-land.cjs` from `claude/think-swift-ground`. Not every one of these was run again after the last small changes: DOOR, LOST, LOW and DRAWN were. `npm run verify` passes.

## How it is made
- `shade.ts`: the near square (18 m round one, 2 cm a sample, everything by its true shape and the drawn land with it) and the middle one (420 m, trees by one leaf in twenty, each as much larger; it never asks where the eye is). Three layers each: the last, the new, and the one being made, 120,000 faces a picture at the most. The new one fades in over the time the next takes. Felling wipes and redraws only the piece it touched.
- `far.ts`: how high the shade stands over each place, by doubling, in four nets of 0.4, 1.5, 12 and 96 m a sample, each going on in the coarser one. The same sums came in the feedback of 09:30Z; I had them by then, and took from it the eight ways for how much sky the land leaves.
- `roof.ts`: a sheet of how much leaf hangs over each place and how thick the grass stands. The sky's share is one look into it.
- `shade-words.ts`: `sunOn` and `domeOn`, asked by land, stones, blades, wood, leaves and water alike. In a hill's shade nothing further is asked.
- The corners hand on one number more, for the land, in the spare room of one that was there (the feedback of 10:23Z to the ground lane: another by itself is dear on the small chip).
- **Leaves and blades** are thin: the sun on the side one sees, or through it, yellower.
- The skins' own shade stays for what is finer than the nets, and counts for less the longer ago it was made.
- Changed elsewhere: `near.ts` (its old square is gone; `use`, `go`, `prepare`), `near-words.ts` and `words.ts` (light), `round.ts` (`cast`, `risen`, `shadeFor`), `call-up.ts` (`send` may leave out the numbers), `Temp/check-round-ground.cjs` (DOOR lets the shade come to rest first; its bound is as it was).

## The hour of looking: `stills/before-now-river.png`, `-bank`, `-over` (17 m), `-high` (120 m)
First the ground as it was, last the dear truth, with the sun at 60, 32, 12 and 4 degrees. The truth: the same land, things and eye; the sun a disc of 12 looks, the sky a dome of 64 ways, for each of them all that stands drawn anew by its true width and the land's own heights walked to the horizon; four places looked at in each cell. About three minutes a view here, all four suns.

**What it says, most seen first:**
1. **A low sun is the worst.** At 12 and 4 degrees the hill to the north-west puts the whole bank into its shade. The ground knows it; stones, leaves and grass don't: they glow as if the sun stood on them, down to the last stone in the river.
2. **From 120 m no tree has a shadow,** and at 32 degrees the near square's own rim lies as a dark block over the river (lower left).
3. **Crowns** are one tone; in truth a light skin, a dark inside, and yellow where the sun comes through.
4. **The cut bank at 32 degrees** shades its own foot and the stones there; today the stones stay lit in it.
5. **The meadow** has its depth from the shadows of blade on blade and on the ground between them, more than from the sky's light at its foot, where it stands as thinly as here.

**What the truth isn't:** what no sky reaches gets one light, the lit ground's and leaves' mean, not each neighbour's own; a leaf lets an eighth of the sun through, however many lie one behind the other; the water mirrors the sky alone, as before.

To make it: `node Temp/round-ground/fall.cjs`, `things.cjs` (once), then `node Temp/ground-shadows/look.cjs --what was,truth` and `sh Temp/ground-shadows/sheets.sh before-now was now truth`.
