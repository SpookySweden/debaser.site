# THE HOLE IS FAR, switched on: six checks, nothing else
Branch `claude/hole-is-far-2`: it stands already (one clean commit on today's `main`). **Never merge or build on `claude/hole-is-far`:** its commits carry 23,000 compiled left-over files. Read `docs/lanes/hole-is-far/REPORT.md` on this branch first.

The piece is built, looked at and proved switched off. It goes live switched ON, `HOLE_FAR.way` 0.5. Then five checks need new words and a sixth is over by a hair: `nightsky`, `near-sky`, `readout`, `grand`, `body`, and `inside-storm` (0.109% against 0.1).
1. Switch it on (`HOLE_FAR.on = true`, `way: 0.5`) in this branch.
2. For each of the six: WHY is it red, in one line; is it only that it doesn't know the far hole, or a real fault? The first: teach it what may change and why, never make it quiet, and show it red again with a planted fault. The second: mend the fault, smallest change.
3. `inside-storm`: 0.109 against 0.1: find what the nine thousandths are. A limit is moved only if the eye can't see it and you say so with two stills.
4. Everything else as it is: no new look, no refactoring. `npm run checks -- --names ...` for the six, then `checks:changed`, `verify`, `same-sky.cjs` (it names only scenes inside a galaxy). Again in a fresh clone.

Rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`. **Add files under `Temp/` one by one by name, never a folder;** before each push `git diff --stat origin/main...HEAD | tail -1` has to be a small number of files. Never push `main`; no pull request; no database; no artwork by code. `docs/lanes/hole-is-far-2/FEEDBACK.md` on `main`, if it is there, whenever you push. `docs/lanes/hole-is-far-2/REPORT.md`, ten lines. Last commit's subject starts with exactly **HOLE IS FAR 2 READY**.
