# NEBULA EDGES 2: the clouds are drawn out again, and torn only where they had been drawn smooth

Branch `claude/nebula-edges`, on `claude/nebulae-3-landing` (41890ac7). Not on `main`. What the first session found is in this file at 03038b67.

**Both at once was possible: 14 cuts of 90 (they were 38; 20 or fewer asked), and 92% as drawn out as they were (nine tenths asked).** That is by the measure's plain number. Counted from clouds with no great eddies at all, about four tenths of the drawing out is kept (see the caution below), so judge by the pictures too.

## To look at (left: as it was; middle: 03038b67; right: now)
- `6-swept-arm` (the old `4-worst-c`): the long arm, the sheets one over another and the hook at the top are back; the arm's edges are ragged, and its lower end is torn into short pillars.
- `7-dark-bar` (`2-worst-a`): the folds below are back and the veil above is torn. **The bar's right half is still rather level**, as it was after the first mend.
- `8-plank` (`3-worst-b`): lumps stand along its top and its ends are torn off. **Its underside is still fairly straight**: the least mended of the four.
- `9-flat-floor`: the second straightest of the ninety. The great sheet and the spikes stayed, and the big lump's edge is ragged. The floor at the lower left is still nearly flat.

None has become a ball. **The fourth is not the square slab of the first session:** that picture's cloud was not written down, and I could not find it again among the ninety, from 51 sides at four ages. `9` has the same kind of fault.

## The second measure (`Temp/NEBULAE/drawn.cjs`)
At every place in a cloud's light: do the edges round about run the same way, or every way? 90 star-birth clouds, three sides each:

| | cuts over 1.5 / over 2 | drawn out |
|---|---|---|
| as they were | 38 / 17 | 0.414 |
| after the first mend | 15 / 5 | 0.353 |
| with no great eddies at all | 16 / 4 | 0.359 |
| only the thinning before the wall | 27 / 13 | 0.413 |
| **now** | **14 / 8** | **0.382** |

You were right: the first mend threw away all that the great eddies had drawn out. The measure sees that loss: from as they were to the first mend it falls in 81 of the 90, and in the cloud of `6-swept-arm` from 0.53 to 0.48.
- **A caution.** With no great eddies it is 0.359, not 0. Counted from there, 0.382 keeps about four tenths of what they had drawn, not nine. I expect some of that has to go, for a torn edge runs less one way than a smooth one; I did not measure how much.
- How long against wide a lump is was tried too. It hardly sees the loss (0.98 to 1.00 of what it was), so it was not taken.

## The law now
The great eddies carry all of a cloud's crinkles again. From the same push it is worked out how far they have drawn the gas out at each place (`leastSlope` in `makers.ts`). Where that is more than about threefold, the finer crinkles give way to fresh ones, twice as strong, made where the gas is now; from tenfold on they have done so wholly. Elsewhere nothing is touched: about a third of the gas is torn at all. The thinning before the wall is as it was.

**Chosen on these ninety, so tried on others too:** the same ninety places with other gas give 10 cuts (32 as they were, 18 after the first mend), and again 92% as drawn out.

## What it changes in the other clouds
The share of a cloud's dust, seen from outside, that is where it was (both pictures' dust laid over each other). The first report's 78% was worked out by a script that was not kept, so all three rows here are measured afresh, by a stricter rule; don't set them beside it:

| | all 90 | the 52 with no cut |
|---|---|---|
| after the first mend | 62% | 65% |
| only the thinning before the wall | 80% | 81% |
| **now** | **76%** | **78%** |

So most of what still changes comes from the thinning before the wall, and the tearing adds 3 to 4 points. There is 15% less dust in sight than at first (13% from the wall alone). Of the 52 with no cut, 2 now have one by the measure (it was 5).

| | cuts over 1.5: were, first mend, now | drawn out |
|---|---|---|
| dark, 60 | 1, 1, 2 | 0.434, 0.405, 0.412 |
| reflection, 30 (switched off on the site) | 1, 1, 0 | 0.482, 0.430, 0.448 |

Dead suns' shells and blasts are not touched.

**Time**, at 48 samples a side, each in a program of its own, the best of three rounds:

| ms | as it was | first mend | now |
|---|---|---|---|
| a cloud's gas alone | 46 | 45 | 54 |
| a whole cloud with its suns | 83 | 81 | **74** |

The tearing costs a fifth more on the gas. The walk out from each sun wrote little lists for every sample; with plain numbers in their place it gives the same cloud to the last bit (60 clouds compared) and pays for it and more. (Beside it, a heap of gas too far off to add a millionth is no longer asked: that can move a stored number by a step, and no figure here moved.) **A dark cloud with no sun in it has no such walk, so making one is about a fifth slower.** What a picture costs was not timed: nothing in the looking was changed.

## The claims (`check-omega-nebulae`)
- At most 20 cuts of 90: it says 14. Plants: `smeared` (nothing torn) 27, `wall` 25. Both red.
- New: drawn out at least 0.373. Plant: `lumps` (torn everywhere) 0.290, red.
- **One older claim was changed, please look:** "pillars point away from their sun" went red (1.49 and 1.40 at two of its suns, 1.5 asked). It asked three clouds a sun. Over 32 the pillars are as strong as after the first mend (over all three suns the gas goes on away from the sun 2.17 times as often as sideways; 2.15 after the first mend, 2.32 as they were), and even the clouds as they were fail it for 2 groups of three in 30. It now asks 24 clouds a sun, the old three among them, and the line went **up**, to 1.7. Its plant, `shadow`, is still red.

## Not done
- `5-in-the-browser.png`'s own cloud is still not found, and no browser was driven.
- Not timed on Luke's laptop.

## The proof
On this Linux machine, Node 24, on 0f3631cc (after it only this report changed, and `Temp/NEBULAE/drawn.cjs` was added: git ignores `Temp/`, so it had been left out):
- `npm run verify`: passed. (A fresh clone wants `npx next typegen` first, or the type check misses Next's own page types.)
- The checks this change can reach, but the six the first session also left out: **120 of 122**. The two red:
  - `check-omega-seeing`: the pulling hand's rings in WEIGHT, and its plant. Red in the same two places on 41890ac7, without this lane's work.
  - `check-starfieldplus`: its speed limits. Run alone it missed a black hole filling the view (8.16 and 8.58 ms, 8 allowed), then DUST LIGHT. On 41890ac7 it is red too, on AFTERGLOW, then on the same DUST LIGHT. So this machine is too slow or too uneven for it: **it wants one run alone at home.**
- Not run: `check-cyclical-dive`, `check-starfieldplus-grand`, `check-build-trace`, `check-floating-player`, `check-cyclical-true-colour`, `check-starfieldplus-omega`.
- `check-omega-nebulae` once more in a clean copy of the branch, with nothing but what is committed: green.
- All 15 plants of `check-omega-nebulae`: red, as they should be. Those of `check-omega-nebula-live` were not run again; the check itself is green.
- A fresh review, twice. The first look: two must-fix points (the time, and saying the four tenths plainly), both acted on. The second: none left in the code; its points on this report's words are in.
