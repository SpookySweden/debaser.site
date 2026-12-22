# DROWNED and SALT WORLDS: two new kinds of world (stands alone; everything named is in this repository)

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots, from its web of galaxies down to the ground of a world. Luke, the owner, doesn't write code, has poor eyesight and judges by looking.
On 2026-12-12 he was asked "Which new kinds of world should be drawn for you to judge?" and picked all four: "EYE worlds (Recommended),SHATTERED (Recommended),DROWNED worlds,SALT worlds". EYE is live (863be9ae) and is your pattern: read `app/lib/backdrops/starfieldplus/terrain/eye.ts`, `Temp/check-terrain-eye.cjs` and `git log --grep="EYE WORLDS"` before anything. You build DROWNED and SALT. Another lane builds SHATTERED at the same time (`docs/lanes/worlds-shattered/BRIEF.md`).
House rules: `AGENTS.md`, `.claude/rules/core.md`, `.claude/rules/art.md`, `docs/omega-files.md`.

# The goal
Two worlds you know at a glance from orbit, and that stay themselves all the way down.
- **DROWNED:** an old ocean world. Sea from pole to pole; the only land is stacks (steep lone rocks) and ring islands (a thin ring of low land round a shallow, pale lagoon). No large land anywhere.
- **SALT:** an old desert that once had seas. White pans to the horizon where the seas were, and round them the stepped shores of the sea that left: a flight of low benches, each an old waterline. No open water.

**What Luke said of ground like this before (2026-12-13), and it holds here:** he wants it "a lot more intricate when getting close, while also feeling vast and continental", and of hard stamped shapes: "some of these geometric structures are looking strange". So stacks and benches must look worn and grown out of their ground, never like blocks set down on it.

# What is wanted, precisely
1. **A kind comes out of a world's own numbers, never a new dice throw.** `kindOf` (`terrain/planet.ts`) already deals `ocean` and `desert`. `hueAge` (`terrain/hue.ts`) already gives every world an age, 0.05 young to 0.85 old, the same for a whole system. DROWNED = would be `ocean`, and old. SALT = would be `desert`, and old. Not one more or fewer `random()` in `worldSteps`: an extra one moves every world's ground.
2. **How many.** In the site's own 320 systems `main` deals 48 ocean and 45 desert worlds. Older than 0.6 are 10 of each: oceans s14p2 s132p1 s159p1 s191p1 s192p1 s198p1 s199p0 s238p1 s252p2 s259p0, deserts s63p0 s128p0 s129p0 s130p0 s138p0 s192p0 s203p0 s207p0 s238p0 s248p0. Start at 0.6; move it only for a reason you can say. A find, not a rarity.
3. **No world of another kind changes by a cell**, nor any ocean or desert under the line. An EYE world stays an EYE whatever its age.
4. **The same world every visit**, from orbit, in the air and on the ground: no jump as the plain far disc hands over to the ground.
5. **One rule for the shape at every height.** Where you bend the height, the slope you give back is the bent height's own (EYE's claim WHOLE is the pattern).
6. **Water is honest.** No river runs on SALT, no lake stands in a pan; DROWNED's islands are too small for rivers. Weather stays the world's own.
7. **Its colour from afar** is what it shows most of (`FACES` in `true-colour.ts`): sea for DROWNED, white pan for SALT.
8. **Named on the body card**, as EYE WORLD is: DROWNED WORLD, SALT WORLD (`edit-model.ts`: one line where the body is made, one in `cardOf`). Edited until its numbers no longer say so, it is no longer that kind; RESET brings it back.
9. Dots, dithers and colour only, as the ground is drawn today.

# Sharing `terrain/` with SHATTERED
- Each kind lives in a file of its own: yours are `terrain/drowned.ts` and `terrain/salt.ts`, theirs `terrain/shattered.ts`. All thresholds, shapes and rules go in there. In a shared file: the fewest lines that will do, one line a kind, never a reflow or a rename.
- Both lanes need the age in `kindOf`. Write it the same way so the two merge: a fourth argument, `kindOf(body, light, roll, age)`, the age from `hueAge` with the world's key; three callers (two in `planet.ts`, one in `true-colour.ts`). The new kinds are asked right after the EYE line, and can't meet: yours are old, theirs very young.
- Shared, one line each: `WorldKind`, `WATER` and `raised` (`planet.ts`), `biome.ts`, `rivers.ts`, `dunes.ts`, `hue.ts`, `palette.ts`, `tiles.ts`, `FOG_KINDS` and `cliffOf` (`globe.ts`), `FACES` and `LAND_OF` (`true-colour.ts`), `LIVING` (`cyclical/home-arrival.ts`).
- `Temp/check-terrain-eye.cjs` pins every other world in `Temp/terrain-eye-others.json`, made by `Temp/eye-digest.cjs`. Teach the digest to leave out the new kinds (one line), and make the pins again FROM `origin/main`'s source, never from yours. Whoever lands second merges `main` and does it again.

# Held by others: don't touch
The missing white (`engine.ts`, `CanvasBackdrop.tsx`, `terrain/palette.ts` outside your one line: `claude/missing-white`). Until it lands every rocky world's sunlit ground and snow is drawn too dark, and white pans suffer most: don't mend it here and don't make up for it in SALT's colours. Say in your report whether your pictures are from before or after it. Also `seeing/` (`claude/seeing-3-gases-heat`), storms in `draw-bodies.ts` (`claude/storms-land`), and MASS, SIZE, DENSITY and TYPE in `edit-model.ts` (`claude/body-editor-b6`).

# Traps
- Many checks plant faults by exact source text: `const next = ...`, `const gx = ...`, `const deck = ...` in `globe.ts` and `planet.ts`, and the EYE line in `kindOf`, must stay word for word.
- EYE's drawing tools are in `Temp/missing-white/`: copy them up into `Temp/` to run them (`eye-strip.cjs` makes a labelled strip, `eye-real.cjs` draws with the real sky, `eye-look-2.cjs` flies a real browser, on GitHub's computers only). New files in `Temp/` need `git add -f`.
- Draw with the site's own 26 dyes (`DYES` in `engine.ts`), never all of `themes.ts`'s.
- `check-cyclical-true-colour` and `check-starfieldplus-omega` are red on plain `main` already: run both on `main` and on yours, and only the same failures are allowed.
- One check: `npm run checks -- --names x.cjs`. Without `--names` the whole suite runs.

# Proof
- New `Temp/check-terrain-drowned-salt.cjs` with `--plants`: which worlds and how many; every other world as `main` has it; made twice, the same; land on DROWNED small and in many pieces; no water on SALT; the benches there; the slope whole; the same ground from orbit and close to; the card's words. Every claim has a planted fault, seen red first.
- `check-terrain-eye`, the other `check-terrain-*`, `check-starfield-ground`, `check-starfield-terrain`, `check-cyclical-home-arrival`, `check-cyclical-edit`; then `npm run checks:changed`, typecheck, lint, tokens, build.
- STARFIELDPLUS, the other background, cell for cell as it was: `node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`.
- A real browser: one of each kind from orbit down to the ground and up again, no jump, no page error.
- A fresh-eyes review by somebody who hasn't seen your reasoning, 0 must-fix left.
- Speed you can't judge. Name the views for the coordinator to time: each kind from orbit, at 1.12, 1.02 and 1.006 radii, beside an ocean and a desert world at the same heights.

# LUKE SEES IT FIRST
Nothing ships before his answer. In `docs/lanes/worlds-drowned-salt/`, as JPGs with large labels: one strip a kind, beside the ordinary world it would have been, in five views (orbit, mid-air, low over the coast, on the ground by day, at dusk), and one sheet of all of them from orbit. Look at them yourself first: would a stranger tell them apart at arm's length?

# Done
Branch `claude/worlds-drowned-salt`, pushed within 20 minutes and after every step. Never push `main`, open no pull request, change no database, draw no artwork. Red twice for the same reason: stop and say so. If it is too much for one session, finish DROWNED whole and say so.
The last commit's subject says **WORLDS DROWNED SALT READY**. Your last message: the sha; the pictures' paths; how many of each kind and the rule that names them; each check's result and which plants you saw red; the views to time; what a visitor must do to come across one; the lines you put in shared files; what isn't proved.

# Added by the coordinator, 2026-12-22
The ground itself is being mended at the same time by `claude/terrain-readable` (flicker, cloud shadows, how colours follow slopes; `docs/lanes/terrain-readable/BRIEF.md`), and Luke has said yes to `claude/missing-white` with snow held a little below white. Yours is the SHAPE of the land and which worlds get it; how ground is coloured, shaded and kept steady is theirs. Merge each of those two when its last commit says READY, and make your pictures again after it. Never a screen full of near-white: he has poor eyesight.
