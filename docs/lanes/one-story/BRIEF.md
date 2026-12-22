# ONE STORY: the last places where OMEGA's words disagree with each other (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, with words in a corner readout, on hover labels, on a map key and in "acts" that name each stretch of its hour. Luke, the owner, doesn't write code, has poor eyesight and judges by looking. He wants to be able to show OMEGA to physicists, and a screen that contradicts itself is the first thing they would see. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# The goal
Watch one whole cycle and no two lines on the screen disagree, and no line says something that isn't so. Words only: no picture changes.

# The list (seen on the live site on 2026-12-22; find each in the code, and look for others like it)
| # | On screen today | Wanted |
|---|---|---|
| 1 | The act COSMIC DAWN (`cyclical/cosmology.ts`) runs from 100 million to 35 billion years: it still said COSMIC DAWN at 31 billion | Split it: a new act for the long middle. Its own line already says FRICTION BEGINS, and a knot's hover says FRICTION for that time: propose FRICTION as the act's name, with a line in the manner of the others. A NAME IS LUKE'S CHOICE: build it, don't ship it |
| 2 | The corner says COSMIC DAWN while a hover over a knot says FRICTION for the same moment | One set of names, the corner's and the hover's from one place |
| 3 | A knot's label counts `12 SUNS BURNING`; each dot is a galaxy | `GALAXIES ALIGHT` (proposal; Luke's choice) |
| 4 | `VIEW 31 BILLION LY ACROSS` and `WIDTH 93 BILLION LIGHT-YEARS` on two lines with no word saying why they differ | One line that says it: `IN VIEW 31 OF 93 BILLION LIGHT-YEARS` |
| 5 | "100 billion years a cycle" in the words, but AGE stops at 60.1 billion | Say once, where the age stops, that the last minutes have no years to count |
| 6 | The map's key says spirals are `MOST OF THE SKY` (`cyclical/map-key.ts`) | Count them over 20 cycles; make the key say what is so |
| 7 | `A PRESS DROPS A SMALL BLACK HOLE` (`def.ts`, `sandbox.ts`); it starts at 300 million suns | `A BLACK HOLE` |
| 8 | Inside a galaxy NEAREST GALAXY and the hover's distances are measured at the universe's widest | Measured at the moment, as WIDTH is (`measuresAt` in `cosmology.ts` is the one rule) |
| 9 | A hover label stayed frozen while the clock ran (seen once) | Find out when; mend it or say it couldn't be made to happen |
| 10 | Seen 2026-12-22 by somebody who stayed inside a galaxy while the cycle turned: `AGE 2.2 BILLION YEARS` over `THIS GALAXY · FADING · 10.1 BILLION YEARS IN` | A galaxy is never older than its universe on screen. Say what those two lines should read for a galaxy kept from the last cycle, and make them agree |
| 11 | Inside a galaxy the corner says `1 S = 1 DAY` (its worlds' clock) while its years run at the universe's pace | Both paces named, each with what it is the pace of |
Then go through one whole cycle yourself, on the web and inside a galaxy, and add what you find: a number with two values, a name used for two things, a thing with two names.

# Fixed
- Luke's own lines stay word for word: every act's line he approved (`git log -p -- app/lib/backdrops/cyclical/cosmology.ts` shows which came with his yes), ONE HORIZON, THE MAP, THE GOO, the crunch line. You add and correct; you don't restyle.
- Large, plain, upper case as the rest. Nothing longer than the corner holds at 1280 wide (`check-cyclical-readout` or its like holds the widths: find it).
- No picture, no timing, no behaviour changes. STARFIELDPLUS, the other background, stays as it is.

# Files
Yours: the words in `cyclical/cosmology.ts`, `map-key.ts`, `def.ts`, `sandbox.ts` (the one tip), the label and readout words (`CyclicalLabel.tsx`, `CyclicalReadout.tsx`, and where `sim.ts` and `dive.ts` make them), and their checks.
Held by others today, so keep to single lines there and merge `main` before the last proof: HOME's words (`claude/home-off`), the galaxy's stage words `RED GLOW` and `SWALLOWED` in `fate.ts` and `phase-layer.ts` (`claude/red-glow-2-1222`), crash countdown words in `marks.ts` (`claude/sandbox-faults`), `CyclicalReadout.tsx` and `SandboxStrip.tsx` (`claude/the-view-1222-8785fe`, which adds WHOLE), the ways of seeing (`claude/seeing-3-gases-heat`). When `claude/red-glow-2-1222` is on `main`: the key's last row `SPENT · BURNT OUT` names a stage no galaxy reaches any more; take it out or rename it to what they do reach.

# Proof
- A table, `docs/lanes/one-story/TABLE.md`: each line before and after, where it shows, and whether it is a plain mend or a choice of words for Luke.
- A new check `Temp/check-omega-one-story.cjs` with planted faults seen red first: at 40 moments of the cycle the corner's act and a hover's act agree; no shown age is greater than the universe's; VIEW is never greater than WIDTH; the key's "most" is true.
- The checks that hold the words today, `npm run checks:changed`, typecheck, lint, build. One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs.
- A real browser, four pictures in `docs/lanes/one-story/` with the words large enough to read: the corner in the long middle, a knot's hover, the key, the corner inside a galaxy.
- A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.

# Done
TWO commits at least, so they can go separately: PLAIN MENDS (7, 8, 9, 10, 11 and whatever of 4, 5, 6 changes no name) and NAMES (1, 2, 3). Branch `claude/one-story`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database. Red twice for the same reason: stop and say so.
The last commit's subject says **ONE STORY READY**. Your last message: the two shas; the table; what else you found; each check's result and the plants you saw red; what isn't proved.
