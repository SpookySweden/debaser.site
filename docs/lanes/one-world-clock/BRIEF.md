# ONE WORLD CLOCK: two people see the same day on the same world (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, one shared hour for everyone. Luke, the owner, doesn't write code, has poor eyesight and judges by looking.
A galaxy's ageing and its crashes are already the same for everyone, whenever they come. A world's place on its orbit, its time of day and its weather are not: each fresh copy of a galaxy starts them at nought.
House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# The rule
The same for everyone. Stopped is stopped. Backwards is the same pictures in reverse.

# What he will see
- Two people at one world at one moment see its sun in the same place, the same side lit, the same clouds. So does one person who leaves and comes back, or reloads.
- Time run backwards turns the day back, and the clouds with it.
- The corner says `REPLAY` when time runs back, and never runs into the universe before this one.

# What is there (checked on `main`, 2026-12-22; under `app/lib/backdrops/`)
- `starfieldplus/new-stars.ts:42-43` and further down: a new sky has `t: 0, simT: 0, clock: 0, heldT: 0, heldClock: 0`. `cyclical/dive.ts:603-616` makes every galaxy that way.
- `simTime` (`starfieldplus/state.ts:312`): where the orbits are: `t`, or `simT` once the galaxy runs at a rate of its own. `worldClock` (`state.ts:305`): `clock - heldClock`: how far a world has turned, and its weather.
- `starfieldplus/step.ts:92-106`: `t` and `simT` go down under BACKWARDS; **`clock` always goes up** (`+= 1 / 60`), so days and weather run on forwards while the orbits run back.
- `starfieldplus/climate.ts:435`, `stepWeather`: a grid whose tick is ahead of the clock is **thrown away and started again** (line 458, with up to 1,000 warm-up steps). Once the clock runs back that would happen over and over. A grid's clouds also depend on when it was first made, so two visitors differ even at the same clock.
- `cyclical/dive.ts`, `paceGalaxy` (about 405-420): REAL TIME, 1 MINUTE/S and PAUSE hold the world's time back through `simRate` and `heldClock`. SANDBOX FAULTS mended PAUSE on 2026-12-22 (`Temp/check-sandbox-faults.cjs`): keep that.
- `cyclical/sandbox.ts`: `simNow`, `worldSince`: the shared clock and your own. `scene-live.ts:93, 158`: a saved scene keeps `t`.
- Words: `shared/time-scale.ts:54` `scaleWords` (`BACKWARDS · `), `cyclical/readout.ts` (the `E P F` line), `cyclical/dive.ts:1641` (`galaxy-rate`).

# What to build
1. **A fresh galaxy starts from the shared clock.** Its orbits, its days and its weather take their time from the moment of the shared cycle, not from nought: one pure function of cycle, moment and pace, used where the galaxy is made. Decide its scale so that a world's day and orbit go on at today's speed while you watch; say what happens at the turn of a cycle. A reader on a clock of their own starts from that clock's moment.
2. **It stays so.** A tab left in the background, a slow machine, or a frame that took long must not leave you behind the others for good: say how the sky gets back in step without a jump you can see (a world must never leap while you look at it).
3. **World time has a sign.** BACKWARDS, and a clock of your own run back, turn the days back too. What has a pace of its own (twinkle, fire, rain, wind, the drift, your flight) goes on as it does.
4. **The weather is the same for all.** A grid begins at a fixed mark of world time (not at the moment you came), with its warm-up from there, so that everybody's is the same. Run back, it must show the earlier clouds without starting over on every tick: a few kept marks to run forward from, or a better idea. Keep the steps a frame within today's limits (`STEPS_A_FRAME_OMEGA`): arriving must cost no more than now.
5. **REPLAY.** In OMEGA the corner's rate line says `REPLAY` where it says `BACKWARDS` today; the settings switch keeps its name. While it runs back, the F bar of `E P F` is marked as belonging to that moment (grey, or `THEN` beside it): E and P show that moment's values, as they do. It stops at the start of the cycle on the screen: no drag, speed or backwards run goes into the cycle before. Forwards over a turn is unchanged. **The word is Luke's to choose:** a commit of its own, with a picture.

**Not:** how fast a world turns or goes round; any world's look; the cloud pattern's own drift (`draw-bodies.ts:346`: held by `claude/terrain-readable` and `claude/storms-land`); HOME, which is being switched off (`claude/home-off`): prove everything in ordinary galaxies. STARFIELDPLUS, the other background, stays cell for cell as it is: everything here is for OMEGA (`state.features.omega`).

# Files
Yours: a new pure file `cyclical/world-clock.ts`, the clock lines of `step.ts` and `new-stars.ts`, `climate.ts` (`stepWeather`, `startClimate`), in `dive.ts` the making of a galaxy and `paceGalaxy`, the clamp in `sandbox.ts`, `REPLAY` in the corner, and your check and drive.
Others are in the same files: `claude/one-story` (the corner's words, landing now), `claude/body-editor-b6` (`edit-live.ts`), `claude/second-suns` (`fated*.ts`), `claude/storms-land` (one line each in `step.ts`, `draw-bodies.ts`). Few lines there; merge `main` often.

# Traps
- **What is dated by the galaxy's own time.** `simTime` is read by the crash log, the fated events (`fated-hookup.ts:35`), a flight to a crash (`dive.ts:1043, 1942`), the aim line, the crowd, the edit card and scenes. Go through every one (`git grep simTime`): a fated event must still come at its moment, once, for somebody who arrives in the middle of it. Nothing may think that hours went by because the clock doesn't start at nought.
- Large numbers: an orbit's angle from a time of thousands of seconds must stay exact enough not to shimmer. Say how large the time gets.
- A saved scene opens where it was saved: its time wins, on the reader's own copy.
- A galaxy made ahead, out of sight (`workAhead`, `warming`), must be in step when it is first shown.
- Two frames of one world a tick apart are never the same picture: compare at the same moment.
- `check-cyclical-dive` has time limits that are red on plain `main` on some machines: `CYCLICAL_SPEED=off`, and say so.

# Proof
- `Temp/check-omega-world-clock.cjs`, each claim seen red first: two copies made 30 seconds apart agree on every world's place, its lit side and its clouds, at three moments and in five galaxies; so does a copy made after the tab slept for two minutes; 20 seconds forwards and 20 back give the first picture again; paused, nothing of the world moves; at REAL TIME a second is a second; the turn of a cycle is no jump on the screen; a fated event comes once and at its moment for one who came before it, during it and after it; REPLAY stops at the cycle's start. Plants: one clock left at nought; the day's clock without its sign; a weather grid begun at arrival; a clamp left out.
- `check-sandbox-faults`, `check-cyclical-sandbox`, the `check-omega-fated` ones, `check-cyclical-readout`, `check-starfieldplus`, `-descent`; `npm run checks:changed`, typecheck, lint, tokens, build; `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`: STARFIELDPLUS's pictures without a difference, OMEGA's inside a galaxy explained. One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs.
- A drive in a real browser with two pages at one world, opened 30 seconds apart: a picture of both side by side.
- You can't judge speed: name the view for the coordinator to time (arriving at a system with four worlds with weather, DOT SIZE 4).
- A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.

# To Luke
In `docs/lanes/one-world-clock/`: the two pages side by side; a film of 15 seconds (H.264 MP4 under 15 MB), a world's day forwards and then back; a picture of `REPLAY` in the corner. The mend itself ships without asking him; the word `REPLAY` (its own commit) waits for his look.

# Done
Branch `claude/one-world-clock`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database, draw no artwork. Red twice for the same reason: stop and say so. A line in `docs/STATE.md`.
The last commit's subject says **ONE WORLD CLOCK READY**. Your last message: the sha with and without REPLAY; what two people now see alike and what they still don't; each check with its result and the plants you saw red; the view to time; what isn't proved.
