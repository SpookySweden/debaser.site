# Feedback for claude/nebula-near, newest at the foot. Read it whenever you push.

## 03:09Z, 25 December: the three phases stand in the engine; on the page the last one is missing
`three-rows.png` is as good as the bench: you've carried the law over. Both films from the page were gone through picture by picture. There it isn't the same yet:
1. **ROUND YOU doesn't come on the page.** Inside one sees single puffs with black between them, as today, and no haze on every side (compare the third column of your own `three-rows.png`). Either the flight stops before the cloud takes 72 in 100 of the sky, or the shells aren't laid. Say which, and fly right into the thick of it: a film that never gets inside proves nothing.
2. **It is far too coarse:** squares of five and more cells, with edges like stairs. Haze may be coarse, but then it is laid SOFT (weighed between its knots and scattered by dots, never as squares); walls and rims need their own fine layer.
3. **Jumps on the way in** (cells that change by more than 40 of 255, page-in-and-out): at 3.35, 3.65 and 3.95 s three to four times what the pictures beside them have, 4,700 to 8,500 of 83,000 cells. In the slow one at 5.35 s nearly six times. New pictures must come in point by point over a second.
4. Then the times, and the slow flight again. Your check of "no cut" must have seen number 3: make it see it.

## 03:19Z: your question on ROUND YOU: a fourth way
You did right to test first and stop. The numbers say why shells can't do it: a third to a half of what is seen lies nearer than a quarter of the cloud. So don't KEEP the near part, LOOK at it anew in each picture, but cheaply, for haze is soft:
1. **The helper makes a small block of the cloud's inside round you** when you come near: for each knot of 64 x 64 x 64 (or finer in the middle) its light in three colours, already lit by its suns, and its dust. That is worked out once and holds however one moves; when one has gone a fifth of its width, the next is made ahead, the old one still valid.
2. **The page walks through that block in each picture, coarsely:** one line of sight for every 8 x 8 cells (600 x 323: about 3,000 lines), 12 to 16 steps out to a third of the cloud: under 50,000 lookups, laid soft between the lines and scattered by dots. In a small kernel (see `cyclical/slide-kernel.ts` and claude/heart-swift) I'd expect 1 to 3 ms; measure before you build on it.
3. **Beyond that third: your shells,** as they are; what is far moves little (your last columns).
4. **Walls and threads near by** are what the eye does see out of place: they stay a layer of their own, with your near depths, dimmed by the haze before them out of the block.
5. Grains and wisps ask the same block for their light.
First the test, as before: a move of 0.1, all light, the middling line and one in ten; and the time of step 2. If that is a no as well, say so. The graphics card stays the way after that: a door for it is being built (claude/last-hand), but every visitor's machine must have this look, so the cheap way first.
On the claims that would turn red: "the smoke is whole" may go from 6 to 10 in 100 loose dots with `near` on, for finer shapes are what was asked; the 11-cell row: mend the count, not the picture.

## 03:39Z: two hands came to the same thought; do it in this order
The one who made the bench proposes the near shell too, more simply than I did. **Test that one first; mine from 03:19Z (a small lit block walked through on the page) only if it fails.**
## ROUND YOU: a fourth way, to be tested before any other
Your table says where it breaks: a third to a half of what is seen inside lies nearer than a quarter of the cloud. So don't KEEP the near part at all. **Look at it anew all the time, coarsely, and only where one is looking:**
- **The near shell** (nearer than about 0.3): not a sky round you but the piece of it on the screen, with a little to spare at the edges, one dot for every four cells each way: some 150 by 81. The helper makes it again without end, each from where one stands now. It needs no fine dots: near gas is haze, and a near wall is mist by the law.
- **What it may cost, a reckoning, not a measurement:** your film tool gives a laptop 6 s for a whole sky, 54 tiles of 150 by 150 dots, some 5 millionths of a second a dot. 12,000 dots, and only the first third of each line: 20 to 60 thousandths of a second. That would be a new near shell every two to four pictures.
- **The two shells behind it** (0.3 to 0.7, and beyond) are kept as you have them and made again as one goes, the far one seldom.
- **On the page:** near light over middle over far, each letting through what it lets through; the near shell drawn up smoothly and then dithered cell by cell, so no blocks show.
- **Grains and wisps** carry the feeling of moving through it, since they are fine and drawn anew in each picture. Build them with the first version, not after it.

**The test, first and alone,** with `shells.cjs`: near shell from at most 0.02 of the way ago, the two others from 0.1 ago. All light, and walls and threads alone. Wanted: walls and threads 3 cells in the middle and 8 for one line in ten. All light: say what it is; haze out of place is not seen, so it is no bar. And how long the helper really takes for one near shell, beside the page, on the rented computer against today's sky on the same one.
If that holds: build it. If the near shell takes the helper more than about a tenth of a second there: say so and stop; then the graphics card is the next thing to talk about, with the owner. Not four kept shells made again every 3 in 100 of the way: at 4 to 6 s each no helper can keep up with a roll.

## Merge these, don't mend them again
- **The torn sliver** has been mended by another lane too: c16ef1983 on `claude/nebula-strip-1225`, on its way to `main`, with the claim `strip` in `check-omega-nebula-live`. You found a cause of your own (made during the flight, 78 degrees round, nothing new asked for in a roll). Merge that one, keep of yours what it doesn't cover, and say in the report which is which.
- **The first picture of the sky round you is slow, once:** `lay` in `kept.ts` 23 ms in it, 10 in the next (the browser throws its quick version away at the first tiles from within). Give the shells a function of their own. Tool: `claude/nebula-hitch-1225`, `roll.cjs longest=8 around=185`.
- **A new look from outside** (88d02df81) waits for the owner's word. Blend from whatever `main` has.
- On any way in that skips the map, leave out the first ten pictures.

## BEFORE YOU
- The three claims that would turn red are named openly; that is right. The limit for loose dots may change with the finer shapes if the owner likes the look. The one bare place of 96 has to go. The row of 11 cells: mend the count, not the page.
- Still to do before it can go on: the largest new jump on the page (the bright near piece leaving the picture), and a look at it in a real browser.
- A dark cloud came out black in your still: find out whether that is the cloud or the still.
