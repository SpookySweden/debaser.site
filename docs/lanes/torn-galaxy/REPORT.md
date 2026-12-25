# A GALAXY TORN BY A HOLE: report, newest first

## Steps 2 to 4 (2026-12-25)
**The switch** `TORN.on` is off. `?torn=1` turns it on for one tab.
**Look at:** `film-near.mp4` (30 s, a hole 21 cells wide) and `film-rest.mp4` (the same fall, 30 s, the hole 7 cells): the site's own engine, 1920 x 1080, at CYCLE 10's own pace, nothing sped up. Then `step-1.png`.

`browser.png`: the real page in Chromium, off beside `?torn=1`, the same hole at the same moment of CYCLE 10 (a dev server; the galaxy made by the real helper thread, which starts only with the switch: `Temp/TORN/browser.cjs`).

**What one sees.** A galaxy leaves its place in the web and comes in; its near side is pulled out into a bridge, its far side into a tail; what left first comes round first; over some minutes it all settles into a ring in its own colours, and the hole's own ring is brighter for it.

**What I decided, and why**
1. **Which galaxies.** A hole takes hundreds in an hour. One at a time at each hole is seen torn (the next 10 minutes of the hour later at the soonest): about 40 to 45 a cycle. A spiral before a giant (it has arms to be drawn out), the fresher and bigger first, and one that already stands where the way in begins, or it would have to be carried across the map first. All others go as today.
2. **The pace.** One unit of the law's time is 1.8 s of the hour (0.3 s at CYCLE 10). The first suns (one in a hundred) are at the ring at the galaxy's own date; when that is in its fall differs from galaxy to galaxy, so the maker notes it and the fall is set by it.
3. **Near enough goes by the hole's disc, not by the zoom**: a body from 5 cells, wholly from 8. The brief says about zoom 10; but a great hole is as big at zoom 3 as a small one at 25. At the page's resting view most holes are 1 or 2 cells: there it is the stroke of ten dots, for the four minutes of the hour round its date.
4. **How big it is:** half the hole's disc, times its kind and its own size, as in `torn.cjs`. That is bigger than its neighbours in the web are drawn where the hole is big and the view far: it grows as it comes in. The picture that has its yes is so; if it is too much, `size` in `fallSteps` is the one number.
5. **It is drawn over the bent sky.** The map bends its sky round a hole after the galaxies are drawn; so the galaxy coming in and its own stars stood in two places. Now it leaves from where it is seen, and comes in over the bent sky (`drawHeld`, `seenBent`).
6. **One that meets another galaxy, that somebody is flying to, or that is not made in time, goes as today**, to the end.

**Proved** (`node Temp/check-omega-torn.cjs`, nine claims; `--plants`: 13 faults planted, all caught): its suns are the galaxy's, none before, none after without a ring; nothing behind is on the disc; the same twice, the same at every DETAIL; off is `main`, cell for cell; the dates; not in time, as today; two bodies at most; nothing jumps; the helper's files. The check found two faults of mine: the list of falls was another at DETAIL LOW, and the jump of point 5 was seen in the film.

**The cost** (`node Temp/TORN/cost.cjs`, 600 x 323, by turns in one process, two torn galaxies, holes 12 to 17 cells; for the coordinator to time on the middling card's machine):

| | off | on |
|---|---|---|
| a picture, the middle | 3.0 ms | 4.9 ms |
| one in twenty | 3.9 ms | 5.9 ms |

One hole that fills the view (32 cells) is 1.2 to 1.6 ms by itself. A making is 0.27 s, on the helper. The list of a cycle's falls is 45 ms, in 171 steps on the sky's own thread, the longest 4 ms.

**The repo's own checks:** types clean, the production build passes, and of the 236 checks these files can touch 226 passed at once. The other ten: one was this branch's and is mended (`check-page-errors`: the switch's part stood outside the page's safety wrapper). `check-cyclical-prefetch` passes when run by itself. Eight fail the same on the code before this branch, on this computer: `check-cyclical-dive` (14 ms where 12 are allowed, on both), `check-omega-gentle-from`, `-afterglow`, `-around`, `-disc`, `-slide`, `check-owed-renders`, `check-starfieldplus-descent`.

**What I don't know**
- The film was made here and not on the fleet: the fleet pushes branches of its own, and this lane pushes to its own only. For the same reason the checks ran here.
- Timed on this computer only, without a card.
- TRUE HOLES: when its law of bent light lands, `TORN_LOOK.bend` and `seenAt` should give way to it.
- Somebody who clicks a galaxy already on its way in is flown to its place on the web, as today, not to where it is drawn; nothing breaks, but the view slides a little.
- The neighbours stir by at most a cell or two near by; one has to know it to see it.

## Step 1: the four moments out of the engine (2026-12-25)
`step-1.png`: `TORN.png` on top, then its own sums on the same live hole, then the engine at 384, 1,000 and 3,000 stars. Made by `node Temp/TORN/four.cjs`.
- **384 stars are enough**, also for the bridge near by. What makes them a body: each star is a small clump, whose dots lie between it and two stars that stood beside it in the galaxy, so the clump is drawn out as they are. 1,000 and 3,000 look the same but for a few dots.
- How far out and how far round the stars are agrees with `torn.cjs` at five moments (28, 37.5, 60, 84, 520 of its time), from the first hundredth to the last.
- **Not quite the same:** the falling stream is thinner than in the measure, because here the arms are the galaxy's own, not two drawn for the picture.
- Kept: 92 kB at 384 (240 at 1,000, 720 at 3,000). Made in about 0.3 s, 0.7 s, 2 s on this computer.
- TRUE HOLES' bent light is not on `main` yet (`hole-look.ts` has none of it), so `lay()`'s law is used.
- The moments of `TORN.png`, found by laying its sums over it: 28, 37.5, 84 and about 520.
