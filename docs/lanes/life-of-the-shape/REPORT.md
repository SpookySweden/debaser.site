# THE LIFE OF THE SHAPE: report
Branch `claude/life-of-the-shape`, from `claude/the-web` (1af031153) with `main` and `claude/one-more-roll` (60cf1bbc4) joined in. Nothing on the page has changed yet: this is the bench. Look first: `film/hour.mp4` (41 s, film 2 whole), `stills/hour.png`.

## What isn't right
1. **At 46:30 the middle is crowded:** by then all of the far side is seen and the dark has not yet emptied the near.
2. **From within, threads near the eye are loose points:** that is where the woven cloth belongs.
3. **Two knots nearly alike:** in one cycle of six (490) the heaviest knot is another one on charts twice as fine. The choice is made once, always in the same way, so everybody has the same centre; but the next heaviest is all but as heavy there.
4. **In film 2 the hot hours are the map's own picture laid round the ball,** twice round and not five times as at true width: at five one sees specks. Near the ball's head and foot its rings are drawn wide.

## What it costs (a slow machine, 4 processors, plain node)
| | |
|---|---|
| Once a cycle, in the helper | 20 to 22 s (was 45): ripples 1.5, the centre 4, the map's block 2, bending to it 3.5, the pushes 9 |
| A moment till 40:00 | **2.6 to 3.6 s** (was 17): only the chart one can see is made |
| The last cloth, once, ahead of 40:00 | 10.7 s: it serves to the end, for the web's growth goes from 0.394 to 0.400 after that, and the dark is reckoned at every picture |
| A picture from outside, 600 x 323 | 10 to 15 ms in the middle, at most 235,000 points |
| Memory | about 1.3 GB in the one process that does all of it at its dearest moment (the last cloth) |

## Film 2
The opening, the soup, the clearing and the crunch are the map's own picture of that minute, laid round the ball as a globe's map is (`life-hot.ts`): the whole is a fog then and one sees only its outer side. So nothing of it is made anew and both are at the same moment always. Then the web, cloth by cloth at even steps of growth. Counted picture by picture: 1 leap in 1,230 (34.1 s, the point bursting into the next universe).

## The stills (second push, by `ONE-DARK.md`)
All six are ONE round web, not five of a box and one of a ball: so nothing changes web between 48:00 and 50:00. Cycle 480, growth 2, no head start, one eye, one side, one scale of light, 600 x 323.
- **How far round one sees** (14:37Z, 2; `life-look.ts`): all of it to 45 degrees, unevenly thinning to none at 70, till 40:00; then that end moves outward, slowly at first, and is past the last place at 47:00. No skin at 12:00, 27:00 and 40:00, and the ropes have their weight without an ink touched.
- **How large:** by the root of the site's true width, and what is seen always fills that. A choice for the eye: it is seen to shrink, and the eye follows half the way.
- **The eye opens at the end:** from 46:30 to 50:00 the light rises to 2.2 times, for by then there is little left. That is the one place where the light's scale is not the hour's.
- **27:00 looks square from this one side only:** counted by direction over three cycles, corners hold 0.6 to 1.7 of even, ways along the axes 0.8 to 1.35: chance, not the charts.
- **The dates are the map's:** its near edge, middle and far edge go in at 46:35, 47:57 and 49:11 (`ONE-DARK.md`: 46:32, 47:57, 49:11).

## How the round whole is made
- **Two charts meet.** On a chart that keeps angles the push is a slope divided by the scale squared, which is no slope of anything. Taken as one, each chart is wrong the other way, most of all at the seam. So the nearest true slope is gathered and the broad rest put back after; and each piece's way is kept as a way on the skin, which means the same to both. The last place has a third, finer chart. Matter by distance from the centre is even to a fifth, with no step at the seam (`Temp/LIFE-SHAPE/seam.cjs`).
- **The map's piece is in it:** the centre is the heaviest great knot of the free web; the map's block lies 96 degrees from it, its long side towards it, on `massSide`'s side; the free web is turned about its centre to where it is most like the block, then bent to it (unlike by 0.74 of the block's own waves before, 0.05 after).
- **As much matter is as much light however finely it is read:** finer squares fold in more places and gave up to twice the light; taken out by the size of the piece.
- The ripples on the skin have the web's own strength: slope and bend within 5 to 15 in 100 of the box's, from 0.012 to 0.2 of a map (`spectrum.cjs`).

## Lines in others' files
- `web-ripples.ts`: `strengthOf` is exported (one word).
- `massSide` is written once more as `sideOf` in `life-dark.ts`, for the branch that has it isn't in the web's line: take theirs when it is.
