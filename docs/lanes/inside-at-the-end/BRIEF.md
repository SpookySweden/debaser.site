# INSIDE AT THE END: nobody is inside a galaxy that is gone, and an unlit galaxy has no stars (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you travel without a cut, from the web of galaxies into a galaxy, to a star, a world and its ground, over an hour-long cycle that ends in a crunch and begins again. Luke doesn't write code, has poor eyesight and judges by looking. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`. A lane that looked at the live page left its tools and a ranked list of faults on the branch `claude/look-at-it` (`docs/lanes/look-at-it/FAULTS.md`, `Temp/look-at-it/`): take the tools onto your branch.

Two pieces, each its own commit. The words on screen belong to the lane `claude/one-story`: keep new wording to the fewest words.

## 1. OUT BEFORE THE END
**His words:** being inside a galaxy as a hole takes it: in, a few seconds of dark, then out above the web (his pick, 2026-12-22).
**The law:** nobody is inside a galaxy that the map says is gone. One picture is one moment.
**Build** (`cyclical/dive.ts`: `stepOmega`, `rephase`, `climb`):
1. While inside, the web is still brought to now once a second after the cycle turns (today it stops for good: `:536-537`).
2. When the galaxy you are in is taken on the rails, or at f 0.85 at the latest, or its cycle has turned: the picture goes to the page's dark over about two seconds, holds a moment, and `climb` runs with the camera on the HOLE that has it (today the camera is placed only if the dot is still held: `:885-901`). The hole's hover says which galaxy it holds.
3. `shareNow` never hands Infinity to a picture (`:341-344`).
4. Reduced motion: one still to the next.
**Proof:** LOOK AT IT's J1 (`film.cjs --journey J1`): no picture after minute 51 has a sun or a world in it; the corner never shows two cycles; rolling out moves nothing more than a roll's worth. Plants: the web not stepped after the turn; the camera left where it was; Infinity handed on.
**Mind:** a later piece adds the approach (the gap, the lean, the stream); this is its short form. It also settles THE VIEW's open question for now: at the turn everybody is on the map and sees his opening. A saved scene of a galaxy that has gone opens on the web at its hole.

## 5. UNLIT AND TAKEN, FROM INSIDE
**Build** (`starfieldplus/draw-behind.ts`): `unlit = starless ? 0 : 1` (`:257`); no jets when starless (`:356`); no MOMENTS when starless or swallowed (`:458-470`), and no flare on a far star that is out (`moments.ts:281-312`). A galaxy shown whole on the web from its own sky (`stand`) reads its stage again once a second (`cyclical/dive.ts:835`).
**Proof:** card 8's cells for an unlit galaxy at 0.15: no star-coloured cell in the gulf or at the far end. Plants each.


# How to work
Branch `claude/inside-at-the-end` from the newest `main`, pushed within 20 minutes and after every step. Run tests on your OWN machine: GitHub's queue is full; the fleet (`node scripts/fleet.cjs`) only for what needs Windows. One check: `npm run checks -- --names x.cjs` (without `--names` the whole suite runs). Before each step merge `main` and read `docs/lanes/inside-at-the-end/FEEDBACK.md` if it exists. STARFIELDPLUS, the other background, stays cell for cell (`node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`). Never push `main`, open no pull request, schedule no check-ins, change no database, draw no artwork. Red twice for the same reason: stop on that one and write what you know. A fresh review by a helper that hasn't seen your reasoning, 0 must-fix left. You can't judge speed: name the view for the coordinator to time.
The last commit's subject says **INSIDE AT THE END READY**. Your last message: the sha; what a person sees now, in plain words; each claim with the planted fault you saw red; what isn't proved.
