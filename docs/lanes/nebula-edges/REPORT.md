# NEBULA EDGES: clouds no longer cut off with scissors

Branch `claude/nebula-edges`, on the newest `claude/nebulae-3-landing` (41890ac7). Not on `main`.

## To look at (before on the left, after on the right)
- `1-square-slab-before-and-after.png`: a slab with a flat floor and a square corner, the same fault as in `5-in-the-browser.png`. **It is not that very cloud** (see "Not done").
- `5-the-one-that-got-worse-three-sides-before-above-after.png`: the cloud the measure calls the straightest now (3.3, it was 2.1). I see no cut in it: the measure found a chance line in its soft glow.
- `2-worst-a`, `3-worst-b`, `4-worst-c`: the three worst of the 240. The thin plank and the long blade are gone. In `2-worst-a` the dark bar is broken up at the left, but **its right half is still rather level**: the one of the four that is only half better. None has become a ball.

## Why they were cut: two reasons
1. **The great eddies smeared the small ones.** A cloud's gas is pushed about by a few great eddies and crinkled by smaller ones, and the crinkles were carried along with the push. Where a great eddy squeezes gas into a sheet, they were drawn out until nothing was left of them: a smooth, straight edge. This is the greater part.
2. **The wall.** The gas began to thin out only near the edge of its block. Its lumps are many times thicker than the gas between them, so they stood there still and were sliced off. (It showed only once the first was mended: a slab and a loose piece beside it ended on one line.)

Each suspect tried alone on 90 star-birth clouds. A cut here: an edge straight for more than one and a half times (or twice) its own lump's width.

| | over 1.5 | over 2 |
|---|---|---|
| as they were | 38 | 17 |
| the great eddies' push switched off | **16** | **4** |
| the gas thinned out before the wall as it is now, and nothing else | 27 | 13 |
| the fan of light twice as fine | 34 | 17 |
| the little cubes' limit lifted | 38 | 17 |

So the fan and the little cubes are not it. The frame of a look was not tried: by its own sums it takes in the whole ball the gas is in.

## The two mends
- Small eddies turn over many times while a great one turns once, so they crinkle the gas where it **is**, not where it came from (`carried` in `volume.ts`, used in `makers.ts`).
- The gas thins out from 0.55 of the way to the wall and is gone at 0.95 (it was 0.72 and 0.98).

No blur, no mask. With both mends it is 15 of 90. With no great eddies at all and the new wall it would be 10, so **a few cuts are still left**; the rest is ragged gas that runs straight by chance.

## How common, before and after
240 clouds of sixteen galaxies, three sides each. Over 1.5 / over 2:

| | clouds | before | after |
|---|---|---|---|
| star-birth | 90 | 38 / 17 | **15 / 5** |
| dark | 60 | 1 / 1 | 1 / 0 |
| reflection (switched off on the site) | 30 | 1 / 0 | 1 / 0 |
| dead suns' shells, not touched | 30 | 0 / 0 | 0 / 0 |
| blasts, not touched | 30 | 0 / 0 | 0 / 0 |

At the brief's own line, "straight for longer than its lump is wide", it is 92 of 240 before and 64 after; with no great eddies at all it is 69, so that line mostly counts ragged gas.

`node Temp/NEBULAE/straight.cjs` says all this again in under a minute; `deal.cjs` wrote the 240 clouds down. An edge that points at a sun is left out: a shadow is straight in truth.

## What it costs the other clouds: more than the brief hoped
**All star-birth, dark and reflection clouds change, also those that had no cut.** I found no way to touch only the cut ones that costs no extra time.
- Seen from outside (26 clouds, two sides): 78% of the dust's outline stays where it was; there is 12% less dust in sight and 8% less light.
- In the gas itself about half of the thick gas (55%) is where it was, for the clean clouds as for the others. The great shapes stay; the lumps in them are others.
- Of 52 star-birth clouds that had no cut, 5 now have one by the measure (the worst went from 1.3 to 2.6); of the 38 that had one, 28 no longer do.
- A gentler mend (carrying the second layer of crinkles too) left 91% of the outline in place but 30 cuts, so it was not taken.

Time on this machine, before and after: a cloud's gas 97 and 96 ms, a whole cloud about 515 and 520, a picture 160 and 162. The same, within what it swings from run to run.

## The claim
In `check-omega-nebulae`: of the 90 star-birth clouds at most 20 over 1.5. It says 15; the clouds as they were give 38. A plant for each reason turns it red: `smeared` 27, `wall` 25.

## Not done
- **The cloud of `5-in-the-browser.png` was not found.** The drive did not write down its cycle or its star. I drove cycles 429 to 432 again, and compared the lump's outline by computer with the star-birth clouds of cycles 424 to 433 from the suns near them: nothing like it (72% alike at best). So the reasons are shown on clouds with the same fault, not on that one.
- Not mine, but seen by the reviewer: dead suns' shells are measured here with the waist and axis `nebula-deal.ts` gives them, and `nebula-hookup.ts` hands neither on. They are switched off on the site today; whoever switches them on will want that.
- The numbers on outlines, dust, light and time, the fan and the little cubes, and the hunt for the cloud came from scratch scripts that are not kept.
- No browser was driven after the mends, and nothing was timed on Luke's laptop.

## The proof
On this Linux machine, Node 24, on fb2a5d3a (after it only this report, a picture and the words of the claim changed; that check was run again, green):
- `npm run verify`: passed.
- The checks this change can reach, but those kept at home: **121 of 122**. The red one, `check-omega-seeing` (14, the pulling hand's rings in WEIGHT, and its plant), is red in the same two places on `claude/nebulae-3-landing` without this change.
- Not run, as the landing's report has it: `check-cyclical-dive`, `check-starfieldplus-grand`, `check-build-trace`, `check-floating-player`, `check-cyclical-true-colour`, `check-starfieldplus-omega`.
- The two new plants: red. The older plants were not run again.
- A fresh review, twice: three must-fix points, then two on this report's words; all acted on, none left in the code. The second reason (the wall) came out of the first look.
