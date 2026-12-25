# The near ways: report

Branch `claude/near-ways`. One switch, `NEAR_WAYS.on` in `app/lib/backdrops/starfieldplus/near-ways.ts`, **off**; a part for each row of the brief beside it (`way`, `long`, `light`, `band`, `pass`, `colour`, `dust`). Off, every picture is `main`'s, cell for cell. Which file does what: `docs/omega-files.md`, "The near ways".

## What is not right, or not known
1. **The young case is over the bar.** Its sun is dying and `main` is over 14 ms there itself (18.3 at 600 x 323, the system whole); the new one takes 22.7, where a twentieth more was allowed. At its world 16.9 against 10.9. The dust is nearly all of it. The way to less: the dust and the band laid in one pass, or a small kernel as the great hole's disc has one.
2. One picture in twenty is over 18 ms at four places of the young case (the gulf far and near, the system whole, at the world; `main` is over there too at most of them) and at one of the middle one (the system whole, 18.6). One single picture took 47.7 ms.
3. **All times are a rented computer's,** a slow one: they say what new costs beside today, not whether a visitor's machine is quick enough. Time that before it is switched on.
4. **No hand has tried it.** The longer roll of 1.6 is sums and checks so far. If it feels wrong: `long: false`.
5. A click from one world to the next went by its sun at 7 of the sun's radii in one of some fifteen tried (the others 27 and more).
6. A roll in at an empty place in a galaxy can land on a sun that has no light, so nothing stands in the middle. `main` picks suns the same way; not touched. It may belong to the open question of the blue suns, which is **not** looked into here.
7. The view does not roll: where a system's plane stands steep, its dust stands as an upright band.
8. Not made: a comet's trail in the dust, the shadow of a world or of a giant's rings in it, the seam to the galaxy's own drawing (that word has not come yet; the bench's two newest commits are in).
9. With no helper thread at all the page makes the band by itself: many seconds, a little a picture.
10. In the built page a still every third roll was looked at, for the middle case alone, before the last touches to the dust and the band's brightness.

## What is there
| Part | What one sees |
|---|---|
| 1 | From a system whole to its world by 18 to 22 rolls, each a still of its own, and the same number out again to the same zoom (it was one flight). A click is one even flight of 5 to 9 s round the sun. A quick world does not swing its system about: far off the camera stands still beside the sun |
| 2 | In the gulf the sun is a hard point with rays that grow by every roll. The galaxy stands behind it as thousands of points torn by black lanes, with a gold heart; whole by the third roll. Beside a sun it steps back |
| 3 | A disc of dust with lanes; one goes through its plane, among its grains, brighter toward its star. It lies in the plane of the worlds nearest to it. A small world is a point of its own colour |
| 4 | A far world wears the mean of its own near disc: 9 of 255 apart at the most, 77 before |
| 5 | 1.6 a roll where nothing is near; each roll out is worked out as the exact way back of one in |

**The band is made on a thread of its own** (`band.worker.ts` and the `band-` files). By the bench's way, a little a picture, it took some 200 pictures and was never seen at a hand's pace.

## Look
`stills/gulf-*.png`, `to-a-world-*.png`, `out-middle.png`: today above, new below, the same rolls. `films/middle-wheel.mp4`, `middle-click.mp4`, `old-wheel.mp4`: ten seconds each. No picture stands out in the first two; one at 1.33 s in the third, by twice its neighbours.

## Proof
- `node Temp/check-omega-near-ways.cjs`: the brief's eleven claims and a twelfth (no beads in the dust): green. `--plants`: every planted fault is caught.
- Until late on that check printed RED on a line and still ended "all as they should be"; it counts now.
- The 164 checks this work can touch were run, on the commit before the last mends to the dust's cost. Eight were red the first time. `check-omega-seeing` was mine: mended, green. `check-starfieldplus-descent` (a pinned print), `check-cyclical` (speed) and `check-omega-nebula-live` (speed) are red on `main` here too. `check-starfieldplus` (speed) is red here and did not run to its end on `main`. `check-omega-readable-sky`: all its claims are green, it does not end in the time it has, nor does `main`'s. `check-cyclical-dive` (speed: 14.4 ms where 12 are allowed; `main` 14.9) and `check-omega-disc` (says the page's kernel is not what its C source makes) are red on `main` here too. So none of the eight is left to this work.
- `npm run verify`: passes (it needs `npx next typegen` first in a fresh copy).

## Times
`node Temp/near-ways/bar.cjs <case>`: milliseconds a picture, the middle one (one in twenty; the longest).
```
young 384x216 the gulf, far      today 11.1 (13.0, 18.0) new 11.0 (12.7, 16.1) ms
young 384x216 the gulf, near     today 14.9 (16.0, 16.5) new 11.8 (16.0, 16.3) ms
young 384x216 the system whole   today 15.7 (23.4, 25.7) new 17.2 (27.9, 29.7) ms
young 384x216 in the dust        today 7.7 (11.1, 16.4) new 9.8 (13.2, 14.4) ms
young 384x216 at the world       today 8.5 (11.4, 12.2) new 11.4 (14.7, 16.2) ms
young 480x258 the gulf, far      today 13.6 (18.5, 19.2) new 13.2 (15.0, 17.6) ms
young 480x258 the gulf, near     today 12.0 (14.4, 19.0) new 12.8 (19.0, 19.7) ms
young 480x258 the system whole   today 14.8 (20.6, 25.8) new 18.9 (28.4, 47.7) ms
young 480x258 in the dust        today 8.2 (12.0, 14.6) new 11.3 (13.0, 15.7) ms
young 480x258 at the world       today 9.4 (18.6, 19.9) new 13.3 (15.2, 16.8) ms
young 600x323 the gulf, far      today 16.1 (20.3, 22.2) new 16.9 (27.2, 29.1) ms
young 600x323 the gulf, near     today 14.5 (16.4, 19.3) new 16.3 (18.0, 18.8) ms
young 600x323 the system whole   today 18.3 (25.2, 29.2) new 22.7 (26.4, 28.7) ms
young 600x323 in the dust        today 10.2 (14.1, 19.5) new 14.2 (16.4, 22.0) ms
young 600x323 at the world       today 10.9 (14.2, 16.5) new 16.9 (22.7, 26.2) ms
middle 384x216 the gulf, far      today 7.2 (8.7, 11.3) new 7.2 (10.5, 10.8) ms
middle 384x216 the gulf, near     today 6.5 (9.1, 11.7) new 6.3 (6.8, 7.4) ms
middle 384x216 the system whole   today 5.2 (6.1, 7.3) new 7.2 (10.6, 11.6) ms
middle 384x216 in the dust        today 5.2 (9.2, 13.2) new 6.7 (9.6, 11.5) ms
middle 384x216 at the world       today 6.7 (8.1, 12.6) new 8.6 (10.4, 12.4) ms
middle 480x258 the gulf, far      today 8.2 (11.6, 12.5) new 8.1 (11.5, 14.3) ms
middle 480x258 the gulf, near     today 8.0 (12.0, 13.1) new 7.5 (10.2, 10.8) ms
middle 480x258 the system whole   today 6.0 (10.0, 10.4) new 9.0 (13.7, 15.2) ms
middle 480x258 in the dust        today 6.7 (10.2, 24.2) new 8.4 (12.6, 16.7) ms
middle 480x258 at the world       today 7.4 (10.7, 12.0) new 10.1 (11.8, 13.0) ms
middle 600x323 the gulf, far      today 9.5 (11.8, 15.4) new 10.0 (14.3, 14.6) ms
middle 600x323 the gulf, near     today 9.0 (10.3, 13.2) new 9.4 (13.8, 14.4) ms
middle 600x323 the system whole   today 7.2 (9.3, 10.3) new 12.0 (18.6, 20.0) ms
middle 600x323 in the dust        today 6.7 (11.9, 16.5) new 11.0 (16.1, 24.9) ms
middle 600x323 at the world       today 9.0 (11.1, 12.9) new 12.5 (14.7, 15.3) ms
old 384x216 the gulf, far      today 6.5 (10.8, 16.3) new 5.7 (8.0, 16.0) ms
old 384x216 the gulf, near     today 5.7 (8.0, 11.8) new 5.0 (7.6, 7.9) ms
old 384x216 the system whole   today 4.3 (5.4, 6.5) new 6.1 (7.8, 9.2) ms
old 384x216 in the dust        today 3.8 (9.8, 15.2) new 6.4 (9.3, 10.9) ms
old 384x216 at the world       today 6.2 (8.3, 12.0) new 7.2 (9.5, 12.7) ms
old 480x258 the gulf, far      today 7.1 (10.6, 11.3) new 5.8 (6.6, 7.5) ms
old 480x258 the gulf, near     today 6.2 (9.3, 14.2) new 5.5 (7.2, 9.5) ms
old 480x258 the system whole   today 4.8 (5.8, 7.4) new 7.1 (7.9, 8.2) ms
old 480x258 in the dust        today 4.0 (9.4, 10.8) new 7.0 (9.9, 11.2) ms
old 480x258 at the world       today 6.6 (8.9, 11.4) new 8.2 (9.4, 9.9) ms
old 600x323 the gulf, far      today 8.1 (8.9, 9.5) new 6.9 (7.7, 8.7) ms
old 600x323 the gulf, near     today 7.1 (8.2, 9.2) new 6.5 (7.0, 7.3) ms
old 600x323 the system whole   today 5.5 (10.2, 10.6) new 9.7 (14.3, 14.7) ms
old 600x323 in the dust        today 4.9 (11.1, 12.1) new 9.3 (13.1, 14.4) ms
old 600x323 at the world       today 7.4 (11.9, 13.4) new 10.6 (12.0, 13.7) ms
```
