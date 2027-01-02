# True worlds: report

Branch `claude/true-worlds`, on `claude/near-ways` (3cd0d2dba) and `main` of the same afternoon, with the gas worlds in it. One switch, `TRUE_WORLDS.on` in `app/lib/backdrops/starfieldplus/true-worlds.ts`, **off**; two parts, `size` and `trails`. It does nothing unless `NEAR_WAYS.on` is. Which file does what: `docs/omega-files.md`, "True worlds".

## What is not right, or not known
1. **No hand has tried it,** and nobody has looked at it in a browser: it is OMEGA's own code run by itself, at 600 x 323.
2. **The brief's bar, no picture dearer by more than a twentieth, is not proved for each place.** One place alone swings by a tenth and more from run to run on this rented computer. The four places of a way together are inside it: -1.5, -5.2 and +1.4 of 100. The system whole is the one to watch: it read from -2 to +8, half of the runs over a twentieth in the middle case. By function, the trails take 0.2 to 0.9 ms and the circles they replace took 0.1 to 0.6; the most is by a giant with many moons (the young case).
3. **At a world not every cell is the same:** at most 16 of 10,000 on the world itself, by the last digits of the sums, and its sun and neighbours stand a hair elsewhere since one is nine times nearer to the world. The dust and the sky's band beside it are what they are from there. So: the world cell for cell but for those, the picture round it not.
4. **The band of an old galaxy is brighter than a system's worlds should let it be.** A sunlit world outshines it by far. The world is given a hot middle and a veil so that it stands out; but over the old galaxy's heart, on the first rolls, it is still a small thing among many bright ones. The way to more: the eye closing to the world gone to, as it does to a sun (the near ways' `open`).
5. **A leap in the old case, 2.8 s into the film:** the band changes at once. It is there without this too (eight times its neighbours with it, ten without): the near ways'.
6. **A comet's trail and a world sinking into its sun were not looked at here.** Their code came over from the lane before, which proved them.
7. **RUSH was not looked at.** Worlds are at their true size there too.
8. **The films were made before the last joining** with the near ways and `main`; the stills after it. `claude/fly-the-land` is not joined: its hand goes by radii from the world's middle, which is right with this, but nobody has tried the two together.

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
- **Gas world: a gas world's moons cast no shadow on it,** with this or without. `gas/live.ts` `viewOf` skips every body whose number is under 0, and in the picture's list every moon's is. Not touched. Joined here in one line (`draw-bodies.ts` tells it the true size); from its ball to 0.017 of its radius over the clouds its picture is the one it was, at the lowest a third of a cell aside.
- **`check-omega-true-sun.cjs` is red** on `claude/near-ways` without this too: a line it breaks on purpose is not there any more.

## Files of the near ways and others that have a line of this
`draw-worlds.ts` (size, light), `draw-moons.ts`, `draw-orbits.ts`, `draw-added.ts` (size, trails), `draw-bodies.ts` (rings, the light of a night), `draw-open.ts`, `framing.ts`, `flights.ts`, `whereabouts.ts`, `stretch.ts`, `spheres.ts` (size), `universe.ts` (`NEAR_PLANE` can be set), `draw-dust.ts` (keeps the old one); in `cyclical/`: `dive.ts` (the ruler), `edit-live.ts` (FOLLOW), `fated-live.ts` (where a sinking body was). `step-visit.ts` and `world-way.ts` are untouched. `Temp/near-ways/kit.cjs` can throw the switch (`worlds`, or `WORLDS=1`).

## Proof
- `node Temp/check-omega-true-worlds.cjs`: twelve claims, about four minutes; `--plants`: every planted fault is caught. Not all by the same kind of thing: the ninth's by no world being taken up at all, the twelfth's by the gas world not being drawn.
- The near ways' own check: all sixteen of its claims with this off, and with it on (`WORLDS=1`) the seven that are about the way, the colour and the night.
- Of the older checks the twenty nearest to it: nineteen green, the twentieth is the one above. `check-omega-stretch-law` was red by this (a number made anew at every call of the law of the rulers): mended, green. The whole suite was not run.
- `npm run verify` passes.

## Times
`node Temp/true-worlds/bar.cjs <case>`, at 600 x 323, the quick fifth of the pictures (the middle one):
```
middle the system whole  near ways 6.72 (7.5)   with true worlds 7.18 (8.2) ms
middle in the dust       near ways 9.55 (10.7)  with true worlds 8.47 (9.9) ms
middle its disc opens    near ways 8.91 (10.2)  with true worlds 9.28 (11.2) ms
middle at the world      near ways 8.62 (10.5)  with true worlds 8.37 (9.9) ms
old    the system whole  near ways 9.85 (10.4)  with true worlds 9.80 (10.1) ms
old    in the dust       near ways 8.88 (9.2)   with true worlds 7.55 (8.0) ms
old    its disc opens    near ways 8.73 (9.4)   with true worlds 8.63 (9.3) ms
old    at the world      near ways 8.13 (9.2)   with true worlds 7.77 (8.9) ms
young  the system whole  near ways 16.23 (19.1) with true worlds 17.24 (20.0) ms
young  in the dust       near ways 16.67 (17.7) with true worlds 15.80 (17.5) ms
young  its disc opens    near ways 11.46 (15.3) with true worlds 11.66 (16.2) ms
young  at the world      near ways 11.19 (12.2) with true worlds 11.64 (12.9) ms
```
