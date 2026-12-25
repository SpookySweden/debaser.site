# A WORLD FROM AFAR: report

**Kept:** every ink, light, sea and rim (read out of `paper.ts`, none told anew); the card's ball at every height it is drawn at today, but for its outermost cells (below, no. 2). **Better:** the prepared world has a small ball of its own: from 40 cells of radius to 2.5 it is the same world as the card's, only in fewer pieces.

`stills/1-small.png`: four sides of the prepared world, at 40, 20, 14, 10, 5 and 2.5 cells. For each size left the card's own ball drawn large and made small by plain counting, right the small ball; at 40 cells the card itself stands between them.

## What isn't right
1. **"At most 6 cells of 100 unlike, none by a family" isn't reached, cell for cell.** At 40 cells the small ball and the card differ in 5 to 14 of 100 (the more coast in sight, the more), 3 to 10 of them by a family. Nearly all of it is an edge that lies one cell aside: not counting those, 1.3 to 3.8 of 100, and 0.6 to 2.0 by a family. The card is no nearer to itself: against its own large ball counted small it differs in 6 to 15 of 100. It asks one place in a cell and tears its edges; the small ball counts what lies in the cell.
2. **The card could not draw a ball this small, and two lines outside this lane had to be mended.** Both were seen in the first picture at 40 cells (three quarters of it was another land, with rays standing out of the ball):
   - `round/paper.ts`, one line (`own_ *= ...`): where a cell covers more than a sample the look asks the parent. Level 0 has none, and read a corner of its own sheet, four times too large. Now level 0 asks only itself. **This was in today's picture too**, in the outermost cells of the ball seen from 2.4 radii.
   - `round/words.ts`, one line (the skirt): a whole face's skirt hung down by a hundredth of an endless distance. It is bounded now. Only whole faces are touched, which nobody saw before.
   For the keepers of those files to look at.
3. It takes 0.72 ms at 40 cells on this rented machine, where 0.6 is allowed; 0.17 at 20, 0.04 at 10.
4. At 2.5 cells a ball is a dozen cells, and one of them more or less is a quarter of it: the counts there say little.
5. Nothing of it is on the page yet: steps 2 to 6.

## What there is
- `terrain/round/afar.ts`: `smallSheet` (level 0 to 64, 32, 16, 8 samples a face, two bytes each: 32,640 samples, 64 KB, 19 KB packed) and `drawAfar`.
- Halved by the shares: land or sea by which has more, then the family, then the kind. An island or a lake that would vanish stays one size more.
- Land carries how it leans in its spare bits, sea how far the coast is: so the pale rim needs no search. It is as wide on the ground at every size and goes between 20 and 10 cells with the finer sheet, a patch at a time.
- `Temp/world-afar/`: `beside.cjs` (the still and the counts), `time.cjs`, `lib.cjs`.

**Decided here:** a cell takes the ink most of its four quarters have; the line of air on the rim is thinner than a cell, so a cell takes of it only its share (whole cells of it stood round the ball like a pale ring at 5 cells).
