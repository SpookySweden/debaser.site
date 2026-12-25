# SWIFT: what will be seen is chosen before it is drawn (for claude/round-ground)
**Where:** your own `near.ts` and `near-words.ts`, a new `call-up.ts` beside them, and a check `Temp/check-call-up.cjs`. Begin now; what is still open stands at the foot.
**The bench it comes from:** `Temp/swift-ground/` on `claude/think-swift-ground`. Read `lean.js`, `tiles.js`, `callup.js`, `slim.js`, `ways.js`, in that order. They change the shaders' texts from outside; you write them in properly. `git fetch origin claude/think-swift-ground` and `git show origin/claude/think-swift-ground:Temp/swift-ground/lean.js`; no need to merge the bench.

## Why
Standing on the bank, nine tenths of a picture's time goes on working out the CORNERS of stones, grass and leaves, and some 87 in 100 of those faces are never seen. Overdraw, looks a cell and shadow readings together are worth 2.5 ms at the most: don't spend work there.

| Small chip (Intel UHD 630), 600 x 323, its own clock, in turns | ms | one in twenty |
|---|---|---|
| the bank as it is | 26.0 | 30.4 |
| with the list | 11.7 | 15.1 |
| and the air at the cell | 11.2 | 14.5 |
| and leaves by four corners (from another run, 11 heights) | 10.1 | 11.5 |
| the land alone | 4.3 | 7.3 |

From 4 km down to the bank, at eleven heights, none stands over 10.1 in the middle or 12.2 one time in twenty.

## What to build, a push each
1. **Tiles.** When a square's things arrive they are cut, by halves along the longer side, into tiles of 64 at the most. Every thing has ONE number, its REACH: from how far off it is told (`reachOf` in `tiles.js`; the shaders' own rules turned round). Each tile keeps its things sorted by it, the farthest told first, with its box. The box must hold ALL a thing can cover: one kind of plant lies down up to 5.5 times its height.
2. **The list.** For every picture, anew: the tiles in sight, and for each ONE lookup in its sorted reaches. It gives thing numbers, nearest tiles first by steps of nearness, not by a sort. **Nothing new is made in a picture** (no arrays, objects or closures): that took the dearest list from 3.2 to 1.0 ms.
3. **The drawing.** The rows lie in a texture; the one thing a small mesh is given is its number. One call for each kind and shape, 14 instead of 230.
4. **The sun's own list.** What throws a shadow is chosen by the sun's square, NEVER by the picture. Planted the other way, with a low sun behind one, some 30,000 cells go wrong.
5. **Air at the cell** (`airAtCell`), and **leaves by four corners** whose cell asks the row again (`slim.js`, `leaf`): the same picture, 2.7 to 1.8 ms.

**Tried, and not to be built:** pebbles by one face (no gain, another picture), tufts with their numbers packed (no gain), one long list of corners instead of small meshes (no gain on this chip), points (dearer).

## It must hold
- **Right in the very picture** in which somebody turns, digs or fells. No list from the picture before, no helper thread.
- A change to a thing sorts its own tile again and sends that tile's rows only.
- **The same land for everybody:** the list only chooses. It changes no thing.
- The card lost and given back: all of it is made again.
- Things arrive a square at a time while one falls: cutting tiles must fit in that, some 1.5 microseconds a thing in the bench (435,000 in 0.66 s). Better in the helper that makes the square.

## Proof
- `Temp/swift-ground/named.js` is the test to take over: each way writes a thing's own number into the cells it covers. A thing that covers a cell the old way and is not in the list is MISSING: none may be, in stones, tufts, wood, leaves, and in the sun's square, over a turn (3 degrees a picture), a fall from 4 km and a low sun from four sides.
- Hold it against the old way made whole. The old way joins squares up to 400 things apart into one call, and so draws stones into the sun's square that it did not choose; switch that off for the comparison (`near.gap = 0` in the bench).
- Plant: one kind left out; one thing in five hundred; the list of the picture before; the sun's list chosen by the picture. Each must be seen.
- The picture beside the old one: under 5 cells of 193,800 clearly different.
- A page that opens by a double click and takes the card's own clock, old and new IN TURNS, as `bank.js` does. A page's "small" run must draw everything, not the land alone.

## Order
1 and 2 with their proof first, then 3 (the gain is there from then on), then 4, then 5. Report what isn't right first.

## Still open, 25 December. Begin all the same; don't call it ready before these are settled
1. **One tuft of 117,000 was missing** in a turn (one cell, at 21 degrees), because its tile's box did not know how far the plant leans. The box knows it now (`roundOf` in `tiles.js`); the proof, old failing and new not, is running.
2. **Which stones the sun's list takes.** The old way's joined-in stones are left out so far. Whether they throw shadows one sees is being looked at. Write the choice as one function.
3. **Digging** by four numbers to the card: the card itself lowers the ground, its slope and what lies there, in the first picture, and the keeping follows under one limit a picture. On the bench (`hand.js`), not proved. Don't build it yet; leave room in a thing's number for a tile's age (the upper eight bits).
4. Timed on one small chip only, standing and turning the head. Walking, falling in motion and digging follow.
