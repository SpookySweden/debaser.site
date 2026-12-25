# LIT ROCK: the gorge's face stands in the sun again, and rubble lies at its foot
Read `docs/land-goal.md` first. Branch `claude/lit-rock` from the newest `claude/country` (map and country are in it, but an OLD record, without the gorge's woods): **merge `claude/land-record`'s READY, 989818ace, first of all,** the line (`claude/round-ground`) as it moves on. It goes INTO the line through its keeper (`docs/lanes/the-line`).
**Yours:** `terrain/grown/leads.ts` and `steep-table.ts` (their lane is READY; `claude/record-alive` only calls them), a new `terrain/round/rock-words.ts`, `Temp/lit-rock/`, `Temp/check-lit-rock.cjs`. **Shared, one named line each:** `paper-country.ts` and `words.ts`, where rock's ink is taken; tell `claude/country` in its FEEDBACK. No heights, no trees, no other kind's law.

## Why
One wall lit and one dark is what makes a gorge a gorge. The line had it: a good third of the left wall was pale rock. Since the woods hang on steep ground the rock is scraps in dark green. The board says: rock on the lit side would lift five of ten views at once, from 3 km down to the bank (rows 5 to 9). Look at `docs/lanes/land-board/boards/1-3/` (branch `claude/land-board`), at row 7's bar and at `docs/lanes/country/aim-mountains.png`, the gorge.

## The causes, in the order they take the ground
On a slope there is so much room; who comes first takes it.
1. **ROCK: where nothing can lie.** Soil lets go at some 0.6 of slope in wet land, 0.75 where it is dry and thin. Over that, rock. The steeper the surer.
2. **The sun's side has more of it.** There soil dries, cracks and washes off, and nothing holds it: on the side turned to the noon sun rock begins at 0.5, on the side turned away at 0.75. (Which way noon lies: `pole` in `leads.ts` has it.)
3. **RUBBLE under it,** where the slope lies back to between 0.45 and 0.7 below a face of rock: a fan as long as the face is high, at the most some 150 m, narrow above and broad below, with gaps. No face over it, no rubble.
4. **WOOD in what is left,** as the record has it: most on the shaded side, its roots in ledges and gullies; between 0.35 and 0.6 it holds the soil and wins.
5. Meadow on the sunny side under all this; that is the hem between floor and wall.
**Today it goes wrong in `wallsOf` (`leads.ts`):** rock by its share is worked out first, right; then wood takes a share of ALL that is left on every steep sample, sun or shade, so that wood leads nearly everywhere and a cell shows its leader. Two things mend it: `hangs` goes down with sun and with slope over 0.6, and a sample whose rock and rubble come to a third is told as rock where the two lie in ONE piece, not as wood with a speck in it.
**Told from above:** the amount of rock (`ROCKS`) is right over many places; the wood that hangs (`HANGS`) is measured anew after the change, so that the coarse land promises what the fine one keeps. The coarse land can't know which wall is the sunny one; it only knows how much.

## How it looks
- From 700 m a cell down: rock's own ink 116 108 112 (the map's 86 82 92 is for ranges seen from space; go over evenly from 700 to 300 m a cell), rubble 134 128 128, a step warmer in the sun by the three lights as everything.
- **Beds, from as far off as they are 3 cells high:** `Temp/geography/beds.cjs` on `claude/think-paper-fits-48e9d8` (322043786) says for each height in the pile and each place: hard, soft or rubble. `lieOf(height + fold, place)`; the hard bed a tenth lighter, the soft one a tenth darker, edges crisp, running level round the hill. Unequal, thinning out, breaking off: as it stands there. Not the same stripes round every hill.
- Few and large: a face is one piece; specks under 16 cells go to what lies round them.

## In this order, a push for each
1. **The gorge at the fall's landing, from 700 and 143 m, before beside now.** Within two hours. 2. Rubble. 3. The coarse land's sums, and the fall from 16 km to 17 m. 4. Beds. 5. Three other worlds, a dry one among them.
Every report begins: Kept: ... Better: ... A view that gets worse doesn't go in.

## Prove (each with a planted fault seen red)
On both walls of the landing gorge, of the ground over 0.6: rock at least 35 in 100 on the sunny side, less than half of that on the shaded one (fault: sun and shade swapped) · on ten worlds no rock on wet ground under 0.4 that no river or frost has bared (fault: 0.4 for 0.6) · rubble only under a face, none on a top · a parent's rock and its children's sum within 2 in 100 over 25 km, levels 2 to 7 (fault: the old `HANGS`) · `Temp/check-land-record.cjs` and its faults as before · flat land the same to the last bit.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `backend.md`, `frontend.md`, `art.md`. Own machine, checks of about a minute, split and side by side. `Temp/` by `git add -f`. Never push `main` or `claude/round-ground`, no pull request, no database, no names, no typed words of the owner. `docs/lanes/lit-rock/FEEDBACK.md` on `main` at each push. `REPORT.md`: first what isn't right. Last commit's subject starts with exactly **LIT ROCK READY**.
