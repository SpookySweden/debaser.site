# PAPER LAND: the ground as stacked cut sheets, in the real engine (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, down to the ground of its worlds. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

The new ground (TERRAIN READABLE: `docs/lanes/terrain-readable/RESULT.md`, switch `READ.on` in `terrain/finish.ts`) is steady and readable but empty. Twelve styles were tried on a slow bench (`terrain/ground-style.ts`, `ground-looks.ts`, `Temp/ground-styles/`: seconds a picture, for stills only). Luke looked at the first four and pointed (typed, 2026-12-23): **"for the terrain, paper is in a great direction, since its readable and from afar it even feels map like, its just missing something so can you expand on it, and implement the best ideas."**
A design session goes on finding what is missing and hands its picks to you in `docs/lanes/paper-land/FEEDBACK.md`: read it before each step. You make the style REAL: at sixty pictures a second, steady, at every height.

# 1. The base, first (push it as soon as it stands)
PAPER LAND as the bench has it (`paperShape`, `paper` in `ground-looks.ts`): the land's own heights cut in level sheets with sheer edges; one tone on a sheet, a pale cut edge toward the sun, a shaded one away from it.
- In the real ground's own way of drawing (`globe.ts`, `tiles.ts`, `raycast.ts`, `finish.ts`), not a ray for every cell afresh: a finish beside the readable one, chosen by one switch, everything as it was when it is off, to the bit.
- **The step between sheets follows how near you are**, like the scales of a map: always about as many sheets on the screen. As you come down a sheet splits in two and the new edge grows out of the old one; going up they close again. No pop, no ring that moves over the land, no edge that crawls. This is the hard part and the heart of it.
- An edge lies where the world has it, worked out for each cell from the height either side, so that it stays put as you drag.
- Budget on Luke's laptop, the floor: no dearer than the readable ground by more than 2 ms a picture at any height. You can't time it: compare the two in turns on your own machine and name the views.
# 2. The sheets as things
- **Thickness and shadow:** a sheet's cut edge is as high as its step, lit or dark by the sun; it throws a shadow on the sheet below, short at noon, long at evening, soft-ended, fixed to the ground.
- **Every fifth edge heavier,** and the coast the heaviest line of all, so that the eye can count and the shape of a country reads from orbit.
- **Water cut through:** rivers and lakes lie below the sheets they cut, their beds going down in steps; the sea has depth lines like a chart, paler over shallows.
- **Colour by province:** few and strong, as an old atlas; the cut edge in the sheet's own paler tone. By night, dusk and in GASES, HEAT and WEIGHT it stays true to them.
# 3. What lies on a sheet
Near the ground a sheet must not be an empty field. What grows, blows or freezes there lies on it in low stacks of its own (groves, stones, dunes in one direction, cracked ice), in clumps with a reason (water near, wind, slope), never sprinkled; it comes in gently as you come down and is gone from orbit. Until Luke has said otherwise no clump may read as a drawn tree: flat-topped and low.
# 4. The heights
Mountains keep a peak and ridges: the higher and steeper, the thinner the sheets, and sheer sides show strokes falling the way water would. No pyramids, no corner that runs straight from the foot to the top.

# Prove
- STEADY, MOVES and the other claims of `Temp/check-terrain-readable.cjs` hold for this finish too (a slow drag changes at most 5% of the ground, coming down at most what the readable one has), with a claim of its own for the splitting of sheets: through a whole descent no picture changes more of the ground than you name, and no edge moves on the ground by more than a cell. Plants for each, seen red.
- Every kind of world, by day, dusk and night, under cloud; `claude/new-worlds` (DROWNED, SALT, SHATTERED: he likes them) and `claude/second-suns-3` (two suns' light) will be joined with this: keep your lines in files of your own, and in `globe.ts` few and together.
- STARFIELDPLUS, the other background, cell for cell: `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`.

# For Luke, in `docs/lanes/paper-land/`
After the base: a film of 25 seconds, orbit to the ground and up again, one green world and one of sand, from the real engine: commit it with **PAPER LAND FIRST FILM** in the subject. At the end the same with everything in, and four large stills, one of them at evening. H.264 MP4 under 15 MB. Look at them yourself, picture by picture where sheets split.

# How to work
Branch `claude/paper-land`, cut from the branch your starting words name. Push within 20 minutes and after every step. Merge that branch and `main` before each step. Run tests on your OWN machine: GitHub's queue is full. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). The whole proof once, on the last commit: `npm run verify`, `npm run checks:changed`, every `check-terrain-*`. Split slow steps and run them side by side. Don't end your turn while a test still runs in the background. Never push `main` or another lane's branch, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left.
`REPORT.md` there, short and in plain words. The last commit's subject says **PAPER LAND READY**.
