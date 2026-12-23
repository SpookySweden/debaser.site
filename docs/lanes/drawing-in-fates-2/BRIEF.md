From the coordinator, 2026-12-23. Luke has seen the film of `claude/drawing-in-fates` and decided: the black holes stay gone after the dark, his rainbow crunch stays as it is. Code facts below were read on 5c942be1; nothing was run.

**It can start tonight:** cycle 456 begins at 00:00 UTC on 24 December, and `DRAWN.from` is 456. Push the film and its stills as soon as they stand (`docs/lanes/drawing-in-fates-2/`), before the last proofs, best by 15:00 UTC. A clean picture comes before the hour: if it can't be, say so and move `DRAWN.from` on.
- First step: merge the newest `origin/main` into the branch (it is some 370 commits behind) and get the types green.
- One build and one start with the switch ON: switched off, the packer throws the code away. Beware `[a.x, a.y] = [x, y]` on a memory written nowhere else: the packer broke that in another lane.
- New files under `Temp/` need `git add -f`; before READY run your checks in a fresh clone of the pushed branch.
- Report `docs/lanes/drawing-in-fates-2/REPORT.md`, short. "The fleet" below means your own machine: run everything there. Red twice on one thing: stop, last commit STOPPED. Done and proved, switch ON: the last commit's subject starts with exactly **DRAWING IN FATES 2 READY**. Feedback, if any, in `docs/lanes/drawing-in-fates-2/FEEDBACK.md` on `main`.


# THE BLACK ENDING: the holes stay gone, and the crunch comes out of the black

**Branch** `claude/drawing-in-fates-2` from the newest joined `claude/drawing-in-fates` (5c942be1). Only cycles from `DRAWN.from` on change. A cycle before it, a tab that isn't on the map, SANDBOX and the opening stay exactly as they are.

## What a person sees (a 60-minute cycle; CYCLE 10 in brackets)
| When | Today on the branch | Wanted |
|---|---|---|
| to about 49:40 (8:17) | the dark spreads; joined holes are gone; the heaviest hole is still drawn | the same |
| the last galaxy has gone, to 51:00 (8:30) | the heaviest hole alone | **the heaviest hole fades out too.** At 51:00 nothing at all is on the screen |
| 51:00 to 55:12 (9:12), POINT B | every hole comes back by 51:15 and stands | **black.** The corner says the new line once |
| 55:12 to 58:05 (9:41), the shrink | the holes shrink and repeat across the screen | **black** |
| 58:05 to 58:41 (9:47) | the same, as dust | **the crunch's own lights come up out of the black,** one by one, already in the crunch's colours, each where it will start its fall |
| 58:41 on | the crunch, then the opening | **exactly today's, cell for cell** |

## Do
1. **`rim-look.ts` `holeThere`.** Take out the return at `JOINED.back`. New: `ENDS = { rise: 0.968 }`. For a drawn-in cycle:
   - a joined hole: as now until its fade is done, then 0;
   - **the heaviest and its twins:** 1 until `LAST_SWALLOW` (0.845), then down to 0 by `STILL_FROM` (0.85), by `ease`;
   - every hole: 0 from `STILL_FROM` to `ENDS.rise`; **1 from `ENDS.rise` on** (the picture under the crunch needs every hole, as today).
   `JOINED.back` goes. Whatever reads `stands` (drawing, bending, pointing) then follows by itself: check `weighSmall`'s loop in `sim.ts`, which asks `holeMass > 0` and must ask `stands`.
2. **`darkmatter.ts`, the rise.** `drawEnding` today does nothing before `ENDING.from` (0.978). New, for a drawn-in cycle only, when `ENDS.rise <= f < ENDING.from` and not `still`: run the same gathering of lights as at `ENDING.from` (every lit cell in its crunch ink, `lastInks`, and every mote), fill the screen with the floor it has at `p = 0`, and draw each light at its own cell, with no fall and no turn, **only if its own rank is under `ease((f - ENDS.rise) / (ENDING.from - ENDS.rise))`**. The rank is a share fixed by the cell: `dealt(i, 7, 7) / 4294967296` (a mote takes its cell's). So lights only ever come, none goes, and at `f = ENDING.from` the picture is today's first frame of the crunch. Share the gathering code with `drawEnding`; do not copy it. Tell `drawEnding` it is a drawn-in cycle by one more argument from `sim.ts`.
   - With `still` (reduced motion, or SANDBOX faster than 100): no rise; the screen is black to `ENDS.rise`, then the still picture `drawSmall` gives, as today.
   - `DARK.look === 'goo'` (off on the site): leave it.
3. **`sim.ts` `renderPane`, the shrink.** For a drawn-in cycle and `STILL_FROM <= f < ENDS.rise`, nothing is drawn: the screen is empty cells (the page's own ground), whatever the scale. Skip `drawSmall` there, it has nothing to draw; keep `state.gooStale = true` and the making of the next cycle (`pourOf` inside `drawEnding` must still be fed from 0.92 on, or the opening is late: call `drawEnding` as today, it draws nothing before the rise).
4. **The line.** `cosmology.ts`: the act's line for a drawn-in cycle is `POINT B: NOTHING IS LEFT TO SEE. NOTHING LEAKS`; for a cycle before `DRAWN.from` it stays `POINT B: ONLY THE HOLES ARE LEFT. NOTHING LEAKS`. One small function (`lineOf(act, n)`) read by `lineAt` and `lineStands`; `ACTS` itself keeps the old line, so `Temp/check-omega-cosmology.cjs` line 97 holds, and gains a claim for the new one. (Interim words, the coordinator's: they change when Luke gives his own.)
5. **Leave alone:** `TIME —` from 51:00 as now (`measuresAt`); the width's words; everything from f 0.978; `ZOOM_LN`; the opening.

## Proof (the fleet only; nothing heavy on SERVER; a build with `DRAWN.on` true)
- **Every picture from f 0.978 to the end of the flight out (f 0.004 of the next cycle) is `main`'s, cell for cell,** in 3 universes at 2 screen sizes, in WHOLE and in the resting view. This is the promise the rest hangs on.
- For `STILL_FROM <= f < ENDS.rise`, at 20 moments in each of 3 universes: not one lit cell, and `stands` is false for every hole.
- From `LAST_SWALLOW` to `STILL_FROM` the heaviest's disc only shrinks; at no f after a cycle's last date is a hole drawn alone for longer than that.
- In the rise: the lit cells of each picture are a subset of the next one's; every lit cell has the ink it has in the 0.978 picture; at `ENDS.rise` none is lit.
- A cycle before `DRAWN.from`: every picture from f 0.8 to the turn is `main`'s. A tab off the map and SANDBOX: unchanged (their own checks).
- **Broken on purpose, each seen red:** `holeThere` left at 0 past `ENDS.rise` (the crunch is thin: the first claim fails); the heaviest left drawn (second claim); a rank that changes with f (subset claim); the rise recoloured apart from `lastInks` (ink claim); the new line said in an old cycle.
- Name for the coordinator to time: the rise at 58:20 in WHOLE (it gathers lights every frame for 36 seconds more than today).

## The film (for the coordinator by about 15:00Z)
49:00 to the end of the opening, at CYCLE 10 at its real pace and at CYCLE 60 four times as fast, today's branch on the left and this on the right, the yellow minute as before, universe 420 and one other. In `FILM.md` say plainly: how many seconds the screen is black at each speed (expected about 85 s at CYCLE 10, 8.5 min at CYCLE 60), whether the rise reads as lights or as small rings, and whether anything pops.

## One number to move if the black is too long or the rise reads as rings
`ENDS.rise`. Earlier (0.96, 57:36) is a longer rise and less black, but the universe is then a quarter of its size and the holes read as small rings; later is pure dust. Do not go below 0.96 without a film.
