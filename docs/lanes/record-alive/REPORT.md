# The record, alive: report
On `claude/record-alive`, over `claude/the-line-waiting` (the keeper had joined record, map and meadow there already, so nothing was joined a second way) and `main`.

## What isn't right
1. **A world without a file tells its ball too roughly: 6.5 in 100 of the land lie otherwise than the sum would have them, where 3 was the goal** (4.4 to 8.2 by world; worlds its table never saw: 6.6). So the sum can't go for good yet: the bench keeps it, the page does without. **Where:** dry land. There wood and grass stand only low by a stream, and those streams are 6 km ones the coarse land doesn't know. It isn't one missing table: with the true heights over water put in, one world fell from 5.6 to 3.1. It is where, not how much: no kind is off by over half a part in 100. All of it: `Temp/record-alive/ABOVE.md`.
2. **Such a ball doesn't stand within 2 seconds.** With the two helpers, in Node, all 102 squares stand 5 s after the coarse land on a sea world, 8 on a green one, 15 on a desert. Half goes into REGION's land, which it has to read: from the coarse land alone it was off nearly twice as far. Until then the page draws today's ball.
3. **Land comes slower than one falls.** A view's 224 squares (levels 4 to 7) take the two helpers some 41 to 47 s, half of them about 25. Growing the land is the greater part (some 80 ms a piece), a square itself 90 to 180 ms warm. The fall must wait for its land, as `fly-the-land` lets it. Level 2 is the slowest: its coasts ask the level below, some seconds a square.
4. **No real card and no weak machine has run it.** All browser pictures come from a processor imitating a card, which takes the cores the helpers want: there the first other ball took 50 s.
5. **It isn't switched on in the page.** The lines that do so are `fly-the-land`'s. They are written and tried: `for-fly-the-land.patch` (fits their dd490386d), with a note in `docs/lanes/fly-the-land/FROM-RECORD-ALIVE.md`.
6. From space 48, from 700 km 135 of 193,800 cells differ from the bench's: rivers' places are rounded in the file.
7. A step can last 35 ms, and telling a face of a new ball half a second or more. Only the helper waits, never the page.
8. **Memory, reckoned and not measured:** some 60 MB of land in each helper, 15 of METRE's pieces, 15 of shares and heights; while a new ball is told 50 more; 60 on the page.
9. The first level's law stands twice, in the bench's `record.cjs` and in `record-above.ts`. Change both, then `node Temp/record-alive/fit-above.cjs --write`.
10. The door for events (dug, felled) isn't carried over: the bench has it, the helper not.
11. `Temp/check-land-record.cjs` shows two reds here that its lane didn't have: SUMS 1 parent of 370,951, GREEN 68 in 100 straw on cool dry land where 70 is asked. Neither its law nor its sums has changed on this branch; it reads whatever squares lie on the machine, and here lie others. EVENTS, ORDER and ROCK of it were not run.

## Kept
Heights, inks, looks and every law. The bench's squares to the byte. Without the key: no file, no thread, nothing held.

## Better
- **The map and the country are no longer pictures.** On the page's own thread, in a browser, the land from level 2 down came from the helpers alone (`stills/real-page.png`: 8,900, 400 and 40 km up), and a world nobody prepared has its map and rivers (`stills/another-world.png`).
- **Two files, 1.01 MB,** for the prepared world: `paper.bin` (inks and great rivers, 443 KB, for the page) and `shares.bin` (564 KB, for the helpers).
- **Level 8 too,** by the record, with METRE's layers. With the patch, `fly-the-land`'s own growers go (they knew no record), so there are no more threads than before, and 22 MB of packed land could go if one accepts the wait.

## Proved: `node Temp/check-record-alive.cjs` (five minutes; `--plants` for the faults, each seen red)
| Claim | Found |
|---|---|
| SAME | 60 squares of three worlds, levels 2 to 7, and 8 of level 8: byte for byte. Every parent on dry land is the sum of its sixteen, but for walls |
| ORDER | two real threads, the list turned round: the same, none twice; as much land grown as by one alone |
| DIES, LOST | one helper dead half way: the other brings all. Both dead: what was there stays, the rest is the parent |
| DEAD | with nothing finer ever coming, from 5 km: the parents' picture but for 213 of 193,800 cells along edges; no hole |
| FILE | every ink and share read back exactly |
| PAGE | 0.03 ms a picture in the middle, 0.7 one in a thousand |
| OFF | 429 files reached without the key, none of these |
| WASTE | 552 pieces grown for a view; in the order they were asked for it was 927 to 1,057 |
| NEW | a new ball by two helpers is one helper's, to the byte |

What is seen: `node Temp/record-alive/picture.cjs`: 0 cells other than the bench's at 5 km and at the landing. The ball from above: `node Temp/check-record-above.cjs`, seven faults seen red. `npm run verify` passes (after `npx next typegen` in a clean copy).

## Lines touched in shared files
- `grown/helper.ts`: a type import, the message type, `toRecord` (it fetches the record's file with the first word said to it), and one branch at the head of the handler.
- `grown/rough.ts`: `hillsAt` is exported.
- `Temp/round-ground/world.cjs`: `lib` is exported. `pieces.ts`, `squares.ts` and `shares.ts` are as they were.

New: `grown/record-made.ts` (the sums), `record-helper.ts` (the job), `record-live.ts` (the page's side), `record-file.ts`, `record-boot.ts`, `record-above.ts`, `above-table.ts`.

## Decided, and why
- The helper makes the prepared world itself from its ingredients: its fallen seas are a switch that is off on the page and must stay so.
- One world keeps one way for good, file or from above: the two aren't the same land.
- A level comes in whole, as `fly-the-land` found; so its squares may be made neighbour by neighbour.
