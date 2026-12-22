# SECOND SUNS: a star that passes a system, and one that is caught for a while (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, one shared hour for everyone. Inside a galaxy some things are FATED: written from the galaxy's seed, at the same moment for every reader, marked before they come, and every one can be stopped by hand. Comets, breaking moons and falling worlds are live, and since 2026-12-13 the SPIKE (a struck moon breaks into ten). Luke, the owner, doesn't write code, has poor eyesight and judges by looking.
**His words (2026-12-12):** "i do want dynamic and emergent variability, imagine tattoine with two suns, or a planet with 10 moons, these things may also happen only briefly in the simulation as things continue to occur, but i want these things to happen". The ten moons happen. The second sun that comes for a while doesn't.
House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# What he will see
- **PASS**, about 3 real minutes: a star in a system's sky brightens, becomes a small second sun with its own light, crosses outside the worlds and fades to a star again.
- **CAUGHT**, 8 to 20 minutes: it starts like a pass, swings round and stays, on a wide dotted orbit. Every world there has two suns in its sky. Then it leaves (6 in 10), stays to the end of the cycle (3 in 10), or sinks to a close pair (1 in 10).

# What is there (checked on `main`, 2026-12-22)
- **The list is done and tested, and switched off:** `app/lib/backdrops/cyclical/fated.ts:85`, `BRIEF = { pass: false, caught: false, spike: true }`. `wandererOf` (line 284) deals the system, the way it comes from, how wide (1.5 to 2.5 outermost orbits for a PASS, 3 to 6 for a CAUGHT), its minutes and its end. The words exist too (`whatWords`). Turning one on never moves another's slots. `Temp/check-omega-brief.cjs` holds all of it (17 claims).
- **The SPIKE is your pattern:** `spike-play.ts` (pure: everything from the moment alone), called from `writeSpikes` in `fated-live.ts` (line 186).
- **Two suns are drawn already** for systems born with them: a system's `companions` (`Companion` in `cyclical/variety.ts:101`: mass, radius, heat, an orbit) are read by `starfieldplus/draw-systems.ts` (about 208), `draw-lists.ts:14` and `draw-bodies.ts`, and light the worlds (`two-suns.ts`, `check-omega-two-suns-drawn.cjs`).
- **A lead, read in the code, not proved:** a wanderer written each step as a companion of its system, on a path worked out from the moment, would be drawn and would light the worlds with no change to the drawing.

# What to build
1. `cyclical/wander-play.ts`, pure: from an event and the moment, where the second sun is, how large and how hot, how much of it shows, and for a CAUGHT one its orbit and its end. A small, dim sun: say the range and why. The same for two readers, after a reload, and with the clock dragged back, to the last bit.
2. Its hook in `fated-live.ts`, beside the spike's: put on the system at its moment, taken off after, and `fatedRestore` leaves the system exactly as it was made. A system that already has two suns: say what you do there, and why.
3. **It comes in from afar:** a star that brightens over about a minute, never one that switches on.
4. **No world is lost to one,** ever: never nearer than its dealt width. A sinking one ends no closer than the list says is safe (`pair`).
5. **Every one can be stopped** (Luke, 2026-12-11: "Yes, all of them"): press and hold a CAUGHT sun as a sinking moon is held; let go outside its orbit and it leaves early. A PASS pushed or grabbed goes its own way, in your copy only, and stays stopped after a reload.
6. Its mark and words, as the fated list's others: before, during (`CAUGHT 6 MIN AGO · LEAVES IN 9`), after. FOLLOW from the mark flies to it and keeps it, as it does a comet.
7. Warmth, climate and life don't answer to a second sun that leaves: too short to change a world. For one that stays, say what would have to change; don't build it.
8. Then the switches: `pass` and `caught` true, each in its own commit.

**Not:** the wave through the far belt and the comets after a pass; nothing on the web of galaxies; no change to how often anything comes; HOME, which is being switched off (`claude/home-off`): prove everything in ordinary galaxies.

# Files
Yours: `wander-play.ts`, in `fated-live.ts` and `fated-hookup.ts` the hook, the hold and the words of these two kinds, in `fated.ts` the switch, `Temp/check-omega-brief.cjs` (what it says of OFF), and your check and drive.
**`claude/red-glow-2-1222` and `claude/never-darker-1222` change a few lines in all three fated files** (HOME's list, and which of the list falls in a galaxy's lit life). Start with the pure file; merge `main` before you hook it up, and again before the last proof. If they aren't on `main` by then, keep clear of `newFatedLive`, `fatedStep`'s first lines and `fatedOmega`'s arguments.
Not yours: `redOn` in `fated-live.ts` and the countdown's words in `marks.ts` (`claude/sandbox-faults`), every `draw-*.ts` (storms, the ways of seeing), `dive.ts` (you should need nothing there), `sim.ts`, `variety.ts`, `edit-*.ts`, OMEGA's corner and label words (`claude/one-story`). If the lead fails and the drawing must change, stop and say what it needs. STARFIELDPLUS, the other background, stays cell for cell as it is.

# Traps
- The list is dealt from the systems as MADE. A companion put on a system before the list is worked out would change everybody's fate: that is the first plant.
- A reader who takes a system off its rails (POWERS, the EDIT card) while a second sun is there: the worlds are then moved by real pulls. Decide whether the wanderer pulls, say so, and see that RESET and leaving the galaxy leave nothing behind.
- `system.reach` frames a visit: a caught sun must not make the camera jump on arrival.
- At high speeds of a reader's own clock a pass lasts seconds; with time running back it must run back the same way.
- `check-cyclical-dive` has time limits that are red on plain `main` on GitHub's computers: `CYCLICAL_SPEED=off`, and say so.

# Proof
- `Temp/check-omega-second-suns.cjs`, each claim seen red first: the same place for two readers, a reload and a clock dragged back; never inside its dealt width, over 50 galaxies; no jump in place or light from one frame to the next; all three ends; stopped stays stopped; the galaxy after it is byte for byte the galaxy before; the lists of every other kind unchanged. Plants: a companion there while the list is dealt; a wanderer through the worlds; a sun that switches on; a restore that forgets.
- `check-omega-brief`, the `check-omega-fated` ones, `check-cyclical-spike-play`, `check-omega-two-suns`, `-drawn`, `check-cyclical-edit`; `npm run checks:changed`, typecheck, lint, build; `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`, every picture that differs explained. One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs.
- A drive in a real browser, after `scripts/drive-omega-spike.cjs`, on GitHub's computers (`node scripts/fleet.cjs NAME --os windows -- "..."`): from a mark to the system, through a whole PASS, and a CAUGHT one held and let go.
- You can't judge speed: name the view for the coordinator to time (a world followed, a caught sun near, DOT SIZE 4).
- A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.

# To Luke first
Two films, H.264 MP4 under 15 MB each, in `docs/lanes/second-suns/`: a PASS seen from the system, and a CAUGHT sun seen from a world with both suns in its sky. Look at them yourself: if a person wouldn't notice the second sun, say so and show one nearer (never inside the worlds) beside it. The switches ship on his yes; everything before them can go on `main` with both off, and off means every list and picture as today.

# Done
Branch `claude/second-suns`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database. Red twice for the same reason: stop and say so. A line in `docs/STATE.md`.
The last commit's subject says **SECOND SUNS READY**. Your last message: the sha to ship with both off, and the one with them on; the films' paths; whether the lead held; how often a reader meets one in an hour in a spiral; each check with its result and the plants you saw red; the view to time; what isn't proved.
