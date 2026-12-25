# THE CALL-UP: report

What will be seen of stones, grass and trees is now chosen before it is drawn. Standing on the bank the card is given 0.32 million faces instead of 1.24 million, in 31 calls instead of 328 (shadows and water among them), and shows the same picture.

## What isn't right
1. **Not timed on a real card.** Everything here was drawn by a processor imitating one. The gain in milliseconds (26.0 to 11.7) is the bench's, of the same design; what is built here is proved right, not proved fast. **`Temp/call-up/measure.html` is there to be run:** a double click, about a minute and a half; it times the old and the new in turns, with the ruler beside them.
2. **Pebbles told from twice the size on do change the picture,** and more than you found: 3,327 cells of 193,800 clearly from where one stands, 4,856 looking 25 degrees to the side, 4,040 from 5 m, 1,073 looking the other way, 836 from 30 m (you had 1,400 to 1,500). I look at the whole lists, the bench's were cut short; that may be why. By eye the river's bed under water is a little smoother, the rest I can't tell apart: `stills/pebbles.png`, above all of them, below from twice. It is on, as you asked. One number puts it back: `near.pebbles = 1`.
   Halving `uTell` alone made it worse (5,053 cells), for it also shrank every pebble up to some three cells wide. They now come in over the same half a cell of their size as before.
3. **What is left out is still reckoned as before.** `fine` (how much is told at all) gives way when 1.6 million faces are passed, counted the old way, before the list. So it gives way too early now. I left it, for the picture was to stay the same; it could be counted from the list and more grass told for the same time. That is a choice for you.
4. **Nobody hands over things a square at a time yet.** `Near` still gets all of a place at once. The cutting is ready for a helper (`cutTiles` reads things only, and what it gives can be handed over whole, `Things.cut`), but the helper isn't there. On this machine it takes 0.3 to 0.7 microseconds a thing (1.64 million in 0.4 to 1.1 s; 1.2 with other work beside it).
5. **One dear picture while one is still high up:** when all is handed to the card, 108 to 290 ms of the thread here, by software, for 52 MB of rows. It could be handed over in slices.
6. **Shadows still aren't the whole truth:** the smallest stones throw none (as you settled), 5 to 326 cells of 193,800 wrong, by the sun. The sun's list has grown with the rule: 96,000 to 124,000 things of the whole lists.
7. The dig by four numbers isn't built. The upper eight bits of a thing's number are free for it: the shaders look at the lower 24 only.
8. Tried on one world and one landing, as all of the ground is.

## What was proved: `node Temp/check-call-up.cjs`, `--plants`
Over the whole lists, 1.64 million things, beside `near.ts` as it was (kept word for word in `Temp/call-up/old/`), its squares not joined into one call. All of it five and a half minutes on four busy cores; in parts of about a minute with `--only`.

| Claim | Found | Its fault, planted |
|---|---|---|
| TILES: every thing in one tile, as it came | 38,645 tiles, 64 at the most, to the last bit | a row put in twice: seen |
| HOLDS: every corner, as the card works it out, lies in its tile's box | none outside, the nearest 0.4 cm within | the plants' old lean: 0.45 m outside |
| TURN: 41 pictures, 3 degrees each, by name | none missing, in the picture and in the sun's square | tufts left out; one thing in 500; the list of the picture before: each seen |
| FALL: 61 pictures from 4 km | none missing | |
| LOW: a sun 6 degrees high from four sides | none missing | the sun's list chosen by the picture: 28,025 stones missing in half of the pictures |
| DRAWN: which thing covers which cell | one cell of 137,104 another's, a toss-up between two in one place | a stone in another ball's shape: seen |
| BESIDE: whole pictures, eleven eyes, land, water, shadows | none of 193,800 cells clearly different, at the most 36 by some steps | fewer blades; a leaf asking the wrong row; no air: each seen |
| SHADOWS beside the truth, six suns | see below | the circle put back: 17,261 cells |
| PEBBLES: what the list leaves out for it the card would fold away | no cell wrong | asked with less than the card: 2,074 cells |
| ARRIVE: all made ready from 12 km | the first picture at the bank 6 to 25 ms of the thread, unready 204 to 660 (by software) | nothing asked for ahead: seen |
| DIG: dug, heaped, felled, the very next picture | no cell clearly different; 1,160 to 5,862 texels sent, of 3.3 million; 1 to 5 ms | rows never sent: seen |
| ...and the card lost and given back | the same, what was felled still felled | it stands again: seen |

BESIDE, TURN, FALL and LOW are held against the old way with all its leaves given it: it reckoned them as a share of a square's.

| Sun | cells wrong before the call-up | now |
|---|---|---|
| 60 degrees | 311 | 5 |
| 32 | 1,123 | 326 |
| 6, from the right | 5,721 | 313 |
| 6, from the left | 377 | 174 |
| 6, from behind | 902 | 245 |
| 6, before one | 2,626 | 47 |

(If you run it, two of the numbers "before" come out a little higher, for the kept old way now takes each piece of a tree out of one list in the sun's square too.)

**The list on the page's thread:** 0.9 ms in the middle, one in twenty over 1.3 (61,000 things kept, of 1.64 million); the sun's 1.1 and 1.8; which squares are in sight 0.3. Sending it is not in this. Nothing is made for it: 23 bytes a list over 500 lists.

**The ground's own proof** (`check-round-ground.cjs`: DOOR, LOST, BUDGET, STILL) holds with it. I didn't run its other claims: they don't draw near things.

`npm run verify` passes (a fresh clone first wants `npx next typegen`). After it the newest `round-ground` (fb2826c4a) and `main` were merged in: types, lint, BESIDE, PEBBLES, ARRIVE and DIG were run again over that, the build and the other claims not.

## How it is made
- `call-up.ts`: tiles, reaches, boxes, the list, the change. How far plants lean stands there once, and the shaders draw by the same numbers.
- `near.ts`: which squares, the calls, the sun's square. What throws a shadow is one function, `throwers`.
- `near-words.ts`: a small mesh gets one number and reads its row from a texture. Air is worked out at the cell. A leaf has four corners, and its cell asks the row what leaf it is.
- `near.change(x, y, r, f)`: who digs, heaps or fells calls this. The next picture is right, its shadow too.
- While one is over 9 km up, a program is asked for each picture, then the rows are handed over, and the list is run 80 times over a few squares, so that the browser has made fast code of it.

**Found on the way:** in the sun's square trees were drawn out of both of their lists, near and far. Now out of one: some five in a hundred fewer things, the same shadows.

## For the ground lane
`round/near.ts` and `near-words.ts` changed throughout; nothing else in `round/` did. `new Near(things)`, `prepare`, `draw`, `water`, `face`, `forLand`, `told` are called as before. `near.lots` is no plain list any more.
