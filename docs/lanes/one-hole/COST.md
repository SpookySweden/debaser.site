# One hole in the ending: where the time goes, and what kernels bring

For `claude/one-hole`, commit `99dd63e00`. Code of the trial: branch `claude/one-hole-cost`, folder `Temp/one-hole-try/`.

**In short.** Three small kernels take away a half to two thirds of what one hole adds at 46:00, and not one cell changes. That alone does not land it, for two reasons:
- With the kernels the ending still costs 1.5 to 1.9 times what it costs drawn out without one hole.
- **The drawn-out ending is itself new, and dear.** The ending that is live takes 4 ms; drawn out it takes 18, before any one hole. The "three to three and a half times" in the lane's report is against the drawn-out one.

Milliseconds a picture, middle / 95th in 100. All four by turns on one computer, each row on another, so compare only along a row:

("Live today" is this branch with both its switches off, which by the lane's own proof draws what main draws.)

| Size, moment | Live today | Drawn out, without one hole | With one hole | With one hole and the three kernels |
|---|---|---|---|---|
| 600 x 323, 46:00 | 4.0 / 10.9 | 18.4 / 23.3 | 47.2 / 54.9 | **28.1 / 31.6** |
| 480 x 258, 46:00 | 3.4 / 7.7 | 12.1 / 13.9 | 35.7 / 43.8 | **23.1 / 26.8** |
| 384 x 216, 46:00 | 3.5 / 8.5 | 13.2 / 15.6 | 38.3 / 42.3 | **24.4 / 25.8** |
| 600 x 323, 47:48 | 4.0 / 10.0 | 19.9 / 25.5 | 46.1 / 52.0 | **31.6 / 35.4** |
| 600 x 323, 50:12 | 1.9 / 3.0 | 10.5 / 12.3 | 24.4 / 31.2 | **18.2 / 23.9** |

The limit is 14 / 18 on a laptop, which is slower than these computers. Even with the kernels it is over.

## Where it goes (600 x 323, 46:00, drawing only, on a slower computer: 25 ms drawn out without one hole, 62 with it)

| Part | Without | With | Why |
|---|---|---|---|
| Stars of the rings (`ringOf`, `starsOf`) | - | 23.0 | 378 holes; 35,300 swallowed galaxies looked at, 15,300 worked out, 33,300 dots |
| The dust (`dustOf`) | 14.9 | 15.2 | every grain with all its copies, most of them off the picture. Not one hole's doing, but the drawing out's |
| Bending (`bendCells`; without: `bendSky`) | 3.5 | 11.7 | the holes' squares overlap: 770,000 cells, four screens; and 3.1 million cells copied for it |
| Where the holes are (`onesOf`) | - | 3.7 | the same places and shares asked for again and again |
| Single galaxies behind a hole | - | 2.3 | 4,900 of them, 22,300 holes looked at for them |
| The glow of a meal (`eats`) | 3.9 | - | replaced by the rings |

## What each kernel brings, alone (same size, moment and computer)

| Kernel | Before | After | |
|---|---|---|---|
| Stars | 64.5 | 49.6 | the largest; also the most work (about 80 dense lines of C) |
| Dust | 63.9 | 53.9 | **helps the drawn-out ending without one hole as well: 18.8 to 12.4 on another computer** |
| Bending | 63.0 | 58.0 | only the second version, `bend4`; the first brought 2 ms |
| All three | 63.6 | 36.3 | |

## How to build them
1. Order: dust (it is the dearest part of the drawn-out ending whether one hole comes or not), stars, bending.
2. The pattern is on main: `cyclical/slide.ts` with `slide-kernel.ts`. The kernel stands as text in a `.ts` file, the plain code stays beside it and draws where a browser has none, and a check draws both ways and compares.
3. **Dust:** ask the table of falls first which copies can reach the picture at all, and leave the others out. Without a kernel that alone brought 61 to 58; the kernel does it too.
4. **Stars:** the kernel picks the galaxies still to be seen and works out their dots; ink, size and "is it one with another" are still asked of the map in between. The edge's pull is in the kernel; two holes that are meeting still go the old way.
5. **Bending:** four cells at a time, and never a branch on whether a cell is empty; that guess is what costs. Copy only the hole's own square, not whole rows.
6. Only + - * / and roots, in doubles, in the order the code has them now. A changed order changes cells.

## What is left then (24 ms on another computer, 600 x 323, 46:00)
Stars 7.2, bending 5.5, dust 2.8, places of the holes 2.5, the step 1.5, single galaxies behind 1.4.
- **Same cells, read but not tried:** `holesAt` keeps one moment only, so a question about another moment throws the kept one away and all holes are worked out again. Keep two or three. At most 1 to 2 ms.
- **Not the same cells, so for whoever judges the look:** fewer dots a ring (`STARS`), rings only from a certain size up, or bending only for the holes large enough to show it. Without one of these it will not come under the limit; and the drawn-out ending without one hole needs a look of its own.

## Not proved
- One universe (456), so one side the dark comes from; three moments of the ending; 90 pictures each time, every cell compared.
- No real browser, and no computer like the owner's. These are GitHub's computers.
- The live map (about twice as dear with one hole, by the lane's own table) was not tried. Its bending also thins the dust out (`thins`), which these kernels do not do.
- The trial takes some 30 MB for its table of stars. To be trimmed before it goes on a page.
