# GALAXIES MEET: two galaxies collide, drawn and filmed for Luke (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, an hour long. In it pairs of galaxies truly meet, and a hover already says so (`MEETS A SPIRAL AT MINUTE 19 · A GREAT COLLISION`), but on the screen nothing happens. Luke, the owner, doesn't write code, has poor eyesight and judges by looking.
**His words (2026-12-13):** "it needs to be a bigger event if two galaxies collide or they are being torn by a black hole, it needs to be an actual stage of life for the thing ... galaxies should also merge in stages". Asked how large it should be drawn, he chose true to size: nothing is drawn bigger than it is.
House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# The goal of this piece
A film Luke can judge: two galaxies in their own grains, from the first touch to one galaxy, as the map would draw them, made by finished, tested code that is ready to be hooked up. **It is NOT hooked up here:** the map's file (`cyclical/sim.ts`) is held by several lanes today, and he sees it before it goes live.

# What is there (checked on `main`, 2026-12-22; nothing on the site reads any of it but the first)
- `cyclical/great.ts`: which pairs meet, when, how long (`meetingsOf`, `keptOf`: at most about 40 at once).
- `cyclical/great-stages.ts`: the stage's name (APPROACH, FIRST PASS, TAILS, SECOND PASS, ONE GALAXY) and how far apart two far dots stand (`stageAt`). It is for the far dots on the map: the hook will use it, you only read it.
- `cyclical/tide.ts`: what the pull does to every grain up to the fold (`makeTide`, `fateSteps`, `tideFated`, `swingPath`). `cyclical/fold.ts`: from there to one galaxy (`remnantOf`, `foldGrainAt`).
- `cyclical/stamps.ts`: a galaxy in its own grains as the map draws it now (`makeStamp`, `stampAt`).
- `scripts/omega-fold-sheet.cjs` (eight stills) and `scripts/omega-tide-film.cjs` (a short film) show all of it from above in plain colours. Run both first and look.

# What to build: `cyclical/pair-draw.ts` (split it if it grows past about 400 lines)
1. **One call that draws one pair:** given the meeting, the moment, where each galaxy stands on the screen, its size in cells, its twelve ink tones and the picture, it draws both, their tails and the bridge, and later the one galaxy that is left. Pure but for the picture it writes to: no clock, no random, no reading of the page.
2. **It takes over without a jump.** At the first touch it is the stamp the map drew the frame before, cell for cell or nearly (say by how much). At the end it is a galaxy that stays: a stamp of what is left, rounder and a little larger, for the rest of the hour. That last stamp doesn't exist yet: make it from the fold's own last moment.
3. **What makes it grand is true:** tails of their own grains; both ragged through the passes; a burst of new suns where gas is driven together, as grains turning blue-white and brighter, never larger. No flares, no rings of light, no glow past the bodies.
4. **How much of a disc survives** is one number the fold takes. Work it out for a pair, from how unequal they are, their gas, whether they turn with the pass or against it, the angle and depth, and age. Call it something other than `keptOf`: that name is taken. Smooth, the same twice, and spread over 200 pairs: say how it falls.
5. **Few grains, in slices.** The sheet moves about 12,000 a galaxy; a galaxy 30 cells wide needs some hundreds. Rank them once, draw the first few, more as it is seen nearer. Everything slow is a generator that is given a few milliseconds a frame. At most three pairs at a time have grains; the others stay two dots with a stage. State the memory of a pair and when it is freed.
6. **From afar** it is honestly two cells that brighten and become one.
7. Unequal pairs, a dwarf and a spiral, and round galaxies: the tide was proved on two spirals and one unequal pair. Try the others, show what they look like, and leave out any kind that looks wrong, with the reason.
8. **`docs/lanes/galaxies-meet/HOOK.md`, one page:** exactly what `sim.ts` must give and where the call goes, by function name: the kept meetings for a frame, the way from a meeting's patches to the galaxies drawn for them, leaving both out of the crowd, the inks, the slice of time, the going-there key. Read `sim.ts` for it; don't edit it.

# Files
Yours: `pair-draw.ts`, new films and sheets in `scripts/`, your check.
`Temp/check-structure.cjs` belongs to `claude/mark-and-go`: don't edit it. It fails a file nobody reads, and a film script in `scripts/` that names `pair-draw.ts` counts as a reader. `great-stages.ts` stands on its waiting list, so nothing of yours may import or name it: `pair-draw.ts` is given the two places by its caller.
Read only: `sim.ts`, `tide.ts`, `fold.ts`, `great.ts`, `great-stages.ts`, `stamps.ts`, `rails.ts`. If `tide.ts`, `fold.ts` or `stamps.ts` has a fault, mend it in a commit of its own, a few lines, with its check. Not yours: every other file of the site. No picture of the live site changes.

# Traps
- A meeting's `i` and `j` are places in the finest lattice, not galaxies on the map: the table between them is part of HOOK.md.
- `tide.ts` alone, read ring by ring, pulls a tail apart; read by a grain's place, it shimmers. `tideFated` was made for that: use it, and hold the claim that no grain jumps more than 0.06 of the galaxy's radius in a frame at 60 a second.
- Grains crowd: add light up, or one galaxy is painted over the other. A stretched grain is fainter by its own number (`tideFated`, the fourth).
- Tails are faint because a galaxy has few grains far out. That is honest. If they can't be seen, show it as it is and one step stronger, and let him choose.
- The map is flat and galaxies are tilted: a pair seen at a slant must pass in front and behind rightly.

# Proof
- `Temp/check-omega-pair-draw.cjs`, each claim seen red first on a planted fault: the take-over at the first touch and at the end, by a count of cells; no grain jumps; the same picture twice; nothing drawn outside what the two bodies and their tails cover; brightness steps up in the burst, sizes never; the slices keep to their few milliseconds of work counted in steps, not in time; a pair's memory freed. Plants: a jump at the take-over; a flare past the body; a grain that flickers; a remnant that differs between two runs.
- `check-cyclical-tide-fated`, `check-cyclical-tide-real`, `check-cyclical-fold`, `check-cyclical-great`, `check-structure`; `npm run checks:changed`, typecheck, lint, build; `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3` must find no difference at all. One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs. GitHub's computers: `node scripts/fleet.cjs NAME -- "command"`.
- Speed can't be judged on your machine: give the count of grains and sums a frame for one pair at 30 and at 200 cells wide, and a script the coordinator can time.
- A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.

# To Luke
In `docs/lanes/galaxies-meet/`, H.264 MP4 under 15 MB each and one JPG sheet with large labels, all in the site's own dots and colours (window 1920 x 1080, DOT SIZE 4, DETAIL HIGH) on the site's own dark:
- FILM 1, two large spirals, 40 seconds, seen near: first touch to one galaxy.
- FILM 2, the same from as far as the map usually stands, with other galaxies round it: what he would really see.
- The sheet: five stages by four kinds of pair.
Look at all of it yourself, frame by frame where something seems odd, and say plainly where it isn't beautiful yet.

# Done
Branch `claude/galaxies-meet`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database, draw no artwork: simulated dots and words only. Red twice for the same reason: stop and say so. A line in `docs/STATE.md`: built, drawn nowhere yet.
The last commit's subject says **GALAXIES MEET READY**. Your last message: the sha; the films' and sheet's paths; what looks right and what doesn't; which kinds of pair are in and out; each check with its result and the plants you saw red; the counts for speed; what the hook needs, in five lines; what isn't proved.
