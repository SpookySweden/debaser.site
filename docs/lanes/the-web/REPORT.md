# THE WEB'S ONE LINE: report
Branch `claude/the-web`. All switches are off (`JOURNEY`, `UNDER`, `LAST_GULF`); an address ending in `?journey=1`, `=under` or `=out` shows each way for one tab. Growth is 2 everywhere. The board: `node Temp/THE-WEB/board.cjs <round> --before <round>`, its pictures in `board/<round>/`, the bars in `bars/`.

## What isn't right
0. **IN THE BROWSER THE PAGE STOPS ASKING WHILE ONE STANDS (round 13, 6941c876a): at the whole all is black on the first way out and there are only points on the second, at 100 million light-years on the second way in it is nearly black.** Round 12's second part had web at all three. The traces are below, round 13. For `claude/the-seam`.
1. **One cloth now, but only by its own key.** `?journey=cloth` has the woven web everywhere, by one wheel from the shape through the map into a rope and out again (since round 6). `?journey=1` and `=out` still show the older ways out there, in points: `JOURNEY.cloth` has to take their place.
2. **Under the woven web the picture steps now and then:** each time a new picture is laid over the last, the coarser ropes at the edge move by a cell or two at once (`stills/leap-while-the-hour-runs.png`: before, after, and below what changed). 5,163 of 82,944 cells the first time, 1,200 to 2,400 each second or so after. For `claude/one-cloth`.
3. **Not every galaxy steered at hangs on its thread at every roll** (the points of round 5 had it there). Better in round 8 than in 7: at 27:00 70 of 72 rolls hold, the farthest 7 cells off (66 and 21 before); at 12:00 59 of 63, the farthest 9 cells (62 and 17 before). `check-omega-under`, `hangs`: still red, asked for are 3 cells at each. For `claude/one-cloth`.
3b. **From outside the woven whole has shorter, more broken strands** than one-more-roll's (`docs/lanes/one-cloth/stills/the-whole-way.png`, first and last rows).
4. **Where the woven web takes over from the points (rolling in with `?journey=1`, about depth 2):** since round 8 the powder glides to where the woven web has the same matter and only then gives way. By that lane's own word knots still lie 15 to 45 of 384 cells off their threads there, and the powder stands some two seconds longer. The way with `?journey=cloth` has no powder and no such place.
4b. **Strands jump a little when a new patch's picture is laid over the last** (weave-page's strands, its own word: 6,653 cells at once beside 3,030). For `claude/weave-page`; its idea: lay each patch's mesh from the map's middle, not from its own.
4c. **The page still needs too much memory:** 9.1 GB for one tab in round 7; since round 11, with `claude/web-memory` in, some 0.9 to 1.4 GB by the coordinator's reading of that lane's rows, where 0.5 more than `main`'s 0.2 is allowed. That lane goes on. **Until it is there this is not for switching on.**
4d. **On the way back out the wider web's thickest threads are still a little grey for a moment at about 1.05 maps wide, and at 1.5 a few strands end in small curls** (`stills/the-way-out-round-10.png`). For `claude/one-cloth`.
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
- **Checks:** `check-omega-cloth` all claims; the web in depth 83 of 83; the way out all but the claim of round 1 (138 cells, see there). **The map's web: `leaps` is red** (point 2 above; the cause is not round 5's, whose 1,725 cells came with single points and are gone with them); `early` and `still` hold. **Not run to the end: `off`, `without`, `hangs` and `hands`:** the benches' caches had filled this machine's disk. (Run since, in round 7: `hangs27` is red from here on, see "What isn't right", 3.)

### Round 7: `claude/weave-page` (882999a53: strands, and the ribbon lane's findings in the page), `claude/rope-to-galaxy` (c8518bd1e), `main`
- **Kept:** weave-page's own join with one-cloth, not mine: its strands know the bend. Its own version leaves the crumbs out as well (`clots` 8). In the sky's thread main's new imports beside the web's door.
- **Better:** **the great knot, at 4 and at 5, is strands that run into a middle,** dark between them, where there was a wash with crumbs. At depth 5 the rope's strands run on side by side through the whole picture. At depth 4 the great rope has two clean golden rims.
- **Worse:** nothing. In the knot at 5 the thickest strands are flat and grey inside, some stand bolt upright at the left, and at the right a patch or two has a straight edge (`board/7/knot5.png`): for `claude/weave-page`, all of it far better than before. The four outer views cell for cell; depths 1 to 3, the dice's place and the ride's as before.
- **Mended:** `toward-pane.ts` used `findLastIndex`, which the checks' compiler doesn't know: `check-omega-one-story` couldn't be compiled since round 5. The same, said otherwise.
- **Checks:** the web in depth 83 of 83; `off`, `without`, `early`, `still` of the map's web (so: switched off all is `main`'s picture, cell for cell); the survey, `map-width`, `where`, `light-way`. **Red:** (a) the way out's claim of round 1; (b) `hangs27` and (c) `leaps`, both since round 6, see "What isn't right"; (d) `check-omega-toward`, `light` and `black`: **the check looks too early, the way isn't dark.** It waits till `underMakes()` says nothing is being made; since the woven cloth that says so while leaves are still coming, and the web fills up in the twelve seconds after (black cells in 100, a second apart: 99, 96, 87, 70, 59, 49, 40 ... 11). For `claude/one-cloth`: `underMakes` should count the looms. **Still to be run:** `hangs12`, `hangs34`, `hands`, `check-omega-cloth`: they were killed for lack of memory beside other work, and run alone now.

### Round 8: `claude/one-cloth` (36f44a8b2), `claude/weave-page` (6d91e9894, READY), `claude/rope-to-galaxy` (05e769d2a, READY), `main`
- **Kept:** all of one-cloth (leaves that open late out of the coarser ones, a wider picture lying under the others at rest, its rims that add up by their squares), all of weave-page's gliding powder, both in `web-near.ts` side by side; rope-to-galaxy's rule that a narrower picture is never laid alone (it would show its edge). **One-cloth's `clots` 24, the crumbs, stay out** as ever: 8, as weave-page has it too.
- **Better:** seen from outside the whole is larger (about 7 in 100) and a little brighter. What else these three bring is on the move (no picture's edge on the way out, gold to the last roll, the powder's gliding), which the board, a board of rest, can't show.
- **Worse:** nothing. `shape`, `2`, `1-4`: the same web from a little nearer; the map, depths 1 to 5, the dice's place, the knot at 4 and 5 and the ride's place cell for cell the same.
- **Checks:** types and lint hold (0 errors). `check-omega-cloth`: `off`, `there` and `steered` hold (the galaxy steered at 0 cells from a strand at all seven widths). **Red:** its `way`, light 42 in 100 at once against 40, rolling out at 2.1 maps wide: one-cloth's own point 2. **All else so far holds:** `npm run verify` (types, lint, tokens, build), the web in depth 83 of 83, the way out 51 of 51 (round 1's red claim is green at this moment, see there), and `check-omega-toward` all 10: its `light` and `black`, red in round 7, are green since rope-to-galaxy's last merge. `check-omega-under`: `off`, `without`, `early`, `still`, `hands` hold; **red:** `hangs27` and `hangs12` ("What isn't right", 3) and `leaps` while the hour runs (4,071 cells at once beside 503; point 2).
- **Film** (`film/round-8.mp4`, 38 s, `?journey=cloth`, by the wheel; twenty moments in `stills/film-8-in-twenty.png`): the deepest rolls have web to the end; in round 7 they went dark there (1.6 in 100 cells lit, now never under 10.5), and the light leapt by 217 in 100 on the way back, now by 24 at the most. Cost at 480 x 270: 11.4 ms in the middle, 27.4 one in twenty; the lane's own run had 9.0 and 18.9.

### Round 9: `claude/one-cloth` (68b9522ee, READY and its film), `main`, and the map's width
- **Kept:** all of one-cloth: past the map each of the map's points sits on its own strand, over the whole picture, on the way out and in (`out-seats.ts`).
- **THE MAP'S WIDTH GOES WITH THE WEB** (feedback of 20:04Z; one commit, c8c852cec). With no web the map is 93 billion light-years wide and the page says every word `main` says; with any way into the web on, by its switch or by the address, 2 billion. One place says which: `mapLy()` in `map-width.ts`, asked each time and never kept. The page's word comes through the sky's own door, so it changes at once.
  - Held by `Temp/check-omega-web-width.cjs`: web off, the corner's words at six places (whole map, rope, galaxy, among its arms, one sun, a world) and the hover's at three are `main`'s, letter for letter (recorded from `main`'s own code at 4219ae1cd); web on, the whole map says 1.9 of 90 billion at half past, and nothing stands elsewhere by it. **Seen red:** 2 billion left in with the web off; the page's word not heard; a width read once as the file loads.
  - `one-story`, `where` and `light-way` are run at both widths and hold; `map-width` holds, its five faults seen red.
- **A fault of the join since round 1, found and mended (46bb1908d): ten of `main`'s checks tested nothing on this branch.** The web's doors make `sim.ts` reach files outside its folder, so their compile lay one folder deeper and they stopped before their first claim. None of the lanes nor I had run them. They find it now, and all ten hold (801 claims): `cyclical`, `-depth`, `-sandbox`, `omega-chart-hookup`, `-clay`, `-darkmatter`, `-darkweb`, `-lanes`, `-sorts-hookup`, `-opening-motion`. (Their planted faults, kept in tools of their own, may still name the old folder: not run.)
- **Worse on the board:** nothing: all thirteen views cell for cell round 8's. One-cloth's change is on the way by `?journey=cloth`, which the board of rest doesn't show: see the film.
- **Film** (`film/round-9.mp4`, the same ride as round 8's): **better on the way out,** the map's points glide onto the strands and go out there, where they hung beside them as an oblong patch. The light changes by 24 in 100 at the most from picture to picture; never under 10.5 in 100 cells lit; 9.9 ms in the middle, 19.8 one in twenty at 480 x 270 (bar 18).

### Round 10: `claude/one-cloth` (96c2e02b9), `main`
- **Kept:** all of it.
- **Better:** no picture's light leaps any more: 24 in 100 at the most, at both paces the check rides now (it was 42; the bar is 40). **`check-omega-cloth` holds whole, for the first time.** The map's points, out and in, sit on the strands.
- **Worse:** nothing: all thirteen views cell for cell. (Nothing that weaves has changed; the leaves of the inner views came from round 9's store, the pictures were made anew.)
- **Film** (`film/round-10.mp4`, 38 s; twenty moments in `stills/film-10-in-twenty.png`): 8.3 ms in the middle, 16.3 one in twenty at 480 x 270, under the bar of 18.
- **Round 9's checks, before this join:** `npm run verify`, the web in depth, the way out and the way to one galaxy hold. They run again on this one now, with `check-omega-under` and 127 of `main`'s own checks that read the same files.
- **Its checks, all run:** `npm run verify`, `check-omega-cloth`, the web in depth, the way out, the way to one galaxy, and of `check-omega-under` `off`, `without`, `early`, `still`, `hands` and `hangs34` hold. **Red:** `hangs12` (59 of 63 rolls, the farthest 9 cells), `hangs27` (70 of 72, 7 cells), `leaps` while the hour runs (4,248 cells at once beside 559). The 127 checks of `main`'s were broken off for round 11.

### Round 11: `claude/the-seam` (ba6152188), `claude/one-cloth` (b264a9d00, ONE CLOTH 2 READY), `claude/web-memory` (455348d8b), `main`, in this order (feedback of 23:06Z)
- **Kept:** all of all four. No clash. The kernels were built anew from the `.c` files and are the ones that came. `clots` 8.
- **Better:** seen from outside the whole is a little larger and brighter. What the seam and the memory bring isn't on a board of rest.
- **Worse:** nothing. `shape`, `2`, `1-4`: the same web from a little nearer; the map, depths 1 to 5, the dice's place, the knot and the ride's place cell for cell.
- **The feedback's question (a), web-memory's finished pictures:** the nine inner views were made from empty stores, runs, leaves and pictures anew, and not a cell of them differs from round 10. They are made by the page's own runs, looms and painting, in one thread; the pictures the page's helpers hand over aren't compared by that.
- **Off is `main`:** `check-omega-cloth` `off` and `check-omega-under` `off`, `without`: 0 cells apart, nothing fetched, no helper asked; `check-omega-web-width`: every word `main`'s. Types and lint hold (0 errors).
- **Holding:** `npm run verify`; `check-omega-toward` whole (its `way` too: 2.27 times at the most, bar 3).
- **RED, `check-omega-cloth`, seven claims,** all on the last rolls and at the seam: the light leaps by 101 in 100 on the way back at 0.008 maps wide; at 13 million light-years on the way out, two rolls a second, there is no web at all and then all of it (3,750 in 100); the least like the picture before is 0.12 like it. At five rolls a second the seam holds but for one. By the look of it the same standstill, not proved: asked again on round 12.
- **RED, `check-omega-under`:** `leaps` while the hour runs (4,864 cells at once) and `hangs` (by the proof: 64 of 72 rolls at 27:00, six of the misses from the seam's limit on how fast a patch slides). Both causes are found there, both cures are the seam's.
- **`full`: the claim is changed, the picture stays** (mine to decide, feedback of 23:47Z). It asked how many cells are lit, for the web of points, where a dark cell was a web that wasn't there. In the woven web only the last faint light of the hollows falls under its mark, within one roll, and nothing is missing. Now: no roll has less than 0.8 of the light of the one before. It holds on this round (0.81 at the least, over 20 rolls); its planted fault, no finer patch, is red (0.53, and 99 in 100 cells black).
- **WORSE ON THE MOVE, and I say so against my own board** (`stills/the-way-in-round-10-beside-11.png`, left round 10, right 11, the same moments of the same ride): from 0.1 to 0.03 maps wide the rope of a hundred threads is a few smooth beams on an empty ground; at the last rolls there is another, thinner web; on the way back a rectangle of fine threads stands in the coarse ones. The finer leaves don't come in time, or not at all. By the rule of this lane (one view worse: it doesn't go in) round 11 would go out again. It stays because the feedback asked for the joins in this order, `the-seam` writes its cure on top of them, and a join taken back can't be joined again without trouble. **It is not a round to be shown.**
- **Film:** `film/round-11.mp4`, the short ride of the bench: no leap over 27 in 100, 6.5 ms in the middle, 14.3 one in twenty at 480 x 270.

### Round 12: first part, `claude/one-cloth-roll4` (5b0adbe18), with `claude/the-seam` f706e51e3 in it. THE WEB GOES ON is still to come
- **Kept:** all of it, no clash. **Worse on the board:** nothing: thirteen views cell for cell, made from empty stores.
- **The standstill of round 11 is still in it.** No page and no film of this line is to be shown until THE WEB GOES ON is joined.
- **127 of `main`'s own checks that read the same files, on round 11 (96 of them so far): 90 hold.** Five that fail, fail on plain `main` on this machine as well: `cyclical-dive` by its milliseconds, `omega-afterglow`, `-around`, `-disc`, `-slide` because this machine's compiler makes other bytes. **One is the web's: `check-land-names`, NARROW:** `sim.ts` may reach nothing outside `backdrops/`, and through the web's `toward-door.ts` it does. The cure is the one the land took, a door that doesn't itself name what it sends for. It comes in round 13, once `claude/the-seam` is through with `toward-*.ts`.
- **The same ride in rounds 10, 11 and 12, side by side** (`stills/one-ride-rounds-10-11-12.png`): **better on the way out,** whole strands where there were scraps (the last two rows). **The way in is as bare as in round 11:** a rope of a hundred threads in round 10 is a few beams here, and the rectangle on the way back is there still. That is what THE WEB GOES ON has to give back; I'll hold it against the left column. No light leaps by more than 19 in 100; 7.0 ms in the middle, 15.3 one in twenty at 480 x 270.
- **Its checks:** `check-omega-cloth`: `off`, `there`, `steered`, the points, and all of roll four's own claims hold (never seen farther than 1.10 from the width it was made for, no thread double in 266 pictures, as many whole strands out as in). **Red, as in the seam alone and named beforehand: `way` and `seam`** (160 in 100 at 0.015 maps wide; no web at all in a picture at 26 and at 10 million light-years on the way in). Off is `main`: 0 cells apart, every word `main`'s.

### Round 12, second part: `claude/the-seam` (04c7b1e38, THE WEAVER GOES ON), and the proof's report and benches (`claude/the-web-proof`)
- **Kept:** all of it, no clash.
- **Better, on the move** (`stills/one-ride-rounds-10-12-12b.png`: left round 10, middle this morning's, right now; the same ride): the rope of a hundred threads is back on the way in, and the rectangle on the way back is gone. **Not yet as in round 10:** the last two or three rolls (0.014 to 0.0065 maps wide) have fewer and thinner threads, and strands seen from near are a little stepped.
- **IN A REAL BROWSER, 19 minutes** (`stills/browser-round-12.jpg`, row by row; built page, mock data, `?journey=cloth`, 600 x 323, an hour of 30 minutes from its eighth on, in and out twice, 40 s of rest at each place): **it goes on.** Patches and leaves are asked for and come to the last minute the hour has a web (68 patches, 41 leaves, 471 pictures); then all is let go, the tab falls from 1,012 to 376 MB. No page error.
- **Three things it showed, for `claude/the-seam` and `claude/web-memory`:**
  1. **On the way out, a billion light-years wide, there is no web, only the map's old dust,** still after 40 s. The traces: at 528 s a patch of depth 1 is begun anew; the last picture is asked for at 529 s and none again till 593 s, while leaves come and are handed on (536 to 577 s). So the new patch had taken the old one's place before its leaves were there.
  2. **A helper failed once,** at 587 s, on the way to the whole: `leaf 7 0` and `patch 0` asked together, "Cannot perform %TypedArray%.prototype.map on a detached or out-of-bounds ArrayBuffer". It went on with the next.
  3. **Memory, second way in:** 1,053 MB at a billion, 1,022 at 100 million, 1,065 at 10 million, 1,012 at the galaxy (most on the way 1,232); the first way 0.56 to 1.18 GB. The bar is 850, and 1,000 for a moment.
- **The board** (`board/12b/`): the four outer views cell for cell; depths 1 to 4, the dice's place and the ride's as before or a little smoother, the grain in the hollows is gone; **depth 5 a little worse, the knot from near plainly worse** (0b above). By this lane's rule it would not go in; it is in because without it the web stands still. It has to be mended before the word is given.
- **Its claims:** off is `main` (0 cells apart). `check-omega-cloth`: `way` and `seam` red still, less than before (125 in 100 at 0.010 maps wide where it was 160; no web in one picture at 3.3 million on the way out).

## NO FRAME (26 December; `web-ripples.ts`, by the feedback of 02:50Z)
**Seen, and shown first by a test:** where the map's block ends the potential bent 2.9 to 3.1 times as much as elsewhere, in ten universes of ten (at one, 4.9). A sheet of matter stood all round it, and gathered into level and upright threads.
| Ten universes at 27:00 (`Temp/THE-WEB/frame.cjs`) | Before | Now | Boxes with no block in them |
|---|---|---|---|
| How much more the ripples bend just beyond the faces: across, down, deep | 2.88, 3.09, 2.97 | **1.10, 1.20, 1.18** | 0.95, 1.01, 0.95 |
| How unevenly matter lies on upright and level lines, all ten laid over one another: front, above | 0.165 0.127, 0.162 0.133 | **0.134 0.107, 0.125 0.099** | 0.106 0.082, 0.100 0.107 |

**Look at** `stills/no-frame-456-and-500.png` (the woven box at 1.4 maps wide, above before, below now; left universe 456, right 500) and `stills/no-frame-ten-laid-over.png` (ten laid over one another, from the front and from above).
- **The cause is as the feedback read it, and one more.** Handing over inside the block, as advised, was tried first: the wall only moved in with it (2.56, 2.54, 2.39 just within the faces). For the free waves had never been made to agree with the block: what was left between them had 1.08 times the block's own slope, as between any two webs. The short waves are ten thousand times weaker than the long, and the forty steps never came to them; five times as many still leave half.
- **The cure: each wave goes over on a way as long as it is itself** (`PARTS`). The waves are parted in three; the longest are made to agree, which they do soon, and go over within 0.36 of a map beyond the faces, the middle ones within 0.26, the shortest within 0.13 (it was 0.07 for all). By reckoning a joint over 0.7 of a wave's length bends no more than the wave does.
- **What stays:** inside the block nothing is touched, the map keeps its galaxies and threads. The box about it is another one, in every universe. Up to 0.36 beyond a face the longest waves are the block's own over again.
- **What isn't as in nature:** 1.20 against 1.01 at the level faces. In 456 an upright thread still stands near each side of the map; in 500 none.
- **Claims:** `walls` in `check-omega-web-depth` asks both cloths now, the first at three universes, bar 1.3 (it was 3, on the fine one alone); planted: no waves made to agree, and the old short way: both red. All 84 claims of that check hold. **Cost:** the first cloth 4.8 s where it was 4.0, in a helper, on this slow machine.
- **Board** (`board/13/`): everything inside the map cell for cell as before; `shape`, `2`, `1-4` have another web beyond the map, as full and as fine, without the boxy order of before. **Film** (`film/round-12-no-frame.mp4`): no light leaps by more than 19 in 100, 7.3 ms in the middle, 14.3 one in twenty. `npm run verify` and the way out's claims (`check-omega-out`) hold.

## FIXED RUNGS (26 December; `growths` in `web-zoom.ts`, by the feedback of 03:51Z)
A run goes by the same growths whatever the moment, each 1.22 times the last from 0.0096 on, and now as the last. Before, fourteen steps were counted back from now, so every new chain of patches was another web.
**How far threads stand from the same web gone through with steps half as long** (cells of a picture 600 wide: the middle one, nine of ten; in brackets how many thread cells there are, of 100 of the true; `Temp/THE-WEB/rungs.cjs`, universe 456):
| Minute, place, depth | As it was (15 steps) | 1.22 (17 to 20) | 1.35 (12 to 14) | 1.5 (9 to 11) | 1.8 at first to 1.15 at last (13, 14) | The web about another middle |
|---|---|---|---|---|---|---|
| 14, tenth, 2 | 3.0, 8.7 (76) | 0, 1.0 (96) | 0, 1.0 (94) | 0, 1.0 (91) | | 0, 2.0 |
| 14, tenth, 3 | 36.6, 59.7 (50) | 0, 1.4 (104) | 0, 2.0 (105) | 1.0, 6.0 (134) | | 0, 2.4 |
| 30, fourth, 3 | 6.7, 24.0 (63) | 0, 1.4 (97) | 0, 2.0 (98) | 1.0, 3.4 (99) | 1.0, 3.0 (92) | 1.0, 4.8 |
| 30, fourth, 4 | 15.3, 46.7 (30) | **2.4, 5.4 (91)** | 6.2, 15.1 (50) | 7.8, 19.6 (46) | 5.8, 15.2 (85) | 2.4, 6.0 |
| 14, sixth, 4 | 10.9, 28.9 (60) | **1.0, 2.8 (95)** | | | 2.4, 6.7 (88) | 2.4, 6.4 |

- **1.22 was taken** (feedback of 05:10Z: the narrow ones first). Down to depth 3 rungs of 1.35 are as good and cost less than before; at depth 4 they aren't, half of the threads are missing. The web of before was farther from itself than any of these: it began at too late a growth.
- **The price:** 17 to 20 steps where there were 15. A set of runs to depth 4 takes 26 to 31 s on this machine where it took 19 to 26.
- **One thing against 1.22, measured:** two chains six seconds apart lie 5 and 13 cells apart at depth 4 at minute 30 (3 and 9 at minute 14), where the old ones lay 1 and 3, and rungs that begin at 1.8 and end at 1.15 lie 1 and 4. Why, I haven't looked into. **Those mixed ones are the next thing to try:** no more steps than before, nearly as true, and steadier. It is one line.

## Round 13: `claude/the-seam` (7f3ac6276) over NO FRAME and FIXED RUNGS (6941c876a)
- **Kept:** all of it, no clash.
- **Better, in the short ride of the bench** (`stills/one-ride-rounds-10-12b-13.jpg`: round 10, 12's second part, now): the last rolls have more and brighter threads than ever, never under 12.7 in 100 cells lit (8.2 before); no light leaps by more than 19 in 100; 6.7 ms in the middle, 13.6 one in twenty. A little worse: at 0.1 maps wide the strands are softer at first.
- **Worse, IN THE BROWSER** (`stills/browser-round-13.jpg`, row by row; the same ride as round 12's: 19 minutes, an hour of 30, 40 s of rest at each place):
| Place, seconds in | What stands there | What the page asked for while one stood |
|---|---|---|
| the whole, first way out, 101 | **black** | a chain begun anew at 62 s; its last leaf at 83 s; from then on **nothing: no leaf, no patch, no picture.** The box (`patch 0`) was last asked for at 62 s, before the new chain |
| the whole, second, 600 | **the map's points alone** | a chain begun anew at 555 s, the last leaf at 576 s, then nothing; no box for it either |
| 100 million, second way in, 695 | **nearly black** | the last picture at 648 s, the last leaf at 664 s, nothing till one rolls on at 694 s |
| a billion, first way back, 552 | coarse blocks, a finer oblong in them | pictures none after 538 s |

  So my reading, not proved: after a chain is begun anew the page takes what it has for enough. What it lacks (the box at the whole; a picture of the depth one stands at) isn't in the order of asking, or `LACKS` doesn't see it. (In the first row my own typecheck ran beside it for some seconds; not in the others.) The bench can't see it: it waits till nothing is asked for.
- **Memory:** second way in 681, 689 and 885 MB, the most on the way 1,073 (round 12: 1,053, 1,022, 1,065). The bar is 850 and 1,000. No helper failed.

### The mixed rungs: two tries, 1.22 stays (feedback of 05:24Z)
Asked for: two chains 6 s apart within 2 and 5 cells (the middle one, nine of ten), and no farther from the truth than 1.5 times the web about another middle.
| Depth, minute | | 1.6 to 1.15 (14, 16 steps) | 1.45 to 1.15 (16, 18) | 1.22 (19, 20) | Another middle |
|---|---|---|---|---|---|
| 3, 14 | from the truth; two chains | 1.0, 2.0; 1.0, 2.4 | 0, 2.0; 0, 1.0 | 0, 1.0; 1.0, 2.4 | 1.0, 4.0 |
| 3, 30 | | 0, 2.4; 0, 1.0 | 0, 1.4; 0, 2.0 | 0, 1.4; 0, 1.0 | 1.4, 5.4 |
| 4, 14 | | 3.4, 9.0; **3.8, 9.7** | 2.8, 6.8; 1.4, 3.4 | 1.0, 2.8; **3.4, 9.0** | 2.4, 6.4 |
| 4, 30 | | **8.5, 22.4;** 2.4, 6.2 | 2.8, 7.4; **7.2, 20.9** | 2.4, 5.4; **5.2, 13.2** | 2.0, 7.0 |

Neither holds all of it (bold: over the bar), so 1.22 stays: nearest the truth everywhere. It doesn't hold two chains together at depth 4 either; nor does any that is as true. My reading: at that place and depth a leaf's threads hang on very little, and six seconds of growth are enough; the web of before was steady there only because it was far from itself. The glide has to do the rest.

## THE LAST CLOTH IS HELD (26 December; `tended` in `under-pane.ts`, by the feedback of 05:24Z)
Past 36:00 no patch is made any more; those of the last chain stay, are drawn on and go with the map, till the cycle ends. Then all of it goes, helper and all. `stills/the-last-cloth.png`: universe 456, two notches in, 35:54, 36:06, 38:00, below 44:00, 47:00, 50:00.
- **Claims** (`Temp/check-omega-last-cloth.cjs`): over 36:00 not a cell of the web is another; no patch is asked for after it, standing or rolling; it stands at 38:00, 44:00 and 50:00; in the next cycle it is gone; whoever comes only at 40:00 has none, as before. Three faults planted, each seen red: all let go at 36:00, asked for as ever, kept into the next cycle.
- **For the ending's lane:** the web doesn't fade by itself, it stands in full light while the map draws in round it. How it is drawn out, frays and goes out is that lane's law (`outOf`). Till that is joined the web goes at the cycle's turn at once.
- **What it costs:** the web's memory is held till the cycle ends, where it fell to 0.3 GB at 36:00. Leaves let go for the limit are still woven again for the patches there are.
- Not touched: whoever is past the whole map is brought home before 36:00, as ever; the way to one galaxy ends at 36:00.

