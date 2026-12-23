# NEW WORLDS: DROWNED, SALT and SHATTERED on the new ground

**Nothing is on `main`. Luke decides from the film and the three sheets.**

## For Luke (in this folder)
- `new-worlds.mp4`: 45 seconds, one of each from orbit down to the ground, 15 seconds each.
- `drowned.png`, `salt.png`, `shattered.png`: large, each world beside the ordinary world it would have been, from orbit, coming down, low, and near the ground.

## What a person sees
- **DROWNED:** open sea with lone rocks and thin green rings, each in a pale lagoon. The pale ring shows from orbit and from low down.
- **SALT:** wide pale pans, brown sand, dark bare rock. The old shores are now steps: each has a dark face and one lit edge along its top, by day, at dusk and by night.
  Before, on this ground, the pan and the sand came out the same grey. The salt and the lit edges are held at 0.8 of white's light, where Luke's snow is.
- **SHATTERED:** great dark slabs, paler where the rock is bare, with one thin unbroken orange seam between those that part. At most a quarter of the land in view glows on the way down.

## How a visitor meets them
| | DROWNED | SALT | SHATTERED | any of the three |
|---|---|---|---|---|
| worlds among the 320 systems | 10 | 10 | 21 | 41, in 38 systems |

Pressing NEXT (it goes to the nearest sun not seen yet), counted from every sun as a start. How long someone stays at a sun is a guess, so here are three:

| ten minutes at | suns seen | passes one of the three | DROWNED | SALT | SHATTERED |
|---|---|---|---|---|---|
| two minutes a sun | 5 | 53% | 20% | 16% | 31% |
| one minute a sun | 10 | 80% | 36% | 37% | 53% |
| half a minute a sun | 20 | 99% | 66% | 69% | 87% |

That is being at the right sun. The visitor still has to look at the right planet there; its card names it. No button was added.

## It moves
METER_TABLE

**One jump found and mended, on these three only.** On the new ground the close look should come in gently from 0.045 radii up, but what it reads is only filled in from 0.03, so all of it
arrives in one picture there. On SHATTERED 14% of the picture changed at once; now 3%. **Every older kind still has it** (about 15% on the temperate and the desert world measured): they had to stay as
they are to the bit. The mend is one line in `globe.ts` (`closeIn = 1e-6`); dropping its list of kinds gives it to all. That is for whoever holds the ground.

## The join
- Which kind wins is one rule in one place, `kindOf` in `terrain/planet.ts`: what the body is made of, then whether it has air, then EYE, then its years. The years only change a kind
  already dealt (young temperate or desert: SHATTERED; old ocean: DROWNED; old desert: SALT), so no world can be two of the three.
- The EDIT card asks that same rule. On all 690 planets with ground the card and the ground agree.
- Every older kind is as `claude/ground-and-clouds` draws it: the facts of 1,628 bodies, and the ground, tiles and pictures of 22 worlds of every kind, the same to the bit.
- An EYE world set turning and then opened again on the card was asked as if it had never been one. Mended in the same line.

## Lines in shared files
`globe.ts` has six small ones, for `claude/second-suns-3` to know of: fog, cliffs, how tall SHATTERED stands, how far its horizon looks, the mend above, and no clumps on SHATTERED's rock.
The colours of all three are together in one function in `read.ts` (`oldAndYoung`).

## Proof
PROOF

## Not proved
- **Speed**, on Luke's laptop. Views to time: `s199p0` (DROWNED), `s203p0` (SALT) and `s12p0` (SHATTERED), each from orbit and at 1.12, 1.02 and 1.006 radii, beside a young ocean, a desert
  and a temperate world at the same heights. SHATTERED is the likeliest to be dear: its horizon is looked for five times as far.
- **A real browser.** The film and sheets are drawn by the site's own ground code outside a browser. Nobody has flown to one on the site itself with this ground.
- The look was judged on one or two worlds of each kind, not on all 41. The checks do cover all 41.
- On the cloudiest worlds the clouds still cover much of what is new.
- `claude/second-suns-3` is not merged; it touches `globe.ts` too.
