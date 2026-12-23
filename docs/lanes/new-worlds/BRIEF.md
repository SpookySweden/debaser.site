# NEW WORLDS: DROWNED, SALT and SHATTERED on the new ground (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, down to the ground of its worlds. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

Three new kinds of world are built and wait on two branches:
- `claude/worlds-drowned-salt` (`docs/lanes/worlds-drowned-salt/`): DROWNED, an old ocean world, sea from pole to pole with lone rocks in pale lagoons; SALT, an old desert, a wide pale pan ringed by the shores of the sea that left.
- `claude/worlds-shattered` (`docs/lanes/worlds-shattered/`): SHATTERED, a very young world, dark rock in great tilted plates with glowing seams.

They were drawn on the OLD ground. The new one (TERRAIN READABLE: `docs/lanes/terrain-readable/RESULT.md`, `terrain/finish.ts`, `globe.ts`, `read.ts`) has clear flat shapes, few strong colours, nothing dithered against the screen, soft steady cloud shadows. It is on the branch `claude/ground-and-clouds`, proved and waiting for Luke's yes; it isn't on `main`.

# The work
1. **Join.** Branch `claude/new-worlds` from the newest `claude/ground-and-clouds`; merge both world branches into it. They meet each other in `planet.ts`, `biome.ts`, `hue.ts`, `palette.ts`, `edit-model.ts` and the checks; each report says which lines are its own. One rule in `kindOf`, in one place: which kind wins where two could be true, and why.
2. **Every kind that was there before stays as it is**, to the bit, on every world that isn't one of the three. The kind on the EDIT card, its line of words and the ground must agree (the body card now asks the ground's own rule).
3. **Make them read on the new ground.** Draw each beside the world it would have been, from orbit, at 1.12, 1.02 and 1.006 radii, by day, at dusk and by night, and look yourself. By the new ground's own rules: few colours, clear steps, no crumbs. What their reports left open should come easier now:
   - SALT: from the ground its old shores read as dark lines on level sand; they should read as higher and lower, one lit edge along each step.
   - SHATTERED: each plate one lit face and one long shaded scarp; a seam one continuous thin line by day; no field of orange as you arrive.
   - DROWNED: the lagoon's pale ring round a rock reads from orbit and from low down.
4. **It moves.** The new ground's meter (`Temp/check-terrain-readable.cjs`, STEADY) holds on all three: slow drag, coming down, standing still. Say the numbers beside those of the other kinds. Film the way down onto one of each, 15 seconds, and look at the pictures between: no jump, no pop.
5. **How a visitor meets them:** say how many there are among the 320 systems and how likely it is to come across one in ten minutes of visiting suns. No button; that is Luke's to decide.

# For Luke, in `docs/lanes/new-worlds/`
One sheet a kind, large, with big labels (from orbit and low, beside the world it would have been), and one film of 45 seconds, all three from orbit to the ground, H.264 MP4 under 15 MB. Look at them yourself before you hand them in.

# How to work
Push within 20 minutes and after every step. `claude/ground-and-clouds` gets small commits on top while you work (it is never rewritten): merge it before each step; when it lands on `main`, merge `main`. `claude/second-suns-3` lights the ground by a second sun at the same time, in `terrain/globe.ts`: keep your lines there few and together. Read `docs/lanes/new-worlds/FEEDBACK.md` on `main` before each step if it exists.
Run tests on your OWN machine: GitHub's queue is full; the fleet (`node scripts/fleet.cjs`) only for a Windows browser drive. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). The whole proof once, on the last commit: `npm run verify`, `npm run checks:changed`, every `check-terrain-*`, and `node Temp/SPLIT-OMEGA/same-sky.cjs origin/claude/ground-and-clouds . --jobs 3` (the other background, STARFIELDPLUS, cell for cell). Don't end your turn while a test still runs in the background. Never push `main` or another lane's branch, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left.

`REPORT.md` there, short and in plain words: what a person sees, what isn't proved, which views the coordinator should time. The last commit's subject says **NEW WORLDS READY**.
