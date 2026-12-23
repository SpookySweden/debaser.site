# PAPER LAND, after Luke chose it (2026-12-23)

His words: "for the terrain, paper is in a great direction, since its readable and from afar it even feels map like, its just missing something so can you expand on it, and implement the best ideas." · "i like long shadows, keep working on strata im not sure about it yet" · of the first film: "lacking some substance and those visual artifacts detract from the gains of readability" · of round heaps: "trees like that dont suit".
STATE: LONG SHADOWS yes. STRATA open (sheets A, B, C beside plain paper, for him to look at). Heaps: none anywhere. What lies on the land: LIVING GROUND's, not here.

## What was missing (five lines)
1. **Weight.** An edge was a line. A sheet is a thing only when its cut side has a height, a lit side and a dark side.
2. **Shade.** Nothing threw anything on anything, so nothing said how high a step is, nor what hour it is.
3. **A leading eye.** Every edge was alike. Walls that face the light, walls that don't, and shade of different lengths sort them by themselves.
4. **Mountains.** Cut in level steps they are pyramids. Steep land has to be faces.
5. **Water.** It lay on the paper as one more sheet. It belongs half a sheet down, in the land.

## The numbers (code facts; `sheetShape` and `paperOf` in `terrain/ground-looks.ts`)
Heights are planet.ts's units (1 = the tallest usual peak); `fp` is one cell's width on the ground, radians.
| What | Number | Comes and goes |
|---|---|---|
| Relief | 1.5 times the site's own near the ground | as the site's own |
| A sheet | 0.075 of height; its edge lies where the height crosses a whole number of them | always |
| Two sheets join into one | when they would stand under **3 cells** apart (slope x fp / 0.075), or, low down, when a wall would be under **2 cells** tall | the edge that goes shrinks to nothing while the other grows, over the second half of a doubling: no pop. The wall rule is whole under 1.03 radii and gone by 1.2 |
| The slope that decides it | read broad: 9 cells, never finer than 0.0014 radians. **From orbit one number, 2.6, for the whole world** (in from 0.001 radians a cell, whole at 0.002) | so neighbours decide alike |
| The land's height for the sheets | read over 3.2 cells, never finer than 0.00022 radians | keeps an edge from turning back on itself |
| A wall | takes 2.2 cells of ground: 1.1 x fp x slope / sheet either side, kept in 0.003 to 0.03 of a sheet | so an edge on nearly level land is as wide as one on a hill, and **no edge fades out half way** |
| Mountains: HIGH (0.5, whole at 0.85) **and** steep (slope 4, whole at 9) | the wall's share widens by 0.17, the sheet's top leans 45% of the way to the land's true height, and sheets join at half the rate; a face with any lean is lit or dark | ridges, faces and a leaner top, still paper; the big peak at the lake is still blunt. (Tried on every steep slope: ordinary hills turned into slabs and the paper was gone) |
| Water | half a sheet lower than the land it lies in; a stream by five points close about a cell (0.00013 radians), a lake by nine points wider (0.00036); more than half wet is water | the wide read takes over where it finds 30 to 42% water: no teeth on a lake, no stream made into an estuary |
| A shore's wander | the land AND its water read up to 0.0013 radians aside, by a noise of 260 a radian | the same everywhere, so nothing parts |

## The light (LONG SHADOWS)
- **The true sun**, its height and way at that place. A cell is in shade when a line toward the sun meets a drawn sheet higher than itself. No lowering by hand, no least height.
- **Strength:** whole with the sun 4 degrees up, fading to none at the horizon. **Under the horizon nothing casts.** A moon may, later, by the same walk.
- **Shade:** the sheet's tone x 0.6, then 30% (noon) to 42% (evening) toward violet. Never black.
- **Lit wall:** 56% of the way to white; toward evening half gold as well. **Dark wall:** x 0.62, 16 to 36% violet.
- **Level sheet:** x 1 at noon to x 0.8 at sunset, up to 20% gold. **Water** takes no gold: x 0.86 at sunset.
- **Dusk:** the whole goes down smoothly from 3 degrees over the horizon to 6 under it. No steps: they drew straight bands over the land.
- The shadow's edge moves with the sun, never with the camera: worked out on the ground.

## Tones
Low sheets full of colour, high ones paler: up to 24% white at the eleventh sheet (it was 42%: white walls on white land made a tangle). Every second sheet 10% darker, fading as sheets join. The sea: four tones going down, one each 0.11 of depth. Where a cell is wider than 0.00012 radians, an edge that shows no wall (it turns away, or is seen from above) is two cells of line, light toward the sun and dark away from it; none where edges stand under five cells apart. The kinds of ground are read broader from orbit too (1.15 cells, 2.85 from 0.003 radians a cell): read finer they alone cost 2% of flicker.

## Never
- Nothing under two cells wide. A piece of one ink smaller than sixteen cells, or one cell thin and under forty, takes the ink round it (`tidy`, last of all; inks nearer than 14 steps in all count as one, or the light's own turning would be cut up).
- No white wall on a white sheet (still too near each other on the green world's uplands at 1.05, at noon). No edge that ends in the open. No band across the land from the light.

## STRATA, still open: three ways, for him to look at beside plain paper
All three: the beds' colours come from the world's own rock, sand and iron, by the sheet's number and the world's seed; a lit wall is whitened 30% and not 56%, or its colour is lost.
- **A, only the cut edges.** The wall 88% its bed's colour. The flats as plain paper: stays a map.
- **B, three quiet tones.** Three sheets to an age, three ages: the ground's own, a warm one (34% sand), a cool one (36% slate); walls 50%. Reads as height from far off.
- **C, only where the land is really cut:** the broad slope over 9. Two beds to a wall where it is over 12 cells tall. Everything else plain. Old ranges and canyons tell their story and nothing else does.
My own pick is C: it is the only one where the colour means something about the place. A is the safe one. B is the quietest and the least his "strata".

## Motion (late afternoon sun; the site's measure, one picture to the next, 5% at most / the stricter one)
| | green low | sand low | green 1.05 | sand 1.05 | green orbit | sand orbit |
|---|---|---|---|---|---|---|
| PAPER + SHADOWS | 1.8 / 1.57 | 0.43 / 0.56 | 0.47 / 7.47 | 2.69 / 4.49 | 4.05 / 6.01 | 4.19 / 8.06 |
| with STRATA C | 1.52 / 1.49 | 0.49 / 0.56 | 0.51 / 7.94 | 3.36 / 4.04 | 4.15 / 6.19 | 3.99 / 8.1 |

A and B were measured just before the last mends and stood within half a point of these, but for the green world from orbit (about 6, as all four did then).
Not measured: coming down, where the sheets split. The joining is built to fade (see the table), but the builder's own film is the judge of it.

## Handed on: a jump in the close ground (found by the lane NEW WORLDS, through the coordinator)
The close look should come in from 0.045 radii over the ground, but what it reads is only filled from 0.03, so it arrives all in one picture: 15% of the ground on temperate and desert. The mend is one line in `globe.ts` (`closeIn = 1e-6`) on `claude/new-worlds` 6513e74e, there for three kinds of world only. PAPER goes to every kind, so the mend must too.

## Faults left in the stills: don't copy these
- From orbit the sheets' lines still end in the open in places. The engine's own orbit is calmer: keep it.
- Low over the sand, small pieces of lit wall stand alone where a wall turns away from the eye.
- A pale fringe of blocks along the lake's near shore; dashes in the farthest rows under the horizon.
- The first PAPER LAND's 8.5% low down was my meter's fault, not the sheets' (it misplaced the camera on stepped ground). There was nothing wrong there to mend.
- No light but the sun: no moon, no second sun.

## Left out, and to whom
What lies on the land, near the ground: LIVING GROUND. Every fifth edge heavier, provinces as in an old atlas, wear by age: not drawn; they were on the coordinator's list before the shadows took their place.
