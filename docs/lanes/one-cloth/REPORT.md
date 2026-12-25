# ONE CLOTH 2: report (second session, 25 December)
Branch `claude/one-cloth`. Every switch is off; an address ending in `?journey=cloth` shows it for one tab. Look first at `film/the-whole-way.mp4` (38 s, by the wheel alone) and `stills/rolls-0-to-6-out.png`, `rolls-0-to-6-in.png`. The first session's report stands below; where the two differ, this one is right.

## What isn't right
1. **One picture in twenty: 18.6 ms on the final code, 19.1 to 20.5 in seven runs shortly before; the bar of 18 is NOT met.** Today's map alone, with all of this off, had 17.3 right after, 17.4 to 20.6 before. The middle is 10.0 (bar 14). 40 of the 57 slowest pictures are on the way in, where they are the map's own drawing and stepping; the cloth has 2.6 ms of 25 in them. More can only come from the map's side. The machine itself wanders by some 2 ms from run to run.
2. **Rolling out at about 1.7 maps wide (roll 4) the strands still look torn for some pictures** (feedback of 20:08Z): shorter than in the film that went to the owner, not gone. In the still, second row, right.
3. **The whole can't be a third larger:** it fills the window from top to bottom. It is 2 in 100 larger; more would cut it (tried: at 5 in 100 its upper edge is cut).
4. **RED, not looked into again:** `check-omega-under` (`hangs`, `full`, `leaps`) and `check-omega-toward` (`way`), as the first session left them. Of the second only `off` was run; both have changed under the seam's work.
5. **Not seen in a browser,** nor on the live site: the page's own code in plain node, the helpers' times set and not measured.
6. `npm run verify` was not run: types over the whole and lint over the files touched hold. The fleet was not used.
7. **The memory** is `claude/web-memory`'s; it hasn't said READY, so it isn't joined. This lane now also keeps for each picture past the map where its strands are (some 180 KB at 600 x 323), and 2.6 MB of seats.

## What one sees now, and why
| Asked | Now | The cause |
|---|---|---|
| The map's points at rolls 2 to 4 | each on its own strand at every width, over the whole picture, no frame; the greatest strands' last to go and first to come | the points stood where the map strews them, and only the map's own showed. The helper that makes a picture also says where the nearest strand is from every place in it; each point glides to its own and stays by it (`out-seats.ts`). Beyond the map's faces the map shown again has seats of its own |
| The light's claim, 42 in 100 (bar 40) | 23 and 25 at two beats of the ride, both in the check | a picture came in at one pace however far off it was made, and could overtake the one beneath; of four the one that fills the window was left out; leaves already seen jumped back when the last of them came |
| The whole in the dark | half as bright again | the ink of depth 0 (`WOVEN.thick`) |
| Cost of carrying the pictures | half: 5.8 ms for three at once, now 2.3 to 3.1; the longest picture on the way out 24 ms, 56 before | `carried` in `kernel.c` reckons rows and columns once: cell for cell the same picture. Two long jobs are done while one stands at the map |
| The seam to one galaxy | begun here and handed over | `THE-SEAM.md` |

**The stopwatch** (`Temp/ONE-CLOTH/speed.cjs`) now gives the page this machine's own clock and stops it while a helper works. Before, a picture's own time ran on while helpers worked in the same process, and the map's budgets went by a clock that only counted calls.

## For the keeper of the line
Touched beside `out-*.ts`: `web-near.ts` (`takes`, `EVEN`, `stays`, `openedTo`), `web-cast.ts` (`Dots.lifts`, `blackIn`, `HARDLY`, depth 0's ink), `web-still.ts` and `web-thread.ts` (`strands` handed through, no more), `kernel.c` (`carried` has one argument more, `turned` is new; `web-kernel.ts` is built from it). `web-thread.ts` is being written anew by `claude/web-memory`: the five places are the word `strands`.

## Proof
| | |
|---|---|
| `check-omega-cloth` | all claims hold on the final code: `off` (0 cells apart), `there`, `steered`, `way`, `later`, `seam`, `fast`, `points`. **One number in it was changed:** `way` asked that the whole be seen more than 2.4 maps wide; it is nearer now on purpose (2.38), so it asks for 2.35. No other bar was moved |
| its planted faults | seen: `strewn`, `framed`, `shuts` on the final code; `cuts`, `sooner`, `torn` before the last changes past the map. `dusted`, `alone`, `round`, `unbent` not run again |
| `check-omega-web-depth` | 18 of 18, on the final code |
| `check-omega-out` | every claim, before the last change to how pictures past the map come in |
| `check-omega-toward` | `off` holds; the rest not run |
| types, lint | hold |

Benches in `Temp/ONE-CLOTH/`: `rolls.cjs` (rolls 0 to 6), `seam.cjs`, `whole.cjs`, `speed.cjs`, `way.cjs` with `film.sh`.

---

# The first session's report

Branch `claude/one-cloth`. The switch is off (`JOURNEY.cloth` in `web-words.ts`); an address ending in `?journey=cloth` shows it for one tab. Look first at `film/the-whole-way.mp4` (38 s, out of the engine, by the wheel alone, no key and no address) and `stills/the-whole-way.png` (twelve pictures of it).

## What isn't right
1. **Cost, one in twenty: 18.6 to 19.5 ms in three runs, the bar is 18.** The middle is 11.7 to 12.1 (bar 14). Today's map alone, with this off, has 7.8 and 18.0 on the same machine. The dearest stretch is 0.06 to 0.007 maps wide: 23 to 25. The film's own runs at 480 x 270: 9.0 and 18.9. Not measured again after the last ink and the wider pictures.
2. **RED: the light's claim of `check-omega-cloth`, 42 in 100 against 40** (rolling out, 2.1 maps wide, at 384 x 216), on the final code. In the film, at another size and pace, the most is 24. The bar was not moved.
3. **Rolls 2 to 4, the map's points come up as an oblong patch** (17:38Z, point 1): not done.
4. **RED in `check-omega-under`, which was written for the web of points:** `hangs` at 27:00, 69 of 72 rolls within 3 cells, the farthest 7.0; `full`, one roll is emptier than the last by 26 in 100 cells (bar 10); `leaps` while the hour runs, 4,246 cells of 82,944 at once. That one comes with the map's own steps of its spread, by which the holes' bent light moves, and the web is in that light now: read off the pictures that step, not proved. `hangs12` and `hangs34` and its planted faults were not run. All of this is from before the last four changes to the pictures.
5. **RED in `check-omega-toward`, `way`:** the first roll in is 4.8 times as bright or dark as the one before (bar 3). Not looked into; its other claims hold.
6. **What comes late:** whoever rolls in at once, before the pointer has lain on a galaxy for two thirds of a second and its patches are made, still goes over the coarser, softer cloth for some rolls. The film waits first, with the pointer lying there. After a cold start the outside is there some 10 to 17 s later (helpers' times set as on a quick machine; here they take twice as long).
7. **The helpers' times in the film and the check are set, not measured** (a patch 3.3 s, a leaf 0.6 s), so that a ride is the same every time.
8. **The page's memory is not measured** (feedback of 17:38Z: the web's keeper does that). This lane keeps more than before: the whole box, and one more picture at rest.
9. **Never seen in a browser,** nor on the live site. All of it is the page's own code in plain node.
10. At the greatest knots the strands are flecks (weave-page's own first point). Under a quarter of a map the ground is grainy for half a second while depth 2 opens.
11. **Some twenty older checks test nothing on this branch:** `toward-pane.ts` (line 168, as it came with rope-to-galaxy 8f7f11bd5) uses `findLastIndex`, which they can't compile. Your line has it cured already, so the join cures it here; I left that lane's file alone.
12. The whole suite was begun by mistake and stopped part of the way. Beside point 11 and what needs a password, Windows or the live site, it was red in: `afterglow` (this machine's compiler builds `glow.c` to other bytes) and `around` (the same runner, cause not read), whose files I didn't touch; `new-defaults`, `modules`, `checks-by-memory`, `free-models-agy`, `download-jobs`: not looked into, none is about the web.

## What one sees now
By one wheel: the whole hangs in the dark; it comes nearer and fills the window; the map's galaxies come up on its golden threads (the opening view); one thread opens into ropes, those into strands, down to the rope the steered galaxy hangs on, at depth 4.6 where the map's wheel ends; and all of it back out to the whole. All the web in it is the same woven cloth.

| The task | Now |
|---|---|
| 1. One bend | the woven leaves are laid by `bentLeaf` in `under-bend.ts`, the very field the map's threads were found with. The galaxy steered at stands 0 cells from a strand at 0.38, 0.19, 0.10, 0.05, 0.026, 0.013 and 0.007 maps wide; at the whole map the middle one of all galaxies 2.8 cells, places by dice 5.0 |
| 2. One wheel | no jump, no flash: from one picture to the next (20 a second) the light changes by 24 in 100 at the most in the film (the check's own ride: 42, see above); every picture has web |
| 3. A piece of the whole | the map is 2 billion light-years wide (`MAP_LY`, `UNIVERSE_LY` in one place). All that lies outside is woven while one only stands at the opening view, galaxies and all, and the first notch out goes at once |
| 4. Cost at 600 x 323 | 11.7 to 12.1 ms in the middle, 18.6 to 19.5 one in twenty: the first bar is met, the second missed by about one |

### The six points of 15:22Z
| Point | Now | The cause |
|---|---|---|
| 1. Panes and a smooth tube in the last rolls | strands to the end, a rope opens into its own | the finer cloth came after one had gone by, and the finest was meant for depth 5.05 while the wheel ends at 4.6: it opens earlier now, by up to 0.45 of a depth |
| 2. In and out not the same | they are | where the pointer rests on a galaxy, that one's patches (depths 2 and 3) are made before the wheel is touched; three needless ones a ride are gone; a patch costs a fifth less; the looms begin with the first leaves of every depth ahead; what still comes late lies as the coarser cloth does at first and goes to its own place in 75 steps |
| 3. A second, paler web over the first | gone | each patch was moved for its galaxy by up to 40 cells; the finer one was made elsewhere. Now a patch is moved by 21 at the most, and the next is made of the cloth that lies there |
| 4. The second crescent under the hole | gone | the hole bends light in from over the window's edge, where there was nothing: with the web on, the picture goes on there as in a mirror (`onward` in `lensing.ts`) |
| 5. The whole brighter and larger | brighter by a third; larger by 7 in 100 only | it filled the window's height already. A third more would cut it off above and below; that is one number (`OUT.near`) |
| 6. Grey, grainy ground | black | what is thinner than a thread gives no light any more (the hollow's term in `kernel.c`) |

Found on the way and mended: a seam where the map's own cloth ends (its rim was measured by two rulers); a picture's edge at the first notch out (a wider one lies under it now); flashes where a picture was left out in a hurry while finer leaves came in; a web that stood round the dark shape at once and not little by little. And of 17:38Z, point 2: gold stays gold to the last roll (the inks stay those of depth 3.5).

## Decisions, and why
- **The opening view's dust is replaced by the woven cloth** in this mode. Two webs over one another is what the feedback calls a second, paler web; one matter is the task. The map's galaxies, holes and marks are untouched, cell for cell but where a hole's bent light takes the web along.
- **`under-strewn.ts` is gone.** Its own header said that it goes when the leaves are bent.
- **`?journey=out` alone keeps its old web, in points**, and so does `?journey=1`: the line can compare. `JOURNEY.cloth` is to take their place.
- **`?journey=cloth` ends where the map's wheel ends.** On to one galaxy is `rope-to-galaxy`'s own switch; it goes on from this cloth (`UnderCloth`, `PANE.left`).
- **The outside is one box, two maps wide, that goes round:** the map's own gathering holds inside it, its own beyond.
- **weave-page's newest (a3ba58c68) is in**, its crumbs' new law with it (`roundish`: round heaps only).

## For the keeper of the line (`docs/lanes/the-web`)
This holds your rounds 5 and 6 (c2e99be72). Joined since: weave-page a3ba58c68. Not in it: your round 7 (c2adadfc8), which clashes with this in `web-throw.ts`, `web-weave.ts` and the built `web-weave-kernel.ts`.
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
| | |
|---|---|
| `npm run verify` | passes, build included |
| in a clean copy (`verify:clean`) | passes (eeeb9b8, the last commit that changes code or checks) |
| `check-omega-cloth` | off (0 cells apart, no helper asked), there, steered hold; `way` has the one red above. Planted faults, each run by itself and seen: `dusted`, `alone`, `round`, `unbent` |
| `check-omega-out`, `web-depth`, `survey`, `map-width`, `where`, `light-way` | hold |
| `check-omega-one-story` | not compiled on this branch (point 11); holds with that one line written another way |
| `check-omega-under` | `off`, `without` hold on the final code; `still`, `early`, `hands` held before the last changes; reds above |
| `check-omega-toward` | strands, matter, off hold (before the last changes); `way` has the red above |

Benches: `Temp/ONE-CLOTH/` (`way.cjs` then `film.sh`: the film; `stand.cjs`, `out.cjs`: stills; `speed.cjs`; `patch.cjs`: what a patch costs). They keep what the helpers made in `Temp/ONE-CLOTH/kept` (some 20 GB, never committed, delete it at will).
