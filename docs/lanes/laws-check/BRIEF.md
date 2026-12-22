# THE LAWS AS A CHECK: OMEGA proved in the states nobody tested (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the web of galaxies into a galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and begins again. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`. A lane that looked at the live page left its tools and a ranked list of faults on the branch `claude/look-at-it` (`docs/lanes/look-at-it/FAULTS.md`, `Temp/look-at-it/`): take the tools onto your branch.

## 8. THE LAWS AS A CHECK (start now)
**Why first:** every fault in FAULTS.md lived in a state between two lanes' tests. This is the one piece that stops the next one.
**Build (no site code):** `Temp/check-omega-laws.cjs`, on LOOK AT IT's own tools (`Temp/look-at-it/omega.cjs`, `measure.cjs` on `origin/claude/look-at-it`). A table of cells, each a distance (web, deep in the web, a galaxy's far end, the gulf, a star, a world, its air, its ground), a moment of the hour (0.002, 0.05, 0.15, 0.3, 0.45, 0.72, 0.88, 0.99, and 0.02 of the NEXT cycle after staying), and a galaxy stage (unlit, young, burning, fading, taken). For each cell, numbers a person would notice:
- TOO NEAR: at a system or nearer, the longest far galaxy in cells (the design: eight) and how many are over four.
- BEFORE ITS TIME: lit star cells in an unlit galaxy; far galaxies in a sky before the map has a lit galaxy, or after it has none; anything but holes at 0.88.
- ONE MOMENT: the corner's cycle, act and age against the hour handed to the sky and the stage of the galaxy; no age over the universe's.
- STILL MEANS STILL: with time stopped and the camera at rest, the share of cells that change.
- STEADY: ground cells that change though the same ground is under them (TERRAIN READABLE's meter).
- NO JUMP: the largest move of any drawn thing across each hand-over, in and out.
- NEVER DARKER: cells darker than the page that are neither a hole nor something in front of light.
**Proof:** each claim seen red on today's main first (most are: that list IS the hand-in), then a `--only` for each lane to run on its own cells. It must run on GitHub's computers in under ten minutes a shard.
**Hand in:** the table as `docs/lanes/laws-check/TABLE.md` (cell, number today, the limit, which lane holds it).


# How to work
Branch `claude/laws-check` from the newest `main`, pushed within 20 minutes and after every step. Run tests on your OWN machine: GitHub's queue is full; the fleet (`node scripts/fleet.cjs`) only for what needs Windows. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). Before each step merge `main` and read `docs/lanes/laws-check/FEEDBACK.md` if it exists. STARFIELDPLUS, the other background, stays cell for cell (`node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`). Never push `main`, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left. You can't judge speed: name the view for the coordinator to time.
The last commit's subject says **LAWS CHECK READY**. Your last message: the sha; what a person sees now, in plain words; each claim with the planted fault you saw red; what isn't proved.
