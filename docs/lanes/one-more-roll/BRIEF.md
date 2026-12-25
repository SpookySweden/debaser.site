# ONE MORE ROLL OUT: past the whole map into the web, and home again
Branch `claude/one-more-roll`, cut from `claude/web-hairs` (dde817b77) with the newest `main` merged in. One switch, `JOURNEY.out`, **off** in the last commit; `?journey=out` turns it on for one tab. `?journey=1` stays as it is.

**One will see:** the page opens on the map, as always. Rolled out as far as it goes, or after W, the whole map fills the window. **One more roll, which did nothing until now:** the map begins to shrink. Its galaxies stay where they are, get smaller and closer. Beside it, before it and behind it more web comes, the same web going on. Soon the window is full of it. At last it hangs in black as a shape, soft at its edge, and the right button turns it. Rolling in leads back the same way, and at the end the map stands there, cell for cell as it was left.

**Why this first:** it only adds. Nothing on the map changes, and whoever never rolls further never loads a byte of it.

**Why it is not yet so:** the web is there (`?journey=1`), but it comes OVER the map by a dither, from a camera of its own, with galaxies of its own. That is a swap. Here it is one camera, and the map's own dots go with it.

## Before anything large: do the two lie on each other?
The map gathers by `movesAt` in `rails.ts`; the web, strands and all, by the same law times `GROW` = 2 (`web-cloth.ts`). So they do not. (Whoever changes it changes the look of the ropes too: show one rope beside `docs/lanes/web-hairs/stills/rope.png`.)
1. **Count it.** The whole map, square on, cycle 480 or later (the gentle map's), at 10:00, 20:00, 27:00 and 35:00: how far is each of the map's 18,050 galaxies from the nearest lit thread of the web at depth 0? Middle, and nine in ten, in cells at 600 x 323. Once with `GROW` 2, once with 1. Beside it the same for as many places dealt by dice.
2. **Look at it.** The shape and the filled screen at growth 1 beside 2. If the threads are too few at 1: three small steps up the slope of what lies near by, after the one-step gathering (`hairs.cjs --hull 4` on `claude/think-whole-1224-c49399`, `Temp/WHOLE/`), before giving up on 1.
3. **Push both and stop for a word** (`stills/one-law.png`, the numbers in `REPORT.md`). Good enough: the middle within 3 cells, nine in ten within 8. If it can't be had, say so. The way round is then: each dot glides from the map's place to the web's while one rolls out, by the size of the view alone.

## Then
1. **The way out begins at the whole map.** `survey.ts`, `action`: with the chart standing (`on`), `wheel-out` and `zoom-out` return and do nothing. There it hands over, through one small door in `web-door.ts`. `web-journey.ts` begins with a stand that shows exactly what the chart shows: square on (`turn`, `tip`), the block's plane at depth 0 at the chart's own width and place. No second camera is glided to.
2. **At the first moment the picture is the map's, cell for cell.** From there on, by the size of the view and by nothing else:
   - **the map's dots** are drawn by the web's caster as a list of their own, in the place, colour and light the map gives them (`READINGS_MOST` in `web-cast.ts` leaves room for a list; `askPlaces` is the door if they must move). They never go out. They become the crowd one sees from afar;
   - **the depth is let in:** at first only a layer as thin as the map, then more before and behind it. By about one and a half times the map's width all of it. Nothing between the eye and the map may cover it at the start;
   - **the map's own dust** thins as the web's threads come up in the same places;
   - **the strip where the chart shows the map again** (at most 12 in 100 of a side): its dots thin away as the true neighbours come up.
3. **The lane's own galaxies** (`seatsOf`) come in outside the block, and inside it only where no dot of the map is within two cells. (Next step: one list for all. Leave a clear place for it.)
4. **Home again.** Rolling in, wherever one points, one is square on again and at the chart when the block fills the window, and it stands as it was left. W from anywhere out there: the same way, in about a second. ESC the same.
5. **The left button slides** what one looks at. (Today it does nothing out there, and it is the first thing a hand does.) At the shape it glides back to the middle.
6. **The hour.** The web is there from 4:48 to 36:00. Outside of that the roll does nothing, as today. Whoever is out at 35:40 is brought home, by the way they came, before 36:00.
7. **Made when it is wanted.** Fetching and gathering begin when the chart has stood for a second, not before. Not ready at the roll: the map gives by a twentieth of its width and holds softly, and goes on by itself once the web is there. A minute after one is home again the helper ends and its memory goes.
8. **The cost.** The dearest picture is the web filling the screen, about twice the map's (11.2 ms beside 5.8 at 384 x 216, 13.4 beside 6.4 at 600 x 323, on a slow machine). It is still drawn the old way. Draw it the strands' way: each mark a short line along its thread, a third of the points. **The bar: one and a half times the map in all three windows, at a cycle of 10 minutes too, none over 16.7 ms.** While the web fills the picture the map is not drawn, and the helpers of the galaxies and the clouds rest.

**Not in this lane:** strands and hairs, pointing at a galaxy out there, turning the map itself, anything after 36:00.

## Hold
Points, never blur; true black hollows. Violet, rose and gold for the web; the map's dots keep the map's colours. The same for everybody. Words: the one line at the shape, once (`SAID`). Motion off: a still a step, nothing glides.

## Show
First within the hours of the first number: a sheet of six, the way out at 27:00: the map · 1.1 · 1.4 · 2 · 2.8 · the shape. Then a film of 25 s, out and in again, with one slow quarter turn at the shape; near-black, under 25 MB. Look at every picture between 1 and 1.4 at full size.

## Prove (each with a planted fault, seen red)
| Claim | Fault |
|---|---|
| Switch off: main's picture, cell for cell, and no file of the web fetched | fetch it at the start |
| The first picture of the way out is the chart's, cell for cell; and so is the last one home | the web's eye a hundredth beside |
| No dot of the map goes out or leaps on the way: each at most a cell and a half from where the last picture and the roll put it | draw them from the web's places |
| No leap, no mere grain (`Temp/WEB-HAIRS/leaps.cjs` on the film) | the old dither of 45 steps |
| Nobody gets there without rolling: W, a click, a saved scene and the page's start all lead to the map | W straight to the shape |
| The hour: at 4:00 and 37:00 the roll does nothing; out at 35:30, home by 36:00 | leave the end out |

`Temp/check-omega-web-depth.cjs` and the checks of the whole map stay green. Checks about a minute. `npm run verify`, again in a fresh clone.

## Files
Yours: `web-journey.ts`, `web-eye.ts`, `web-cast.ts`, `web-door.ts`, `web-words.ts`, `OmegaJourney.tsx`, new files `out-*.ts`; and in `survey.ts` the two places named above. `web-cloth.ts` for the growth alone. **Read only:** `sim.ts`, `dive.ts`, `rails.ts`, `block*.ts`, all of `hearth*`. What you must change there: say so first.

Rules: `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`; the lane's own `docs/lanes/web-hairs/REPORT.md` first. Never push `main`, no pull request, no database, no artwork by code: this is a simulation drawn in dots. New files under `Temp/` by name with `git add -f`. Read `docs/lanes/one-more-roll/FEEDBACK.md` on `main` whenever you push. Red twice on one thing: last commit STOPPED, and why. `REPORT.md` short, what isn't right first. Last commit: `ONE MORE ROLL OUT READY`.

**Not tried by whoever wrote this:** all of it is read from the code. The numbers for "good enough" in the first part are judged by eye from the size of a cell, not measured.
