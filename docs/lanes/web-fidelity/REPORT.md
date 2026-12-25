# WEB FIDELITY: report
**Not READY.** The numbers held, my eye didn't: I can still tell depths 4 and 5 from their originals. The look of ropes and net now comes from another lane; the engine round it is done and has a door (`DOOR.md`).
Look first: `film/in-and-out-resting.mp4` (66 s, growth 1, the engine itself: in and out, three seconds at each depth), then `stills/five-beside.png` (originals left) and `stills/turned-by-30.png`. **Both stills are of growth 2, made before the word that it is 1.**

## What isn't right
1. **Growth 1 turns six or seven claims of `Temp/check-omega-web-depth.cjs` red** (30 of 36 hold; with 2 all did). All are about the far web and the shape: crumbs, coils, the largest piece, how much of the height the shape fills. That check has growth 1 as its planted fault. One sees it: the shape from outside is dust with a few knots. I left the check as it is: whoever owns the shape must decide.
2. **The five stills were fitted.** For each depth the place was picked among many for the like of its original, and the ink's scale was set at that very view. There all 12 numbers of all five were within a quarter. The same places turned by 30 degrees: 1, 1, 2, 4 and 4 numbers are outside. At growth 1, same places and scale: 1, 1 and 1 at depths 1 to 3, 9 at depth 4, depth 5 not counted. Places and scale want choosing anew once the new cloth is in.
3. **Depth 4** has broad white and yellow strokes where the original is rose brown with thin threads. **Depth 5** shows a cord, not hairs. Where cloth is drawn wide one way only, the net is long streaks.
4. **A picture costs more than one and a half times today's map in most cases** (table). The 14 ms are kept in the small window, not in the large one.
5. **Rolling out quickly after a rest** one sees the last picture as a window in the middle and points round it, for about a second.
6. **The first way in waits:** some 18 s here for the net and the first patch, 5 to 6 s for each after it. In the film (reckoned for a machine twice as quick) the view was behind the hand for 11 of 26 s.
7. Not seen: Firefox, Safari, a graphics card, the live site. The whole suite wasn't run.

## What is new
- **What is small gathers first and is carried by what is large** (`web-net.ts`): one net, gathered once, for all depths and cycles.
- **Pictures of the cloth itself** (`web-still.ts`), made by a helper of its own, asked for ahead, for where the view will be; carried along cell by cell by their own depth; finer at rest. The points only fill what no picture has seen yet.
- **The coarser cloth goes on where the finer ends**; galaxies are carried by the same net and fade with the layer they stand in.
- **The originals' inks,** hot gas and faint galaxies in one pass (`woven` in `kernel.c`).
- Growth is one number: `GROW` in `web-cloth.ts`.

## What it costs here (4 slow processors, growth 2, ms, middle of 55; in brackets against today's map)
| | map | depth 1 | 3 | 5 | at the most, while two pictures and the points are there |
|---|---|---|---|---|---|
| 384 x 216 | 4.6 | 7.6 (1.6) | 8.0 (1.7) | 6.2 (1.4) | 9.7 to 11.4 |
| 480 x 258 | 4.7 | 10.3 (2.2) | 10.8 (2.3) | 11.8 (2.5) | 14.0 to 17.7 |
| 600 x 323 | 9.1 | 15.6 (1.7) | 15.5 (1.7) | 13.3 (1.5) | 18.8 to 21.0 |

Resting costs the same as moving, but one picture in twelve is made. Off the page's thread: the net 11 to 12 s, once; patches at depths 1 to 5 18 (the net with it), 6, 6, 6 and 5 s; a picture at rest 1 to 3 s.

## Proved
- On the last code: lint, tokens and the build pass; `leaps.cjs` on the film: no leap, no grain. The page in Chrome on mock data goes down to depth 5 with no error (before the last one-line change, which only slows the first change-over).
- Before growth 1: `proof.cjs`: turned and turned back, 0 numbers differ; the planted fault (points dealt by matter, no cloth) is red, 5 of 12. `gathers.cjs`: where one piece ends the next begins, 0.00 cells off. `browser.cjs`: Chrome's helper gives the same patches as node, number for number (depth 2; the points and the gathering, not the pictures at rest).
- `check-omega-seeing.cjs` was started and did not finish in the time I gave it: not proved.
