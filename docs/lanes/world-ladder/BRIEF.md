# WORLD LADDER: the land of a world down to a sample of 6 m
**What one will see:** the river found from 400 km up is the same river at 40 km, at 4 km and from its bank, on every world that has grown land. Today the grown land ends at 6.2 km a sample; under that lies noise.

**Start** from `origin/claude/lands-together-2` (4fb5ddc4f), merge the newest main; branch `claude/world-ladder`. **Yours:** `app/lib/backdrops/starfieldplus/terrain/grown/`, `Temp/world-ladder/`, `Temp/check-world-ladder.cjs`, `docs/lanes/world-ladder/`. Nothing else. **Read first:** `grown/ball.ts`, `pieces.ts`, `beds.ts`, `ask.ts`, `live.ts`; `docs/lanes/lands-together-2/REPORT.md` and `CAUSES.md`. Then the bench: `git fetch origin claude/think-paper-fits-48e9d8 && git worktree add ../bench db200dbb8`, there `Temp/whole-world/ladder.cjs` (one step finer; `fit` measures it) and `pieces.cjs` (joints). It is there to be read and run; it doesn't ship.

## 1. In your first half hour: PIECE.md, pushed at once
Two other lanes wait for it. What a piece is, exactly: its name; samples a side, margin, what is kept; how a place on the ball becomes a place in it, and back; heights in METRES over the sea (the bench takes 6,100 m for one height; one named number); water, way down, rivers as lines with their water and floor; kind of ground; what a neighbour and a child read of it; its bytes. Within three hours, beside it: three real pieces as files (1.5 km, 97 m, 6 m a sample, one inside the other), rough ones will do.
Two traps: names must hold 65,536 pieces along a side (today's hold 64, and `WHO.name` is an Int32Array); and `FINEST` means COUNTRY in the deltas, the beds and the fire: leave it so and give the deepest level a name of its own.

## 2. The law of fit
**The finer may add, never overturn.**
- Its heights MEAN what the coarser says. What the rain takes is given back, broadly.
- A river handed down keeps its way and its water, and only falls. From four of the parent's samples of land on it is handed down.
- It adds only what is narrower than two of the parent's samples.
- **A thing is decided at the level where it is one sample wide.** So a valley's floor (half its width: 0.0165 times the root of its land in square metres) is laid by one level and only taken over by the finer. Two floors join only where their rivers do: on the bench a side river of 100 square km went over to its neighbour that way.

**Steps of four:** 1.5 km, 390 m, 97 m, 24 m, 6 m (set by the ball's angles; a small world needs fewer). Steps of eight lost 9 of 51 great rivers at the joints, steps of four 1 of 61.

## 3. Order, a push after each
1. `PIECE.md`, the three pieces. 2. One green world, one river: five stills from above, 400 km to 1 km, one below the other (`stills/one-river.png`), by the evening of the first day; shaded relief and river lines are enough. 3. The joints, the floors. 4. A sand world, an ocean world, then the rest that `GROWN` has; a kind that isn't ready keeps today's ground and is named. 5. Speed; the helpers ask for the new pieces as one comes down, coarse first, nearest first. 6. A film of 20 seconds down to 1 km: nothing jumps, what is new grows out of what was there.

## 4. The first proof (`check-world-ladder.cjs`)
| Claim | Planted fault that must turn it red |
|---|---|
| Ten worlds, 100 joints each: every great river (1,500 samples of land) goes on beyond the joint | rivers handed down only from 400 samples |
| Means within 0.5 % of the land's own spread, at every level, but for floors that very level lays (the bench: 0.3 to 1.2 % with them); those counted by themselves | a floor widened again by the finer level |
| No river runs uphill, none lost from one level to the next | one bed raised by a metre |
| The same piece whoever asks, in whatever order, to the last bit | a neighbour read that may not be there |
| Off: the branch you began from, cell for cell | |

**Speed:** no dearer than a COUNTRY piece in the same run (145 ms there), aim 100. Give one command that says it on a laptop in three minutes.

**Nothing switched on:** a switch of its own, `GROWN.deep`, off; without it nothing more is loaded. `REPORT.md` begins with what isn't right. Push early and often, read `FEEDBACK.md` here whenever you push, add files under Temp by their own names. The repository is public: no names, no private paths, no quotes. No drawn artwork. Last commit: `WORLD LADDER READY`.
