# LAND GROWN BY RAIN, part 2: the picture reads it
Branch: `claude/land-by-rain-2`, cut from `claude/land-by-rain` (326645e5) with the newest `main` merged in. Behind `GROWN.rain`, **off**. Luke has said "Yes, build it" (2026-12-23); he sees a film from OMEGA itself before it goes on.

**What he will see:** every green, dry and island world has river trees: valleys that join, ridges between them, from orbit down to the ground, the same place always the same, for everybody. His words for the ground before: "lacking some substance", and "artifacts detract from the gains of readability": rich and clean at once.

Read first, whole: `docs/lanes/land-by-rain/REPORT.md` ("What part 2 has to know" is your work list), `DESIGN.md`, `FEEDBACK.md` beside it on `main`.

## Build
1. **Tiles read the land.** `bakeTile` asks `landAt` where it asked for the sample; finer tiles add today's fine noise on top, less where the land already has shape. A tile baked before its piece came is baked again and dissolves in, coarse to fine, with no jump in height over a fifth of a sheet and never at a straight line.
2. **The rivers are the land's own.** Today's river lines no longer drawn where land is grown; a river as wide as its water, a cell at the least where it is drawn, none that begins or ends in nothing.
3. **All that stands on the ground agrees:** the camera's floor and the landing height, towns' lights, weather, crash marks, ground words, storms' places, FOLLOW, EDIT.
4. **Works with whichever ground is on:** today's, the readable one (`READ`), and PAPER LAND (`claude/paper-fast`, not on `main` yet: don't merge it; keep to `tiles.ts` as the meeting place, and say what paper has to know).
5. **Without helper threads** the page grows it itself in slices (`pieceSteps`), so that everybody has the same hills.
6. **A busy helper is not free:** on Luke's laptop any second busy thread slows the page by a third. So: WORLD on entering a system's neighbourhood or at the latest as a world becomes a globe; REGION round where the view points while he is still in orbit; in the fall one helper only, with rests, and only pieces that will be seen. A fall of 2 s should touch ground with COUNTRY whole (0.3 s late now). Find the one picture that is 20 ms longer in a fall and end it.

## Prove (each with a planted fault, seen red, about a minute a check, long ones split and side by side)
Off: `main`, cell for cell; STARFIELDPLUS always. Part 1's fifteen claims still. The same place the same from every road, in one thread or with helpers, on two pages at once. No coast moves by more than part 1's width in the picture. Coming down in 4 s: what changes from picture to picture no more than with today's ground. A slow drag low down: the same. `check-terrain-*`, the laws check, `npm run verify`.
`Temp/land-by-rain/laptop.cjs` brought to this part: falls of 2 and 3 s, a drag low down, orbit, with helpers as they will work and silent, against `main`, DOT SIZE 4 and 5.
**Film:** 40 s on the readable ground, BEFORE beside NEW: orbit to the ground on a green world along one great river, then on a sand world; `-crf 16`; look at it still by still at full size first: crumbs, lines that end in nothing, blinking.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md` first. Your own machine for every test; never push `main`; no pull request; no database; no artwork by code. Push early and after every step. Red twice on the same thing: stop and report. Don't end your turn while a test still runs. Read `docs/lanes/land-by-rain-2/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/land-by-rain-2/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **LAND BY RAIN 2 READY**.
