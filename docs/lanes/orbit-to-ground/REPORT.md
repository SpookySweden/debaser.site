# ORBIT TO GROUND: report

## The landing on main (27 December 2026, on 3cdc75f6e; from "For the owner" on it is the lane's own report of the 26th)
**What landed:** the glide in and out, the day side, and the land on the ball that jumped with each roll (75a165c20). For everybody, no switch. **What did not:** the clouds (`ada2f89c7`, needs the land of the hour).

**What isn't right**
- Points 1, 2 and 4 below stand as they are (the swirl of up to 9 degrees a picture for whoever rolls hard as he arrives; the upright on the way out goes by a clock; ground that comes late). Point 3 is mended.
- Not timed on the laptop; the way back up was not timed anywhere. The times were taken before the four mends below.
- The real page's pictures lie too far apart to show a jump of one picture: that rests on the check and the strips.

**Mended while landing** (the first three found by the fresh read; `Temp/check-orbit-poles.cjs`, each with its plant):
- a small world without ground (an anomaly) was let down 15 rows for a camera that never takes it;
- left over a pole and rolled in again, the view turned by 9 degrees in one picture;
- over a pole any arrow key made it leap by 12 degrees;
- over the pole of a world that keeps one face to its sun, the view's own way back began with a leap of 12.

**The land on the ball** had no check: `Temp/check-orbit-land-still.cjs`: 0.0 of 100 cells are another for a roll sent, 50 to 64 with the line as it was.
**Times:** 12 pairs beside main by turns, helpers alive: middle 9.0 / 9.0 ms, one in twenty 20.0 / 19.7, pictures over 35 ms a ride 26.3 / 23.3. NOT A MISS.
**Checks,** on the join with ONE LIGHT and WORLDS LET GO (151e3da47): types, lint, tokens, build; 257 of the 258 checks it can affect; the four of its own and `check-terrain-let-go`, every plant caught. The one red, `check-record-alive`, is red on main too (SAME, level 8); its stopwatch (PAGE) read 1.096 ms one in a thousand where 1 is allowed. Twelve affected checks stay at home; of them only the build's own was run.
**Looked at,** with ONE LIGHT and EVEN WHEEL on: strips round the hand-over, before and now (`Temp/orbit-to-ground/strip.cjs`: 120 to 135 in one picture before, by degrees now), and two worlds ridden down and back in the real page by the mouse's wheel (`page.cjs`): no error, every way to its end.
**For the owner to look at:** `film/ball-to-land-523.mp4` and `film/ball-to-land-505.mp4`, six seconds each, thirty pictures a second, from the ball to the land by day; `film/before-above-now-below-523.png`, the very scene of the brief: above the ball drops in the last picture, below it doesn't. All switches are as they were.

## What isn't right
1. **Rolled in while the view still swings round to the world, the picture still turns about its own middle for up to half a second, by up to 9 degrees in one picture.** The look itself turns by 2.4 at the most (99 before). What turns is the upright: the look passes nearly straight overhead there (76 degrees up) and the orbit's camera holds the world upright. Only for whoever rolls hard during the last moments of the flight, down to 1.03 radii before he has arrived; he would see it as a short swirl, not as a cut. Judged by numbers and not filmed.
2. **Coming out, the picture is still turned upright by a clock** (40 steps and more; `cyclical/road.ts`, `turnCamera`): the ground lets the world lie any way round, the orbit doesn't. The ball goes up to some 15 cells aside meanwhile, never more than 2 rows a picture beside its growth. Not this lane's file; so "the same backwards" holds for the ball's place by its size only once that turn is over.
3. **The ball's own drawing still takes a small step with each roll:** the sheet it is drawn from is told how far off the wheel has SENT the eye, not where it is (`draw-bodies.ts`, `away = followedAway / ahead`). That was the clouds' fault too. For land and sea it is read off the code, not measured; whoever keeps that file should look.
4. **Whose ground comes late** (rolled in so fast that the world isn't made yet) has some 15 rows eased over a third of a second as it comes, by a spring, not by size. Not seen in any ride here.
5. **Rolled in before the new land has come over today's ball,** today's clouds go with the patches of that exchange, which is a clock's (`land-for-all-on.ts`). Not touched.
6. With the switches off today's clouds don't go out: they are there on both sides of the hand-over, as before.

## What it was
1. **The drop: today's own page, every switch off, 18 worlds of 18 tried.** The orbit keeps the ball in the middle of the bare patch, row 120 of 270 with a bar at the page's foot; the ground's camera never looks under the ball's middle (`terrain/camera.ts` `tiltOf` ends at 0), so it had it at 135 at once. With a window open it was 61 rows. Where the bare patch lies under the middle nothing ever jumped, and nothing was changed.
   **Now** the height goes by how large the ball is, before the ground takes over, never by more than two thirds of what its rim grows. The tilt the ground's camera got from it is kept, so the land lies where it lay.
2. **Coming out it was thrown aside as well,** 2 to 5 cells, over a pole 44: the look stood still for that picture while the place went on, and near a pole the place leapt up to 13 degrees to where a hand may tip it. Now the picture of the hand-over is from the very side the last one was.
3. **The leap at the day side was the same hand-over, another thing it forgot:** it took the camera over in the middle of the view's turn and dropped what was left of it. It waits for the view now.
4. **The clouds** had a law by the ball's distance already, but were told where the wheel was sending the eye: each roll took its share in one picture (light 240, 194, 64, none). Now by the ball's true size: 240, 231, 216, 168, 134, 95, 69, 41, 24, none at 2.45 radii. It is one line and one small function in `land-for-all-clouds.ts`; it goes with that file when the new clouds are in.

## What can land by itself, in this order
| Commits | What | Needs |
|---|---|---|
| `716bedfd2`, `c10c4c202` | the glide, in and out, for visitors | `main` alone |
| the two code lines of `55a29a030`, with `Temp/check-orbit-day-side.cjs` from `68736cff1` | the day side; its check uses `Temp/orbit-to-ground/lib.cjs` | stands on the two above |
| `ada2f89c7` | the clouds | the land of the hour (not on `main`) |

`55a29a030` also changed the glide's check; `68736cff1` put that back as it was handed over. So for the second landing take the code from `55a29a030` and the check from `68736cff1`.

## Claims
| Claim | On 9f66740e7 | Now |
|---|---|---|
| GLIDES: beside its growth the middle moves by 2 rows at the most; 523, 505, 502, day and night, 1, 2 and 5 rolls a second, in and out, even wheel off and on, 84 rides | 12 to 59 rows, red on each world | 1.64 at the most |
| STANDS: stopped half way, two seconds later | 0 (one stood on one side of the jump) | 0.002 rows |
| FAR, by place: far ball and ground beside 9f66740e7's | | 0.004 rows |
| The same in cells, switches off, 480 x 270 | | far 0; ground 0, 4 and 181 of 129,600 at the most, the 181 in the few pictures just after the hand-over (2.36 to 2.16 radii), none lower |
| SWING: rolled in as one arrives | 99.5 degrees | look 2.4, whole picture 9 |
| Clouds: one size, one lightness; a roll's share at a stroke | 73 of 100 apart; 39 at a stroke | 0.8; 0.4 |
Growth's share is counted as two thirds of what the rim grows. Planted and seen: the old hand-over, a jump of 4 rows, a glide by the clock, one that begins too early, a hand-over that doesn't wait, clouds asked by the wheel's aim.

`node Temp/check-orbit-to-ground.cjs --plants`, `node Temp/check-orbit-day-side.cjs --plants`, `node Temp/check-orbit-clouds.cjs --plants`; the film `node Temp/orbit-to-ground/film.cjs 523 <folder> --f 0.4426` (its land first: `node Temp/land-for-all/hour.cjs 523`).

## Not checked
No real card has drawn it: the films are from a processor imitating one, and nothing is said about speed. No hand on a mouse: the wheel is the script's. The films begin with the ball put at 4.6 radii, not flown to.

## The older checks (at `d6bef8268`'s code)
`npm run verify` passes (types, lint, build). Green: rolls, even wheel, near ways, pause view, mark live, hole far, ground words, STARFIELDPLUS in OMEGA, terrain, both storms, turns on the ground, and this lane's three. **Two are red, and red the same way on 9f66740e7, run beside it here:** `check-starfieldplus-descent` (a pinned print of the groundwork), and LEAP's early case in `check-land-for-all` (the bank isn't reached when one rolls in before the land is ready: land-for-all's report, 23). In that case the leap on the flight is 2.40 degrees now, 10.3 there.
