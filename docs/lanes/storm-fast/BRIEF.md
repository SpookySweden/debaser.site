# STORM FAST: inside a storm, as it looks now, in a third of the time
Branch: `claude/storm-fast`, cut from `claude/storm-inside` (3444c55a) with the newest `main` merged in. The last commit leaves the storm **off** (`INSIDE.on` false in `app/lib/backdrops/starfieldplus/inside.ts`): it goes on only with Luke's yes.

**Why:** the look is with Luke now. On his laptop, the slowest machine that counts, it is too slow. A picture has 16.7 ms.

| Laptop, DOT SIZE 4, DETAIL HIGH, 480 x 270 cells | storm off | storm on |
|---|---|---|
| water world, the middle second | 15.5 | 29.2 |
| ... 1 picture in 20 slower than | 21.1 | 37.0 |
| its worst second, in the thick of it | 16.8 | 41.4 |
| gas giant, the middle second | 10.2 | 29.5 |
| ... 1 picture in 20 slower than | 14.1 | 35.7 |

And about 7 ms in the last ten seconds of the water flight, when hardly any of the storm is round you.

**The aim:** the storm's own share under 4 ms in the middle and 6 in its worst second; nothing at all where none of it is seen. The water world is at 15.5 without it: so in the thick of a storm the picture should get CHEAPER elsewhere: what the cloud hides need not be worked out (far land, sky, stars, sea glitter behind it).
You can't time the laptop. On your machine measure off and on side by side along the same two flights, second by second, find what the time goes on first, and aim at the same shares.

## Ways to weigh
- Land and sky behind thick cloud: not worked out, or every third cell.
- The three layers of torn cloud on a coarser net with the dither at full fineness (they are soft); a layer that adds nothing is left out.
- What changes slowly (cloud shapes, the wall of the eye) not new every picture.
- Rain: a fixed small number of strokes, their paths kept.
- Out of the storm: find the 7 ms and end it at the first line.

## Hold
The look, still for still at eight moments of both flights, old and new beside each other: no difference he would name, no blocks, no swimming, no step in or out. The lightning's rule (one flash at a time, 2.6 seconds apart). Paused, it stands. Off: `main`, cell for cell; STARFIELDPLUS always. All of storm-inside's checks and planted faults, and a new one that counts the work done a picture, seen red with the saving taken out. `npm run verify`, the changed checks, the laws check.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `docs/omega-files.md`, `docs/lanes/storm-inside/REPORT.md` first. Your own machine for every test; never push `main`; no pull request; no database; no artwork by code. Push early and after every step. Checks about a minute each, long ones split and side by side. Red twice on the same thing: stop and report. Don't end your turn while a test still runs. Read `docs/lanes/storm-fast/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/storm-fast/REPORT.md`, short, before and after along both flights. Last commit's subject starts with exactly **STORM FAST READY**.
