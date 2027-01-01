# THE DRIED AND CRACKED SEA

**Nothing is on `main`, and both switches are off.** Luke decides from the film and the two sheets.

## For Luke (in this folder)
- `dried-sea.mp4`: 40 seconds, BEFORE beside NEW, the same way over the same world: from orbit down over the old shores, low over the cracked floor from its small plates to its great ones, over the salt to the last pool.
- `1-coming-down.png`, `2-low.png`: large stills, BEFORE beside NEW, of two other views.

## What a person sees
- **From orbit** a pan is a map: tan mud, a wide white ring, a narrow pink one, a red line, a dark eye with a pale edge. Of 60 pans, 12 have no pool left, only salt.
- **From about 1.05 radii** the floor is a net of cracks, some seventeen to a picture's width. New ones come in as darker mud, then turn dark. Plates by the salt are nearly three times as wide as those by the shore.
- **Low down** the great cracks are grooves with a lit and a shaded side, and inside each plate lies a finer net of hair cracks. The salt and the pink are crossed by low pale ridges.
- Where nothing could live the rims are pale green and white. All ten worlds of today live, so all ten are pink.

## The switches
- `NEW_KINDS` in `terrain/planet.ts`: SALT, DROWNED and SHATTERED, one each, all off. SALT can go on alone.
- `GROWN.dry` in `terrain/grown/dry.ts`: the dried sea, off. It shows only with SALT on.
- The coordinator's note is done: `layAt` is told what lies at a place (`LAID`) and lays mud, cracks, salt and rims. `panAt` tells it for a SALT pan; the next lane tells it for its own seas.

## The coordinator's notes of 12:21Z, each done
| Asked | Now |
|---|---|
| cracks from 1.05 down, two or three sizes, depth in the gaps | plates a third smaller, seen sooner; great cracks, lesser ones, and hair cracks inside a plate |
| the red a third of what it was | the red is under a third of its old width, the pink about half, the two together two fifths; the ridges stand on salt and pink |
| the film's way; a lit edge to the pool | as asked; the water's edge is a thin pale band |
| the dark half on the ball | it was neither cloud nor night: level ground turns to its shaded tone along one line as the sun gets low, and a flat pan shows that line dead straight. Bare SALT has it too. The dried floor's shaded tone is now close to its lit one, so it reads as evening |

## What I bettered from the bench
| Fault | Now |
|---|---|
| pools too large | 7.7% of a pan at most, 1.4 pools to a pan that has any |
| specks of salt and mud | 17 samples in a million; edges are ragged in a way that hardly folds into islands |
| ridges too broad, breaking off | a line is never thinner than two samples |
| tiny lone pools in the red | each sea has one hollow deeper than the rest |

Two choices of my own: one more kind of ground than the brief's three (CRUST, the pale ridge); and the soft grain is left off these worlds' level ground, because it laid pale spots on it.

## Proof
Everything ran on my own machine, on this branch with `main` at `e06adb5f` merged in (since then `main` has only gained lines in `cyclical/readout.ts` among the backdrops).
- **Off, it is `main`:** `same-sky.cjs origin/main .`: 1,604 pictures in 27 scenes, cell for cell the same, STARFIELDPLUS among them. The ten SALT worlds without the dried sea are as `claude/new-worlds` made them, to the bit.
- **`Temp/check-terrain-dried-sea.cjs`:** 14 claims, 17 planted faults, each seen red; about a minute. No crack hangs in the open (0 of 2.6 million samples); 2.3 million steps over the cube's edges and no crack begins at once; plates by the salt 2.7 times as wide; no ring ever passed over on ten worlds; every pool lies at one height.
- `check-terrain-drowned-salt` and `check-terrain-new-worlds` hold with the sea off and on. With it on, four claims of the first ask for something else, in words at the top of the file (`DRIED`): water may lie in the pans, the pan has more kinds of ground, a noon frame may hold a dark pool, and from afar the world is mud.
- All `check-terrain-*`, the laws check (726 cells) and `npm run verify`: passed.
- `checks:changed` picks 152. All were run before the last changes, and those that touch the ground, its colours or its words again after them. Red and staying red, on `main` too: `check-floating-player`, `check-starfieldplus-descent` (a pinned print) and `check-starfieldplus` (a speed figure this machine is too slow for).
- A table with 27 places was found, in `check-terrain-readable`: there are 31 kinds of ground now, and it asks how many.
- **A build with the switches on** (SALT, READ and `GROWN.dry`, in a throwaway copy): it builds, every built file is good JavaScript, it starts, and OMEGA draws with no error. `Temp/switch-on.cjs` now takes a switch by its full name, such as `GROWN.dry`. In the branch all are off.
- **A fresh clone of the pushed branch:** the three checks above run there and hold.

## Speed
`node Temp/dried-sea/laptop.cjs` on a quiet machine (about a minute), for Luke's laptop. On my own computer, which is only a pointer, in milliseconds a picture at 600 x 323 (in brackets the slowest of twenty):

| | orbit | 1.05 | drag low over mud | fall of 3 s | a tile's bake: orbit, 1.05, low |
|---|---|---|---|---|---|
| dried sea | 4.4 (6.7) | 6.3 (8.7) | 14.9 (20.3) | 10.5 (39.5) | 0.46, 0.58, 0.94 |
| bare SALT | 5.7 (6.8) | 6.2 (7.3) | 10.7 (19.2) | 11.7 (41.2) | 0.95, 1.13, 1.19 |
| desert | 6.5 (8.2) | 6.5 (9.6) | 12.5 (16.7) | 15.3 (48.2) | 1.20, 1.02, 1.22 |

**The one to time first is the slow drag low over mud.** The finer net has many more edges in a picture, and that way costs more than bare SALT there (two runs of this bench differ by a third, so the size of it is unsure).

A tile is cheaper than bare SALT's, not dearer, at every height: in a pan the hills underneath are no longer worked out, since nothing of them shows. Making such a world asks 9,000 places once, in small steps.

## What looks wrong still
- **Far off, a crack running straight across the view has a gap of a few cells here and there.** It is thinner there than a row of the picture is deep.
- **A crack changes from brown to dark at one place**, where the ground begins to be read finer.
- **At a very low sun the pool's edge is lighter than the ground round it**, as every sea is on this ground.
- **Pink still fills a view for some two seconds** as one flies low across it.
- **The fall misses the brief's line by a hair:** the worst picture changes 9.9% of the ground, where bare SALT's worst changes 9.7%. The check allows a tenth more.
- READ (the readable ground) is off for visitors today. With it off the dried sea works too, with rougher edges; I judged the look with it on, as the brief says.

## Not done, not proved
- **Step 8, the EYE worlds' white pans:** not begun. It changes a look Luke has already judged and wants its own film; `layAt` is ready for it.
- **Luke's laptop:** no time from there.
- **Nobody has flown to a dried sea on the site itself.** The film and stills are drawn by the site's own ground code outside a browser. I tried `Temp/terrain-readable/drive-real.cjs`, which flies there in a real browser: it can no longer get into a galaxy on today's OMEGA, so it showed nothing either way.
- The look was judged on four of the ten worlds from the ground and eight from above. The checks cover all ten, but for some that ask four or five.

**Before the dried sea goes on for visitors (27 December 2026):** with ONE LIGHT on (`terrain/one-light.ts`) the FALL claim is over its bar: 26.6% of the ground changes in the worst picture over s203p0, the bare salt has 23 (a tenth more is allowed). The check asks it with that light off for now.
