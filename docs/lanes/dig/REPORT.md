# THE DIG: report

**Kept:** where nobody digs the land is the ground lane's own, to the cell: six of seven heights from 4 km to the river show no difference, at the bank one cell of 160,486 is another's (`Temp/dig/kept.cjs`). Ball, map, coast and country from 15 km weren't compared: the bench has no land for them.
**Better:** who digs, heaps or undermines a tree sees it in the very next picture, its shadow too, and the river runs in where there is a way.

## What isn't right
1. **Not timed on a real card.** By software a picture with twenty strokes a second takes some 40 in 100 longer than one without. Most of that I put down to the shadows: every stroke has the finest net of the far reach told anew (17 passes), and a piece of the near and the middle square. **`Temp/dig/measure.html` is there to be run:** a double click, a minute and a half. If digging is too dear, begin with that net.
2. **A falling tree is dear:** 319,000 faces of shadow in a picture, over the shadow lane's 120,000, in most pictures of its four seconds. It isn't on the measuring page.
3. **Looking straight down at five fresh strokes at once, 90 in 100 cells are right in the first picture, not 95;** some 96 by the third or fourth, 99 by the seventh. What is wrong is where turf turns to bare soil on a steep wall: the card knows how steep it is, but only roughly where the edge runs. From where one stands all scenes pass the bar.
4. **Turf goes down with the ground,** as in the brief: a pit has grass on its floor, and only its steep walls are soil. I find a wide pit looks odd so. The ground's own sums know how to show what lies under the turf (`cut`, `loose` in `skinOf`), and tufts dug deeper than a hand could go. That changes what the proof is held against, so **it is your choice.**
5. **Two skins a picture are always made,** even past the 2 ms, for they are what one sees. With the helper that costs the page 0.4 ms, without it about 1.6.
6. **Nothing on the site uses it yet.** No page calls `hand.dig`; there is no helper thread for squares in the site, only the function for it (`helperOf`), proved in a thread of the bench's own; and nobody says yet which wood is of which tree. I read that out of the finished lists (`Temp/dig/trees.cjs`); whoever grows the trees should hand it on. One piece in six belongs to no tree there, nearly all of them leaves of far bushes: those stay standing.
7. **How full a pit is when its way is shut hangs on when it was shut.** So a stroke must carry its time if everybody is to have the same half-full pit. A pit that has filled is the same for all.
8. **Water's cells are 25 cm:** a bank thinner than that may be missed. Stones that go under don't turn dark. The river's bed itself can be dug, but the river's level never changes for it.
9. **A hollow beside the river that nobody dug stays dry,** even if it lies lower, as it always did. A trench that ends in it fills it.
10. Heaps lift stones and grass with them; nothing is buried. A tree with earth heaped on its roots stands as before.
11. Tried on one world and one landing.

## What was proved: `node Temp/check-dig.cjs`, `--plants`
Each picture is held against the same land made from nothing with everything dug, by a drawer without a hand and by sums of the check's own. By software, without a card. All hold (eight minutes, three side by side); every planted fault was seen.

| Scene | cells that change | right in the 1st picture | the 6th | all kept: wrong |
|---|---|---|---|---|
| one pit, 3 m off | 2,609 | 100.0 | 100.0 | 0 |
| five hands at once | 11,683 | 96.5 | 99.3 | 3 |
| a collapse, 14 strokes | 12,098 | 98.9 | 99.1 | 14 |
| a heap | 8,990 | 96.6 | 100.0 | 0 |
| that heap taken away | 8,978 | 99.3 | 100.0 | 0 |
| a heap, sun at 12 degrees (the bank in the hill's shade) | 6,858 | 100.0 | 100.0 | 0 |
| a heap and a pit in the sun, the shadow over the river | 16,689 | 97.9 | 99.7 | 6 |
| both undone | 16,602 | 99.2 | 99.8 | 10 |
| a stroke in each of 20 pictures | 4,920 | 99.8 at the last | 99.8 | 3 |
| five hands, by the helper | 11,683 | 96.5 | 99.2 | 3 |

A skin counts for 0.8 ms in this, as measured on the small chip: here the thread is the card too. The drawer's budget of faces is taken off for both sides, for it swings by itself.

| Claim | Found | Its fault, planted |
|---|---|---|
| What lies there | 0.17 mm off at the most, every stroke once | a stroke taken twice: 1.2 m |
| The same land for everybody | 150 strokes taken in one by one or all at once: no number differs; 0.24 mm from plain sums | a stroke looked up only where it begins: 129,355 numbers |
| The shadow goes in the same picture | in the scenes above | the shadows of the picture before: 68 in 100; the far reach on the old land; the hill's shade not walked: 89 |
| Card lost in the midst of it | 1 cell of 11,683 | the strokes forgotten: 9,292 |
| **Trees,** 17 and 9.5 m high | stood with 38 in 100 of the root's ground gone, fell with 40, toward that side; in mid fall 3 and 12 cells wrong of 11,630 and 13,486, lying none; foot on the ground, trunk 2 and 3 cm over its highest place; the same by another's clock | leaves that stay in the air; a tree that lies as on level ground: 31 cm in the earth; a shadow that lags: 4,350 cells |
| **A pit without a way** | 50 cm under the river, behind a bank dug down to 6 cm over it: not a drop, and none in the picture | the river's flat face drawn there: 946 of 1,225 places; a bank reckoned too low |
| **A pit with a way** | nine tenths full after 14 s by a narrow way, 9 by a wide one; within 0.4 mm of the river; wet where a plain flood over the dug land says, but for one cell; what is in it is what ran in; shut again, no more comes | a pit full at once |

Trees and water were held against: a tree's rows turned by a plain matrix, and the land's heights read again; a plain flood from the river's cells over the dug heights, and what ran out of the river.

**The neighbours' checks over the joined code:** the ground's DOOR, LOST, STILL, BUDGET; the call-up's TILES, HOLDS, LOW, DRAWN, ARRIVE; the shadows' SEAM and FELLED: all hold. Their other claims I didn't run. `npm run verify` passes.

**The page's thread here, a stroke every third picture:** a skin 0.6 ms by itself, 0.2 by the helper; a node's corners 0.2 and next to nothing; looking up what a stroke touches 0.2.

## How it is made
- `round/hand.ts`: strokes, the queue, the keeping, the helper's function, and what the card is told. How many strokes a piece has rides in the spare room of numbers it was given already.
- What the bench hadn't, and what made the difference: **the skins in the picture go first,** the one by which most of it is wrong before all; the card walks the way to the sun with and without the fresh strokes, so the shade in a skin goes with the heap that threw it (without that 1,833 cells stay wrong, with it 140); a skin is told the fresh strokes too while it is made, so skins may be made in any order.
- `round/fell.ts`: a root's circle asked at 61 places; a fall is a foot, a way, an angle and how far the foot sinks. A tree that lies moves on when the ground under it goes.
- `round/pool.ts`: running water over cells of 25 cm, in tiles made only where water comes. No rule says "fill": it runs.

## Lines in others' files, so you know
- **Ground:** `round.ts` (`squareOf`, `drawer`, `dugLand`; ages in `land`), `words.ts` (`dugAt`, `dugTell`, `dugLook`, and `dugOver`, `dugLean` in the skins), `squares.ts` (`ready`).
- **Call-up:** `call-up.ts` (`ages`, `loosen`, `touched`, `anew`, `fell`, `lay`, `tagOf`), `near.ts`, `near-words.ts` (`sunk`, `felled`, the pool's face).
- **Shadows:** `shade.ts`: `change` is told what changed (dug, falls, lies), and the middle square's list carries the upper eight bits.
- `Temp/call-up/stage.cjs` takes a script more; `Temp/swift-ground/down-land.cjs` came along, for that stage needs it.

## Stills
`1-the-next-picture.png`: four pits and a heap, before and the next picture. `2-the-shadow-in-the-same-picture.png`: before, the next picture, the truth. `4-a-tree-undermined.png`. `5-water-into-a-pit.png`: dry, then 2, 8 and 40 seconds after the bank was cut.
