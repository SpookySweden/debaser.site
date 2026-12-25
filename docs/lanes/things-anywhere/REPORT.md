# THINGS ANYWHERE: report
Steps: **1 the landing made by the helpers: done.** 2 ten places, 3 walking and falling, 4 water, 5 three worlds: to come.

## What isn't right yet
1. The page's thread is not measured yet; single pictures of the first seconds took up to 14 ms. (Step 3.)
2. Water is still the bench tool's one stretch round the landing. (Step 4.)
3. The sheet of what stands over a place (the sky's light under trees) lies round the landing, 320 m to each side, and doesn't walk along yet. (Step 3.)
4. The dice are thrown anew on each face of the cube, so noise has a seam along a cube's edge. Nothing stands twice or is missing there.
5. Worlds of ice, lava and without air get nothing: METRE lays no layers there.

## Step 1: the one landing, square by square
`stills/landing-1.7.png`, `landing-17.png`: left from the packed lists, right made by two helper threads.
**Kept:** the laws, to the last bit. On the same ground with the same dice `things-made.ts` and the bench tool's lists give the same 40,905 things, none unlike. **Changed on purpose:** the dice are fixed to the ball, not to the landing, or nobody could come back to the same stone. So single stones and tufts lie elsewhere.

| Cells of 193,800 that differ by more than 24 of 255 | 1.7 m | 17 m |
|---|---|---|
| packed and made | 36 in 100 | 8 |
| the same helper with another throw of the dice (chance alone) | 25 | 2.5 |
| without trees: packed and made / another throw | 28 / 27 | |
| mean colour, packed / made | 101 119 84 / 99 118 84 | 100 125 80 / 100 126 80 |
| roughness from cell to cell | 15.8 / 16.0 | 11.4 / 11.3 |

**Why the rest differs: the trees' crowns.** They are the same trees: 54 of 54 within 60 m, each grown alike. But the bench tool moved every leaf by how far the drawn ground lies off the valley's under that leaf (5 to 12 cm for one in ten), which bends a crown by a cell or two; here a tree stands as one piece.

444 squares, 1.13 million things (packed: 1.43; the bound 1.9).

## How it is made
- `round/things-made.ts`: the valley's sums, asked of the ground as it is drawn (METRE's layers and the river's bed); one square's things as finished rows, tiles and roof.
- `round/land-helper.ts`: the land's two helpers take these squares too, a slice between two pieces of land. No second set of threads.
- `round/things-held.ts`: the page's side. What is wanted, in which order, where it lies in the pool, what goes.
- Six classes, each in squares of its own size and as far as it is told: trees from far and great stones 640 m, whole trees 128, stones and tufts by size 215, 118, 62 and 32 m.

## Lines touched in files of other lanes
- `near.ts`: `Part.come`; the import of `Held`; the field `held`; first line of `prepare`; `shaded` (takes the roof of `held`).
- `call-up.ts`: in `list` the line `need *= 0.9995` (over `come`); in `begin` an empty pool isn't sent; new `rowsLaid`.
- `shade.ts`: `roof` is no longer readonly.
- `bed.ts`: `among` is exported.
- `squares.ts`: `Square.stands` and its import.
- `land-helper.ts`: the imports; `LandAsked.things`, `LandMade.things`; in `LandHand` all from `things` to `goOn` (what was `goOn` is `piece`); in `LandHelpers` `onThings`, `got`, `saidThings`, `wishThings`, two lines in `hear`.
- Bench: `Temp/round-ground/world.cjs` and `stage.cjs` hand on METRE's trees and great stones with a square of level 8 (after all that was in its file before); `build.cjs` three files more, `stage.cjs` the script at `/code.js`.
- `round.ts`: nothing yet.

**Joined on the way:** `origin/main`, and `claude/choose-land` at `6871cd558` (its helpers, without the record's fifth step), for the helpers are not in the line yet. By hand: `globe.ts` (both imports), `read.ts` (`kindsSteps` counts with `sampleBare`, as the line does), two checks.

## Proved: `node Temp/check-things-anywhere.cjs`, `--plants` (20 seconds each)
| Claim | Found | Its fault, planted |
|---|---|---|
| PORT: the sums are the valley's | 40,905 things, 0 unlike | gravel by another size; a branch lets go later |
| SAME: among others, all alone, in the other order: byte for byte; no neighbour asked | 29 squares, 139,658 things, 0 unlike | a tree shaded only by those grown before; two trees with one number; a neighbour read |
| BORDER: a great square and its sixteen | 28,740 things, 0 twice, 0 lost | the far side counted in; a strip nobody's |
| STANDS: each foot on the ground as drawn | 63,339 feet, 99 in 100 within 6 cm, 77 in the air, 0 in deep water, 0 on a wall | the river unheard of |

SAME found a real one: two different trees can have the same short number, and a helper that remembered grown trees by it gave one the other's crown, by the order they were asked in.

## To run it
Once, some five minutes on four cores: `node -e "const W=require('./Temp/round-ground/world.cjs');require('./Temp/land-record/ball.cjs').ready(W).then(()=>process.exit())"`, `node Temp/round-ground/fall.cjs`, `node Temp/round-ground/things.cjs`. The pictures also want `Temp/round-ground/out/fall-squares.json`, the names of all squares made. Then `node Temp/things-anywhere/landing.cjs`.
