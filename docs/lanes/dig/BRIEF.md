# Lane brief: THE DIG (a hole is there in the very next picture)
**Branch:** a new one off `claude/call-up` once that lane says ready, for it hangs on its list and its tiles. **Yours:** a new `hand.ts` beside `round/near.ts`, `Temp/check-dig.cjs`; in `words.ts`, `near-words.ts`, `round.ts` only the few lines named below, told to the two lanes that own them. Never `main`.
**The bench it comes from:** `Temp/swift-ground/hand.js` on `claude/think-swift-ground`; its test `dig2.js`; pictures by `pit.js`.

## The idea
A fresh stroke is FOUR NUMBERS: where (two), how wide, how deep (under nought: a heap). They go to the card at once, and the card itself lowers by them the ground's corners, its slopes and all that lies there. So the hole is whole in the first picture, and no stone or blade hangs in the air. After that, in a queue, the strokes are taken into the numbers that are KEPT: heights, skins, things. Each kept piece remembers how many strokes it has taken, and the card adds only those it lacks: none missing, none twice.

## What the bench shows
Software drawing, each picture held against the same land made from nothing with everything dug:
| | cells that change | right in the FIRST picture | after 6 pictures |
|---|---|---|---|
| one pit, 3 m off | 2,435 | 98 in 100 | all but 2 cells |
| five hands at once | 11,715 | 88 | 90 |
| a collapse, 14 strokes | 14,293 | 91 | 97 |
| a heap | 7,967 | 74 | 77 |
| that heap taken away | 7,967 | 88 | 99 |

- With the card not told, every one of those cells is wrong in the first picture. That is the fault to plant.
- All kept, what lies there is 0.2 mm off at the most: rounding.
- What stays wrong longest are the SKINS: colour and hills' shadow. **Better this first:** skins of pieces in sight, nearest the hand, before all others.
- On the small chip, twenty strokes a second, walking, the sun running: 14.8 ms a picture (standing still without digging 10.9 to 12.2); 2.4 ms of the page's thread, 3.4 one time in twenty; 17 strokes on the card at the most.

## To build, a push each
1. **The numbers to the card:** 32 strokes at the most; the land's corners and slopes, stones, pebbles, tufts, and the same in the sun's square. How many strokes a piece has taken rides along with its face (land) and in the upper eight bits of a thing's number.
2. **The queue, ONE limit a picture for all hands together** (2 ms of the thread, 2 skins, one piece at least). What waits longest goes first, coarse before fine. When the card's room runs short, whatever holds the oldest stroke is kept at any cost.
3. **The keeping in the helper** that makes the squares: with its numbers ready a skin costs the page 0.2 ms, not 0.8 (1.0 ms of the card either way).
4. **Trees over a pit.** Not on the bench. A tree stands on its roots: count how much of the ground in its root's circle is gone, to its root's depth; past a share of it (begin at four tenths) it falls, toward the side that is gone. Its fall is four numbers too (foot, way, angle), told to the card, and kept when it lies. What it lands on is dug as little as you like, but it must not float.
5. **Water into a pit beside the river.** Not on the bench. A pit is wet where its ground lies under the river's level AND a way under that level leads to the river. It fills by what can run through the narrowest place on that way, so one sees it rise; it never fills through a bank that stands. A pit without a way stays dry (or gets the ground's own water, later).

## Traps the bench fell into
- **A stroke taken twice.** What isn't waiting in the queue may already have taken a NEWER stroke: when the older one's turn comes, leave it alone. Stones lay 74 cm too low.
- **A piece never dug before lacks only the strokes that touch it,** not all there ever were; else the card runs out of room for strokes that concern nobody.
- **Hold the picture against land made from nothing, and against the drawer without your program.** Two of your own pictures can agree and both be wrong.
- Finding what a stroke touches costs more than the stroke: do it inside the limit, one stroke at a time.

## Proof
`dig2.js` as a check, with one pit, five at once, a collapse, a heap and its taking away, a stroke in every picture; the first picture and the sixth. The bar: 95 in 100 right in the first picture, 99 in the sixth, for pits and heaps alike. Bodies: the numbers of what lies there, reckoned from the first rows with every stroke once, within a millimetre. Trees and water: tell in your report what you held them against.
**The same land for everybody:** what is KEPT comes from the strokes in their order, by the processor's sums. The card's own lowering is only for the eye and never read back.
Report what isn't right first.
