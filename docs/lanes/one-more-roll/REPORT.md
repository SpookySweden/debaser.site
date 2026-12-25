# NOW BEING DONE (25 December, after the entries of 08:46Z and 09:23Z): the finer far lattice, growth 2 for all
**In the shared code:** lattice A 256 each way, B gone, one `GROW` = 2, `GROW_OUT` gone, every cloth drawn together as it is gathered (`web-gather.ts`), the reading hard. The waves come from `makeRipples` itself, the finer ones bent to the block.
**The shape at 15:00, 27:00, 35:00 (from above), cycle 480:** `stills/fine-hours.png`: left growth 1 fine, middle GROWTH 2 FINE, right growth 2 on the old lattices; all as light, about the same middle.
| a thread runs on, cells at 600 x 323 (two sides) | 15:00 | 27:00 | 35:00 |
|---|---|---|---|
| growth 2, old lattices | 50, 50 | 46, 55 | 52, 44 |
| growth 1, fine | 38, 37 | 44, 46 | 43, 42 |
| **growth 2, fine (taken)** | 48, 54 | 47, 41 | 47, 40 |
| growth 2, fine, not drawn together | 37, 42 | 57, 50 | |

**Drawing together was a cure for growth 1. At growth 2 it is a matter of taste:** with it the threads are smoother and the knots tighter, without it they are frayed, and run on longer at 27:00 and shorter at 15:00. It costs 2.0 s of every moment. I keep it, as the word stands; say so if it should go.
**What a moment costs** (plain node, nothing beside it, cycle 480): **6.2 s: 4.95 to gather, 1.25 to read** (before: 4.0 to 5.8 and 1.5 to 1.9, with a third of the points). Both kernels now work in one memory, the reading goes through the cloth once. 5.3 million points. The process stands at 840 MB, 760 before. That is over 5 s: moments lie farther apart by themselves (`web.pace`), nothing got coarser. What is made once a cycle takes 19 to 22 s, 15 before.
At growth 2 the fine cloth would give over 8 million points where a picture draws 340,000: one fallen piece in four is read, worth four (`some`).

# ONE MORE ROLL OUT: report
Branch `claude/one-more-roll`, seen with `?journey=out` alone; the switch `JOURNEY.out` is off. Look first: `film/out-and-home.mp4` (25 s, out and in again, a quarter turn at the shape), `stills/six.png`, `stills/near.png` (1.03 to 1.4), `stills/one-law.png`.

## What isn't right
1. **No word came on the first question** (looked for on `main` for an hour and after). I took the way the numbers favour: growth 1. It is one number, `GROW_OUT`, and `?journey=1` keeps its 2.
2. **Nine in ten within 8 cells is not had, and can't be** (below): the middle one is within 3, nine in ten within 13 to 15.
3. **The map stays a flat sheet out there.** Turned by a quarter its galaxies stand in a few thin gold lines at one side of the shape. They get less light the more they are seen from the side, but one sees that they lie in a plane. The cure is the next step, one list for all galaxies; its place is `clearSeats` in `out-web.ts`.
4. **The six pictures at 2 and more: the web ends.** The box is two maps wide, so the window is full of web up to about 1.8 times the map; at 2 its sides already grow dim.
5. **The wait.** On this machine the web is there 8 to 20 s after the whole map stands (15 to 19 s in Chrome with a development server beside it). Till then the map gives by a twentieth and holds. No words say why.
6. **One picture is shown twice on the way home**, as the map's dust is drawn afresh before it shows: a sixtieth of a second. In the film none stands.
7. **The windows, the dock and the bars step aside while one is out**, as for the block and `?journey=1`, and are back at the map. The brief doesn't say it; with them open nothing of the shape was to be seen. The map holds its place meanwhile.
8. **The hour is reckoned for a cycle of 10 minutes or longer.** At a much shorter one the way home (one second) could end after 36:00; then the map is simply there at once.
9. **Outside the files named as mine:** `web-points.ts`, `web-points-fast.ts` (two optional settings of a reading), `web-paint.ts` (five optional ones of a look), `web-moment.ts`, `web-thread.ts` (`out`), and the kernels' sources. Left out, everything is as before. `survey.ts` is not touched at all: the roll is caught at the door before it.
10. **Seen in passing, not mended:** in `?journey=1` the page never asks for the lives of its own galaxies (`web-journey.ts`, `places` without `dice`), so those of the shape do not light and age by the hour there. Here they do.
11. **Not seen** in Firefox or Safari, on a graphics card, on the live site, or by a person's own hand. The whole suite was not run.

## Do the map and the web lie on each other?
**With growth 1, yes; with 2, no.** `stills/one-law.png`: left 1, right 2. Top: the thin layer the map lies in, with the map's own galaxies on it (light blue). Middle: the shape. Foot: the filled screen.

How far a galaxy of the map is from the nearest lit thread at depth 0, in cells at 600 x 323; cycle 480; the middle one / nine in ten. Lit is the thickest 12 in 100 of the cells, within a hundredth of a map of depth 0.
| | 10:00 | 20:00 | 27:00 | 35:00 |
|---|---|---|---|---|
| growth 2 | 4.5 / 20 | 5.0 / 23 | 5.0 / 23 | 5.7 / 25 |
| growth 1 | 3.0 / 16 | 2.8 / 14 | 2.8 / 14 | 3.0 / 15 |
| growth 1, drawn together (taken) | 3.2 / 15 | 3.0 / 13 | 3.0 / 14 | 3.2 / 14 |
| dealt by dice, growth 1 | 8 / 26 | 8 / 28 | 8 / 28 | 8 / 27 |
| the map's galaxies from THE MAP'S OWN dust | 0 / 18 | 0 / 14 | 0 / 13 | 0 / 14 |

The last row is why nine in ten can't be within 8: one galaxy in ten stands in the map's own hollows, 13 to 18 cells from any thread of the map itself. At growth 1 alone the threads were too few; two small steps up the slope of what lies near by (three took them a little off the galaxies) and a softer reading of what has fallen in give enough. It costs the helper 1.3 to 1.9 s a moment. One rope at both growths: `stills/rope-growth.png` (left 1: fewer strands, looser).

## What one sees
One roll past the whole map: it shrinks, its galaxies go along. At first only the thin layer of web about the map is in, in the places of its own dust, which thins as that comes up; by 1.5 all of the depth. Beside the map its own repeat thins away as the true neighbours come. Then the shape, square on at first and a little turned at the last. The right button turns, the left one slides and lets it glide back. W and ESC: home in a second. The points of the web are short lines along their threads, a third as many.

## The cost, here (4 slow processors, nothing beside it; ms, the middle picture; in brackets the longest of 30)
| | the map | 1.02 | 1.2 | 1.35 | 1.45 | 1.6 | 2 | 3 |
|---|---|---|---|---|---|---|---|---|
| 384 x 216 | 5.6 | 6.8 (13) | 6.6 (12) | 5.9 (9) | 4.5 (7) | 7.5 (15) | 7.4 (9) | 5.9 (9) |
| 480 x 258 | 5.2 | 7.5 (14) | 6.9 (12) | 7.5 (10) | 5.9 (9) | 6.7 (13) | 5.6 (9) | 4.2 (5) |
| 600 x 323 | 6.3 | 7.5 (15) | 9.5 (12) | 7.9 (11) | 6.9 (8) | 9.4 (13) | 9.0 (11) | 8.9 (12) |

At most one and a half times the map (1.52 once), none over 16.7. The machine's own pace swings by a third from run to run. **At a cycle of 10 minutes** never dearer than the map itself in the middle (0.5 to 1.0 of it, for the map costs more there); of 336 pictures two were over 16.7, 17 and 24 ms, both in the smallest window, where the map alone had some of 30; 480 x 258 was measured only before the last savings (at most 1.2 of the map, longest 26). The helper is always one moment ahead there: one takes 7 to 8 s and lies a minute of the hour, 10 s, from the next.

## Proved
- `Temp/check-omega-out.cjs`, all claims, 80 s: off is OMEGA's own picture, cell for cell, and no file fetched; the first picture out and the last one home are the chart's (0 cells); laid together from its parts at the web's camera the map is the chart but for 12 to 48 cells; no galaxy of the map goes out or leaps; nobody gets there without rolling; at 4:00 and 37:00 nothing; out at 35:30, home by 35:44, at 60 and at 10 minutes; a minute after, the helper is ended. Its 14 faults (`--plants`) are each seen red, on the last code.
- **The films, picture by picture** (`leaps.cjs`): 0 leaps, no grain in 495 pictures; it stands for 1.1 s, which is the map before the first roll. At rest with the hour running at 10 minutes: none at 1.05, 1.2, 2 and the shape. It was red at 1.2 first (3,507 cells at once as the dust was drawn afresh); mended, now about 400 at most.
- `Temp/ONE-MORE-ROLL/drive.cjs`, the page in Chrome on mock data: out, the line once, both buttons, W, ESC, no error; without the address none of its files.
- `Temp/check-omega-web-depth.cjs` and `Temp/check-omega-survey.cjs` hold.
- `npm run verify` passes; Google's fonts by the repository's own stand-in, for they can't be reached from here.
