# INTO THE ROPE: rolled into the map, the web opens instead of fading out
Branch `claude/into-the-rope`, from `claude/one-more-roll` (554e23b4f or newer: the web, its helper, the map taken apart, growth 1) with the newest `main` merged in. One switch, `UNDER.on`, **off** in the last commit; `?journey=under` for one tab.

**One will see:** the map as always. Rolled in, its threads don't thin into scratches: they turn into ropes, the ropes into strands, the strands into hairs, crisp, with true black between them. Near strands slide past at the sides. The galaxy one steers at hangs on one of them all the way.

**Today:** from the fifth roll (zoom 3) to the map's end (zoom 48) the threads go out and nothing takes their place: some fourteen rolls, the last nine 99 in 100 black.

## The idea: the map stays in charge, the web lies UNDER it
Nothing of the map's hand changes: its camera, wheel, pointer, words, clicks, falls and holes go on as they are, on the same galaxies in the same places. Only what is drawn BEHIND the galaxies changes. So no way out past the map, no turning and no list of all galaxies is needed first.
Zoom 3 to 48 is a third to a 48th of a map: **the web's depths 2, 3 and 4.** Nothing finer.

## The law that ties them: THE MAP SAYS WHERE ACROSS, THE WEB SAYS HOW DEEP
Map and web lie 3 cells apart in the middle at the whole map. Sixteen times nearer that is 48 cells, and the galaxy would hang in a hollow. So:
1. **Across, the web is bent to the map; the galaxies never move.** Each of the map's galaxies on a thread has a piece of the web's thread that is its own, chosen ONCE a cycle: the nearest thick one within some 8 cells. The way from the one to the other, smoothed over its neighbours, is added to the web's cloth near the map's plane and dies away with depth.
2. **Finer with each depth.** What is left over is smoothed over a smaller piece when the next patch is made, for the galaxies in that patch, so that at each depth they stand on its strands. It comes in with the patch, as its finer threads do.
3. **Loose galaxies bend nothing at the first depths:** they stand in hollows on the map as well. From depth 3 on the nearest hair of the hollow comes to them.
4. **How deep:** from zoom 2 on the map already sets its galaxies at heights of their own (`lift.ts`). `keepLifts` is the door for true ones: give it the depth of each one's thread. Put in only while the view is at zoom 2 or farther out, where heights don't show.
5. **One camera:** the map's. Its picture is as wide as it is far off; the web's own lens is narrower (`LENS` 0.42). Use the map's (`Eye.lens`, `liftView`).

## First: does it hold? (push, go on while it is looked at)
On a bench, one grown moment (27:00), three galaxies on threads and one in a hollow:
- **A still each at zoom 1, 4, 16 and 48**, the map's galaxies over the web, unbent above, bent below. `stills/bent.png`.
- **Numbers:** how far the steered one and the others in the window stand from the nearest strand, in cells at 600 x 323. Good: the steered one within 3 at every zoom, of the others on threads nine in ten within 8.
- **Does the bend tear?** Nowhere is cloth drawn or pressed by more than a quarter through it, no thread broken, none doubled. If it tears: smooth it wider and say what distance is left. If it can't be had: each galaxy glides from the map's place to its thread's between zoom 1.5 and 6, for the eye AND for the pointer, and never against the way everything streams outward. Say so before building that.

## Then
1. **The change-over:** the map's unseen dust (`drawUnseen`) goes out as the web comes up, both by zoom alone, from 1.5 to 4. A thread of the one lies on a thread of the other all through, and the light in the picture doesn't sag at any roll.
2. **In the page:** one call in `sim.ts` before the galaxies are drawn (`renderPane`, after the picture is cleared), one share on `drawUnseen`. Everything else in files of your own.
3. **Which patch:** the one under the pointer. Depth 2 is made while one still rests at the map; the next one when one is half a depth before it. A patch that is late never slows the wheel and never leaves black: the coarser cloth stays, soft, and the finer one comes up in it over a second and a half.
4. **What closes round one:** the layer reaches from about a fifth of the way to the steered place to three times it. Near strands are crisp, dimmer, and leave at the sides; what is far hardly moves.
5. **Colour:** a galaxy one can tell apart has its own; the web goes violet, rose, gold by thickness (`docs/lanes/one-more-roll/FEEDBACK.md`, "One matter, one ink").
6. **The crisp cloth.** Begin with the patches that are there (`web-hairs.ts`), behind ONE narrow door: a place, a depth, a minute, a bend in; light and thickness for each cell out. `claude/web-fidelity` makes the same three depths look like the originals; when it says ready, it goes in behind that door and nothing else changes.

**When there is no web** (before 4:48, from 36:00 on, the helper not ready or failed, a way of seeing other than the usual one): today's picture, cell for cell.

## Hold
- At zoom 1 nothing changes, not one cell. Every name, click, fall and hole answers at every zoom as with the switch off.
- Cost, in all three windows, 384 x 216, 480 x 258, 600 x 323: 14 ms in the middle, 18 at the longest, or 5 in 100 over today where today is over it. On paper it is above that (the map some 6, a patch 9 to 13): the dust that goes out pays for a part. If that isn't enough: fewer points while one moves, all of them at rest. Say the numbers early.
- Motion off: a still a roll. The same picture in every browser.

## Prove (each with a planted fault, seen red)
| Claim | Fault |
|---|---|
| Off: `main`, cell for cell; on, at zoom 1: the same | web a hundredth in at zoom 1 |
| Every roll from 3 to 48, in and out, three ages, three galaxies: the steered one within 3 cells of a strand | the bend left out |
| No roll emptier than the one before by more than a tenth; under 90 in 100 cells black at each | the patches left out |
| The pointer names the same galaxy at the same cell, on and off (1,000 places, zoom 1 to 48) | places moved, pointer not |
| No leap while a patch comes in or the hour runs on (`leaps.cjs`) | a patch at once instead of rising |

**Show:** all rolls from 1 to 48 on one sheet, today above, new below, young, grown and old; then a film of 20 s, in and out, near-black, under 25 MB. Look at every picture at full size first.

## Files
Yours: `under-*.ts` (new). Small and named in the report: `sim.ts` (the two places above), `web-thread.ts`, `web.worker.ts`, `web-hairs.ts`, `web-moment.ts` (the bend). Not `dive.ts`, not `block-*.ts`, not `web-zoom*.ts`, `web-net.ts`, `zoom.c` (other lanes'). `lift.ts`: only `keepLifts`, called.

Rules: `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`; the reports of web-hairs and one-more-roll first. Never push `main`, no pull request, no database, no artwork by code: this is a simulation drawn in dots. `Temp/` files by name with `git add -f`. Read `docs/lanes/into-the-rope/FEEDBACK.md` on `main` at each push. `npm run verify`, again in a fresh clone. Red twice on one thing: STOPPED, and why. `REPORT.md` short, what isn't right first. Last commit: `INTO THE ROPE READY`.

**Not in it:** the leap after zoom 48. **Not tried:** all of this is read from the code; the bend is the weakest guess, hence it comes first.
