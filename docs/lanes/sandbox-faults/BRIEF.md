# SANDBOX: three faults with time and RESET (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, one shared hour for everyone, from its web of galaxies down to the ground of a world. SANDBOX gives a reader a clock of their own: PAUSE, speeds from REAL TIME up, a strip to drag, a card to edit any body. Luke, the owner, doesn't write code and judges by looking. The faults were found on 2026-12-22 by the lanes that built the card and the slow speeds. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# The goal
SANDBOX does what its keys say: paused is still, RESET is as it was made, and a countdown counts down to when you will see it happen.

# 1. PAUSE doesn't stop a galaxy's bodies
On the web PAUSE holds everything still. Inside a galaxy, planets, moons and thrown bodies go on: 6,083 squares of sky changed in 4 seconds "paused". At REAL TIME and 1 MINUTE/S it does stop them. At 1 HOUR/S and faster, and on LIVE's multiples, it doesn't.
**Cause, read in the code:** `paceTime` (`app/lib/backdrops/cyclical/dive.ts`) gives `undefined` when paused, which means "TIME as it is set". The two slow steps go another way: `slowShare` (`sandbox.ts`) gives 0, and `paceGalaxy` then holds the galaxy's world time.
**Wanted:** at EVERY speed of your own clock, PAUSE stops all that goes by world time: orbits, moons, spin, weather, thrown bodies, sinking moons. As at the slow steps: your own flight, the wheel, drags and twinkle go on. Pressed again, all goes on from where it stood, at the speed it had, with no jump. The best mend is one rule for every speed.
**Mind:** `slowShare` is also read for the RATE reading and for how crash marks are worded (`dive.ts`, three places): a paused fast clock is not a slow one. A galaxy made ahead behind the web (`stand`) goes by the same rule. A clock that isn't your own never pauses.

# 2. RESET keeps what a sun swallowed
Give a sun 1,000 suns' mass: its system goes loose and it swallows its planets. RESET brings the planets back, but the sun stays heavier: 0.226 SUNS came back as 0.376. So the planets are there twice, once as themselves and once inside it.
**Cause:** `resetLive` (`cyclical/edit-live.ts`) puts back the rails and the looks, not `sb.grown[k]` (`starfieldplus/powers.ts`), the sun's growth.
**Wanted:** after RESET the sun weighs and measures exactly what it did before the card took the system off its rails. What it had swallowed BEFORE that, by a power or a crash, it keeps: remember its growth when the system is taken (`take`), and put that back.
**Mind:** `scripts/drive-cyclical-edit.cjs` (about line 218) expects the fault, in so many words. Restate it: after RESET, MASS and SIZE read as they did at the start. RESET pressed twice, or with nothing swallowed, changes nothing. Something swallowed by ANOTHER sun is out of this piece: say in your report what happens then.

# 3. A crash's countdown runs on the shared clock
A red mark over a coming crash says how long until it happens. On your own clock at 1 HOUR/S and faster it counts the shared clock's seconds, so it is wrong for you. The two slow steps got it right: they give world time (`worldUntil` in `sandbox.ts`, used in `dive.ts` where `fatedSaid` is made; the words are `fatedWords` in `app/lib/backdrops/marks.ts`).
**Wanted:** the same for every pace of your own clock (REAL TIME to the fastest): the span in world time, and when it runs out on the clock you see, it happens. Paused, the words stand still: the page counts on by itself between readings (`since` in `CyclicalMarks.tsx`), so it must know. The marks on the web (`webWords`) follow the same rule.
**Mind:** some speeds hide coming marks on purpose (`redOn` in `cyclical/fated-live.ts`; `check-omega-fated-marks` holds it). Leave that rule as it is. On the shared clock not a letter changes.

# Files
Yours: in `dive.ts` only `paceTime`, `paceGalaxy` and the marks' wording (`fatedSaid` and the two `world:` lines); `sandbox.ts`; in `marks.ts` and `CyclicalMarks.tsx` the countdown's words.
`edit-live.ts` is shared with `claude/body-editor-b6`. **You hold `take`, `resetLive` and one new field on `EditLive`. That lane holds the rest:** `editLive`, `refresh`, `skyState`, `lookOf`, `railEdits`, `put`. If you must touch one of those, stop and say why. Everything in `edit-model.ts` and the card (`InspectCard.tsx`, `OmegaInspect.tsx`) is theirs too: a PAUSE key on the card, left out because it would have been dead, becomes possible once yours lands. Say so in your report; don't add it.
Others in `dive.ts` today: HOME's switch (`claude/home-off`), automatic dot size (`claude/auto-everywhere`), nebulae (`claude/nebulae-2-1222`), the ways of seeing (`claude/seeing-3-gases-heat`), storms (`claude/storms-land`). Keep your lines few and merge `main` before the last proof. `SandboxStrip.tsx` and `cyclical/sim.ts` are held by the whole-universe zoom (`claude/the-view-1222-8785fe`). STARFIELDPLUS, the other background, must stay cell for cell as it is.

# Proof
- New `Temp/check-sandbox-faults.cjs` with `--plants`, each fault put back and seen red FIRST. Paused at every step of the ladder and two of LIVE's multiples: orbits, a moon, spin, a thrown body and the weather stand for 10 seconds of frames, then go on from there. A sun that swallowed two planets, RESET: mass, size and growth to the last bit; one that had grown before the card keeps that. The countdown at four paces against the frame the crash happens in, and still when paused.
- `check-cyclical-pace`, `check-cyclical-sandbox`, `check-cyclical-edit`, the `check-omega-fated` ones, `check-omega-marks-web`, and `check-cyclical-dive` with `CYCLICAL_SPEED=off` (its time limits are red on plain `main` on GitHub's computers). One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs.
- In a real browser, on GitHub's computers with `--os windows`: `scripts/drive-omega-realtime.cjs`, `scripts/drive-cyclical-edit.cjs` (it depends on the sky's moment: `--at`, 0.4 unless told), and a drive of your own: into an ordinary galaxy (HOME is being switched off), 1 HOUR/S, PAUSE, two pictures 4 seconds apart of the same planets in the same places.
- Then `npm run checks:changed`, typecheck, lint, tokens, build, `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`, and a fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.
- You can't judge speed. It should cost nothing; name one view for the coordinator to time: in a galaxy, a planet followed, 1 HOUR/S, running and paused.
Luke needn't see it first: these are faults.

# Done
Three commits, one a fault, so each can go alone. Branch `claude/sandbox-faults`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database. Red twice for the same reason: stop and say so. A line in `docs/STATE.md` for what changed.
The last commit's subject says **SANDBOX FAULTS READY**. Your last message: the sha; for each fault what a person sees now, its check and the plant you saw red; what still moves when paused, in a list, and why; what isn't proved.
