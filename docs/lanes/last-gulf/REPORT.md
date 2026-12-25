# THE LAST GULF: report (25 December 2026)

**What you see with it on:** from the nearest suns inward the galaxy's heart glows gold. A violet ring of torn gas with rose knots comes before it, is come among and passed. Then a small ring with three rose streams falling in, some ninety young blue suns, the last forty-two suns on their rounds with dotted trails, and at the end the hole as it is today. Out again is in again backwards.
**Switch:** `LAST_GULF.on` in `app/lib/backdrops/starfieldplus/last-gulf.ts`, **off**. It works with the whole way in (`HOLE_FAR.way` 1) and draws nothing at any other length.
**To look at:** eight stills, the bench left and this right (`still-06` to `still-72`); two films, TODAY beside NEW, in and out (`film-spiral.mp4`, `film-giant.mp4`, 45 s each).

## What isn't right
1. **Not timed on the laptop.** No machine of the house can be reached from here, so the 16.7 ms is not proved. (Last timing to come.)
   For the laptop, alone: `node Temp/last-gulf/laptop.cjs --wide 480 --high 258` (add `--kind giant`). If it is over, the dearest part is the gas at rolls 10 to 13 and 28 to 45; fewer rounds and sheets (`gasBySlices`: 7, 5, 5 and 4 of them) is the first thing to give.
2. **By the key, from a sun far out, the rings can be missed.** That flight is at the great ring after about 1.2 s and past the small one after 3. The gas is made from the moment one sets off, and was ready after about 3 to 3.5 s in a browser here, on a machine that was drawing the page without a graphics card as well. Then one sees the suns alone, and the rings on the way out. From one of the nearest suns it is made while one stands there.
3. **The rings are seen flatter than on the bench.** The bench stood 20 degrees over the galaxy's plane; the real road comes in within some 15 degrees of it, in some galaxies within 2. There the great ring is a band before the glow, not an oval.
4. **Seen almost along its edge the small ring ends a little square,** and a stream seen exactly along its own sheet fades out for a while. The three lie differently, so they never all go at once.
5. **In a galaxy with a very heavy hole** the streams are short, because they end farther out (as the root of its mass) while the ring stays; and the last suns reach out among the young sheet, for the brief has the sheet stay too.
6. **Clouds and near glows of the galaxy still stand about on the road,** as today; where a large one lies right behind the last suns (the spiral film, rolls 45 to 60) their trails are harder to see than on the bench.
7. **By rolls 44 to 49 the hot disc isn't yet there.** From roll 60 it is the site's own, as asked: smaller and brighter than the bench's.

## Where I went another way than the brief
- **The gas is painted ahead by helper threads and laid by the page, but not as pictures from two or three places on the road.** The view swings round the hole by about 4 degrees a second, also while one stands: such a picture would be stale after two seconds and give way to the next for ever. It is painted on surfaces of its own (rounds, flat sheets, one sheet a stream), right from every side, so none ever gives way to another. 17 MB for a galaxy, let go when one leaves.
- **What pays for the new dots:** as suns of the gulf come, as many of the galaxy's own grains go out, each by its own light, up to two thirds of them. The body's and the gulf's dots together are never more than today's by more than 3 in 100 (asked: 100% at the most). The crowd is thinner than on the bench for that: 900 to 2,000 where the bench had 2,200 to 3,400.
- **Gas follows the galaxy's life:** with little gas left the rings are thinner, with no sun lit yet there is none of all this. The brief doesn't say; tell me if a spent galaxy should have its rings whole.

## The table's figures, looked up
Hold: the great ring (100 by 60 parsecs, 326 by 196 light-years: Molinari 2011), the crowd's power (1.18, give or take 0.06: Fritz 2016), the small ring's inner edge (1.5 parsecs, 4.9 light-years), the young sheet (0.04 to 0.5 parsecs), the forty measured rounds (Gillessen 2017). **Not sure:** half of the crowd within 13 light-years; those I found say 10, 16 and 23. I kept 13; it only sets how many there are right by the hole. That the great ring swings up and down just twice round I did not find said outright.

## What holds
`node Temp/check-omega-last-gulf.cjs` (eight parts, about a minute) and `--plants` (11 faults, each seen red); the first also in a fresh clone.

| Asked | Found |
|---|---|
| Three new things on every roll, three galaxies | 14, 9 and 48 at the least before the hole shows. With the crowd left out: red |
| Distances to a tenth | ring 323 of 330, small ring 5.92 of 6.2, streams' end 0.335 of 0.33, sheet 0.130 to 1.60, last suns 480 to 8,980 Earth to Sun, the crowd's power 1.22 of 1.2. The small ring at twice its distance: red |
| In and out again | eight pictures from roll 8 to 66, not one cell of 82,944 different, two galaxies |
| From every sun nothing of it | the five nearest of three galaxies cell for cell; all others stand farther off than it begins |
| The close-up as today | cell for cell from roll 73 on (53 in the giant) |
| Movement | 0.03, 0.29, 1.0 and 6.8 dots a second at rolls 49, 58, 62 and 67 (the brief: none, 0.5, 2, 9) |
| Switched off | all 27 scenes, 1,604 pictures, STARFIELDPLUS's among them, cell for cell what `main` draws (`Temp/hole-far/same.cjs`), from a fresh clone |
| The page as it is served | `Temp/last-gulf/built.cjs`: built, flown by the key and rolled out again, the threads made the gas, no error |
| `npm run verify` | passes. In the fresh clone lint, tokens and types passed and the build failed twice on a web font that hadn't come down; with that build's cache emptied, the build passes there too |
| The sky's own checks | (still running as this is written) |

**What pops,** every picture against the one before, a roll every 8 pictures, in and out, 1,183 pictures a ride (`Temp/last-gulf/pops.cjs`). A star that comes or goes with nothing near it that it can have come from, a picture:

| | today | with it |
|---|---|---|
| spiral 3 | 1.19 | 0.52 |
| spiral 7 | 3.29 | 1.40 |
| giant 3 | 1.69 | 1.66 |

At the most 9 at once in the first, on roll 1, and those are today's too; in the giant the 70 at roll 70 are the hole's own court, as today. The count of whole patches that change is higher (gas sweeps by, today there is none): I looked at the worst pairs and at the films' pictures in order, and found movement, nothing that appears or vanishes. Two real faults came out of it and are mended: an upright cut where a ring was seen along its rim, and streams that thinned to wires.

## For whoever lands it
- `last-gulf.worker.ts` must never import `last-gulf-help.ts`: that starts the thread, and the bundler then goes round for ever (the build hung; mended).
- The new lines outside the gulf's own files: `sim.ts` (one call), `draw-behind.ts` and `body.ts` (the stars that stand aside, the grains that go), `nebula/kept.ts` (two tables are exported). All are idle with the switch off.
