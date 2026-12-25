# FLY IT: report

**To fly it:** open the site's board with `?land=1` in the address (`/forum?land=1`), put the site's window away, and roll the wheel. The page opens over the prepared world; 26 rolls take one to a river's bank; the arrow keys walk. Without the key nothing is different.

## What isn't right
1. **No real card has drawn it yet.** Everything here was drawn by a processor imitating one. How fast it runs, nobody knows; the line in the corner is there to tell (below).
2. **35 MB are fetched, only with the key:** the land 22.1 MB in five files (the coarse ball first, 1.6, then finer), the near things and the water **13.1 MB**. Land is in the picture as soon as the first file is; until the rest has come it is plainer. Laid down as they were made the near things would be 24 MB; rounded as they are (2 mm, one in 4,000) single blades move, to the eye the bank is the same.
3. **Away from the way down there is only coarse land.** The files hold what one meets on the way to the landing, all round it, and 150 m on foot. Elsewhere the ball is drawn from squares some 40 km a sample. Finer land grown in the page is the third part.
4. **No clouds under one.** The page draws the clouds over its sky as ever, but not yet those seen from above, nor their shadows: they were part of today's ground.
5. **Farther out than 2.4 radii the page's own ball is there still,** and the change between the two is a change of style at once.
6. **OMEGA's corner words tell the real hour, the picture another one.** The universe is a new one every hour and in some hours no sun is lit; so with the key the page always opens at the same hour of it. The panel (cycle, age, "fading") goes by the real clock.
7. **The day stands still at the prepared hour** over this one world, so that everybody sees the same light.
8. The page's camera looks where the page's camera looks: the horizon a third from the top. The bench's fall looked down more steeply.
9. Walking straight on from the landing one comes into the river after some metres; one wades on its bed.
10. While the eye is still, a new shadow takes some dozens of pictures to be all there (the drawer lets no cell go by more than 8 steps a picture). On a quick machine that is half a second.
11. While the land is drawn the page still works out which cells are sky one by one; today's ground is neither baked nor grown meanwhile.

## What there is
- `films/fall.mp4`: the real page, from orbit to the bank and on foot, moved by the wheel and the arrow keys alone. It was let go one picture at a time, for the machine is slow; its bars and corner words are out of sight.
- `stills/five.png`: the page's picture beside the bench's at five heights.

## Proved: `node Temp/check-fly-the-land.cjs --plants`
| Claim | Found | Its fault, planted |
|---|---|---|
| SAME: without the key, six journeys (the map, a system, down to an orbit, the ground, on foot there, STARFIELDPLUS) | 1,008 pictures, none differs from `main`'s in any cell | the card asked for with no key: 154 of 168 on the way to the ground |
| QUIET: without the key, the page's own thread file in a browser | of the land only the one switch file is there, nothing fetched, as many threads as `main`, no hand made | sent for without the key: 17 files |
| BENCH: with it, the page's picture and the bench's at one eye, sun and moment | 400 km, 40 km, 4 km, 160 m, 1.7 m: **0.00 cells of 100** by over 8 steps of 255 | the eye a hundredth of its height aside: 9.3 to 48.4 cells of 100 |
| LAND: a fall by the wheel, land not waited for | 108 pictures, none without land, none with a hole at the foot | |
| LOST: the card taken away | that very picture is drawn again with today's ground, and the corner says so | |
| NONE: only a card the processor imitates | words, today's ground, no error | |

`npm run verify` passes; in the built site all that comes with the key is a file of its own (176 KB), fetched only with it.

**How BENCH is held:** both read the same files (the bench by its own unpacker), and both have settled with their shadows laid at that eye. Against the bench's unrounded squares some 0.2 to 0.8 cells of 100 differ from high up.

**Thin still:** QUIET counts threads on the map only (none there, as in `main`); LAND, LOST and NONE have no planted fault yet.

Two things the proofs taught: the journeys of `Temp/SPLIT-OMEGA/same-sky.cjs` go down to a world whose sun isn't lit at that hour, so **their ground is never drawn** (mine pick a lit one, and count that ground was drawn); and the bench's picture hangs on how one came there (19 cells of 100 at the bank) until its near things and shadows have settled.

## Which lines ask the switch
`fly-the-land.ts` is the switch, `fly-the-land-on.ts` all that comes with the key. `backdrop.worker.ts`: a message, before a step, after a picture. `globe.ts`: one question at the head of `drawOnce`; where the card draws the ground nothing is baked, the ball is smooth, and its cells are left alone. `CanvasBackdrop.tsx`, `Backdrops.tsx`: the key read from the address, the line in the corner, OMEGA worn (never saved). `last-hand.ts`: a card the processor imitates counts with `?land=soft`, for checks and films.

**Merging the line's news is enough,** as long as `Round`, `Near`, `lookOf` and `finerOf` keep their doors; new kinds of squares need `Temp/fly-the-land/pack.cjs` run again (after `Temp/round-ground/fall.cjs` and `things.cjs`).
