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
How much of the ground is another colour in the next picture, in per cent, by the new ground's own meter (`node Temp/new-worlds/meter.cjs`):

| | slow drag, 1.012 | 1.05 | 1.5 | 2.2 | coming down | standing still |
|---|---|---|---|---|---|---|
| **DROWNED** | 1.35 | 0.66 | 21.2 | 3.66 | 12.4 | 0.75 |
| **SALT** | 0.10 | 0.99 | 6.9 | 0.98 | 9.2 | 0.25 |
| **SHATTERED** | 0.67 | 1.33 | 8.2 | 4.47 | 7.7 | 0.10 |
| ocean | 0.69 | 1.38 | 11.0 | 3.01 | 10.2 | 0.12 |
| desert | 1.03 | 2.78 | 10.9 | 3.86 | 14.4 | 1.08 |
| temperate | 1.38 | 0.97 | 23.3 | 2.73 | 19.1 | 0.95 |
| ice | 1.14 | 1.87 | 15.7 | 4.71 | 12.1 | 0.16 |
| volcanic | 0.61 | 2.68 | 6.6 | 2.20 | 6.3 | 0.49 |

All three lie within what the older kinds do. DROWNED moves more than a plain ocean on most paths.
On the 15 second way down, clouds off, the single worst picture changes 3.8% of DROWNED's ground, 5.9% of SALT's and 11.2% of SHATTERED's (at the very end; its tenth worst is 7.3%).
I looked at stills from the film, eight a second over part of SALT's and SHATTERED's way down and one a second over the rest: no jump seen.

**One jump found and mended, on these three only.** On the new ground the close look should come in gently from 0.045 radii up, but what it reads is only filled in from 0.03, so all of it
arrives in one picture there. On SHATTERED 14% of the picture changed at once; now 3%. **The older kinds still have it** (15% in one picture on the temperate and the desert world measured, where 5 to 9% is usual there): they had
to stay as they are to the bit. The mend is one line in `globe.ts` (`closeIn = 1e-6`); dropping its list of kinds gives it to all. That is for whoever holds the ground.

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
- `npm run verify` (lint, tokens, typecheck, build): passed. After it only checks and this file changed.
- STARFIELDPLUS and the rest of the sky against `claude/ground-and-clouds`: 1,580 pictures in 27 scenes, cell for cell the same.
- `checks:changed`: 151 of 157 passed. Of the six red, run again alone:
  - `check-cyclical-prefetch`, `check-starfieldplus` and `check-starfieldplus-grand` pass: it was load.
  - `check-cyclical-edit` was this lane's: it kept its own list of the card's words. The three new ones added, it passes.
  - `check-floating-player` and `check-starfieldplus-descent` (a pinned print) stay red. They fail with the same words on `claude/ground-and-clouds` without this work.
- The tool also says a run of the whole suite (702 checks) is due. It was not run: the brief asks for the changed ones.
- Every `check-terrain-*` passes. The planted faults of the four that touch these worlds (new worlds, SHATTERED, DROWNED and SALT, EYE) were all seen red.
- `check-terrain-new-worlds.cjs` is new: the card against the ground, one kind a world, SALT's lit edges, DROWNED's pale shallows, SHATTERED's seams, no jump, and the meter.
- Two older claims now ask for something else, because the look changed: SHATTERED's colour from afar is compared with its rock as it is drawn, leaving out worlds whose rock is plain grey; and SALT may have a
  fourth kind of ground, the lit edge.
- A review by a helper that had not seen the reasoning found two must-fixes: the jump above had partly moved to 0.045, and SALT was drawn brighter than its check said. Both mended; it looked
  again and found none left.

## Not proved
- **Speed**, on Luke's laptop. Views to time: `s199p0` (DROWNED), `s203p0` (SALT) and `s12p0` (SHATTERED), each from orbit and at 1.12, 1.02 and 1.006 radii, beside a young ocean, a desert
  and a temperate world at the same heights. SHATTERED is the likeliest to be dear: its horizon is looked for five times as far.
- **A real browser.** The film and sheets are drawn by the site's own ground code outside a browser. Nobody has flown to one on the site itself with this ground.
- The look was judged on one or two worlds of each kind, not on all 41. The checks do cover all 41.
- On the cloudiest worlds the clouds still cover much of what is new.
- `claude/second-suns-3` is not merged; it touches `globe.ts` too.
