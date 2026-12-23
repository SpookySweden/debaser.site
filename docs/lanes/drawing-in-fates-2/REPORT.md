# THE BLACK ENDING

Branch `claude/drawing-in-fates-2`. `DRAWN.on` true, `DRAWN.from` 456 (00:00 UTC, 24 December). Films: `FILM.md`.

**Luke's two later changes are NOT in here** (the line ONE HORIZON HOLDS EVERYTHING, and `ENDS.rise` 0.93): the coordinator gave them to `claude/drawing-in-fates-3`, which has begun.
**That lane needs this branch's last commits too**, if it was cut before them: `2fd982b7` mends `check-omega-way-out`, which is red without it.

## What a person sees
- From 50:42 the last hole closes, ring and all, and in WHOLE the map's two dotted edge lines fade with it. From 51:00 to 58:05 the sky is empty: 71 s at CYCLE 10, 7:05 at CYCLE 60.
- From 58:05 the crunch's lights come up one by one, in its colours, each standing where it will start its fall. From 58:41 all is as it was.
- The corner says `POINT B: NOTHING IS LEFT TO SEE. NOTHING LEAKS` once. Pointing finds no hole in the black, nor one you made yourself.
- "Black" is the page's own ground, as the brief asks: **dark brown in the default theme** (`stills/real-page-53.png`).

## Where I chose
- **The lights stand still.** The brief had the shrink go on underneath, but then the lights move, and some go out as others come. So the rise lays the universe at its size of 58:41.
- A hole the dark reaches at the very end closes by 51:00 too, so none is cut off half gone.
- A drawn-in cycle looked at in SANDBOX ends in black as well; faster than x100 there is no rise. SANDBOX itself is untouched.

## Proved
- `check-omega-black-ending` (new): 7 claims, 10 breaks, each seen red. 144 pairs of pictures from 58:41 to the end of the flight out are the same cell for cell, against this code with the law off and
  against a checkout of `main` (`--against`). 120 pictures of the black have no lit cell.
- `check-omega-drawn-fates` (10 claims, 23 breaks) and `check-omega-cosmology`, brought up to the new ending.
- The built site (mock data, switch ON) in a real browser, cycle 460: no errors, the new line at 51:01, an empty sky at 53, 56 and 58, the lights at 58:21.
- In a fresh clone: lint, tokens, types and a build pass (run one by one, not as `npm run verify`). Types need a build first there: Next writes some of them.
- `checks:changed` in that clone: 164 of 171 at the first go. The seven:

| Check | Why | Now |
|---|---|---|
| `check-omega-way-out` | mine: it wanted light at minutes 54 and 51.6 | asks for black there, and for the soft return of light in a cycle before the law; 22 of 22 breaks caught |
| `check-omega-laws` | from the fates joined with the newest `main`: by the new dates it chose a galaxy taken half a second before, still going dark | chooses one gone 5 seconds; all 164 "taken" cells hold |
| `check-cyclical-prefetch`, `check-starfieldplus-grand` | load | pass, run again |
| `check-floating-player`, `check-starfieldplus-descent` | red on `main` too | untouched |
| `check-starfieldplus` | times itself (DUST LIGHT under 1 ms); red on `main` here too | for a faster machine |

The runner also says FULL RUN DUE, because this machine never had one. Not run.

## Not proved, and what to know
- **To time on the laptop: the rise at 58:20 in WHOLE.** Here, a step and a picture, before / now (`Temp/black-ending/speed.cjs`): 53:00 2.8 / 0.5 ms; 58:20 0.3 / 0.6; 58:36 0.4 / 0.7.
- `main` has moved on since I joined it. It still merges without a conflict; nothing was run on that.
- **In the black the corner still says CLICK A GALAXY TO FLY TO IT and ON A THREAD,** as it did at POINT B before. Now there is nothing at all there to click.
- **Seen on the way, from the step before, not mended:** a hole that is feeding when the dark reaches it loses its jets in one picture (seen near minute 42 of cycle 2520), while the hole itself fades.
