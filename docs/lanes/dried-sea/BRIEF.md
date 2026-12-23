# DRY LAND 1: THE DRIED AND CRACKED SEA
Branch: `claude/dried-sea`, cut from `claude/new-worlds` (6513e74e) with the newest `main` merged in. Behind `GROWN.dry` (new, in `terrain/grown/dry.ts`), **off**. Luke, 2026-12-23, on which of ten lands comes first: **"i like the dried and cracked sea, but i like all."** He sees a film from OMEGA itself before it goes on.

**What he will see:** a SALT world is today one bare pale pan inside brown steps. The pan becomes the floor of a sea that dried by stages. From its shore inward: mud split into plates, small at the rim and large where the mud is deep; white salt crossed by its own low ridges; a pink rim, then a red one; the last pool, dark in its middle. Some pans have no pool left, only salt. From orbit it reads as a map: rings, white, pink, a dark eye. His words for the ground before: "lacking some substance", and "artifacts detract from the gains of readability": rich and clean at once.

**It waits for nothing but its base.** The pan's edge is already a law of the place (`salt.ts` `outward`), so this needs no grown land, no pieces and no new paper. (`claude/new-worlds` isn't on `main` yet: see step 1.)

Read first, whole: `docs/lanes/new-worlds/REPORT.md`, `terrain/salt.ts`, `Temp/check-terrain-drowned-salt.cjs`; then on `origin/claude/laughing-tesla-a81b0e`: **`Temp/living-ground/pan.cjs`** (the whole law, proved on six worlds; run it and look at `out/pan/pan.png`, then `draw.cjs --scenes pan` for the view from the ground). Take its law, not its code style.
**What is still wrong in those pictures, and is yours to better:** the pools are too large for a LAST pool (aim at a tenth of the pan at most); a few specks of salt and mud; close to the ground the salt's ridges are too broad and break off here and there; tiny lone pools in the red.

## The law, in one number
**How deep the old sea was at a place** (`deepAt`: 0 at the pan's edge, a bowl with the hollows and swells of its floor). From it alone, once a world and pan (9,000 places asked, then kept):
| What | From |
|---|---|
| Where the last pool stands | how much water is left: 24 to 104 times less than the old sea, by the pan's own seed; from 80 on it is dry |
| Where salt lies | the level at which nine tenths of the water had gone: from then on brine lets salt fall |
| Mud | above that level; thicker the deeper the sea was there |
| **A plate's size** | the mud's depth: 0.0032 radians on none to 0.021 on the deepest |
| Red, then pink | the last strip of brine round the pool, where the salt is strongest and only its own life is left |

**Cracks** (`crackAt`): seeds fixed on the cube's faces give the first plates; each plate is split across its longest way, by its own dice, until it is small enough for its mud. A place asks only its own plate. So it is the same from every road, at any fineness, over a cube's edge too, with no margin and no blend. A new crack stops square on an older one, as in mud that dried once. The whole pattern is read a little aside (`bent`), so lines wander and what met still meets.
**The salt's ridges** (`ridgeAt`) stand UP, meet in threes, and are all of one size: brine turning over in the ground makes them, not the crust's thickness (Lasser and others, Physical Review X 2023). Never draw them as cracks.

## Build
1. **The base, first and alone.** Merge the newest `main` in. Put the three new kinds behind a switch each in `kindOf`'s one rule (`NEW_KINDS = { salt, drowned, shattered }`, all off): off, `main` cell for cell. So SALT can go on without the other two. Push.
2. **`grown/dry.ts`:** the law above, with only `+ - * /`, `floor`, `sqrt` and the world's own noise in what decides land (the bench uses `atan2`, `cos` and `exp`: a crack's way from the plate's longest side needs none of them). No draw from a world's `random()`. Kept plates let go beyond a named number.
3. **`salt.ts` and `biome.ts`:** inside a pan `saltGround` asks the new law. New kinds after `SALT`, few: MUD, BLOOM, BLUSH; a crack is the pan's rock kind; the pool is water as a lake is (`SHELF`, `SEA`, `DEEP` by depth), level, a little under its shore, with its own brine colours for a SALT world. Everybody who switches on kinds must know the new ones: `palette.ts`, `read.ts` `oldAndYoung`, `ground-words.ts`, `true-colour.ts`, `seeing/looking.ts`, `lightsCanBe`. Look for tables with 27 places.
4. **Height:** a crack is a groove, a salt ridge a low bank, the floor falls gently to the pool. The slope said is the height's own (`WHOLE` in the check).
5. **What is seen from where:** a line is never thinner than 1.7 samples (`SEEN` in `salt.ts`), and plates come in only when one is 14 samples wide, largest first. So from orbit there are no cracks at all, only rings and colours; they come in as one falls and none moves. No speck under four samples.
6. **Colours by his eyes:** white salt no brighter than SOFT SNOW's limit (`SOFT_SALT`, 0.8 of white's light), wide fields of it cooler; pink and red clear beside it, by lightness as well as hue; the pool the darkest thing in the pan.
7. **Life makes the pink.** One function says whether this world's brine lives (air, and warmth between 0 and 60 degrees); if not, the rims are pale green and white. Red belongs to life, not to salt.
8. **If all is green and time is left:** the EYE worlds' white pans (`EYE.pan` in `biome.ts`), whose seas dried too: cracks and salt there by the same law, their depth from the height under `EYE.pan`. Its own commit.

## Prove (each with a planted fault, seen red; about a minute a check, long ones split and side by side)
- Off: `main`, cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`). `check-terrain-drowned-salt` and `check-terrain-new-worlds` hold with the switch off, and on but for claims this changes on purpose (THREE, and DRY's "no lake"): change those in words and say so.
- **The same place the same** from every road, in a helper and on the page, to the bit.
- **No crack hangs in the open:** joined to nothing, under 0.4% of all crack samples (the bench: 0.07%). They end at a crack, at the wet salt or at the shore, growing thin.
- **Walked over a cube's edge** no crack begins or ends at once. (Walk it, 1e-5 radians at a time: 1.5 million steps gave none, and 228 with seeds of one face only. Two points a hair apart on the edge prove nothing, for the bend moves both to one side: my first check was blind that way.)
- Plates on deep mud at least twice as wide as on thin mud.
- Order from shore to pool: mud, salt, pink, red, water, never another, on ten worlds. The pool lies level.
- From orbit to the ground a place keeps its kind but at an edge's width; coming down in 4 s no picture changes more ground than SALT's did.
- `check-terrain-*`, the laws check, `npm run verify`.
- **A fresh clone of the pushed branch, and your checks run THERE,** before READY: `.gitignore` leaves out everything new under `Temp/`, so `git add -f` your files there.
- **A build with the switch ON:** `node Temp/switch-on.cjs GROWN.dry <file>` (on `main` with SHIPPER's next push; till then by hand), `npm run build`, a start, a look; then off again for the last commit. Say so in the report.

**Time.** Luke's laptop: 16.7 ms a picture at 600 x 323, all in. Nothing is added to a picture; only tiles cost more. Bench, on the fleet's computers, which differ: 1.8 to 3.4 microseconds a sample, half to one millisecond a tile, half of it the bench's own pan and noise. Aim: a tile's bake no more than a third dearer than SALT's now. Leave a `laptop.cjs` (orbit, 1.05, a slow drag low over mud, a fall of 3 s; on, off, and `main`'s desert) that the coordinator can run there; your own machine's times are only a pointer.

**Film:** 40 s, `-crf 16`, the readable ground (`READ.on`), BEFORE beside NEW: orbit, down over the rings to the pink rim, low along the pool, out over the great plates. Look at it still by still at full size first: specks, lines that end in nothing, blinking, white that glares.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md` first. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code (no plants, no stones, no bones: only ground). Push early and after every step. Red twice on the same thing: stop and report. Don't end your turn while a test still runs. Read `docs/lanes/dried-sea/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/dried-sea/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **DRIED SEA READY**.

---
# What of DRY LAND waits (not for this lane)
| Piece | What he sees | Waits for |
|---|---|---|
| **DRY LAND 2: the seas of sand worlds shrink too** | the same rings, mud and pink round the small seas that every desert world still has; far more worlds than the few SALT ones | LAND BY RAIN 2 on `main`: how high each sea once stood comes from its own basin, and rivers must cut through the old shores |
| **DRY LAND 3: canyons in beds** (sheet 3, strata "C") | canyons in steps, each bed its colour where the land is really cut | LAND BY RAIN 2, and PAPER FAST (it draws the walls and beds) |
| **DRY LAND 4: dunes combed one way** (sheet 4) | waves where sand is plenty, horns where it is scarce | PAPER FAST (loose sand as a lit and a shaded side, not sheets); better after 2 |

None of the four needs WHO LIVES WHERE. For 2: a sea's old levels are the heights at which its basin held 1.5, 2 and 3 times today's water surface, but never over the lowest pass out of it. Steps are laid on the height after the rain, a rising curve of height alone, so there is no joint and water still runs down. (Thought through, not tried.)

# From the coordinator (2026-12-23)
- `Temp/switch-on.cjs` IS on `main` now: read its head.
- Push your first film or stills as soon as they stand, before the last proofs. Look at every one yourself at full size first.
- Luke's laptop: 16.7 ms a picture for everything at 600x323, DOT SIZE 5; a busy helper slows the page by a third there. Nothing may be worked out per cell per picture that the land could have kept.
- Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED. Feedback, if any, in this folder's `FEEDBACK.md` on `main`: look whenever you push.
- To step 1: yes, SALT, DROWNED and SHATTERED behind a switch each; SALT may go on alone. LEAF COLOUR lands before you (both touch palette.ts and read.ts): keep your lines there few and together.
