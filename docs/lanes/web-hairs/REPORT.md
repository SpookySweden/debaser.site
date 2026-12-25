# THE WEB'S STRANDS AND HAIRS: report
Branch `claude/web-hairs`, seen with `?journey=1` alone. Look first: `film/the-way-in.mp4` (39 s, in and out again), `film/lights-and-gathering.mp4` (25 s: the hand rests while the hour runs on, at a cycle of 10 minutes), `stills/five.png`.

## What isn't right
1. **Depths 1 and 2 have no fine net in the hollows.** The target's hundreds of thin feeders are only hinted at. Three times as many dots, a finer reading and a thinner lit layer were tried: only the thinner layer helped, and it is in. Depth 2 is the grainiest, most so before 20:00, and most where one waits at its limit (depth 2.4: `film/lights-and-gathering.mp4` was taken there).
2. **How fast one may roll:** the film goes in at one depth in 5.3 s, and that is reckoned for a machine twice as quick as this one, where a patch takes 2 to 5.5 s. Quicker than that one is slowed, softly, till the finer patch has grown in. Steering at something else on the way costs a new patch, 3 to 5 s more. On a machine as slow as this one all four take 28 s.
3. **A picture costs about three times today's map**, table below. The hold of 6 ms on a quick desktop is NOT shown: this machine is slow and has no graphics card. To measure on the gaming PC: `node --max-old-space-size=5000 Temp/WEB-HAIRS/speed.cjs`.
4. **The old count of bright cells is still red** (`pops.cjs`): up to 225 more in half a second, where a tenth of the way would be 56. It counts the strands' own points too. Galaxies by themselves: 99 in 100 take a second or longer from hardly seen to plain; 20 of some 13,000 took under half a second.
5. **One leap is left for a hasty hand.** Of three rides on the last code, one had two pictures that change over twice as many cells as those beside them (3,189 and 5,477 of 129,600); the two films have none.
6. **The page's web and the first patch fall by two laws.** They are slid over one another until thread lies on thread, so a knot steered at opens where it stood; but its shape changes as it opens.
7. **Great knots at depth 5** are crowds of points, but a large bright patch when they fill the picture.
8. **The rope's hot skin (step 4 of BEYOND) is not built.** It asks for the lens HEAT, and I found none in OMEGA to hang it on. That is a choice for the page.
9. **Not seen in Firefox or Safari**, nor on a graphics card, nor on the live site. The whole suite of checks was not run; what was is below.

## The feedback of 01:47Z
- **A check that sees it:** `Temp/WEB-HAIRS/leaps.cjs`. On the film sent back it is red three times: a leap at 9.60 s (29,234 cells, beside it 2,451), 6.2 s of mere grain, 3.5 s of standing still. The new film: none, none, 0.1 s.
- **The view never goes deeper than the finest patch can bear:** 0.4 of a depth past it, slower and slower towards that, and on as the next one grows in over 1.8 s, point by point. Made ahead in this order: the block's coarse run while one is still at the shape; depth 2 from 0.75 on; each finer one 1.9 depths before its own size.
- **Ropes have their gold and their black again** (`stills/rope.png`). What had dulled them was not the galaxies' lives but a rule of mine that thinned the light wherever matter lies thick: meant for knots, it took the strands' hearts too.
- **The film is one even roll,** 26 s in and 12 s out.

## What one sees now
- **Strands, hairs, single galaxies on them**, turnable, black hollows.
- **Galaxies are always the same ones.** None is switched on: each is shown with a little more light at a time, whatever brings it nearer; and where very many come into view the eye takes to the light, so they don't all come up together. (They also stood in wrong places beside the shape; mended.)
- **Knots light up** (`stills/lights.png`): nothing at 14:00, near white in knots and ropes from 15:00 on, hollows last, gold by 21:00 to 27:00.
- **They light the gas near them**, near in depth too, held low as asked.
- **The web gathers under one's eyes.** A patch's run goes a step past now and every point goes from the one to the other by growth. One goes along with what one looks at, for nearly all of its movement is a drift it shares. The next patch goes ON with the same run: it begins exactly where the last ended, and all four take 5.3 s in place of 28.

## Measured here (4 slow processors)
| ms, middle of 85 | today's map | shape | depth 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|---|
| 384 x 216 | 5.8 | 8.3 | 14.3 | 19.5 | 17.0 | 17.0 | 16.9 |
| 480 x 258 | 6.2 | 9.3 | 16.0 | 20.7 | 18.9 | 18.2 | 18.6 |
| 600 x 323 | 6.0 | 10.0 | 16.2 | 21.5 | 19.3 | 19.0 | 19.2 |

At rest one picture in twelve is made. At a cycle of 10 minutes a piece lasts 34 s at 27:00: the helper keeps up. At 15:00 the wished step would last 9 s and at 5:00 3 s; the steps are made longer there by what the helper needs. Kernel memory: about 200 MB, besides what the runs keep of one another, which I did not measure.

## Proved
- `Temp/check-omega-web-depth.cjs`: all claims hold, with "off is main's picture, cell for cell" among them. Its own planted faults were not run again.
- `Temp/WEB-HAIRS/lives.cjs`: knots before ropes before hollows, none at 14:00. Births dealt by dice: red.
- `Temp/WEB-HAIRS/gathers.cjs`: where one piece ends the next begins, 0.00 cells off. The next one gathered from the start: red.
- `Temp/WEB-HAIRS/browser.cjs`: the helper's patches are the same, number for number, in Chrome's worker, in node, and in an engine whose own sines are off. Unhelped and off by a millionth: red. (Off by the last digit alone it stays green even unhelped: the lists' 32 bits round that away.)
- `Temp/WEB-HAIRS/drive.cjs`: the page itself in Chrome, on mock data: shape, web, rope, hairs, a turn, no error (taken before the last changes to light and pace).
- `Temp/check-omega-seeing.cjs` passes (also before those). Lint, tokens, typecheck and build pass; `npm run verify` in one go stopped at Google's fonts, so the build was run with the repo's own stand-in for that request.
