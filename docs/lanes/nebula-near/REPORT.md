# A cloud in three ways: report
All of it stands on the page behind switches that are **off**: `MET` in `app/lib/backdrops/starfieldplus/nebula/live.ts` (`near`, `inside`, and new `dark`) and `CLOUD_ROAD` in `app/lib/backdrops/cyclical/road.ts` (the wheel's aim). Switch `near` and `inside` on together.

**The order of 06:49Z is done: into a star-birth cloud, the wheel's aim, the dark cloud. READY means that, and not that it is quick enough: on the rented computer the new page misses the bar (below), and only the laptop can say.**

## Which row is the page
In `now/going-in-today-and-new.png` the first row is today's page, **the second is the new page, the third is the truth** (every cell looked at anew, some seconds a still). The feedback of 10:42Z praises "row 3": in that picture row 3 was the truth and not the page. Please judge row 2 against it.

## 1. Into a star-birth cloud
Seen first in today's page, on the ride named (cloud 2360775729): the picture made from 1.7 is drawn out till it tears.

- **Made ahead.** The wheel goes along one line, and the view turns slowly round what one goes to. So where one will be is known seconds before. The helper makes a sharp picture for the first moment at which none holds any more, then the next. Going out it works the same way.
- **Several clouds.** A star may stand in three clouds at once; then all of them are in each picture.
- **From one into the next** takes about half a second, and less when the old one no longer holds.
- **What stands in.** If none is ready, the cloud is looked through anew: soft, but whole and in the right place. That was the fog of 09:14Z.

At one roll a second and at five a second, a picture made ahead was up at every still from about 2 of its sizes inward. The soft look still shows for a roll or two after turning back, and for part of the way on a machine half as quick as a laptop that rolls without a stop.

| Picture | What |
|---|---|
| `now/going-in-today-and-new.png` | today, new, truth; a roll about every second |
| `now/going-in-without-a-stop.png` | new above, truth below; five rolls a second |
| `now/browser-in-and-out.jpg`, `browser-today.jpg` | the built page in a real browser, no page errors |
| `now/page-in-and-out.mp4` (25 s), `page-slow-stopped-and-turned.mp4` (68 s) | films, another galaxy, a star in three clouds |

Two faults showed only in the real browser and in the films, and are mended with checks: every sun behind the gas was a black disc; and a picture of several clouds was cut off straight.

**The flat blue sheet** is a wall of dust in the shade, close by. It has its own folds now, but gently: stronger, and the check "no cut" goes red.

**Which commit cures today's melting by itself:** none that is small. It takes all of the pictures made ahead.

## 2. The wheel's aim
With no sun and not the heart under the pointer, a roll goes to the nearest cloud whose round is under it, and what is pointed at stays under the pointer. In a star-birth cloud the wheel then takes one of the cloud's own suns; through a dark one it goes straight on and out on the other side.
- Suns still go first, as ordered. From far off there is nearly always one within 6 cells of the pointer, so a cloud is taken only once it is large enough to point past them.
- While the pointer rests, the cloud stays what is meant, however long one waits between two rolls. That is new.

## 3. A dark cloud
Before you black, with a thin rim; in it a faint haze, brown toward the side most of the galaxy's light comes from and bluer aside; stars go out and come back. All its light is the galaxy's. In it the eye opens 2.6 times.
- `now/dark-today-and-new.png` (today, new, truth), `now/browser-through-a-dark-cloud.jpg` (from before the last changes).
- The rim is brown or grey by the light that falls there.

## Checks
`node Temp/check-omega-nebula-near.cjs` (27 lines) and `node Temp/check-omega-cloud-road.cjs` (3 lines): all hold.

| Asked | Found |
|---|---|
| No hole where there is gas | at the worst 6% of the bright gas missing (8 allowed) |
| Nothing drawn out, against the truth | at the worst 62% other (80 allowed; the galaxy's light, which the truth lacks, is in that); the old picture held on to: 229% |
| No fog | threads and skins stand out 80 and 91% as much as they truly do (55 wanted); the soft look alone 40% |
| The aim, ten clouds | 10 of 10 within 3 cells down to half their size; with the old landing 0 of 10 |
| Dark | never plain black for more than 2 rolls on end; without the galaxy's light 0 |
| No jump | between two rolls no part leaps to over 2.5 times its change just before |

New planted faults, each seen red: `held`, `fog`, `plain`, `floor`, `discs`, `alone`, `pops`; for the aim `lands`, `off`, `stuck`.

- Not measured by itself: "no cell drawn out to more than twice its size". The comparison with the truth stands for it.
- The limits for fog, for "other than the truth" and for the jump are mine, set after seeing the numbers. The clouds' two older checks run with the switches off.
- Also green: `npm run verify` and `check-omega-nebula-live` on the last code; `check-omega-nebulae` and `check-omega-rolls` (19,232 rolls at random, the new aim off) on an earlier state of today. The rest of the suite was not run.

## What it costs
The page's part, on the rented computer (**no verdict**), way in, inside and out, today and new in turns:

| Window | today, middle picture | new | one in twenty, today and new | slowest, today and new |
|---|---|---|---|---|
| 384 x 216 | 8.4 ms | 11.3 | 13.1, 21.1 | 45, 53 |
| 480 x 258 | 15.4 | 16.2 | 23.2, 29.8 | 46, 70 |
| 600 x 323 | 12.9 | 18.3 | 21.3, 40.9 | 53, 60 |

The bar is 14, 18 and 35 ms. **The new page meets it here only for the middle picture in the small window.** Today's page misses the slowest picture in all three windows, and more in the larger two. The helper needs some 0.5 to 2 s for a picture made ahead and works on in a roll, which today it does not; this tool does not count what that takes from the page.

At home, laptop alone, about five minutes: `node Temp/nebula-near/ride-speed.cjs`
With the helper at work beside the page, about seven: `node Temp/NEBULAE/laptop.cjs -- ../nebula-near/speed.cjs which=1 cycle=60 say=1`

## Not done, or not right
- **One still of the row is a roll behind** (0.32): just past a wall of dust the page still shows what stood before it.
- In quick rolls one picture gives way to the next within some six pictures; one sees it if one looks for it.
- The very quickest rolls get coarser pictures, four to five cells a dot. Near walls inside are still mist without much of a face.
- One star-birth cloud was held against the truth still by still; the films show another galaxy; the aim was tried in four.
- A cycle of ten minutes was not ridden: a cloud ages quickly there, and pictures made ahead grow old.
- `scripts/drive-omega-nebulae.cjs` never got into a galaxy on this computer. I did not look into it and used `Temp/nebula-near/browser.cjs` instead.
- Guest lamps (a dead sun's light on a cloud near it) are not joined here.

## Tools
In `Temp/nebula-near/`: `ride.cjs` (the ride without a browser; `truth=30,31` for what a still should be), `ride-look.cjs` (rides side by side), `stage.cjs` (what one picture made ahead costs), `worn.cjs` (how long a picture holds), `ride-speed.cjs`, `browser.cjs` (a real browser, in a throwaway copy only).
