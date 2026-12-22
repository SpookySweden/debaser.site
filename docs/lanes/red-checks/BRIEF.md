# RED CHECKS: four checks that say the wrong thing, or can't be heard (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is its simulated universe. Its behaviour is held by checks (`Temp/check-*.cjs`) and browser drives (`scripts/drive-*.cjs`). Many lanes work at once, so a check that is red for no reason, or green over a fault, costs every one of them. House rules: `AGENTS.md`, `.claude/rules/core.md`.

# The goal, and the one rule
For each of the four: find the CAUSE, then put right whichever side is wrong.
- The site is wrong: mend the site, with the smallest change that does it.
- The check asks the wrong thing: restate it so it asks the right one, as strictly as before. **Never loosened to pass:** no wider limit, no longer wait and no dropped claim without the reason, and the restated check must be seen red on a planted fault.
Each gets its own commit, whose message says the cause in one sentence.

# 1. `Temp/check-starfieldplus-beacons.cjs` misses two of its six planted faults
Its plants are run one at a time: `BEACONS_PLANT=unwired node Temp/check-starfieldplus-beacons.cjs`. `unwired` (the sky doesn't draw a small world's BEACON, its lit speck) and `nohalo` (it doesn't draw the MOON HALO, the moons round a world too small to see) should turn claim 6 red and don't. It was so before OMEGA's galaxy file was split too.
- First see that the plant reaches the code that runs: the lines moved out of `sim.ts`, and `moved` in `Temp/omega-sim.cjs` finds their new file.
- Then claim 6 itself. It compares the sky with BEACONS on and off and asks for a few brighter specks and 5 newly lit cells. With BEACONS off other things change too (the far half of dotted orbits, for one), so it may be counting those. When it was written `unwired` lit none.
- Right when: claim 6 finds the specks where the small worlds and moons ARE, and all six plants are red.

# 2. `scripts/drive-cyclical.cjs`, step 10: the planet's title
While a planet is followed the corner's title ends ` · SYSTEM` where the drive wants ` · PLANET`. Red on `main` on 2026-12-22. `--dive-only` shows it in about 2 minutes.
**A lead, read in the code, not proved:** `scaleOf` (`app/lib/backdrops/cyclical/dive.ts`) says SYSTEM until the flight to the planet has arrived, on purpose ("the word changes as you arrive, not as you set off"). The drive presses FOLLOW and looks after 4 seconds. A flight inside a system may take up to 9 (`FLIGHT_LONGEST`, `starfieldplus/flights.ts`), and planets stand at their true distances since `c7210df7`.
- So: does it ever say PLANET, and after how long? Watch it to 20 seconds, on several planets.
- It does: wait for the arrival, with a limit out of the site's own longest flight, and a claim that before it the title says SYSTEM.
- It doesn't: a real fault; mend `scaleOf` or the flight.
- The same drive looks at the ruler and presses `=` straight after: see that those come after the arrival too. HOME is being switched off by another lane, so don't lean on HOME.

# 3. `Temp/check-starfieldplus-descent.cjs`: perhaps nothing
It was called red on `main` on the morning of 2026-12-22 (a pinned number). It was GREEN on GitHub's computers that afternoon (run 51090747159: 15,702 claims), and somebody looked at the pin and found it right on Windows and Linux. Run it on today's `main`, on both. Green: say so in one line and go on. Red: the cause.

# 4. `Temp/check-omega-rolls.cjs` should run on GitHub's computers
It rolls OMEGA the way a person does, thousands of times, and looks at every frame. `scripts/fleet-home.json` keeps it at home with "speed: judge it at home, alone", so lanes on their own machines go without it. Reading it, I found no time limit in it: seven rules about what is drawn, on a clock of its own.
- Look for yourself: does anything in it, or in the code it runs, depend on how fast the machine is (work done "for so many milliseconds a frame" does)? If so, give THAT a fixed measure inside the check, and leave a real speed claim, if there is one, behind a switch, as `CYCLICAL_SPEED=off` does for `check-cyclical-dive`.
- Then take its line out of `fleet-home.json`, and show it green three times on GitHub's computers (once with `OMEGA_ROLLS_SEEDS=12`), and red there with a planted fault. Say how long it takes.
- If it can't be made steady there, leave the line, and put the true reason in it.

# Files
Yours: the four checks and drives named, `Temp/omega-sim.cjs`, `scripts/fleet-home.json`. In the site's code only what a real fault needs, a few lines.
Held by others today: HOME's switch (`claude/home-off`), automatic dot size (`claude/auto-everywhere`) and nebulae (`claude/nebulae-2-1222`), all three in `dive.ts`; storms and the ways of seeing in `draw-bodies.ts` (`claude/storms-land`, `claude/seeing-3-gases-heat`); SANDBOX's PAUSE (`paceTime` and `paceGalaxy` in `dive.ts`, `claude/sandbox-faults`). A mend in one of those: keep it to the lines at fault, and name them in your report.
STARFIELDPLUS, the other background, uses the same drawing code and must stay cell for cell as it is.

# Traps
- One check: `npm run checks -- --names x.cjs`. Without `--names` the whole suite runs. Run beside it by hand it may read stale compiled code.
- GitHub's computers: `node scripts/fleet.cjs NAME -- "command"`; a browser drive with `--os windows` and `node Temp/run-mock-drive.cjs scripts/drive-x.cjs`. The wait can be cut off while the run goes on: follow it with `gh run view <number>`.
- `check-cyclical-dive`'s time limits are red on plain `main` there: use `CYCLICAL_SPEED=off` and say so.

# Proof
Each of the four green on your last commit and red on its plants; what else your changes reach by `npm run checks:changed`; typecheck, lint, build. If the site's code moved: `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`, and every picture that differs explained. A fresh-eyes review by somebody who hasn't seen your reasoning, asked above all "is any claim weaker than it was?", 0 must-fix left. You can't judge speed: if a mend could cost time a frame, name the view for the coordinator to time.
Luke needn't see it first, unless a mend changes something he would notice: then pictures before and after, and wait.

# Done
Branch `claude/red-checks`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database. Red twice for the same reason: stop on that one, say what you know, go on to the next.
The last commit's subject says **RED CHECKS READY**. Your last message: the sha; for each of the four its cause in one sentence, which side was wrong, what you changed, the run that shows it green and the plant that shows it red; what isn't proved.
