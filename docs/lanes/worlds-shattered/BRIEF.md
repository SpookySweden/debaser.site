# SHATTERED WORLDS: a new kind of world (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, from its web of galaxies down to the ground of a world. Luke, the owner, doesn't write code, has poor eyesight and judges by looking.
On 2026-12-12 he was asked "Which new kinds of world should be drawn for you to judge?" and picked all four: "EYE worlds (Recommended),SHATTERED (Recommended),DROWNED worlds,SALT worlds". EYE is live (863be9ae) and is your pattern: read `app/lib/backdrops/starfieldplus/terrain/eye.ts`, `Temp/check-terrain-eye.cjs` and `git log --grep="EYE WORLDS"` before anything. You build SHATTERED. Another lane builds DROWNED and SALT at the same time (`docs/lanes/worlds-drowned-salt/BRIEF.md`).
House rules: `AGENTS.md`, `.claude/rules/core.md`, `.claude/rules/art.md`, `docs/omega-files.md`.

# The goal
A very young world whose crust has not settled: great tilted plates, one edge high and the other sunk, with glowing seams between them and little flat ground. From orbit by day you see the plates; by night you see the net of seams.

**What Luke said of ground like this before (2026-12-13), and it is the risk here:** "some of these geometric structures are looking strange", of pyramids, hexagon plateaus, slabs and scattered blocks. He wants ground "a lot more intricate when getting close, while also feeling vast and continental". So the plates are as big as countries, of uneven sizes, with broken and crumbled edges, and their faces carry the world's own detail. If a picture makes you think of tiles, a honeycomb or a cracked plate, it isn't there yet.

# What is wanted, precisely
1. **It comes out of a world's own numbers, never a new dice throw.** `hueAge` (`terrain/hue.ts`) already gives every world an age, 0.05 young to 0.85 old, the same for a whole system. SHATTERED = a rocky planet with air, not locked to its sun, and very young. Not one more or fewer `random()` in `worldSteps`: an extra one moves every world's ground.
2. **How many.** In the site's own 320 systems, under an age of 0.15 `main` deals 28 temperate, 13 ocean, 10 desert, 14 ice and 5 volcanic worlds. All of them would be 70, too many for a find and the end of every young sea. Choose a narrower rule out of numbers that are already there (younger still, or by how much sea or sunlight it has), aim for 10 to 25, and say the rule in one plain sentence. Volcanic worlds stay volcanic: the two must not look alike.
3. **The plates are the world's own.** `planet.ts` already gives each world 14 to 25 plates, which edges meet and which part. Tilt those; don't lay a second pattern over them. The seams run where plates part, and glow as lava does already (`BIOME.LAVA`, `GLOWS` in `palette.ts`).
4. **No world of another kind changes by a cell.** An EYE world stays an EYE however young.
5. **The same world every visit**, from orbit, in the air and on the ground: no jump as the plain far disc hands over to the ground, no step where a tilted plate ends that the slope doesn't know of. Where you bend the height, the slope you give back is the bent height's own (EYE's claim WHOLE is the pattern).
6. **Water is honest.** If it has sea, it lies in the sunk edges, level. No river climbs a plate or crosses a seam.
7. **Its colour from afar** is what it shows most of (`FACES` in `true-colour.ts`).
8. **Named on the body card**, as EYE WORLD is: SHATTERED WORLD (`edit-model.ts`: one line where the body is made, one in `cardOf`). Edited until its numbers no longer say so, it is no longer one; RESET brings it back.
9. Dots, dithers and colour only, as the ground is drawn today.

**Not in this piece:** worlds shattered by a crash. The first idea had both, but a crash leaves nothing on a world that its ground could read. Don't build that record here; say in your report what it would take.

# Sharing `terrain/` with DROWNED and SALT
- Each kind lives in a file of its own: yours is `terrain/shattered.ts`, theirs `terrain/drowned.ts` and `terrain/salt.ts`. All thresholds, shapes and rules go in there. In a shared file: the fewest lines that will do, one line a kind, never a reflow or a rename.
- Both lanes need the age in `kindOf`. Write it the same way so the two merge: a fourth argument, `kindOf(body, light, roll, age)`, the age from `hueAge` with the world's key; three callers (two in `planet.ts`, one in `true-colour.ts`). The new kinds are asked right after the EYE line, and can't meet: yours are very young, theirs old.
- Shared, one line each: `WorldKind`, `WATER` and `raised` (`planet.ts`), `biome.ts`, `rivers.ts`, `dunes.ts`, `hue.ts`, `palette.ts`, `tiles.ts`, `FOG_KINDS` and `cliffOf` (`globe.ts`), `FACES` and `LAND_OF` (`true-colour.ts`), `LIVING` (`cyclical/home-arrival.ts`). The tilt itself needs a call in `planet.ts`'s height and slope: one call each, the sums in your file.
- `Temp/check-terrain-eye.cjs` pins every other world in `Temp/terrain-eye-others.json`, made by `Temp/eye-digest.cjs`. Teach the digest to leave out the new kinds (one line), and make the pins again FROM `origin/main`'s source, never from yours. Whoever lands second merges `main` and does it again.

# Held by others: don't touch
The missing white (`engine.ts`, `CanvasBackdrop.tsx`, `terrain/palette.ts` outside your one line: `claude/missing-white`). Until it lands every rocky world's sunlit ground is drawn too dark: don't mend it here, and say whether your pictures are from before or after it. Also `seeing/` (`claude/seeing-3-gases-heat`), storms in `draw-bodies.ts` (`claude/storms-land`), and MASS, SIZE, DENSITY and TYPE in `edit-model.ts` (`claude/body-editor-b6`).

# Traps
- Many checks plant faults by exact source text: `const next = ...`, `const gx = ...`, `const deck = ...` in `globe.ts` and `planet.ts`, and the EYE line in `kindOf`, must stay word for word.
- EYE's drawing tools are in `Temp/missing-white/`: copy them up into `Temp/` to run them (`eye-strip.cjs` makes a labelled strip, `eye-real.cjs` draws with the real sky, `eye-look-2.cjs` flies a real browser, on GitHub's computers only). New files in `Temp/` need `git add -f`.
- Draw with the site's own 26 dyes (`DYES` in `engine.ts`), never all of `themes.ts`'s.
- `check-cyclical-true-colour` and `check-starfieldplus-omega` are red on plain `main` already: run both on `main` and on yours, and only the same failures are allowed.
- One check: `npm run checks -- --names x.cjs`. Without `--names` the whole suite runs.

# Proof
- New `Temp/check-terrain-shattered.cjs` with `--plants`: which worlds and how many; every other world as `main` has it; made twice, the same; each plate tilted, and flat ground scarcer than on a temperate world; seams only where plates part, and glowing at night; the slope whole; the same ground from orbit and close to; the card's words. Every claim has a planted fault, seen red first.
- `check-terrain-eye`, the other `check-terrain-*`, `check-starfield-ground`, `check-starfield-terrain`, `check-cyclical-home-arrival`, `check-cyclical-edit`; then `npm run checks:changed`, typecheck, lint, tokens, build.
- STARFIELDPLUS, the other background, cell for cell as it was: `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`.
- A real browser: one from orbit down to the ground and up again, by day and by night, no jump, no page error.
- A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.
- Speed you can't judge. Name the views for the coordinator to time: one from orbit, at 1.12, 1.02 and 1.006 radii, beside a temperate world at the same heights, and low over a seam at night.

# LUKE SEES IT FIRST
Nothing ships before his answer. **Pictures early:** one strip from orbit, mid-air and the ground as soon as the plates tilt, before the check is finished, so the look can be turned while it is cheap. Then in `docs/lanes/worlds-shattered/`, as JPGs with large labels: a strip beside a temperate and a volcanic world in five views (orbit by day, orbit by night, mid-air, along a seam, on the ground), and a sheet of all of them from orbit.

# Done
Branch `claude/worlds-shattered`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database, draw no artwork. Red twice for the same reason: stop and say so.
The last commit's subject says **WORLDS SHATTERED READY**. Your last message: the sha; the pictures' paths; how many there are and the rule in one sentence; each check's result and which plants you saw red; the views to time; what a visitor must do to come across one; the lines you put in shared files; what isn't proved.

# Added by the coordinator, 2026-12-22
The ground itself is being mended at the same time by `claude/terrain-readable` (flicker, cloud shadows, how colours follow slopes; `docs/lanes/terrain-readable/BRIEF.md`), and Luke has said yes to `claude/missing-white` with snow held a little below white. Yours is the SHAPE of the land and which worlds get it; how ground is coloured, shaded and kept steady is theirs. Merge each of those two when its last commit says READY, and make your pictures again after it. Never a screen full of near-white: he has poor eyesight.
