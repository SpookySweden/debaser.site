# SOUP FAST: the soup and its clearing, as they look now, in a fifth of the time
Branch: `claude/soup-fast`, cut from `claude/soup-3` (46047cee), with the newest `main` merged in. The last commit turns the soup **off** (`SOUP.on` false): it goes on only with Luke's yes.

**Why:** the look is right and with Luke ("i like the new goo transition, keep working on the light escaping"). On his laptop, the slowest machine that counts, it is far too slow. A picture has 16.7 ms.

| Laptop, DOT SIZE 4, DETAIL HIGH, 1920 x 1080 | main | soup, middle | soup, 1 in 20 slower than |
|---|---|---|---|
| Map 3:09 | 6.2 | 14.8 | 21.6 |
| Map 3:34 | 6.1 | 8.9 | 12.4 |
| Map 4:50 | 3.5 | 16.7 | 20.9 |
| Beside a star 3:34 | 2.2 | 22.6 | 29.8 |
| Beside a star 4:47 | 2.3 | 67.9 | 77.8 |

**Where it goes:** beside a star at 4:47 the clearing takes 65.9: `aimRow` (soup-grid.ts, where each row looks) 25.0 and `rowOf` (reading the fields along it) 33.0; it aims three times a row, for the near fog and for the wall at two sizes. At 3:34: 21.0, of it 8.3 and 8.9. Map 4:50: 14.9, of it `rowOf` 3.0, the rest its cells and the 6,400 dots of light. Map 3:09: 8.1.

**The aim:** at every one of the five places a whole picture at 11 ms in the middle and under 16 for 19 in 20, on the laptop. You can't time the laptop: on your machine measure soup and `main` side by side at the five places first, and aim at the same share: beside a star at 4:47 the soup's own part to a **seventh**, at 3:34 to a **third**, the map's to a **half**.

## Ways to weigh (your judgement; measure each before the next)
- From inside, where a cell looks changes only when you turn: keep it, and work it out again only then, a part of the rows each picture while turning.
- The soup is smooth. Read its fields on a coarser net (every third or fourth cell each way) and draw between; keep edges, lips and the dither at full fineness from the smooth value, so nothing looks blocky. This alone may do it.
- It changes slowly. A coarse net need not be new every picture: half of it each time, or new every third picture with the ones between drawn from two of them by the clock.
- One small ball of the sky (or a square tile for the map) worked out in the helper threads and read by direction.
- The dots of light: fewer when the view is large, their paths kept and not worked out anew.
- The sky's own saving (its steps) should reach the soup too, as a last resort, not as the cure.

## Hold
- **The look:** beside each other, still for still at 3:09, 3:34, 4:43, 4:48, 4:52 and 4:54, map and inside, old and new: no difference he would name. Send the pairs. No blocks, no swimming, no jump when you turn or stop turning.
- Paused, it stands still. Back in time and jumps as now. Motion off: one whole picture. From 4:58 on it is `main`'s web, cell for cell; with the switch off everything is `main`, cell for cell; STARFIELDPLUS always.
- All of soup-3's own checks and planted faults, and a new one for the work done a picture (count what is worked out, not milliseconds), seen red with the saving taken out.
- `npm run verify`, the changed checks, the laws check.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `docs/omega-files.md`, `docs/lanes/soup-3/REPORT.md` first. Your own machine for every test; never push `main`; no pull request; no database; no artwork by code. Push early and after every step. Checks about a minute each, long ones split and side by side. Red twice on the same thing: stop and report. Don't end your turn while a test still runs. Read `docs/lanes/soup-fast/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/soup-fast/REPORT.md`, short, with before and after at the five places. Last commit's subject starts with exactly **SOUP FAST READY**.
