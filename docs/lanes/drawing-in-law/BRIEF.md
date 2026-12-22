# THE DRAWING IN, steps 1 and 2: the law as a file switched off, and a film (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the web of galaxies into a galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and begins again. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`. A lane that looked at the live page left its tools and a ranked list of faults on the branch `claude/look-at-it` (`docs/lanes/look-at-it/FAULTS.md`, `Temp/look-at-it/`): take the tools onto your branch.

Today, after the universe stops spreading, its galaxies are taken by their holes at an even pace and nearly half are gone before the turn. The wanted law: as every distance shrinks, everything falls sooner, and one dark edge spreads from the heaviest hole until nothing is left outside. Step 1 is arithmetic in a file of its own, switched off. Step 2 is a film for Luke, on a branch that is never shipped. NOTHING on the site changes in this lane. The crunch and the opening stay exactly as they are.

## D1 THE LAW (a file of its own, switched off)
**Do.** New pure `app/lib/backdrops/cyclical/drawing-in.ts`. No clock, no random, nothing drawn, nothing wired.
- `FALL = { power: 1.5 }`. `clockAt(f)`: the sum of `widthAt(g) ^ -power` from f 0.1 to f, as a table (about 4,000 steps to `STILL_FROM`); `clockBack(v)`: its inverse, also a table, so one read each.
- `byClock(start, share)` = `clockBack(clockAt(start) + (clockAt(LAST_SWALLOW) - clockAt(start)) * share)`. It stands where `rails.ts` `when` has `start + (LAST_SWALLOW - start) * s`. `s` itself is not touched.
- **Reach:** a patch or dot whose distance to its hole is `>= spacing` has no hole's date (`Infinity`).
- `heaviestOf(cycle)`: the hole with the greatest final weight, `mass0 + patches owned * the patch unit`, from `patchRailsOf` alone (so every DETAIL agrees).
- `edgeDate(d)` = `clockBack(clockAt(TURN) + (clockAt(LAST_SWALLOW) - clockAt(TURN)) * min(1, d / FAR))`. `TURN` is `WIDTH.turn`; `FAR` is 0.612 (`hypot(W / 2, H / 2, H / 2)`: half the diagonal of a later version of the map with depth, so that no date moves when that lands; the map's own far corner, 0.559, is reached a little before `LAST_SWALLOW`); `d` is the shortest way round from the heaviest hole's end place to the galaxy's end place (the places `pick` already uses).
- `edgeAt(f)`: how far the dark reaches at f (0 before the turn, `FAR` from `LAST_SWALLOW`).
- A galaxy's date = the earlier of its hole's and the edge's; `by` says which. A hole joins at `edgeDate` of its own distance.
- `momentsOf(cycle)`: when the first other hole joins, when half is inside, when 97% is (for D6's lines).

**Proof.** New `Temp/check-omega-drawing-in.cjs`, over 20 universes, on patches:
- taken at the turn 11 to 20%; half between 42:00 and 43:30 (43:00 was counted with `FAR` 0.559; with 0.612 it comes a little sooner: count it first and write the figure in); every two minutes from 38 to 46 take more than the two before; none left after `LAST_SWALLOW`; no minute takes more than 15%;
- the heaviest hole at the turn is the heaviest at the end; write every figure you count into `docs/lanes/drawing-in-law/COUNTS.md`.
- **Broken on purpose:** hold the width still (the speeding up must vanish); power 0 (it must give today's 43%); drop the reach rule (a stroke of over 10% in one half minute must come back).

## D2 THE FILM (before anything changes)
**Do.** On a branch that is not shipped: D1 wired in the crudest way (dates only; a taken galaxy just goes; no band, no strokes), filmed with THE VIEW's tool (`Temp/THE-VIEW/film.cjs`, branch `claude/the-view-clips-1222`). Three clips: WHOLE at CYCLE 10 from 5:40 to the opening; the resting view at CYCLE 10, touching nothing; WHOLE at CYCLE 60, minutes 40 to 51, at four times speed. Today's beside each. The corner's bar counted as hidden only.
**He judges:** does it start too late (the dial is `FALL.power`: 1 starts sooner), does the edge read as a drawn circle, is the dark breath before POINT B too long.
**Proof.** The film is newer than the code it shows; the frames from 51:15 on are today's.


# How to work
Branch `claude/drawing-in-law` from the newest `main`, pushed within 20 minutes and after every step. Run tests on your OWN machine: GitHub's queue is full; the fleet (`node scripts/fleet.cjs`) only for what needs Windows. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). Before each step merge `main` and read `docs/lanes/drawing-in-law/FEEDBACK.md` if it exists. STARFIELDPLUS, the other background, stays cell for cell (`node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`). Never push `main`, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left. You can't judge speed: name the view for the coordinator to time.
The last commit's subject says **DRAWING IN LAW READY**. Your last message: the sha; what a person sees now, in plain words; each claim with the planted fault you saw red; what isn't proved.
