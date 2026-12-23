# THE DRIED AND CRACKED SEA

**Nothing is on `main`, and both switches are off.** Luke decides from the film and the two sheets.

## For Luke (in this folder)
- `dried-sea.mp4`: 40 seconds, BEFORE beside NEW, the same way over the same world: from orbit, down over the rings to the pink rim, low along the pool, out over the great plates.
- `1-coming-down.png`, `2-low.png`: large stills, BEFORE beside NEW, of two other views.

## What a person sees
- **From orbit** a pan is a map: tan mud, a white ring, a pink one, a red one, a dark green eye. Of 60 pans, 12 have no pool left, only salt.
- **Coming down** the mud breaks into plates. Far cracks come in first as darker mud, then dark. Plates by the salt are three times as wide as those by the shore.
- **Low down** cracks are grooves with a shaded side, and the salt is crossed by low pale ridges.
- Where nothing could live the rims are pale green and white. All ten worlds of today live, so all ten are pink.

## The switches
- `NEW_KINDS` in `terrain/planet.ts`: SALT, DROWNED and SHATTERED, one each, all off. SALT can go on alone.
- `GROWN.dry` in `terrain/grown/dry.ts`: the dried sea, off. It shows only with SALT on.
- The coordinator's note is done: `layAt` is told what lies at a place (`LAID`) and lays mud, cracks, salt and rims. `panAt` tells it for a SALT pan; the next lane tells it for its own seas.

## What I bettered from the bench
| Fault | Now |
|---|---|
| pools too large | 7.7% of a pan at most, most of them one to a pan |
| specks of salt and mud | 10 samples in a million; edges are ragged in a way that cannot fold into islands |
| ridges too broad, breaking off | come in later and thinner, on the salt only |
| tiny lone pools in the red | each sea has one hollow deeper than the rest |

Three choices of my own: one more kind of ground than the brief's three (CRUST, the pale ridge); ridges end at the pink rim; and the soft grain is left off these worlds' level ground, because it laid pale spots on it.

## Proof
PROOF_HERE

## Speed
`node Temp/dried-sea/laptop.cjs` on a quiet machine (about a minute), for Luke's laptop. On my own computer, which is only a pointer, in milliseconds a picture at 600 x 323 (in brackets the slowest of twenty):

| | orbit | 1.05 | drag low over mud | fall of 3 s | a tile's bake: orbit, 1.05, low |
|---|---|---|---|---|---|
| dried sea | 3.9 (6.1) | 4.7 (7.1) | 9.8 (11.7) | 8.8 (32.8) | 0.29, 0.38, 0.45 |
| bare SALT | 3.6 (4.4) | 4.0 (5.9) | 13.4 (18.6) | 10.2 (37.2) | 0.68, 0.71, 1.29 |
| desert | 4.2 (7.1) | 4.7 (7.9) | 9.9 (14.4) | 11.4 (43.6) | 0.83, 0.97, 1.04 |

A tile is cheaper than bare SALT's, not dearer: in a pan the hills underneath are no longer worked out, since nothing of them shows. Making such a world asks 9,000 places once, in small steps.

## What looks wrong still
- **Far off, a crack running straight across the view has a gap of a few cells here and there.** It is thinner there than a row of the picture is deep.
- **A crack changes from brown to dark at one place**, where the ground begins to be read finer.
- **Low over the rims a view can be nearly all red or pink.** True to the law, but plain: there is nothing else there.
- **At a very low sun the pool's edge is lighter than the ground round it**, as every sea is on this ground.
- **The fall misses the brief's line by a hair:** the worst picture changes 9.9% of the ground, where bare SALT's worst changes 9.7%. The check allows a tenth more.
- READ (the readable ground) is off for visitors today. With it off the dried sea works too, with rougher edges; I judged the look with it on, as the brief says.

## Not done, not proved
- **Step 8, the EYE worlds' white pans:** not begun. It changes a look Luke has already judged and wants its own film; `layAt` is ready for it.
- **Luke's laptop:** no time from there.
- The look was judged on four of the ten worlds from the ground and eight from above. The checks cover all ten, but for some that ask four or five.
