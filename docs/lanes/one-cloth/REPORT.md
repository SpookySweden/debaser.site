# ONE CLOTH: report
Branch `claude/one-cloth`. The switch is off (`JOURNEY.cloth` in `web-words.ts`); an address ending in `?journey=cloth` shows it for one tab. Look first at `film/the-whole-way.mp4` (38 s, out of the engine, by the wheel alone, no key and no address) and `stills/the-whole-way.png` (twelve pictures of it).

## What isn't right
@@NOTRIGHT@@

## What one sees now
By one wheel: the whole hangs in the dark; it comes nearer and fills the window; the map's galaxies come up on its golden threads (the opening view); one thread opens into ropes, those into strands, down to the rope the steered galaxy hangs on, at depth 4.6 where the map's wheel ends; and all of it back out to the whole. All the web in it is the same woven cloth.

| The task | Now |
|---|---|
| 1. One bend | the woven leaves are laid by `bentLeaf` in `under-bend.ts`, the very field the map's threads were found with. The galaxy steered at stands 0 cells from a strand at 0.38, 0.19, 0.10, 0.05, 0.026, 0.013 and 0.007 maps wide; at the whole map the middle one of all galaxies 2.8 cells, places by dice 5.0 |
| 2. One wheel | no jump, no flash: from one picture to the next (20 a second) the light changes by 28 in 100 at the most; every picture has web |
| 3. A piece of the whole | the map is 2 billion light-years wide (`MAP_LY`, `UNIVERSE_LY` in one place). All that lies outside is woven while one only stands at the opening view, galaxies and all, and the first notch out goes at once |
| 4. Cost at 600 x 323 | @@COST@@ |

### The six points of 15:22Z
| Point | Now | The cause |
|---|---|---|
| 1. Panes and a smooth tube in the last rolls | strands to the end, a rope opens into its own | the finer cloth came after one had gone by, and the finest was meant for depth 5.05 while the wheel ends at 4.6: it opens earlier now, by up to 0.45 of a depth |
| 2. In and out not the same | they are | where the pointer rests on a galaxy, that one's patches (depths 2 and 3) are made before the wheel is touched; three needless ones a ride are gone; a patch costs a fifth less; the looms begin with the first leaves of every depth ahead; what still comes late lies as the coarser cloth does at first and goes to its own place in 75 steps |
| 3. A second, paler web over the first | gone | each patch was moved for its galaxy by up to 40 cells; the finer one was made elsewhere. Now a patch is moved by 21 at the most, and the next is made of the cloth that lies there |
| 4. The second crescent under the hole | gone | the hole bends light in from over the window's edge, where there was nothing: with the web on, the picture goes on there as in a mirror (`onward` in `lensing.ts`) |
| 5. The whole brighter and larger | brighter by a third; larger by 7 in 100 only | it filled the window's height already. A third more would cut it off above and below; that is one number (`OUT.near`) |
| 6. Grey, grainy ground | black | what is thinner than a thread gives no light any more (the hollow's term in `kernel.c`) |

Found on the way and mended: a seam where the map's own cloth ends (its rim was measured by two rulers); a picture's edge at the first notch out (a wider one lies under it now); flashes where a picture was left out in a hurry while finer leaves came in; a web that stood round the dark shape at once and not little by little.

## Decisions, and why
- **The opening view's dust is replaced by the woven cloth** in this mode. Two webs over one another is what the feedback calls a second, paler web; one matter is the task. The map's galaxies, holes and marks are untouched, cell for cell but where a hole's bent light takes the web along.
- **`under-strewn.ts` is gone.** Its own header said that it goes when the leaves are bent.
- **`?journey=out` alone keeps its old web, in points**, and so does `?journey=1`: the line can compare. `JOURNEY.cloth` is to take their place.
- **`?journey=cloth` ends where the map's wheel ends.** On to one galaxy is `rope-to-galaxy`'s own switch; it goes on from this cloth (`UnderCloth`, `PANE.left`).
- **The outside is one box, two maps wide, that goes round:** the map's own gathering holds inside it, its own beyond.
- **weave-page's newest (a3ba58c68) is in**, its crumbs' new law with it (`roundish`: round heaps only).

## For the keeper of the line (`docs/lanes/the-web`)
This holds your rounds 5 and 6 (c2e99be72). Joined since: weave-page a3ba58c68. Not in it: rope-to-galaxy after 8f7f11bd5, weave-page's 1cf55d73c.
Lines I touched in files others use:
| File | What |
|---|---|
| `starfieldplus/lensing.ts` | a last word `onward` for `bendSky` and `bendRim`; without it not a cell differs |
| `sim.ts` | the bend is told whether the woven web lies there; `underNow` has one argument less |
| `web-near.ts` | `Told` (the map's eye), `openedTo` (late leaves), `base` (the wider picture beneath), `Made.other`, `depth`, `slid`; `NEAR.inked` |
| `web-cast.ts` | `glide` (inked pictures; `carry` is rope-to-galaxy's own), `Rest.other`; `WOVEN` index 0: thin -0.6, thick 1.9 |
| `web-throw.ts`, `web-still.ts` | `throwRound`, `THROW.beyond`, `THROW.rim`, the helper's inks, `strand` with its depth |
| `web-loom.ts`, `web-thread.ts` | the list's order (first leaves of the depths ahead), `Bend`, the box; `startWeaving` for both ways; `toward` goes through it |
| `web-leaves.ts`, `web-weave.ts`, `web-zoom.ts`, `web-hairs.ts` | depth 0: `perOf`, `boxLeaves`, `boxStars`, `boxRun`, `wideOf(0)` |
| `under-*.ts` | patches are gathered from 220,000 dots (400,000), the bend's squares are 288 to a width (384); a patch is asked for with `slid` |
| `out-view.ts`, `out-journey.ts`, `out-map.ts` | `CLOTH`, `OUT.near`, the way out drawn of the cloth |
| `scripts/web-kernel/kernel.c`, `weave.c` | `carried`; the hollow's term in `woven`; `glided`'s numbers 28 to 34 (26 and 27 are rope-to-galaxy's). The `*-kernel.ts` are built, never merged: take the `.c` and run `node scripts/web-kernel/build.cjs` |

## Proof
@@PROOF@@

Benches: `Temp/ONE-CLOTH/` (`way.cjs` then `film.sh`: the film; `stand.cjs`, `out.cjs`: stills; `speed.cjs`; `patch.cjs`: what a patch costs). They keep what the helpers made in `Temp/ONE-CLOTH/kept` (some 20 GB, never committed, delete it at will).
