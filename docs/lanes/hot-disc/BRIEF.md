# HOT DISC: matter round a great hole never cuts black blocks out of the sky
Branch `claude/hot-disc`, cut from the newest `main`. Small lane. **A fault of the live site** since 2026-12-11 (84aaf473): found on 24 December by riding the built page.

**What one sees today:** near a galaxy's great hole, on the page's own brown (the look a visitor has who has chosen nothing) large true black slabs and blocks stand in the glow, their edges in straight steps of 4 and 8 cells. On a near-black page it hardly shows, which is why nobody named it. Cycle 463, share 0.4, galaxy dot 11506, seed 3236011039 (HEART 16.8 MILLION SUNS), at the star UMTOV-17.

**Where:** `app/lib/backdrops/starfieldplus/grand.ts`, `cellOf` and `block`: `if (bright > SOLID) pixels[...] = black`. Matter brighter than `SOLID` (0.1) hides what is behind it, and a cell its dither leaves unlit is painted true black, all at once along a line where `bright` crosses 0.1.

## The law
1. **True black is the hole's own shadow (`ray.dark`) and nothing else.** That stays as it is, cell for cell.
2. **Matter is something that glows.** Where it hides the sky, an unlit cell takes a dim ink of the disc itself: the page's own ground colour with a little of the disc's shade at that brightness, never darker than the page.
3. **It hides by degrees:** nothing at 0.04, all at 0.35 (settle the two by eye), and between them single cells give way by a dither of their own, one that doesn't line up with the glow's. So the disc's far edge thins out in dots; no line, no block.
4. **No steps of the working grid:** `bright` is asked in blocks of 4 and 8 cells far out. What is decided by it (hides or not) has to run smoothly over a block, as the light does, so no edge follows the grid.
5. The disc's bright part, its bands, its bending and its turning stay as they are.

**STARFIELDPLUS uses this file too and stays cell for cell:** the new way comes in by a parameter that only OMEGA passes. In OMEGA it is on at once, no switch: a mend. But show it first (below).

## Look
On the page's brown, on near-black and on one light theme; three great holes (small, middling, the giant above); from the galaxy's edge to close before the hole, and beside it: BEFORE beside NEW, ten stills at full size. Say in words what is worse. The hole must look no smaller and no weaker than before. **Film,** 25 s, BEFORE beside NEW, the way in and past it, `-crf 16`, under 20 MB, on the brown page.

## Prove (each with a planted fault, seen red; a minute a check)
- Outside `ray.dark` no cell is darker than the page's ground (plant: today's black).
- Along any row no straight end of the disc longer than 6 cells over 3 rows (plant: today's blocks).
- The shadow's cells are the same as before, to the cell. STARFIELDPLUS: `same-sky.cjs`, all scenes; OMEGA's scenes without a great hole in view the same too, and the list of those that change.
- Time: no more than 3 percent over today's, old and new in turn in one run (`check-starfieldplus-grand` has the views); `Temp/hot-disc/laptop.cjs` for the coordinator, 384 x 216, everything it needs in its own folder.
- `npm run verify`, `check-starfieldplus-grand`, `-omega`, `check-cyclical-dive`, the laws; your checks in a fresh clone before the end.

Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`. Own machine; new files under `Temp/` with `git add -f`; never push `main`; no pull request; no database; no artwork by code; `docs/lanes/hot-disc/FEEDBACK.md` on `main`, if it is there, whenever you push. Red twice on one thing: last commit STOPPED. `docs/lanes/hot-disc/REPORT.md`, short, what isn't right first. Last commit's subject starts with exactly **HOT DISC READY**.
