# THE WEB'S ONE LINE: report
Branch `claude/the-web`. All switches are off (`JOURNEY`, `UNDER`, `LAST_GULF`); an address ending in `?journey=1`, `=under` or `=out` shows each way for one tab. Growth is 2 everywhere. The board: `node Temp/THE-WEB/board.cjs <round> --before <round>`, its pictures in `board/<round>/`, the bars in `bars/`.

## What isn't right
1. **One cloth now, but only by its own key.** `?journey=cloth` has the woven web everywhere, by one wheel from the shape through the map into a rope and out again (since round 6). `?journey=1` and `=out` still show the older ways out there, in points: `JOURNEY.cloth` has to take their place.
2. **Under the woven web the picture steps now and then:** each time a new picture is laid over the last, the coarser ropes at the edge move by a cell or two at once (`stills/leap-while-the-hour-runs.png`: before, after, and below what changed). 5,163 of 82,944 cells the first time, 1,200 to 2,400 each second or so after. For `claude/one-cloth`.
3. **From outside the woven whole has shorter, more broken strands** than one-more-roll's (`docs/lanes/one-cloth/stills/the-whole-way.png`, first and last rows).
4. **Where the woven web takes over from the points (rolling in, about depth 2) one sees another web come:** the knot one steers at goes out and the woven web has none in that place (`stills/hand-over-round-4.png`). It isn't the join: `stills/hand-over.png` has weave-page alone left and the line right, the page's web beside the first patch at three places, and both show the same. For `claude/weave-page`: the two should be one web. (`Temp/THE-WEB/hand-over.cjs`. The board can't see it, it shows rest only.) The second of mere specks that was there too is gone since round 4.
5. Rolling in, the hand waits for the woven web some 20 s of 26 on this machine, in weave-page alone as in the line.
6. The bars for the four outer views are one-more-roll's own stills of 10:42Z, for no older original of them exists. Its web is centred elsewhere since, so compare the look and not the place.

## The joins
### Round 1: `claude/into-the-rope` (fa6955366), with the part of one-more-roll it holds
- **Kept:** weave-page's cloth, gathering, inks and star colours for all that both had; into-the-rope's bend, its patches and its own points under the map; the finer far lattice (two lattices, not three).
- **Better:** the way under the map and the way out are in the line. Rolled in, the galaxy steered at stands on its strand at every roll.
- **Worse:** nothing. Depths 1 to 5, the dice's place and the knot are the picture of before; the whole map is it cell for cell; at 1.4, 2 and the whole one cell in a hundred differs, the galaxies there wear weave-page's colours.
- **A fault of the join, found by its check and mended:** weave-page's first patch is a whole map wide, into-the-rope's a quarter. Joined, the map's web began with a patch too many: rolled in over a void, 99 cells in 100 stayed black (65 alone). Each way now has its own first depth (`PATCHES` in `under-words.ts`).
- **Checks, over the joined whole:** the map's web (`check-omega-under`) all claims; the web in depth 83 of 83; the chart (`check-omega-survey`) 133 of 133; types, lint. The way out (`check-omega-out`): **one red, and it is into-the-rope's own:** with the map slid, 138 of 193,800 cells are not the chart's (139 on that branch alone). (Corrected in round 6: no code has it right. How many cells differ goes by the minute alone, 151 to 246 between 27:07 and 27:47, the same in rounds 5 and 6; up to 97 pass, so the claim is green where the machine happens to look at a good moment. For `claude/one-more-roll`: 7 cells in 10,000.)
- **Film** (`film/round-1.mp4`, 66 s, out of the engine, by the wheel): in to depth 5 and out. Here the woven web is first there at depth 2 and the hand waits for it 19 s of 26: on this slow machine weave-page alone waits 21 on the same ride (it reported 0.7 on its own). Not seen in a browser.

### Round 2: `claude/one-more-roll` (READY 60cf1bbc4)
- **Kept:** all of one-more-roll's way out: the first cloth, one list of galaxies in one ink, the centre chosen by the heaviest great knot (for every way to the web), no gold for a point alone. Of into-the-rope the short way to the block's own ripples, now made of the same halves (`ownWaves` in `web-ripples.ts`). Weave-page's kernel for strands beside it.
- **Better:** 1.4 times the map: about half as many cells again are lit, threads read as lines, the loose gold is gone. The whole from outside: more drawing in it. The way out's red claim of round 1 is green here (by its moment, see there).
- **Worse:** nothing. 2 times the map and the whole are seen about another centre, so they are another piece of web: judged as equal and as better. Lower left of the whole the map's slice is still a faint wisp (that lane's own point 5). The map, depths 1 to 5, the dice's place and the knot: cell for cell as before.
- **Checks:** the way out, the web in depth (83 of 83), the map's web: all claims hold.

### Round 3: the newest `claude/weave-page` (072018e4f, its points 1 to 3) and `claude/weave-ribbon` (254a9e075)
- **Kept:** all of weave-page's. Of the ribbon its bench and stills; nothing of it is in the page yet, so no view changes by it. Its first depth 4 beside the original is a step: the fan and the bar across it are there, the feeders are still too many.
- **Better:** depth 1 has great golden ropes and quiet hollows. Depth 5 stands on black, its strands are golden and crisp. Inside the great knot, at 4 and at 5, there is a shape with threads running out of it, where a brown wash was.
- **Worse:** nothing. In the knot at 4 and 5 some thick white crumbs are left (that lane is at them). Depths 2 and 3 and the dice's place are as before to the eye; the four outer views cell for cell.
- **Checks:** the web in depth 83 of 83, types, lint. The way out and the map's web were not run again: no line they use has changed, and the outer views are the same cell for cell.
- **Film:** `film/round-3.mp4`, for rounds 2 and 3 together.
- **Not joined, by the word of 13:22Z:** `claude/last-gulf`. Its merge is ready in one line should it be wanted elsewhere: `nebula/live.ts`, keep the line's side and multiply its light by `(1 - (now.hush ?? 0))`.

### Round 4: the newest `claude/weave-page` (c896392a5), but for one commit, and the newest `main`
- **Kept:** its quicker kernel and painting (its own numbers: 9.3 ms in the middle at 600 x 323, one in twenty 17), and its hand-over: the points stand till the woven web is there. Beside it the line's own: each way in has its first depth (`near.first`).
- **NOT TAKEN: 2a8293736, "the crumbs"** (`web-weave.ts`: `clots` 24, `own` 8). **At depth 5 it is worse, twice.** The rope at the board's place: its long strands side by side break into short ends and loops, and its body turns to grain, farther from the original than before (`board/3/d5.png` against `board/4-crumbs/d5.png`). The great knot from near (`knot5`): most of its strands are gone, a brown grainy wash is left. At depth 4 it is a small gain (`knot4`: one core, fewer crumbs). What it should keep: what lies thickest may rest in one middle, but in a ROPE, where there is a way along, the strands must not be slowed against the web's flow so hard.
- **Better:** nothing goes dark on the way in; pictures come quicker.
- **Worse:** nothing. The four outer views cell for cell, the eight others within one step of the dither (one cell in a thousand).
- **Checks:** the web in depth 83 of 83, the way out, the map's web: all claims; `npm run verify` passes, the build too. Not run: a browser, the live site, the planted faults, the whole suite.
- **Film:** `film/round-4.mp4`.

### Round 5: `claude/rope-to-galaxy` (35a4d0cf7, with the map 2 billion light-years wide), the newest `claude/weave-page` (cb81c1ca5) and `main`
- **Kept:** all three as they are; they stand on the line and joined without a clash. The crumbs stay out (`clots` 8). `TOWARD.on` is off; `?journey=toward` shows the way from the rope to one galaxy.
- **Better:** from the rope every roll goes on to the galaxy whole, where it was black. The map says 2 billion light-years. Galaxies stand on woven threads.
- **Worse on the board:** nothing: all twelve views cell for cell.
- **RED, not mended yet:** `check-omega-under`, `leaps`: while the hour runs, the map's web changes 1,725 of 82,944 cells in one picture, twice in 15 s (628 beside it). It held in rounds 1 to 4, so it came with this one. Looked for next.
- **The thirteenth view, `ride5`** (feedback of 15:06Z): the journey's cycle, minute, wheel and pointer, out of the engine (`Temp/THE-WEB/ride-place.cjs`); it ends at the ride's own 5.4 million light-years, but **not in the ride's own rope**: which one the wheel falls into hangs on when the helpers answer. Where mine ends there are threads on black, no wash. For `claude/journey`: write `web.stand` (at, turn, tip, size) into `rolls.tsv`, then the board can stand on the very spot.
- **The page in Chrome, mock data (round 4):** the way out: every claim; the way in to 18 million light-years and turned: no error; under the map: no error, but at roll 15 the sky was no fuller than today (at 18 it was: 60 in 100 against 21), because the patches come late: 65 s for the four here in node, 70 on into-the-rope alone, so it isn't the join.

### Round 6: `claude/one-cloth` (4a4436815)
- **Kept:** all of it; it had joined the line and rope-to-galaxy itself. **The map's web has the woven leaves now,** bent to the map's galaxies by into-the-rope's own bend; the line's `under-strewn.ts`, the second ink, is gone. The crumbs stay out.
- **Better:** one web in one ink, on both ways. The galaxy one steers at stands on its strand from 0.38 to 0.0066 maps wide.
- **Worse on the board:** nothing. The map cell for cell; at 1.4, 2 and the whole one to three cells in a hundred, not to be told apart by eye; the inner views within the dither.
- **Checks:** `check-omega-cloth` all claims; the web in depth 83 of 83; the way out all but the claim of round 1 (138 cells, see there). **The map's web: `leaps` is red** (point 2 above; the cause is not round 5's, whose 1,725 cells came with single points and are gone with them); `early` and `still` hold. **Not run to the end: `off`, `without`, `hangs` and `hands`:** the benches' caches had filled this machine's disk. They run on the next round.
