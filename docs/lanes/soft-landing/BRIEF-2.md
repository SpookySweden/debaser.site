# SOFT LANDING 2: the practice must not be felt in orbit
Branch `claude/soft-landing`, go on from 44baf7048 (merge the newest `main` in first). One small thing, then READY.

**Measured on a real machine (08:08Z, 24 December):** the fall is a PASS, its slow pictures 30 to 55% quicker. **The first two seconds at a page's first world, still in orbit, are not:** the middle picture 18 to 39% slower, one in twenty 10 to 72%. The cost is the practice itself: 52 small pictures, drawn almost one a frame (`warmUp` in `terrain/globe.ts`, `practiceTiles` in `terrain/tiles.ts`).

**The rule it must meet:** at rest and moving in orbit no more than 5% slower than `main`, middle and one in twenty, in EVERY second from the first ground shown; and the fall keeps at least four fifths of what it gained.

**A way, not an order:** practise slowly while he stays in orbit (one small picture every third or fourth frame, or by the time left in the frame: none in a frame that is already long), and quicken only once the wheel starts down. Practise first what the first notches need, the lowest heights last. Begin sooner where it costs nobody anything: on the flight to the world, before any ground shows. Can part of it be a smaller picture, or fewer of the 52? Say which of them brings what, and drop those that bring nothing.
**He who falls at once** gets less: measure that too (wheel at 0, 0.5, 1, 2 and 4 s), and say it in the report. It must never be worse than `main`.

**Prove:** `Temp/soft-landing/`'s own measure with a new line, orbit second by second, old and new in turn in one run, four runs each; the picture is `main`'s in every cell, as before; the check's planted faults, and a new one: practice at one a frame, seen red. Checks about a minute. Again in a fresh clone.
**Rules** as in `BRIEF.md` beside this file. Never push `main`; no pull request; no database. `FEEDBACK.md` here, if it is there, whenever you push. `REPORT-2.md`, ten lines, what isn't right first. Last commit's subject starts with exactly **SOFT LANDING 2 READY**.
