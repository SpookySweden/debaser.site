# PAPER FAST: paper land inside its budget, and its last flickers
Branch: `claude/paper-fast`, cut from `claude/paper-land` (c7672520) with the newest `main` merged in. The switch `PAPER.on` stays **off**.

Paper land stands: walls, long shadows, strata C. Luke has film 4 now. Two things keep it from him: it costs 3 to 8 ms a picture more than the readable ground, and small things blink.

## 1. The speed (first)
His laptop is the slowest machine that counts; a picture has 16.7 ms, and the ground is not alone in it. **Aim: no view more than 2 ms over the readable ground at DOT SIZE 4 and 5, and the slowest views (1.5 radii, ice) no slower than 11 ms here.** Times now, middle, readable to paper at DOT SIZE 4: green 1.012 7.8 to 13.7; green 1.03 6.1 to 12.0; green 1.5 8.0 to 15.1; ice 1.5 8.3 to 16.2; sand 1.5 6.8 to 13.5; green 2.2 7.4 to 13.0.
The walls are not most of it: views from 1.3 up have none and cost as much. So start there: profile the orbit and the middle heights function by function before changing anything, and write the table into the report.
Ways to weigh: sheets, edges and shades worked out per tile when it is baked and only read per cell; where nothing but the camera's turn has changed, last picture's cells moved over (as today's ground may do); the open sea and flat sheets decided for whole blocks at once; shadows on a coarser net with a clean edge; the shadow's work not done again while the sun has moved less than a cell's worth.
Time in turns with the readable ground on the same machine, five rounds, and say how far the readable one's own times moved.

## 2. What blinks (from film 4, at 5 to 7 s and the last seconds)
- A wall's face changes tone from picture to picture as the view moves (a dark patch comes and goes on the pink wall over the lake; the two-tone band jumps). A face's light is the land's, not the view's: decide it from the ground's own direction, smoothed along the wall, once.
- Thin upright slivers of light at the ends of walls, one cell wide: leave them out, or two cells.
- Water: one flat bright tone; two or three sheets of depth would do.
- At evening (last still) the near walls break up into small pieces at the right edge.
Measure: a wall's cell that changes its tone while the sun stands and the wall stays in view. Red on today's branch first.

## Hold
The look otherwise as in film 4: put stills from the same eight places beside each other, old and new. Switch off: `main`, cell for cell; STARFIELDPLUS always. All of `check-paper-land` with its 15 planted faults, the terrain checks, the laws check, `npm run verify`. A new check that counts the work a picture, seen red with the savings taken out.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `docs/omega-files.md`, `docs/lanes/paper-land/REPORT.md`, `FEEDBACK.md`, `NUMBERS.md` first. Your own machine for every test; never push `main`; no pull request; no database; no artwork by code. Push early and after every step. Checks about a minute each, long ones split and side by side. Red twice on the same thing: stop and report. Don't end your turn while a test still runs. Read `docs/lanes/paper-fast/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/paper-fast/REPORT.md`, short, before and after at every view. A film on the path of film 4, `-crf 16`. Last commit's subject starts with exactly **PAPER FAST READY**.
