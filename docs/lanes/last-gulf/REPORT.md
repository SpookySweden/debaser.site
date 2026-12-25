# THE LAST GULF: report (25 December 2026)

**What you see with it on:** from the nearest suns inward the galaxy's heart glows gold. A violet ring of torn gas with rose knots comes before it, is come among and passed. Then a small ring with three rose streams falling in, some ninety young blue suns, the last forty-two suns on their rounds with dotted trails, and at the end the hole as it is today. Out again is in again backwards.
**Switch:** `LAST_GULF.on` in `app/lib/backdrops/starfieldplus/last-gulf.ts`, **off**. It works with the whole way in (`HOLE_FAR.way` 1) and draws nothing at any other length.
**To look at:** eight stills, the bench left and this right (`still-06` to `still-72`); two films, TODAY beside NEW, in and out (`film-spiral.mp4`, `film-giant.mp4`, 45 s each; the spiral is another than in the stills).

## What isn't right
1. **Not timed on the laptop, and "no picture over 16.7 ms" does not hold everywhere here.** No machine of the house can be reached from this one. On this cloud machine, along the whole road, today against with it (280 pictures each):

   | window, cells | middle | one in twenty | over 16.7 |
   |---|---|---|---|
   | 384 x 216 | 6.3, 10.3 | 12.3, 14.3 | 1, 3 |
   | 480 x 258 | 7.1, 10.7 | 13.6, 14.1 | 0, 1 |
   | 600 x 323 | 8.8, 14.9 | 20.0, 20.1 | 60, 86 |

   So it adds 4 to 6 ms on rolls 6 to 45, next to nothing after, and at 600 x 323 some pictures there are too slow. For the laptop, alone: `node Temp/last-gulf/laptop.cjs --wide 480 --high 258`. If it is over: fewer rounds and sheets of gas (`gasBySlices` in `last-gulf-gas.ts`) go first.
2. **By the key, from a sun far out, the rings can be missed.** That flight is at the great ring after about 1.2 s and past the small one after 3. The gas is made from the moment one sets off, and was ready after about 3 to 3.5 s in a browser here, on a machine that was drawing the page without a graphics card as well. Then one sees the suns alone, and the rings on the way out. From one of the nearest suns it is made while one stands there.
3. **The rings are seen flatter than on the bench.** The bench stood 20 degrees over the galaxy's plane; the real road comes in within some 15 degrees of it, in some galaxies within 2. There the great ring is a band before the glow, not an oval.
4. **Seen almost along its edge the small ring ends a little square,** and a stream seen exactly along its own sheet fades out for a while. The three lie differently, so they never all go at once.
5. **In a galaxy with a very heavy hole** the streams are short, because they end farther out (as the root of its mass) while the ring stays; and the last suns reach out among the young sheet, for the brief has the sheet stay too.
6. **Large clouds of the galaxy still stand behind the last suns** in some galaxies. The suns and their trails read before them now, but less well than on black.
7. **In still 59 and 72 the hot disc is not the bench's.** It is the site's own, as asked: smaller, and there from about roll 65.
8. **Four of the sky's 76 checks go red on this machine with and without this lane, and `check-starfieldplus` now and then on both** (below).

## The feedback of 02:29
1. **The middle of the road:** the young suns are larger, blue-white; the last ones come some two rolls sooner, with trails a half longer and as bright as the suns. Both films are new.
2. **The gas is drawn as the haze round it is:** the same dither, six steps as that has, dark between; the smearing is gone.
3. **No bunch at once:** each sun has its own moment. In half a second at most 32 of 100 of the gulf's dots come or go (a part of the check, with a planted fault). **The bunch at 25.1 to 25.8 s in `film-giant` is not this lane's:** there none of the gulf's dots are drawn, and the left half has the same numbers (the galaxy's grains go from 194 to 593 and on to 1,414 as one backs out of the hole). The brief wants that close-up cell for cell as it was, so I left it. Tell me if it should be mended.
4. **Times and what pays:** at the top, and below.

## Where I went another way than the brief
- **The gas is painted ahead by helper threads and laid by the page, but not as pictures from two or three places on the road.** The view swings round the hole by about 4 degrees a second, also while one stands: such a picture would be stale after two seconds and give way to the next for ever. It is painted on surfaces of its own (rounds, flat sheets, one sheet a stream), right from every side, so none ever gives way to another. 17 MB for a galaxy, let go when one leaves.
- **What pays for the new dots:** as suns of the gulf come, as many of the galaxy's own grains go out, each by its own light, up to three quarters of them where the last suns whirl. The two together are at most 100% of today's (103 allowed). The crowd is thinner than on the bench for that: 900 to 2,000 where the bench had 2,200 to 3,400.
- **Gas follows the galaxy's life:** with little gas left the rings are thinner, with no sun lit yet there is none of all this. The brief doesn't say; tell me if a spent galaxy should have its rings whole.

## The table's figures, looked up
Hold: the great ring (100 by 60 parsecs, 326 by 196 light-years: Molinari 2011), the crowd's power (1.18, give or take 0.06: Fritz 2016), the small ring's inner edge (1.5 parsecs, 4.9 light-years), the young sheet (0.04 to 0.5 parsecs), the forty measured rounds (Gillessen 2017). **Not sure:** half of the crowd within 13 light-years; those I found say 10, 16 and 23. I kept 13; it only sets how many there are right by the hole. That the great ring swings up and down just twice round I did not find said outright.

## What holds
`node Temp/check-omega-last-gulf.cjs` (nine parts, about a minute) and `--plants` (12 faults, each seen red).

| Asked | Found |
|---|---|
| Three new things on every roll, three galaxies | 14, 9 and 48 at the least before the hole shows. With the crowd left out: red |
| Distances to a tenth | ring 323 of 330, small ring 5.92 of 6.2, streams' end 0.335 of 0.33, sheet 0.130 to 1.60, last suns 480 to 8,980 Earth to Sun, the crowd's power 1.22 of 1.2. The small ring at twice its distance: red |
| In and out again | eight pictures from roll 8 to 66, not one cell of 82,944 different, two galaxies |
| From every sun nothing of it | the five nearest of three galaxies cell for cell; all others stand farther off than it begins |
| The close-up as today | cell for cell from roll 73 on (53 in the giant) |
| Movement | 0.03, 0.29, 1.0 and 6.8 dots a second at rolls 49, 58, 62 and 67 (the brief: none, 0.5, 2, 9) |
| Switched off | all 27 scenes, 1,604 pictures, STARFIELDPLUS's among them, cell for cell what the `main` this was cut from draws (`Temp/hole-far/same.cjs`), from a fresh clone; after the feedback's changes 5 of the scenes again, 322 pictures, the same. It costs nothing: in turns in one process 7.5 ms against 7.5 |
| The page as it is served | `Temp/last-gulf/built.cjs`: built, flown by the key and rolled out again, the threads made the gas, no error |
| `npm run verify` | passes on the last code |
| The sky's own checks | 76 run before the feedback, switch off: 71 green. `cyclical-dive` (time), `cyclical-prefetch` (memory), `starfieldplus-descent` and `-grand` are red on `main` here in the same way. `starfieldplus` (8 ms a frame) is red in some runs and green in others on both trees. Not run again after it: only the gulf's own files changed |

**What pops,** every picture against the one before, a roll every 8 pictures, in and out, 1,183 pictures a ride (`Temp/last-gulf/pops.cjs`). A star that comes or goes with nothing near it that it can have come from, a picture:

| | today | with it |
|---|---|---|
| spiral 3 | 1.19 | 0.37 |
| spiral 7 | 3.29 | 0.92 |
| giant 3 | 1.69 | 1.65 |

At the most 9 at once in the first, on roll 1, and those are today's too; in the giant the 70 at roll 70 are the hole's own court, as today. The count of whole patches that change is higher (gas sweeps by, today there is none): I looked at the worst pairs and at the films' pictures in order, and found movement, nothing that appears or vanishes. Two real faults came out of it and are mended: an upright cut where a ring was seen along its rim, and streams that thinned to wires.

## For whoever lands it
- `last-gulf.worker.ts` must never import `last-gulf-help.ts`: that starts the thread, and the bundler then goes round for ever (the build hung; mended).
- The new lines outside the gulf's own files: `sim.ts` (one call), `draw-behind.ts` and `body.ts` (the stars that stand aside, the grains that go). All are idle with the switch off.
