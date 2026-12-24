# DRAWING IN FATES 3: Luke's two changes to the black ending

`claude/drawing-in-fates-2` (2fd982b7) didn't have the two changes, so they are made here. `DRAWN.on` true, `DRAWN.from` 456: the first cycle with it begins at 00:00 UTC on 24 December.

## What a person sees
- At POINT B (51:00) the corner says **POINT B: ONE HORIZON HOLDS EVERYTHING**. Cycles before 456 say the old line.
- **The lights start at 55:48** in place of 58:05. A handful by 56:00, about 450 at 56:45, 1,700 at 57:30, 3,900 at 58:15, all 5,700 at 58:41 (universe 420). A fifth of them by the middle, over half in the last third. None goes out, none moves.
- Black for **49 s at CYCLE 10** in the film (50:59 to 55:53, where the first light shows), 71 before.
- From 58:41 on, every picture is `main`'s, cell for cell.

The film: `420-cycle10.mp4`, stills in `stills/`, words in `FILM.md`.

## Looked at: 0.93 stands, nothing had to be moved to 0.95
Stills at 56:00, 56:45, 57:30, 58:15 in universes 420, 431 and 9: single scattered points, no ring and no double. **One thing to know:** the crunch starts from a picture that repeats across the screen, so from about 57:30
that repeat can be faintly made out in the columns of lights, and by 58:15 it is plain. That comes with how many lights are up, not with when they start; a later start would not take it away.

## Two choices made on the way
- **Calm** (reduced motion, or SANDBOX faster than 100) has no rise, and its still picture comes back at 58:05 as in fates-2, not at 55:48: that early the holes in it would be small rings. (`ENDS.still`)
- **WHOLE** is now fitted, all through the rise, as it is when the crunch begins. At 55:48 the shrink is still under way, and between tall bars it would have dragged the lights about.

## Its cost
The lights are gathered once and kept; again only when the view, the screen, the colours or the cycle changes. On this machine (WHOLE, 600 by 323 cells, step and picture): 0.1 ms at 57:30, against 1.4 ms for the one picture that gathers them. Not timed on a laptop.
**To time 57:30 in WHOLE on a laptop:** `node Temp/black-ending/speed.cjs <a checkout of claude/drawing-in-fates-2>`, the row `57.5`.

## Proof
- `check-omega-black-ending` against `main`'s own code: 8 claims hold, 15 breaks each caught. New: the slow start, WHOLE between tall bars, the list kept and gathered anew after a move.
- `npm run verify` passes. The switch ON: one build, 867 files read, started, 301 pictures drawn in cycle 457, no error. The built page looked at in cycle 460: empty at 51:01 and 53:00, the new line in the corner, a handful of lights at 56:00.
- A fresh clone of the pushed branch: 9 of 9 checks (black-ending, drawn-fates, drawing-in, cosmology, way-out, structure, red-glow, seeds, where).
- `checks:changed` (171): 163 passed at once. The other eight:
  - **Red on `main` too, the same words, not touched:** `check-floating-player`, `check-omega-survey` (its other 131 claims hold here), `check-starfieldplus-descent`, `check-starfieldplus-grand`.
  - **The machine's load:** `check-omega-where` and `check-starfieldplus` pass alone. `check-cyclical-prefetch` (memory grown over a million calls) comes and goes on `main` as well.
  - **Mended in the check:** `check-omega-laws`, 0.72/unlit/out/jump. It came with fates-2 meeting the newest `main`: the galaxy it flew out of is now taken in mid-flight, so the way out's dark put it on the web, as it
    should, and that read as a jump. It now takes an unlit galaxy that outlives the flight; all 216 unlit cells hold. The whole laws check was not run again after that.
- `checks:changed` says FULL RUN DUE: there has been no whole run on this machine. Not done.

`main` moved on while this was proved (to 8a2e5876). Tried, not joined: it merges with no conflict. The proof above is of the branch as pushed, on the `main` of 11:26 UTC.
