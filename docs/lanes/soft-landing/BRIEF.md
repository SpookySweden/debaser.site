# SOFT LANDING: falling onto a world without a stutter, on the ground that is live today
Branch `claude/soft-landing`, cut from the newest `main`. No switch if every picture at rest stays `main`'s, cell for cell; whatever changes a picture stands behind one, off.

**What Luke will feel:** he rolls onto a world and it comes up evenly; no picture hangs. Today, on his laptop at 384 x 216, a fall of 2 seconds has one picture in twenty over **55 ms** and a worst one of 74; a fall of 3 s 36.6 and 76; onto sand at 600 x 323 one in twenty is 33. At rest it is 13.4. The bar for everything: 16.7, one in twenty a little over. The order (the coordinator's, not a quote): smooth on his laptop before anything new on top.

## First find out, then mend
1. **Where do the long pictures come from?** A trace of a fall (green, sand, ocean, ice; 2 s and 3 s): for every picture over 20 ms what it spent, in named parts: tiles taken over from the helpers, tiles made on the page's own thread because none was there, clouds, sky, the change from the star's ball to the ground, garbage collected, waiting for a helper. Write the table into the report before you change a line.
2. Then the largest first. What is likely, not known: a tile's arrival is taken over whole in one picture (share it: a budget of 2 ms a picture, nearest the middle first); too many tiles asked for that are passed by before they come (ask along the flight for what will be seen at its END, and drop what lies behind); memory made anew for every tile (keep and reuse); the first ground picture builds what could have been built in orbit (build it there, in slices).
3. **A fall never waits for a tile:** the coarser one stands until the finer is there, and that one comes in over some pictures, in place. ONE LAND AT EVERY HEIGHT: nothing one has seen goes away, no jump.

## Laws
- At rest `main`'s picture, cell for cell, 1 s after landing at the latest (`same-sky.cjs`; and a claim of your own for the ground in six kinds of world). STARFIELDPLUS always.
- The ground is no later than today: the last tile in 0.15 s after touching down.
- The helpers have a slow machine to serve: a busy helper slows his page by a third. Fewer tiles beat faster tiles.
- `claude/new-ground` and `claude/lands-together` work on the same files (`globe.ts`, `tiles.ts`, `grown/`): keep your change small and in few places, say in the report which, so that both can take it in.

## Prove (each with a planted fault, seen red; a minute a check)
Falls in the engine without a browser, four kinds of world, 2 s and 3 s, old and new in turn in ONE run: middle, one in twenty, worst, pictures over 16.7 and 33. Tiles asked, used, dropped. Memory made per picture. Then one fall in a real browser. `npm run verify`, `check-terrain-*`, the laws check, your checks again in a fresh clone.
**`Temp/soft-landing/laptop.cjs`** for the coordinator: the same falls, 384 x 216, a minute or two, old beside new; everything it needs in its own folder (no archive tool, no film tool, nothing fetched from another branch: the laptop's lane refuses those).
**Film,** 20 s, BEFORE beside NEW: the same fall twice, played at the speed the slow machine shows it. Look at it yourself.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`. Own machine for every test; new files under `Temp/` with `git add -f`; never push `main`; no pull request; no database; no artwork by code; `docs/lanes/soft-landing/FEEDBACK.md` on `main`, if it is there, whenever you push. Red twice on one thing: last commit STOPPED, and why. `docs/lanes/soft-landing/REPORT.md`, short, what isn't right first. Last commit's subject starts with exactly **SOFT LANDING READY**.
