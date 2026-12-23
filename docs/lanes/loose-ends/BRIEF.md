# LOOSE ENDS: the laws' red cells that nobody holds (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the web of galaxies into a galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and begins again. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

`Temp/check-omega-laws.cjs` looks at the sky in 726 cells (a moment of the hour, the galaxy you are in, how near you are) and holds each against a few laws. What is still red stands in `Temp/omega-laws/known.cjs` with who mends it; the numbers are in `docs/lanes/laws-check/TABLE.md`. One cell: `--only 0.88/taken/star`. Three kinds of red belong to nobody. They are yours, one after the other, each its own commit.

# 1. Galaxies in a sky that has none yet
**The law:** none is none. While the map has no galaxy lit, no sky shows one.
**What is there:** before the first galaxy lights (cells `0.002`, `0.05` and `0.15/unlit/gulf/before`), out in the gulf of an unlit galaxy, up to 149 FAR GALAXIES stand in its sky. (Its own suns are gone from there since INSIDE AT THE END, which is landing on `main` as you start: merge it before you begin on this one.)
**Wanted:** the far galaxies of any sky come from the map at that moment, all the way out: not lit there, not here; one that lights on the map comes into the sky as it lights, and one that is taken goes. THE SKY FOLLOWS THE MAP (`cyclical/`, `starfieldplus/`: look for how the nearest four are chosen) does this close to a star; the faint rest and the gulf should follow the same rule. Say what a person sees before the first light: it should be a black sky with the web's own faint matter at most.

# 2. The view swings on the way out of a world
**What is there** (cells `0.3/young|burning/out/jump`, `0.45/fading/out/jump`): rolling out from a world by the wheel, the view stands all but still and is then swung away at full speed in one picture (up to 102 cells), as it lets go of the world or a little after.
**Wanted:** it leaves as it came: it sets off slowly, eases into its pace, and no picture moves a thing 15 cells farther than the seven before and after (the law NO JUMP). Smooth is the point: Luke travels by the wheel all the time. No new waiting: a roll answers at once.

# 3. Rolled in past a great hole, the view is thrown back out
**What is there** (`*/*/in/jump`, five cells; the worst 95 cells, `0.3/unlit/in/jump`): rolling in past the heart of a giant, the view goes the other way for a picture or more. SMOOTH ROLLS and SMOOTH ROLLS 2 (`docs/lanes/smooth-rolls/`, `cyclical/road.ts`, `Temp/check-omega-rolls.cjs`) mended most of it.
**Wanted:** a roll in never moves you out. Find why these five are left. If it is the measure and not the view, prove it with the pictures themselves and mend the measure.

**Not yours:** the ground that changes colour in one picture and what still moves on a world when paused (they are looked at when `claude/terrain-readable` lands), the F bar and the gas (`claude/one-world-clock`).

**Mind:** `claude/one-world-clock` and `claude/mark-and-go` both change `cyclical/dive.ts` and are nearly done: keep your changes there small, merge `main` often, and say where you couldn't avoid them.

# How to work
Branch `claude/loose-ends` from the newest `main`, pushed within 20 minutes and after every step. For each: the red cell seen red, the reason in words, the mend, the cell green, its line taken out of `known.cjs` in the same commit (a cell that turns green and still stands there makes the check red). Every mend has a claim of its own too, in the check it belongs to, seen red without the mend. STARFIELDPLUS, the other background, stays cell for cell: `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`; say which of OMEGA's scenes change and why.

Run tests on your OWN machine: GitHub's queue is full; the fleet (`node scripts/fleet.cjs`) only for what needs Windows. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). Before each step merge `main` and read `docs/lanes/loose-ends/FEEDBACK.md` if it exists. The whole proof once, on the last commit: `npm run verify`, `npm run checks:changed`, and all the laws. Don't end your turn while a test still runs in the background. Never push `main`, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one, write what you know and go on to the next. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left.

`docs/lanes/loose-ends/REPORT.md`, short and in plain words: what a person sees now, what is not proved, which views the coordinator should time. The last commit's subject says **LOOSE ENDS READY**.
