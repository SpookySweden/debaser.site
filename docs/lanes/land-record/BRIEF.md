# THE LAND'S RECORD: what lies there is handed down, and told last
Branch `claude/land-record` from the newest `claude/call-up` with the newest `claude/round-ground` and `origin/main` merged in.
**Yours:** a new `app/lib/backdrops/starfieldplus/terrain/grown/shares.ts` (and files of your own beside it), what `Temp/round-ground/world.cjs` does in `make`, METRE's choice of what lies and grows there, and in `terrain/round/` what a skin holds and how the ground's ink is chosen from it (`words.ts`, `round.ts`: named lines). `claude/ground-shadows` works on light and shadow in the same folder: read its FEEDBACK, tell yours which lines you touch, touch nothing of its light.
**No look is decided here.** Take the inks as they are. This lane makes the land say the same thing at every height; how each height is drawn comes after it.

## 1. What is wrong, measured
One fall, 18 heights, each picture laid over the next: in how many places of 100 the bare ink (before light and air) differs by more than 24 steps of 255.
| From, to | In 100 | What happens |
|---|---|---|
| 8,300 to 4,600 km | 12 | woods and meadows trade places |
| 4,600 to 1,800 km | 4 | |
| 1,800 to 703 km | 10 | 36 in 100 of the meadow become wood |
| **703 to 273 km** | **17** | a plain of dry grass: 64 in 100 of it become forest, 26 meadow, 10 stay |
| 273 to 106 to 41 to 16 km | 6, 8, 3 | |
| 16 to 6.2 to 2.4 to 0.94 km | 7, 4, 5 | a gorge's walls go from meadow to forest |
| **944 to 367 m** | **24** | a third of the wood becomes rock |
| **367 to 143 m** | **36** | 39 in 100 of the wood become meadow |
| 143 m and below | 2 to 5 | holds |

Each parent's sample against most of its sixteen children (levels 0 to 7, sea left out), another kind in 100: **22, 15, 19, 8, 12, 7, 10.** Steep land (over 0.36), parent against children: nought from the ball down to 6 km a sample, 0.25 to 1.2 at 97 m, 5.9 to 9.9 at 24 m.
Seas, lakes, coasts and snow fields hold: height alone decides them, and height is handed down. **So the cure is known to work. Hand down the rest.**

## 2. Why
- `world.cjs`, `make`: every level asks anew what lies at a sample, from ITS slope (`steepest`), ITS height (`heat`), and only those patches it can hold (`WAVES`, `there`). A slope is a mean: over 6 km the steepest twentieth of a ground falls 0.04, over 6 m 0.38. So the coarse know no rock, and woods change their sum with every level.
- From level 8 on METRE's maker chooses for itself and knows nothing of the forest above it.
- A sample holds one height: a gorge narrower than a sample has no place to be written. The same river's bed lies 0, 33, 115, 175, 178 m under the land beside it at 6.2 km, 1.5 km, 389 m, 97 m, 24 m a sample.
- `round/words.ts`: the kind is turned into a colour when the skin is made (`ink = mix(ink, uInk[which], wood / 127.0)`), made smaller as colours (`halfF`), and mixed with the parent's colour (`mix(texture(uA, vWas), texture(uA, vUV), vHow.x)`). Of 100 edges 3 to 4 are done within one cell up there, 31 on the river's bank.

## 3. The law
1. **A sample says HOW MUCH of each kind lies in it,** in 16ths that add up to 16: rock, scree, sand, soil, straw, meadow, marsh, moss, broadleaf, needle wood, crust, snow, ice, fresh water, sea. Beside them two numbers of how the land INSIDE it stands: how much of it is steep, and how deep its deepest cut goes under the mean.
2. **THE PARENT SAYS HOW MUCH, THE CHILD SAYS WHERE.** Children are put in order by the kind's own cause (rock by steepness, snow by cold and shade, marsh by wetness, wood by how much better trees would do there than grass) and each kind gets as many places as the parent's share says. Sixteen children add up to their parent, always. The simplest way: one number for how far a kind leads, and its nought moved until the share comes out.
3. **What the coarse can't see is told it by a measured sum.** How much of a 6 km sample will be steep once it is grown follows from what it has: its mean slope and relief, the water that cuts through it, its rock. Measure it on grown pieces of at least eight worlds, keep it as a small table, test it on four others. The coarse sample then says "4 in 100 rock, a cut of 170 m" before any gorge is grown, and the gorge comes out where the river lies.
4. **Lines have no share.** Shore, river, a cliff's foot, whatever somebody built: their place is a height or a shape. Never move them to make a share fit.
5. **What happened isn't made up for.** Order: causes, share, then events (dug, felled, burnt, flooded), and then the sums go UP again: the parent of a felled wood has less wood. Only the door for events is built here (a function that takes a list, empty today), with a test.
6. **The moved nought** goes evenly from one parent's sample to the next, or their squares show; and it is bounded. Where the bound is hit the parent was wrong: count it, print it, don't hide it.
7. **Two states under one climate** (wood or grass, kept apart by fire): the coarsest level that can hold it says which it is, once; nobody below asks again.
8. **Noise may fray an edge, it never makes a patch.** A patch has a cause: a hollow, a shaded slope, better soil, an old burn.
9. **THE LOOK DECIDES, LAST.** The skin holds kinds and their shares, no colour. A cell is ONE kind: the one that leads there, its edge frayed by patches fixed to the ground, never finer than some four cells. Then it takes its ink from `one-ink.ts`. While a child comes in, its edge goes from the parent's to its own; no colour is ever half of two.
The gorge: while a cut is narrower than a sample, the coarse square draws it by its river (dark walls to both sides, as wide as the cut), so it is there from the map on.

## 4. What there is to take
- `Temp/geography/record.cjs`, `read.cjs` on `claude/think-paper-fits-48e9d8`: the law of shares on a bench, one place at seven levels: kinds move by 0.5 to 4 in 100 between levels, heights by 5 m at the most. Read it first; it is a bench, write yours for the site.
- `Temp/edges/lead.cjs` on `claude/land-edges-1225`: "how far a kind leads" as a function, with the moved nought (`noughtFor`). Its weak spot is rock (60 to 68 in 100 agree from one height to the next): there the ladder's own steep land wins. (If a branch isn't there yet, begin without it and look again.)
- `Temp/one-land/` on `claude/think-one-land-1225`: the measure. `passes.cjs` (the fall at 18 heights: as shown, by distance, by bare ink, by level), `lay-over.cjs` (the first table), `minds.cjs` (the second), `follow.cjs` with `things.json` (twelve things followed by name), `sheet.cjs`; `-r ./Temp/one-land/pw.cjs` where only playwright-core is there. `draw.cjs` is a plain drawer that asks kinds at the look: a picture of what the law gives, in seconds.

## 5. In this order, a push for each
1. **The measure runs in your place** and gives section 1's figures again.
2. **Shares at levels 2 to 7, handed down,** in `world.cjs` first. The measure again. **This is the push that is waited for: say so in FEEDBACK.**
3. **Up:** levels 0 and 1 as sums of level 2; the measured sum for rock and cuts.
4. **METRE:** its ground and its trees by the shares of the level above.
5. **Kinds to the look.** Cost: no picture of the measuring page over 1 ms dearer on the small chip than the same page before, and the skins' memory not over 1.5 times. If it can't be had, say what it costs, and don't thin the law.
6. In the site's folder, with the helpers that grow pieces: 40 ms a piece more at the most.

## 6. Prove (each with a planted fault seen red)
| Claim | Fault |
|---|---|
| Each join of the first table at 5 in 100 or under, the one from 367 to 143 m too; no kind moves by over 1 in 16 over 8 x 8 cells | one level asks for itself again |
| Second table: another kind in 3 of 100 or under, at every level | the shares of one kind not dealt |
| Sixteen children add up to their parent, to the 16th, for a whole square; events left out | one child forgotten |
| Rock told by the table against rock grown, on worlds the table never saw: within 2 in 100 of the ground in nine squares of ten | the table of another world's rock |
| No square of the parent shows in a kind's edge (count edges that run along sample lines) | the nought moved in steps |
| Coasts, rivers and heights are to the last bit what they were | a coast moved to fit a share |
| A felled wood is missing at every level above, and doesn't grow again beside it | events before shares |
| Another order of asking, another helper: the same land | |
Then the twelve things as a table before and after, and the 18 heights as a sheet before and after.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`. Own machine, checks of about a minute, long ones split and side by side. `Temp/` by `git add -f`. Never push `main`, no pull request, no database, no names, no typed words of the owner. Nothing switched on. `docs/lanes/land-record/FEEDBACK.md` on `main` at each push. `REPORT.md`: first what isn't right. Last commit's subject starts with exactly **LAND RECORD READY**.
