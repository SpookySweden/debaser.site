# J1, THE WEB IN DEPTH: report
Branch `claude/web-in-depth`. `JOURNEY.on` is **off**; to see it: `?journey=1`. Look first: `film/the-web-in-depth.mp4` (30 s, 16 MB), then `film/turns.mp4` (the same turn at 5:00, 15:00, 27:00, 36:00, whole and cut open), `stills/`.

## What isn't right
1. **Only the map's own piece can be stood in.** Everywhere else the web is no finer than a 64th of a map, and close up it thins to nothing. So the wheel goes where one points down to the filled screen; from there on, if that place lies outside the map's piece, the way bends gently to its nearest place. That is a choice of mine against "in to where one points". **Question 1:** right for now, or should a fine web be made wherever one goes (large)?
2. **Safari is slow and heavy.** Its engine (on GitHub's Linux) takes 20 to 47 s to lay a moment's grains, where Chrome takes 5 to 9, and came to about 1,000 MB over an empty tab. The web is the same and the page never waits, but there it lags behind the hour. I tried one cure (lists of another kind); it did not help, and I don't know the cause. In Chrome: **about 410 MB over an empty tab at the most** with one moment made, page and pictures counted in, about 450 with two. The brief said about 400.
3. **The first web takes 25 s on this slow machine** (8 to 11 s once a cycle, then 12 s a moment; in between 15 s are allowed). Until then today's picture stands, with GATHERING THE WEB. The brief's own machine is about 1.9 times as quick.
4. **The hold of 6 ms** is not measured on the gaming PC. Measured: Chrome on GitHub's Windows computer 3.2 / 3.5 / 3.4 ms (shape / filled screen / room), Firefox there 4. On this slower machine 6.5 / 10.9 / 6.2, the longest 19.9 (it runs the brief's own bench 1.9 times slower than the brief did). Please run `node Temp/WEB-DEPTH/speed.cjs` there, nothing beside it: a minute, old against new in turns.
5. A small comb of short upright strokes in one thread of `fill-27` (right of the middle, low): cloth stretched farther than it is read. 5:00 is still faint, though more than twice what it was. The box's own knots stay a little beady close up.
6. At the block's faces the web is still slightly fuller than inside it (1.8 against 1.5 times the mean, across; none the other ways). Not seen in any picture I looked at.
7. The helper's two moments go over into each other box by box (each box at a time of its own, moves of under a cell), not by every grain sliding. `carry` itself does run between them.
8. **Motion off is written but untested:** one still a step, by the code; no claim watches it and I have not looked at it in a browser.

## The four risks
| | |
|---|---|
| 1. The helper in a real browser | No picture of the page over 25 ms while it works (Chrome 21, Firefox 24, Safari's engine 23; on GitHub's Windows computer Firefox drew every 32 ms with nothing going on, and 33 while the helper worked). Gathering 2.5 to 5 s, grains 5 to 9 s (Safari's engine 20 to 47). Memory above |
| 2. The same for everybody | **It was not, and now it is.** With the shared sines alone, Firefox made another web than Chrome: `a ** b` in `block-fields.ts`. `Math.pow` in its place was not enough, the builder's own shortener writes it back. One step of the build for that one file (`scripts/web-kernel/same-power.cjs`) cures it, seen in the built file. Chrome, Firefox and Safari's engine on Linux, Chrome and Firefox on Windows: every number alike (mark `ac0a6205`), and the painted picture too (`15ac6840`) |
| 3. Which way of turning | (a) three stacks: 17.5 ms, combed at 45 degrees, 43 in 100 of the light jumps as they change. (b) sheets laid anew: 7.5 ms, level lines. **Neither was taken:** the web as grains of light, cast afresh for every picture, took 7.3 ms plain, has no joint to see and nothing to lay anew; with the kernel (c) it is quicker still. `stills/risk-3-...png` |
| 4. Bare threads | The bench's one step looks like chains of dots, a gravity run has bright beads; read as cloth, ours has ropes with bodies and knots. No galaxies dealt. `stills/risk-4-...png` |

## Your feedback
Box 2 maps wide; light rising steeply, so hollows are dark; at 27:00 the centre is one knot among equals, at 36:00 a glow, plain when cut open; threads, not crumbs; the straight upright thread was a wall at the block's face (the free waves did not agree with the block's: they do now, and a claim watches it); rows of dots gone but for 5 above; what is near and out of focus thins away; 5:00 lighter; black all round; two figures at most.
Three lattices kept, not two: the innermost is what makes the room crisp.

## Found on the way
The block's own lattice stood half a block out in depth (the claim "the block's own" caught it). `chooseCentre` would have failed in a cycle without a fitting knot.

## Proof
`node Temp/check-omega-web-depth.cjs`: 48 claims, a minute; `--plants`: 17 faults, each seen red. On the built page by hand (`Temp/WEB-DEPTH/ride.cjs`; `stills/on-the-page.png`): waiting, the shape, in, the room, turned, let go, cut, out again; no error; a step with its picture 4 to 8 ms.
Off is `main`: `same-sky.cjs`, 1604 pictures in 27 scenes, all the same, STARFIELDPLUS among them. `npm run verify` in a clean copy of the commit (`fa1b1fa`, only this report after it): passed. THE BLOCK's three checks: green.
The 28 checks that read the shared files I touched: green (`check-omega-survey.cjs` named the old way in and now follows the new one through). **The whole suite was not run:** the runner says a full run is due (741 checks); that is the coordinator's to call.

## Touched outside `web-*`
`backdrop.worker.ts`, `Backdrops.tsx` (the door), `marks.ts` (one field), `globals.css` (the map's corner hidden while the web is up: its width and its "click a galaxy" are not true there), `next.config.ts` (the build step), `docs/omega-files.md`. New: `scripts/web-kernel/` (the kernel in C, 6 kB built; whoever changes it needs clang). `block*.ts`: read only.
Left behind: throwaway branches `fleet/WEBDEPTH...` and `fleet/WEBDEPTHW...` on GitHub; this session may not delete branches.

## Questions
1. Above, at 1.
2. The centre is chosen at least 0.38 of a map outside the block and near enough that the block lies inside the shape. With a box of 2 there is little room for "unimaginably far". Is that all right for a model?
