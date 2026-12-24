# THE LANDS TOGETHER: one branch out of five
Branch `claude/lands-together`, cut from the newest `main`. Merge into it, in this order: `claude/land-by-rain-3` (4ec7cb3a) · `claude/dried-sea` (f194d977) · `claude/dunes` (826856d4) · `claude/thirst` (de7e7d13) · `claude/fire-and-time` (94f6feb9). Each is finished, proved and switched off. **Nobody has yet looked at two of them on one world.** Every switch stays **off** in every last commit.

**What Luke will see in the end:** one world where rivers come down out of the ranges, woods stand along them, bands of green thin out into dry land, dunes lie where the wind lays them, and dried seas crack: each because of the others, not beside them. His words: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"; "when zooming in a lot of structure changes and pops in, and seemingly the geography is not very intelligent yet".

## 1. BASE (first, within the hour)
- Merge the five. Three of them add kinds of ground at the end of `BIOMES` (dried sea 4, dunes 5, thirst 6), each counting from 27: keep them all, each name once, no number written by hand anywhere. Whatever lists the kinds (inks, clumps, words, `read.ts`, `seeing/looking.ts`, `check-terrain-readable`) has them all.
- `npm run verify`; with all switches off `main` cell for cell (`same-sky.cjs`), STARFIELDPLUS too; each lane's own check green with its own switch on, plants red.
- Push with the subject **LANDS TOGETHER BASE**. Other builders cut from this commit: don't rewrite it afterwards.

## 2. They hear of each other
1. **Life hears of the grown rivers.** Today `water.ts` knows only the old rivers, so with rain on, no wood follows a new one. `grown/ask.ts` has what it needs. Woods along the new rivers, reeds and green banks in dry land.
2. **Bands of thirst, dunes and dried floors never lie on one another.** One order, decided once a place: water, then dried floor and salt, then loose sand, then who lives there, then the bands between grass and bare ground. Damp banks beat bands and dunes.
3. **Dunes ask the grown land's height,** for its hollows, lees and rises; no dune across a river of size.
4. **Fire** needs only its land page to read the same kinds; draw nothing of it.

## 3. The seams of WHO LIVES WHERE
Small lone patches (1.86% of the land) where two kinds meet. The cure is worked out: `tidy` in `terrain/grown/life.ts`, measured with `Temp/living-ground/seams.cjs` on `origin/claude/laughing-tesla-a81b0e` (b2b914f0): down to 1.19%, 0.70% without lone spots among water, rock and snow. The claim counts those apart.

## 4. THIRST has an edge that means nothing
In its film the strong bands begin along one line across the picture (whole kinds by tile depth), and the far ones are pale: a border because of a height. **Law: an edge means something.** The bands' strength goes evenly with how large one is in the picture, and all of a place comes in together; no line between faint and strong. And fewer of them: a belt no wider than some eight bands, gaps of uneven width, broken here and there, so that it reads as land and not as a print.

## Laws
ONE LAND AT EVERY HEIGHT (what is large enough to be seen from a height is there, same place, same kind, at every lower one; small things are a tint first and grow in) · an edge means something · one cause, not decoration: say in a line for each thing why it lies there.

## Look and prove
- **Look yourself, at full size:** four worlds (green with a range, sand, ocean, salt), each from orbit, 1.1, 1.02 and standing, all switches ON, beside today's. Say in words what is worse than before, and what lies where no cause put it.
- Claims with planted faults, each seen red: a wood asks a new river; no dune in water, no band on sand; no kind over a dried floor; every switch alone and all together build and start (`node Temp/switch-on.cjs`; GROWN's parts by hand where it can't).
- What a tile costs with all of it on, against today's, and a `laptop.cjs` for the coordinator (384 x 216: orbit, a fall of 3 s, low and slow).
- **Film for Luke,** 45 s, BEFORE beside NEW, `-crf 16`, under 25 MB: one green world from orbit down along one river to its mouth; then a sand world, down to a dune sea and a dried floor. Stills first.

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, and each merged lane's `REPORT.md`. Own machine for every test; checks about a minute, long ones split and side by side; new files under `Temp/` with `git add -f`; your checks in a fresh clone before the end. Never push `main`; no pull request; no database; no artwork by code. `docs/lanes/lands-together/FEEDBACK.md` on `main`, if it is there, whenever you push. Red twice on one thing: last commit STOPPED, and why. `docs/lanes/lands-together/REPORT.md`, short, what isn't right first. Last commit's subject starts with exactly **LANDS TOGETHER READY**.
