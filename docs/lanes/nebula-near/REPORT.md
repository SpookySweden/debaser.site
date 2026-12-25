# A cloud in three ways: report
All of it stands on the page behind switches that are **off**: `MET` in `app/lib/backdrops/starfieldplus/nebula/live.ts` (`near`, `inside`, and new `dark`) and `CLOUD_ROAD` in `app/lib/backdrops/cyclical/road.ts` (the wheel's aim). `near` and `inside` are to be switched on together.

**The order of 06:49Z is done: into a star-birth cloud, the aim, the dark cloud. What is left is the speed: on the rented computer the new way in is over the bar (below), and only the laptop can say.**

## Which row is the page
In `now/going-in-today-and-new.png` the first row is today's page, **the second is the new page, the third is the truth** (every cell looked at anew, some seconds a still). The feedback of 10:42Z praises "row 3": that is the truth, not the page. Please judge row 2 against it.

## 1. Into a star-birth cloud
The fault was seen first, in today's page, on the ride named (cloud 2360775729): the picture made from 1.7 is drawn out till it tears.

| | |
|---|---|
| **Made ahead** | The wheel goes along one line and the view turns slowly (some 3 degrees a second) round what one goes to. So where one will be is known seconds before. The helper makes a sharp picture for the first moment at which none holds any more, in three depths, and then the next. Going out it works the same way |
| **From one into the next** | By the place alone, not by time |
| **What stands in** | If none is ready, the cloud is looked through anew: soft, but whole and in the right place. That was the fog of 09:14Z; it is now the exception |

Seen on every roll at five a second, at one a second and at one every two seconds: from 1.9 of its sizes inward a picture made ahead was up each time. Exceptions: the first or second roll after turning back is partly soft, and a machine half as quick as a laptop, rolled without a stop, sees fog for about a second.

- `now/going-in-today-and-new.png`, `now/going-in-without-a-stop.png` (the page above, the truth below)
- **A real browser**, the built page, no page errors: `now/browser-in-and-out.jpg` beside `now/browser-today.jpg`

The real browser showed a fault the engine alone did not: every sun behind the gas was a black disc. Mended, with a check.

**The flat blue sheet** of the last still is a wall of dust in the shade, close by. It has its own folds now, but only gently: stronger, and the check "no cut" goes red.

**Which commit cures today's melting by itself:** none that is small. It takes the pictures made ahead (`b7b93ba39`) and what they stand on (`31735f095`).

## 2. The wheel's aim
With no sun and not the heart under the pointer, a roll goes to the nearest cloud whose round is under it. It stays under the pointer. In a star-birth cloud the wheel then takes one of the cloud's own suns; through a dark one it goes straight on and out on the other side.
- Suns still go first, as ordered. From far off there is nearly always one within 6 cells of the pointer, so a cloud is taken only once it is large enough to point past them.
- While the pointer rests, the cloud stays what is meant, however long one waits between two rolls. That is new: else a sun drifting under the pointer took over.
- A dark cloud that lies in front of a bright one is taken first.

## 3. A dark cloud
Before you black, with a thin rim; in it a faint haze, brown toward the side most of the galaxy's light comes from and bluer aside; stars go out and come back. All its light is the galaxy's: without that it is black. In it the eye opens 2.6 times.
- `now/dark-today-and-new.png` (today, new, truth), `now/browser-through-a-dark-cloud.jpg`
- The rim is brown or grey by the light that falls there: some galaxies' light is whiter.

## Checks
`node Temp/check-omega-nebula-near.cjs`: 23 lines, all hold. `node Temp/check-omega-cloud-road.cjs`: 3 lines, all hold.

| Asked | Found |
|---|---|
| No hole where there is gas, 2.2 to 0.4 | at the worst 3% of the bright gas missing (8 allowed) |
| Nothing drawn out | against the truth; the old picture held on to till 0.6: 229% other, now 64% at the worst (80 allowed; the galaxy's own light, which the truth here lacks, is in that) |
| No fog | threads and skins stand out 76% as much as they truly do (55 wanted); the soft look alone 40% |
| The aim, ten clouds | 10 of 10 within 3 cells down to half their size; with the old landing 0 of 10 |
| Dark | never plain black for more than 2 rolls on end; without the galaxy's light 0 |

**New planted faults, each seen red:** `held`, `fog`, `plain`, `floor`, `discs`; for the aim `lands`, `off`, `stuck`. Not measured by itself: "no cell drawn out to more than twice its size"; the comparison with the truth stands for it.

Also green: the clouds' other two checks, the roads' check (19,232 rolls at random, with the new aim off), `npm run verify`. The rest of the suite was not run. The clouds' two older checks were run with the switches off.

## What it costs
The page's part, on the rented computer (**no verdict**), way in, inside and out, today and new in turns:

| Window | today, middle picture | new | one in twenty | slowest |
|---|---|---|---|---|
| 384 x 216 | 9.8 ms | 13.5 | 23.7 (today 17.2) | 60 (58) |
| 480 x 258 | 12.3 | 18.2 | 29.6 (22.2) | 65 (45) |
| 600 x 323 | 13.5 | 17.9 | 35.7 (26.9) | 69 (58) |

The bar is 14, 18 and 35 ms. **The new page misses it here in the two larger windows, and today's page misses the last two numbers as well.** The helper takes some 0.5 to 2 s for a picture made ahead, and works on in a roll, which today it does not: that makes a small machine's own pictures slower, and this tool does not count it.

To be run at home, laptop alone, about five minutes:
`node Temp/nebula-near/ride-speed.cjs`
and, with the helper really at work beside the page, about seven:
`node Temp/NEBULAE/laptop.cjs -- ../nebula-near/speed.cjs which=1 cycle=60 say=1`

## Not done, or not right
- The very quickest rolls get coarser pictures, some five cells a dot.
- Near walls inside are still mist without much of a face.
- One galaxy and one star-birth cloud were ridden still by still; the aim was tried in four galaxies.
- A cycle of ten minutes was not ridden: a cloud ages quickly there and pictures made ahead grow old.
- `scripts/drive-omega-nebulae.cjs` never got into a galaxy on this computer; I did not look into it and used `Temp/nebula-near/browser.cjs` instead.
- No new films: the ones in `now/` are from before this part.
- Guest lamps (a dead sun's light on a cloud near it) are not on `main` yet, so they are not joined here.

## Tools
`Temp/nebula-near/ride.cjs` (the ride without a browser, `truth=30,31` for what a still should be), `ride-look.cjs` (rides side by side), `stage.cjs` (what one picture made ahead costs), `worn.cjs` (how long a picture holds), `ride-speed.cjs`, `browser.cjs` (a real browser, in a throwaway copy only).
