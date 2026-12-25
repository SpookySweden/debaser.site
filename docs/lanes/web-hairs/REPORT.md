# THE WEB'S STRANDS AND HAIRS: report
Branch `claude/web-hairs`, seen with `?journey=1` alone. Look first: `film/the-way-in.mp4` (26 s), `film/lights-and-gathering.mp4` (28 s: one stays by a rope while the hour runs on, at a cycle of 10 minutes), `stills/five.png`.

## What isn't right
1. **Depths 1 and 2 have no fine net in the hollows.** The target's hundreds of thin feeders are only hinted at. I tried three times as many dots, a finer reading and a thinner layer: only the thinner layer helped, and it is in. Depth 2 is the grainiest of all, most so before 20:00.
2. **The count of bright cells is still red** (`pops.cjs`): up to 285 more in half a second in the new film, where a tenth of the way would be 56. It counts the strands' own points as well as galaxies. Counted by themselves, galaxies can also rise by many at once (1,514 more in half a second at 23.4 s, by a great knot, as a new patch comes): but 99 in 100 of them take a second or longer from hardly seen to plain. 12 of 8,086 took under half a second.
3. **A picture costs about three times today's map**, table below. The hold of 6 ms on a quick desktop is NOT shown: this machine is slow and has no graphics card. It wants measuring on the gaming PC: `node --max-old-space-size=5000 Temp/WEB-HAIRS/speed.cjs`.
4. **One waits for the finer patches.** All four took 27 s here (10.8 + 5.6 + 6.2 + 4.4), and one may go only half a depth past the finest there is. The first is made ahead only as one nears depth 2.
5. **The page's web and the first patch fall by two laws.** They are now slid over one another until thread lies on thread, so a knot steered at opens where it stood; but its shape changes as it opens, and thick knots grow thinner.
6. **Great knots at depth 5** are crowds of points, but still a large yellow patch when they fill the picture.
7. **The rope's hot skin (step 4 of BEYOND) is not built.** It asks for the lens HEAT, and I found none in OMEGA to hang it on. That is a choice for the page.
8. **Not seen in Firefox or Safari**, not on a graphics card, and not with the live site. The whole suite of checks was not run; what was is below.

## What one sees now
- **Strands, hairs, single galaxies on them**, turnable, black hollows. Two to three times brighter than the first sheets.
- **Galaxies are always the same ones.** None is switched on: each is shown with a little more light at a time, whatever brings it nearer; and where very many come into view the eye takes to the light, so they don't all come up together. (They also stood in wrong places beside the shape; mended.)
- **Knots light up** (`stills/lights.png`): nothing at 14:00, near white in knots and ropes from 15:00 on, hollows last, gold by 21:00 to 27:00.
- **They light the gas near them**, near in depth too, held low as asked.
- **The web gathers under one's eyes.** A patch's run goes a step past now and every point goes from the one to the other by growth. One goes along with what one looks at, for nearly all of its movement is a drift it shares. The next patch goes ON with the same run: it begins exactly where the last ended, and all four take 5.6 s in place of 27.

## Measured here (4 slow processors)
| ms, middle of 85 | today's map | shape | depth 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|---|
| 384 x 216 | 5.3 | 7.9 | 13.6 | 18.6 | 16.5 | 16.3 | 16.2 |
| 480 x 258 | 5.4 | 8.6 | 14.6 | 20.0 | 17.8 | 17.2 | 17.1 |
| 600 x 323 | 6.3 | 10.2 | 16.2 | 21.7 | 19.7 | 19.1 | 18.9 |

At rest one picture in twelve is made. At a cycle of 10 minutes a piece lasts 34 s at 27:00: the helper keeps up. At 15:00 the wished step would last 9 s and at 5:00 3 s; the steps are made longer there by what the helper needs. Kernel memory: about 200 MB, besides what the runs keep of one another, which I did not measure.

## Proved
- `Temp/check-omega-web-depth.cjs`: all claims hold, with "off is main's picture, cell for cell" among them. Its own planted faults were not run again.
- `Temp/WEB-HAIRS/lives.cjs`: knots before ropes before hollows, none at 14:00. Births dealt by dice: red.
- `Temp/WEB-HAIRS/gathers.cjs`: where one piece ends the next begins, 0.00 cells off. The next one gathered from the start: red.
- `Temp/WEB-HAIRS/browser.cjs`: the helper's patches are the same, number for number, in Chrome's worker, in node, and in an engine whose own sines are off. Unhelped and off by a millionth: red. (Off by the last digit alone it stays green even unhelped: the lists' 32 bits round that away.)
- `Temp/WEB-HAIRS/drive.cjs`: the page itself in Chrome, on mock data: shape, web, rope, hairs, a turn, no error.
- `Temp/check-omega-seeing.cjs` passes. Lint, tokens, typecheck and build pass; `npm run verify` in one go stopped at Google's fonts, so the build was run with the repo's own stand-in for that request.
