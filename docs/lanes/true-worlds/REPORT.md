# True worlds: report

Branch `claude/true-worlds`, on `claude/near-ways` (c21c268d6). One switch, `TRUE_WORLDS.on` in `app/lib/backdrops/starfieldplus/true-worlds.ts`, **off**; two parts, `size` and `trails`. It does nothing unless `NEAR_WAYS.on` is. Which file does what: `docs/omega-files.md`, "True worlds".

## What is not right, or not known
1. **No hand has tried it,** and nobody has looked at it in a browser: it is OMEGA's own code run by itself, at 600 x 323.
2. **What it costs at one place can't be told closer than a tenth** on this rented computer: the same place read 0 one time and 8 of 100 the next. Below are the four places of a way together. By function, the trails take 0.2 to 0.9 ms and the circles they replace took 0.1 to 0.6; the most is by a giant with many moons (the young case).
3. **At a world not every cell is the same:** at most 16 of 10,000 on the world itself, by the last digits of the sums, and its sun and neighbours stand a hair elsewhere since one is nine times nearer to the world. The dust and the sky's band beside it are what they are from there. So: the world cell for cell but for those, the picture round it not.
4. **The band of an old galaxy is brighter than a system's worlds should let it be.** A sunlit world outshines it by far. The world is given a hot middle and a veil so that it stands out, but over the old galaxy's heart, on the first rolls, it is still a small thing among many bright ones. The way to more: the eye closing to the world gone to, as it does to a sun (the near ways' `open`).
5. **A leap in the old case, 2.8 s into the film:** the band changes at once. It is there without this too (eight times its neighbours with it, ten without): the near ways'.
6. **A comet's trail and a world sinking into its sun were not looked at here.** Their code came over from the lane before, which proved them.
7. **RUSH was not looked at.** Worlds are at their true size there too.

## How a world is found
By the sunlight it throws back, which is really there. How long its rays are goes by the logarithm of its light, as the suns' do: a quarter of the light twice as far from its sun, a quarter twice as far from the eye, by how much of its day is seen, and none from its night side. It grows by every roll until its disc takes over; at no roll is the world smaller to the eye than at the one before. The eye is open to the light there is, so under a faint sun a world is seen too, only less well.
And by its way behind it, in dots of its own colour, brightest at the world. That is where it was, not something that shines.

## What one sees
| | Before | True |
|---|---|---|
| The system whole | dotted circles, a few cells of colour | each world a point of light with its way behind it |
| Half way | a ball beside a band | a light ahead in the dark, its way through the dust |
| Rolls from the system whole to the world: young, middle, old | 19, 21, 21 | 24, 25, 26 |
| By a click | | 8.0 to 8.6 s, never more than 1.05 times nearer in a picture |
| At the world | | as before |

Out again it is the same rolls, to the same zoom. `stills/young.png`, `middle.png`, `old.png` (near-black; before left, true right); `films/young-wheel.mp4`, `middle-wheel.mp4`, `old-wheel.mp4`: 25 s each, by the wheel, in and out. They stay on this branch.

## What I decided
- **`toWorld`, the cloud deck and the white-hot small world were left behind.** The first two as the brief says; the third would have broken the near ways' rule of one colour near and far.
- **A trail is worked out only where it is in view,** by halves. The one taken over had 512 dots a round: half way to a world they stood nine cells and more apart and the line fell to pieces.
- **`CLEAR_OF_SUN` stays 12.** Every world of the twelve systems tried was taken up and come to, by 26 rolls at the most.
- **The new light takes the place of the near ways' little cross** where the sizes are true: that one was the same length for every world and by night too.
- Night's `calmed`, the ground, the air and the ruler needed no number changed: they ask `radiusOf`, or go by the world's own radii.

## For other lanes
- **Near ways: a sun's light is taken 64 times too small.** `draw-systems.ts` gives `lightOfSun` the radius over `state.span` (8 in these galaxies), but a sun's radius is in Suns already (mass 1.56, radius 1.20). Its rays would be some eight cells longer. Not touched. (Here the sun's own radius is taken.)
- **Gas world:** two of its lines divide by `planet.radius * here.size`; with this on, `size` must have `worldShare(state)` in it, or its clouds are drawn for a world nine times too big. Not joined with it, nor with `claude/fly-the-land`, whose hand goes by radii from the world's middle.

## Files of the near ways and others that have a line of this
`draw-worlds.ts` (size, light), `draw-moons.ts`, `draw-orbits.ts`, `draw-added.ts` (size, trails), `draw-bodies.ts` (rings, the light of a night), `draw-open.ts`, `framing.ts`, `flights.ts`, `whereabouts.ts`, `stretch.ts`, `spheres.ts` (size), `universe.ts` (`NEAR_PLANE` can be set), `draw-dust.ts` (keeps the old one); in `cyclical/`: `dive.ts` (the ruler), `edit-live.ts` (FOLLOW), `fated-live.ts` (where a sinking body was). `step-visit.ts` and `world-way.ts` are untouched. `Temp/near-ways/kit.cjs` can throw the switch (`worlds`, or `WORLDS=1`).

## Proof
- `node Temp/check-omega-true-worlds.cjs`: eleven claims, about three minutes; `--plants`: every planted fault is caught.
- The older checks nearest to it: running as this is pushed.
## Times
`node Temp/true-worlds/bar.cjs <case>`, at 600 x 323, the quick fifth of the pictures (the middle one):
```
to come
```
