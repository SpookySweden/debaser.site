# FLIGHT SPEED: the report

**In short:** flying is a little quicker, and the picture is the same in every cell. **The aim is not reached.** Over fourteen flights a picture takes about 12% less in the
middle and 20% less coming in. Six of the fourteen now keep to "a star at rest plus 3 ms"; of the other eight, four miss it by less than 3 ms and four by much more: the four that look into the galaxy's bright heart take 11 to 14 ms
where about 6 was asked. Ten of fourteen keep their slowest one in twenty under twice the aim.

## Before and after

`main` -> this branch, ms a picture (a step and a drawing) on the cloud machine, both versions in turns in one run, two flights at once, each picture the least of three tries.
One round only: a difference under about 1 ms is noise (two flights, `spiral other` and `round rim`, read slower in the middle).

| flight | at rest | setting off | the middle | coming in | slowest 1 in 20 | the worst |
|---|---|---|---|---|---|---|
| spiral short | 3.8 -> 3.3 | 7.4 -> 5.9 | 6.7 -> 5.3 | 5.7 -> 5.5 | 8.9 -> 7.4 | 12.2 -> 11.3 |
| spiral long | 3.5 -> 3.3 | 8.7 -> 7.8 | 5.5 -> 4.7 | 5.3 -> 4.1 | 10.6 -> 9.6 | 15.5 -> 13.6 |
| spiral heart | 3.5 -> 3.3 | 15.2 -> 14.0 | 14.8 -> 13.8 | 6.9 -> 4.7 | 18.6 -> 17.8 | 25.0 -> 22.7 |
| spiral rim | 2.7 -> 2.3 | 6.0 -> 5.3 | 9.7 -> 8.4 | 9.6 -> 8.0 | 12.1 -> 10.1 | 15.1 -> 12.8 |
| spiral long 5 | 3.1 -> 2.7 | 7.5 -> 6.5 | 5.6 -> 4.2 | 4.8 -> 3.3 | 9.3 -> 8.2 | 13.9 -> 13.5 |
| spiral long auto | 3.4 -> 3.0 | 7.1 -> 6.6 | 5.1 -> 4.6 | 4.3 -> 4.2 | 8.4 -> 8.3 | 12.1 -> 12.1 |
| spiral old | 2.8 -> 2.3 | 11.5 -> 10.8 | 13.0 -> 11.4 | 4.8 -> 3.7 | 15.6 -> 14.2 | 19.1 -> 18.3 |
| spiral other | 3.0 -> 3.0 | 11.1 -> 11.7 | 12.2 -> 13.4 | 10.0 -> 8.5 | 15.1 -> 16.3 | 19.0 -> 21.8 |
| round short | 2.7 -> 2.2 | 5.3 -> 4.2 | 6.1 -> 3.9 | 4.7 -> 3.1 | 6.7 -> 5.3 | 10.6 -> 9.5 |
| round long | 2.6 -> 2.0 | 7.4 -> 6.0 | 7.7 -> 6.2 | 6.1 -> 5.1 | 9.7 -> 8.9 | 16.9 -> 12.9 |
| round heart | 2.3 -> 2.0 | 13.0 -> 10.9 | 14.6 -> 12.4 | 7.8 -> 5.7 | 17.8 -> 14.9 | 24.0 -> 18.4 |
| round rim | 3.9 -> 3.8 | 8.4 -> 6.8 | 7.9 -> 8.4 | 5.5 -> 6.0 | 11.6 -> 10.7 | 15.3 -> 14.0 |
| round long 5 | 2.3 -> 2.0 | 6.2 -> 5.8 | 6.0 -> 5.5 | 5.3 -> 4.3 | 7.5 -> 7.5 | 13.4 -> 12.0 |
| round short auto | 2.1 -> 1.8 | 4.8 -> 3.9 | 5.4 -> 4.1 | 4.0 -> 3.3 | 6.1 -> 4.6 | 9.5 -> 9.0 |
| all of them, the mean | 3.0 -> 2.6 | 8.5 -> 7.6 | 8.6 -> 7.6 | 6.1 -> 4.9 | 11.3 -> 10.3 | 15.8 -> 14.4 |

The laptop's own table is the coordinator's to run: `node Temp/FLIGHT/time.cjs origin/main . --rounds 3` (all fourteen; the views to look at first:
`--only "spiral heart,round heart,spiral other,spiral long"`). `COLD=1` before it times the first flight after opening, which is what a visitor's first one is.

## What was wasted, and is not now

- **Things behind you.** All 19,000 to 24,000 of the galaxy's grains, 7,200 far stars and 30,000 faint ones were gone through each picture. They are now in lumps, and only lumps that may be in view are opened (`in-view.ts`): about 8,000 to 9,000, 4,000 and 3,000.
- **Small black holes out of sight** were worked out whole, with all that circles them, and the main hole's light paths laid a second time after each.
- **What circles the main hole** was placed even where it fell off the screen.
- **The map of the galaxy's gas** answered five questions where one was asked; the same angles and logarithms were worked out again each time; a giant's gas, too thin to ever show, was asked for 500 times a picture.
- **Long loops the browser made fast and then threw away.** On a first flight the grains' loop was thrown away about 30 times. The loops are now small functions, made fast once.
- The weather of the worlds ahead looked each place up twice.

## What is left, and what it would give up (NOT done: the coordinator's to decide)

What is left in the heavy flights is mostly really on the screen: the clouds (about a quarter; NEBULAE 3 replaces them, so `nebulae.ts` was left alone), the grains bent round the hole, the hole, and what circles it.
The hole can already shed detail when a machine is slow (`CARE` in `grand.ts`). **Shedding half of it for as long as a flight lasts** took the middle of `round heart` from 11.6 to 9.9 ms and setting off from 11.0 to 8.4 (one run).
It gives up some of the fine streaks round the hole: `less.png`, as it is above, half shed below (one moment of the flight; in a test's own colours, not the site's). Made by `node Temp/FLIGHT/less.cjs <out.png>`. It would still not reach the aim by itself.

These timings, and most likely the laptop's 17.8, are taken with that shedding never starting (the tests' clock stands still for it). On the site itself a slow flight past the heart may already draw less.

## Proof

- Fourteen flights, 7,645 pictures, equal to `main` in every cell: `node Temp/FLIGHT/same.cjs origin/main .` (a changed shade planted in a copy: red).
- `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 4`: 1,580 pictures in 27 scenes the same, STARFIELDPLUS's among them.
- `Temp/check-omega-flight.cjs` counts the work, with no clock. `main` before this: red on every limit. `--plants`: each short cut taken out by itself is red. Two short cuts made to go too far are caught.
- A fresh review found one must-fix (the bent sky for the clouds could be worked out from an old camera). That short cut was taken out again; everything above was run after it.
- `npm run verify` passes. `checks:changed`: 142 of 145 pass. `check-floating-player` and `check-starfieldplus-descent` are red, and red the same way on `main`. `check-build-trace` passed once there was a build. The runner also says a full run is due; that was not done.

## Not proved

- Nothing was timed on the laptop or in a browser, only in Node on a cloud machine.
- The check compares this code with its own short cuts taken out, not with `main`; that comparison is `same.cjs`'s.
- The other lanes: `draw-gas.ts` (one line of the wisps), `draw-behind.ts`, `grand.ts` and `body.ts` are changed. NEBULAE 3 touches `draw-gas.ts` too, so a small join there. Left alone: `nebulae.ts`, `closeup.ts`, the terrain, `cyclical/dive.ts`.

## Before anything was changed (`main` at 85ac7cd1)

Milliseconds a picture (one step and one drawing) on the cloud machine, three at once, so only to be compared with each other.
"Rest" is close to the first star before setting off. The flight is cut in three: setting off, the middle, coming in.

| flight | how far | rest | setting off | middle | coming in | whole flight, middle | slowest 1 in 20 |
|---|---|---|---|---|---|---|---|
| spiral short | 197 | 4.6 | 11.0 | 9.4 | 8.0 | 9.6 | 15.9 |
| spiral long | 2056 | 4.6 | 11.9 | 8.9 | 6.7 | 9.2 | 17.5 |
| spiral heart | 2126 | 5.5 | 21.9 | 21.7 | 10.8 | 18.1 | 33.8 |
| spiral rim | 1245 | 3.7 | 7.5 | 13.3 | 13.8 | 12.6 | 20.6 |
| spiral long 5 | 2056 | 5.9 | 11.3 | 8.4 | 6.6 | 9.0 | 16.7 |
| spiral long auto | 2056 | 5.3 | 12.4 | 9.9 | 6.8 | 9.9 | 20.9 |
| spiral old | 2593 | 3.3 | 15.5 | 17.4 | 5.6 | 11.1 | 26.1 |
| round short | 920 | 3.1 | 8.8 | 7.8 | 6.7 | 8.1 | 13.9 |
| spiral other | 3057 | 3.8 | 17.5 | 24.6 | 14.7 | 18.2 | 32.1 |
| round long | 3374 | 3.1 | 10.6 | 12.2 | 7.8 | 10.5 | 20.1 |
| round rim | 289 | 4.2 | 9.0 | 11.9 | 8.2 | 10.5 | 22.9 |
| round heart | 2827 | 3.7 | 15.7 | 15.8 | 11.1 | 14.1 | 29.8 |
| round short auto | 920 | 2.2 | 6.3 | 6.9 | 4.9 | 6.3 | 9.0 |
| round long 5 | 3374 | 2.6 | 8.4 | 8.6 | 7.0 | 8.0 | 14.5 |

Where it goes, part by part, the mean of all fourteen flights:

| part | setting off | middle | coming in |
|---|---|---|---|
| the clouds | 2.18 | 1.75 | 1.41 |
| the galaxy's grains | 1.57 | 2.02 | 1.26 |
| the hole | 1.13 | 1.76 | 0.92 |
| the far stars, and the rest behind | 1.18 | 1.39 | 1.12 |
| what goes round the hole | 0.74 | 1.73 | 0.59 |
| the wisps | 0.77 | 0.87 | 0.90 |
| clearing up memory | 0.58 | 0.67 | 0.47 |
| the bloom | 0.37 | 0.62 | 0.44 |
| which far stars are lit | 0.34 | 0.55 | 0.47 |
| its jets | 0.33 | 0.55 | 0.34 |
| the step: worlds' weather | 0.43 | 0.47 | 0.33 |
| the step | 0.30 | 0.37 | 0.31 |
| the afterglow | 0.30 | 0.38 | 0.29 |
| the suns | 0.30 | 0.35 | 0.25 |
| the rest of the picture | 0.29 | 0.29 | 0.26 |
| the faint field | 0.17 | 0.04 | 0.17 |
| other gas | 0.08 | 0.09 | 0.07 |
| the step: the crowd | 0.07 | 0.06 | 0.07 |
| the last things | 0.06 | 0.06 | 0.05 |
| the far galaxies | 0.06 | 0.03 | 0.06 |
| the bodies | 0.05 | 0.05 | 0.02 |
| which suns are quiet | 0.03 | 0.05 | 0.04 |
