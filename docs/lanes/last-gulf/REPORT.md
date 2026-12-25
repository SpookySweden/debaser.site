# THE LAST GULF: report (25 December 2026)

**What you see with it on:** from the nearest suns inward the galaxy's heart glows gold. A violet ring of torn gas with rose knots comes before it, is come among and passed. Then a small ring with three rose streams falling in, some ninety young blue suns, the last forty-two suns on their rounds with dotted trails, and at the end the hole as it is today. Out again is in again backwards.
**Switch:** `LAST_GULF.on` in `app/lib/backdrops/starfieldplus/last-gulf.ts`, **off**. It works with the whole way in (`HOLE_FAR.way` 1) and draws nothing at any other length.
**To look at:** eight stills, the bench left and this right (`still-06` to `still-72`); two films, TODAY beside NEW, in and out (`film-spiral.mp4`, `film-giant.mp4`, 45 s each).

**Not marked ready, for one reason:** the brief asks for no picture over 16.7 ms on the laptop, and that can't be timed from here. One run there settles it (first point under "What isn't right"). A second session answered the same feedback: `TWO-SESSIONS.md`.

## After the feedback of 25 December, in its order
1. **The middle of the road.** The young suns are bigger and brighter, the last forty-two have half as long a trail again, in blue-white dots that never run together into a line, and the galaxy's own clouds lose three quarters of their light while one is among them. **The old films were wrong about this:** the bench drew the clouds a page falls back on when it has no helper thread, full and grey, right behind the last suns. It now has the clouds the site draws; films and stills are new.
2. **The gas is the same drawing now.** Measured on the clouds round about (`Temp/last-gulf/texture.cjs`): in a square of a cloud a fifth, a half or two thirds of the cells are lit, a lit one is about as bright in all of them, the rest is dark. The gas and the gold glow go by that: thin gas few dots, thick gas many, sixteen steps, some cells dark in the thickest.
3. **No bunch at once.** Where the hole takes over, two grains in three came back within one roll. Now they go and come over twelve rolls, each by its own light: at the most 4 in 100 in a picture, 31 in 100 in a second (a new part of the check, with its fault planted). **What the feedback counted at 25 s in `film-giant` is something else, and still there:** it is the close-up of the hole, the black disc shrinking and baring the stars behind it. TODAY has it to the dot (886 stars in one picture there, today 903). The brief wants the close-up cell for cell as it is, so I left it.
4. **Times and what pays:** below.

## What isn't right
1. **Not timed on the laptop.** No machine of the house can be reached from here, so the 16.7 ms is not proved there. Here, today and new in turns in one run, ms a picture (middle / one in twenty / worst middle of a roll):

   | | today | new |
   |---|---|---|
   | 600 x 323, spiral | 6.4 / 11.4 / 11.5 | 10.3 / 14.7 / 14.8 |
   | 600 x 323, giant | 5.6 / 15.1 / 15.2 | 8.5 / 15.3 / 15.5 |
   | 384 x 216, spiral | 4.8 / 9.9 / 10.8 | 7.4 / 10.4 / 10.4 |

   Single pictures over 16.7 at 600 x 323: 4 and 3 of 340, today 6 and 4. The dearest are rolls 10 and 30 to 40, up to 8.6 ms more than today. For the laptop, alone: `node Temp/last-gulf/laptop.cjs --wide 600 --high 323` (add `--kind giant`). It paid with a quarter fewer surfaces, and in windows of more than 150,000 cells the gas is looked up for every second sample; more of either is the next to give.
2. **By the key, from a sun far out, the rings are missed.** That flight is at the great ring after about 1.5 s and past the small one after 3; in the built page here the gas was ready after 2.6 to 3.1 s. Then one sees the suns alone, and the rings on the way out. From one of the nearest suns it is made while one stands there.
3. **The rings are seen flatter than on the bench.** The bench stood 20 degrees over the galaxy's plane; the real road comes in within some 15 degrees of it, in some galaxies within 2. There the great ring is a band before the glow, not an oval.
4. **The streams are less bright and less smooth than the bench's:** that is the price of being the same drawing as the sky round them.
5. **A stream seen exactly along its own sheet fades out for a while.** The three lie differently, so they never all go at once.
6. **In a galaxy with a very heavy hole** the hole is seen from farther off, so the last suns begin to go some rolls after they came; the streams are short, and the last suns reach out among the young sheet (the brief has the sheet stay).
7. **By rolls 44 to 49 the hot disc isn't yet there.** From roll 60 it is the site's own, as asked: smaller and brighter than the bench's.
8. **Rolls 60 to 70 are the thinnest left:** five to ten suns with their trails, no more, because by then most of the forty-two are behind one.

## Where I went another way than the brief
- **The gas is painted ahead by helper threads and laid by the page, but not as pictures from two or three places on the road.** The view swings round the hole by about 4 degrees a second, also while one stands: such a picture would be stale after two seconds and give way to the next for ever. It is painted on surfaces of its own (rounds, flat sheets, one sheet a stream), right from every side, so none ever gives way to another. 14 MB for a galaxy, let go when one leaves.
- **What pays for the new dots:** as suns of the gulf come, as many of the galaxy's own grains go out, each by its own light, up to two thirds of them. The body's and the gulf's dots together are never more than 101% of today's (asked: 100% at the most). The crowd is thinner than on the bench for that: some 360 to 910 of it in view at once (the bench had 2,200 to 3,400 in all).
- **Gas follows the galaxy's life:** with little gas left the rings are thinner, with no sun lit yet there is none of all this. The brief doesn't say; tell me if a spent galaxy should have its rings whole.

## The table's figures, looked up
Hold: the great ring (100 by 60 parsecs, 326 by 196 light-years: Molinari 2011), the crowd's power (1.18, give or take 0.06: Fritz 2016), the small ring's inner edge (1.5 parsecs, 4.9 light-years), the young sheet (0.04 to 0.5 parsecs), the forty measured rounds (Gillessen 2017). **Not sure:** half of the crowd within 13 light-years; those I found say 10, 16 and 23. I kept 13; it only sets how many there are right by the hole. That the great ring swings up and down just twice round I did not find said outright.

## What holds
`node Temp/check-omega-last-gulf.cjs` (nine parts, about a minute) and `--plants` (12 faults, each seen red).

| Asked | Found |
|---|---|
| Three new things on every roll, three galaxies | 14, 9 and 48 at the least before the hole shows. With the crowd left out: red |
| Distances to a tenth | ring 320 of 330, small ring 5.92 of 6.2, streams' end 0.335 of 0.33, sheet 0.130 to 1.60, last suns 480 to 8,980 Earth to Sun, the crowd's power 1.22 of 1.2. The small ring at twice its distance: red |
| In and out again | eight pictures from roll 8 to 66, not one cell of 82,944 different, one galaxy |
| From every sun nothing of it | the five nearest of three galaxies cell for cell; all others stand farther off than it begins |
| The close-up as today | cell for cell from roll 73 on (53 in the giant) |
| Movement | 0.03, 0.29, 1.0 and 6.8 dots a second at rolls 49, 58, 62 and 67 (the brief: none, 0.5, 2, 9) |
| Switched off | all 27 scenes, 1,604 pictures, STARFIELDPLUS's among them, cell for cell what `main` draws (`Temp/hole-far/same.cjs`), after joining with today's `main` |
| The page as it is served | `Temp/last-gulf/built.cjs`: built, flown by the key and rolled out again, the threads made the gas, no error |
| `npm run verify` | passes (in a fresh clone the page types must be made first: `npx next typegen`) |
| The sky's other checks | 34 that touch the changed files, switch off: 33 green. `starfieldplus-descent` is red here and in the same way on `main`. `starfieldplus-grand` was red once on `main` and green here. |

**What pops,** every picture against the one before, a roll every 8 pictures, in and out, 1,183 pictures a ride (`Temp/last-gulf/pops.cjs`). A star that comes or goes with nothing near it that it can have come from, a picture:

| | today | with it |
|---|---|---|
| spiral 3 | 0.62 | 0.41 |
| spiral 7 | 0.20 | 0.26 |
| giant 3 | 2.19 | 2.20 |

At the most 8 at once in the spirals, on roll 1 (today's too) and roll 14; in the giant the 80 at roll 73 are the hole's own close-up, as today. Whole patches that change are more (gas sweeps by, today there is none): I looked at the worst of them in order and found movement.
**The films themselves,** gone through picture by picture (`Temp/last-gulf/film-count.cjs`): the most stars that come or go from one picture to the next are 510 in the spiral (today 463) and 886 in the giant (today 903, the close-up). This count found a real fault: at 5.1 s the whole spiral sky changed its grain in one picture, 870 at once, as the last knot of gas left the view. Mended. The last suns' trails, near by and at a roll every quarter of a second, move more than four cells a picture and are counted as new: some 80 a picture at 30 s.

## For whoever lands it
- `last-gulf.worker.ts` must never import `last-gulf-help.ts`: that starts the thread, and the bundler then goes round for ever (the build hung; mended).
- The new lines outside the gulf's own files: `sim.ts` (one call), `draw-behind.ts` and `body.ts` (the stars that stand aside, the grains that go), `draw-gas.ts` and `nebula/live.ts` (the clouds that dim), `nebula/kept.ts` (two tables are exported). All are idle with the switch off.
