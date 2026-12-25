# METRE: from the ladder's last sample to a river's bank, in pieces
**What one will see:** the valley, its banks, gravel, stones and trees, no longer one place of 2.5 km but wherever one comes down, on the river that was seen from above.

**Start** from `origin/claude/world-ladder` at its newest, merge `origin/claude/valley-3` in (both go on: merge again when they push); branch `claude/metre`. **Yours:** a new folder `app/lib/backdrops/starfieldplus/terrain/metre/`, `Temp/metre/`, `Temp/check-metre.cjs`, `docs/lanes/metre/`. Not `terrain/grown/`, not `Temp/valley/`: lanes are at work there. **Read first:** `docs/lanes/world-ladder/PIECE.md` whole; the valley's maker, `Temp/valley/make.cjs` (its numbered steps), `land.cjs`, `matter.cjs`, `trees.cjs`, `worlds.cjs`; then the bench, `git fetch origin claude/think-paper-fits-48e9d8 && git worktree add ../bench db200dbb8`: `Temp/whole-world/ground.cjs` gave that maker its land from above, `journey.cjs` drew it. To be read and run; it doesn't ship.

## 1. In your first hour: METRE.md, pushed at once
What a METRE piece keeps, for whoever draws it or digs in it: level 8 of the ladder, 1.52 m a sample, 195 m a piece, named and read as PIECE.md says. Per sample: height, how deep gravel, sand and soil lie on the rock, wetness, what lies on top. As lines: rivers and brooks with their bed and water level. As lists: great stones, trees, each with a number of its own. What is smaller than a sample stays a function of the place, as in `land.cjs`.

## 2. What must change in the valley's maker
It makes one valley at one go. A piece may read only its FIELD parents (through `whoAt`), the rivers' lines and the place itself.
- **The river isn't let wander any more** (460 rounds over the whole valley, 9 s). Its line comes from the ladder. What wandering leaves follows from the line's bend: deep and undercut outside, a bank of gravel inside, sand behind it, older beds as hollows farther in. Not yet bent in the ladder? Go on with the line as it is and say so.
- **Floors** of 6 m and more are there: lay none again. The bench's maker did, and moved its land by 21 m at one place in twenty.
- **Held to the parent:** four by four of your samples mean what FIELD says, but for the river's bed and banks. A face may stand steeper, not elsewhere.
- **What rolls or slides comes from the parent's land:** a stone belongs to the place it broke from, and is rolled on FIELD's heights, at most 200 m; so every piece it can reach knows it alike. Scree slides no farther than the margin.
- **Samples lie askew on the ball,** down to half as wide in a cube's corner: distances always in true metres, or stones turn to eggs there.
- Rock's beds go through the whole world at one height and tilt, not a piece's.

## 3. Order, a push after each
1. `METRE.md`. 2. One piece out of the ladder's real FIELD piece; then nine, side by side. **By the evening of the first day `stills/bank.png`:** from standing height by the river and from 160 m over it, drawn by the valley's own `draw.cjs`. 3. The joints. 4. Brooks, scree, stones, soil, trees. 5. Speed, in a helper thread. 6. The other kinds of world by `worlds.cjs`, those that are ready there; a kind that isn't ready gets its bare FIELD land.

## 4. The first proof (`check-metre.cjs`)
| Claim | Planted fault that must turn it red |
|---|---|
| The same piece in two threads, asked for in another order: equal to the last bit | a neighbour read |
| Over 100 joints on five worlds: river, bed, each stone and each tree the same from both sides; the ground within 0.1 m before blending | stones rolled on a piece's own samples |
| Means within 0.25 m of FIELD at 99 places of 100, beds and banks apart | the holding left out |
| The river's middle stays within one FIELD sample of its line, its water only falls | the old wandering put back |
| No earth is lost (the valley's own law) | scree that vanishes at the margin |
| In a corner of the cube a stone is as round as in a face's middle | the askew sample taken for a square |

**Speed:** 100 ms a piece in one thread, and a command that says it on a laptop in three minutes. Fourteen are in view when one stands.

**Nothing switched on:** nothing on the site reads the folder. `REPORT.md` begins with what isn't right. Push early and often, read `FEEDBACK.md` here whenever you push, add files under Temp by their own names. The repository is public: no names, no private paths, no quotes. No drawn artwork. Last commit: `METRE READY`.
