# MARK AND GO: click a star to mark it, then the wheel takes you there (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, from its web of galaxies down to the ground of a world. Inside a galaxy the suns now stand at their true distances (`starfieldplus/stretch.ts`), so nearly every star is one point of light, and it is hard to say "that one". Luke, the owner, doesn't write code, has poor eyesight and judges by looking.
**His words (2026-12-12),** to how one should go to another sun: "click to engage, makes it marked, then wheel to centre and go towards." And on 2026-12-19, on true sizes: "there are plently of accomodations we can make in that direction that are more subtle such as brightness for the one youve got selected since a blue star behnid a red star may look closer".
House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.

# What he will see
Inside a galaxy he clicks a star. Nothing moves: dotted corners stand round it, with its name and how far it is, and its light is lifted a little so the eye keeps it. He rolls the wheel in: the view turns until the star is in the middle, then every roll brings him nearer, until its system opens. Rolling out goes back the same way. A click on empty sky, or Esc, lets it go.

# What is there (checked on `main`, 2026-12-22)
- **The sums are done and nothing uses them:** `app/lib/backdrops/cyclical/mark-go.ts` (`engage`, `markOf`, `planLeg`, `poseAt`, `rollT`, `stepT`): one number, the rolls made, gives the camera's place, so back is exactly the way you came. `Temp/check-cyclical-markgo.cjs` and `Temp/cyclical/mutate-markgo.cjs` hold it. It is on the `WAITING_WIRING` list in `Temp/check-structure.cjs:133`: take it off.
- **Today a click on another star flies there by itself:** `clickSky` in `starfieldplus/hands-picks.ts:251`, through `omegaEngine.press` in `cyclical/dive.ts`. `bodyUnder` (same file, line 58) says which sun or world is under a spot.
- **The web's own click is your pattern for the hook:** `cyclical/click-go.ts` decides click, hold or drag, `map-marks.ts` draws the corners (`drawGoBracket`), and `dive.ts` has only single lines for both.
- The light of a sun on its way to you: `starfieldplus/beacons.ts` (`glareOf`, `glareFor`, `glareCross`).

# What to build
1. **`cyclical/mark-live.ts`**: what is marked, the leg, the roll wanted and the roll reached. A quick press let go on another system's sun marks it. Everything else a press does today stays: a drag pans, a press on something in the system you are in does what it does now (its card, FOLLOW), SHIFT and the POWERS act, a crash mark or a comet still takes the camera.
2. **The wheel, with a star marked:** in turns, then goes; out comes back along the same line to where he engaged, then on out as today. `stepT` once a frame: never more than its caps. With nothing marked the wheel is as today.
3. **Arriving:** the leg ends where that system's own visit begins, handed over with no jump in place, size, light or the ruler. This is the hard part: today's visit starts with a flight. Whatever you hand over to, no flight plays.
4. **Letting go:** Esc, a click on empty sky, any key that takes the camera (HOME, TO THE HEART, WIDE, a mark's flight), leaving the galaxy. The view stays where it is.
5. **The mark:** dotted corners, the star's name, its distance (`Mark.words`), large enough to read and never off the edge. It breathes once in 3 seconds; still with reduced motion. With the star behind you: one small arrow of dots at the edge of the sky, on its side.
6. **The chosen one's light:** its cell never under 0.85, its cross 1.5 cells longer but never longer than it will truly have when you get there, no twinkle. Drawn by your own few cells over the finished sky. Nothing else is dimmed, nothing moves, nothing is drawn larger than it is.
7. A key for people without a wheel: `+` and `-` do what the wheel does, as they do today.

**Not:** names on every star, lines between stars, other worlds of the same system, the web of galaxies (its click stays), the ground, any card.

# Files
Yours: `mark-go.ts`, the new `mark-live.ts`, `Temp/check-structure.cjs` (the one word on the list), your check and drive. In `dive.ts` **single lines only**, at the press, the wheel, the step and after the picture: many lanes are in that file today (HOME's switch, storms, the ways of seeing, nebulae, `claude/sandbox-faults`, `claude/red-glow-2-1222`, `claude/one-story`). Merge `main` before the last proof and name every line you put there.
Not yours: `hands-picks.ts`, `step-visit.ts` (`claude/storms-land`), every `draw-*.ts` (the ways of seeing), `CyclicalLabel.tsx` and OMEGA's words (`claude/one-story`), `survey.ts`, `edit-*.ts`, `fated-*.ts` (`claude/second-suns`), `map-marks.ts` (`claude/home-off`): read them, don't edit them. If the arrival can't be made without `step-visit.ts`, stop, say exactly what it needs, and hand in the rest working behind a switch. STARFIELDPLUS, the other background, keeps its flights and stays cell for cell as it is.

# Traps
- The camera of a galaxy is moved by several hands: a visit, a hold, a glide back, a followed comet (`holdCamera`, `glideBack`, `standFrom` in `edit-live.ts`; `fatedFollowStep`). Two at once is a shake. One rule for who has it, written down.
- "How far in you are" is one number for the whole journey (`dive.ts`, "THE one number"). From the first roll toward a marked star it is counted from that star. The picture must not step when that number does; `Temp/check-omega-rolls.cjs` rolls thousands of times and looks at every frame: it must know a mark, and claim the picture instead.
- Suns move with the galaxy's turning while you go: aim at where the star is, not where it was.
- A system between you and the star: go round it, never through its sun.
- Depths on the screen are the ruler's, not the galaxy's (`state.ruler`, `starsOf`).
- The sky seen through another way of seeing, at DOT SIZE 3 to 6, and in a small window: the corners must stand there too.

# Proof
- `Temp/check-omega-mark-live.cjs`, each claim seen red first on a planted fault: a click moves nothing, not one cell but the mark; 40 rolls in and 40 out give back the first camera to the last bit; no frame turns more than 2.4 degrees or brings a body more than 1.2 times nearer; at the hand-over no body jumps by more than a cell; let go, and the sky is cell for cell as unmarked; a click in your own system does what it did. Plants: a click that flies; a hand-over that jumps; a lift past the star's true cross; a mark left behind after leaving the galaxy.
- `check-cyclical-markgo`, `check-omega-rolls`, `check-cyclical-map-go` (the web's click), `check-cyclical-dive` with `CYCLICAL_SPEED=off` (its time limits are red on plain `main` on GitHub's computers); `npm run checks:changed`, typecheck, lint, build; `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`. One check: `npm run checks -- --names x.cjs`; without `--names` the whole suite runs.
- A drive in a real browser on GitHub's computers (`node scripts/fleet.cjs NAME --os windows -- "..."`): mark a far star, roll to it until its worlds show, roll back out, Esc; again by keyboard; again at 1280 wide.
- You can't judge speed: name the view for the coordinator to time (half way to a marked star in a full spiral, DOT SIZE 4).
- A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.

# To Luke first
A click he knows changes what it does, so he sees it first: one film, H.264 MP4 under 15 MB, in `docs/lanes/mark-and-go/`, large and slow enough to follow: click, the mark, the turn, the way there, the system opening, and back. And one still with and without the lifted light. Look at them yourself. It ships on his yes, behind one switch, `MARK_LIVE.on`; off, every press and every picture is as today.

# Done
Branch `claude/mark-and-go`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database. Red twice for the same reason: stop and say so. A line in `docs/STATE.md`.
The last commit's subject says **MARK AND GO READY**. Your last message: the sha; the film's path; how many rolls from one system to its neighbour and to a far one; your lines in `dive.ts`; what a click does in every place, in a short table; each check with its result and the plants you saw red; the view to time; what isn't proved.

# ADDED 2026-12-22 22:15Z, and it wins where it differs
- STORMS is on `main` (2a316fa2), so `step-visit.ts` is free: arriving without a flight may use it, few lines.
- SMOOTH ROLLS 2, one life for each galaxy, HOME switched off, the line to the nearest lit galaxy (`cyclical/light-way.ts`) and `CLICK A GALAXY TO FLY TO IT` in the corner are on `main` too. A click on the web flies to a galaxy already: a click INSIDE a galaxy marks a star, and the words must not contradict each other. The brief's line numbers are from before them.
- **A known fault of `main` comes with this piece.** `fromDot` (`cyclical/dive.ts`, about line 873) lays a galaxy on its dot as you roll in, but returns at once when no star is picked. So a galaxy that was left in open flight and is come back to shows where its own camera had been left: once in 497 rolls it leaps 144 cells, 1.95 times as big in one picture (seed 39 in `Temp/check-omega-rolls.cjs`, named there). Lay it on its dot always. Claim, seen red first: leave a galaxy in open flight, come back to it, no jump; and seed 39 green.
- The laws' check (`claude/laws-check`, soon on `main`) has NO JUMP and NO CUT: run its cells of rolling in and out before you say READY.
