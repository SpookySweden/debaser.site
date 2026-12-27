# Worlds let go: the report

## The landing (27 December 2026, on main 509f2164a; what stands below is the lane's own report of the 26th)
**What isn't right:**
- **The whole tab after 24 worlds is +118 MB, the brief wanted 60 at most.** Accepted by the coordinator (27 December): the tab swings by some 100 MB on both sides, what its threads hold is the steadier measure, and at the end of the second round the tab stands at +18.
- **Flying back to a world let go is a little dearer:** one picture in twenty 17.2 ms for 16.3 (0.5 more is allowed), the time over 25 ms there 14.8 ms a ride for 9.0. By the timing rule chance gives as much 27 times in 100; likely some of it is real, for its ground is made again on that flight. No picture there over 35 ms.
- **Not timed on the laptop.** The 40 MB don't count main's new `tear` rows of icy ground: at most some 1 MB a world, by arithmetic.
- The pictures of the ride back end before the ball is reached: that moment rests on the check (SOON, SAME) and on `same.cjs`.

| The same galaxy, 24 worlds twice in the real page, over the page that has seen one | `main` | this |
|---|---|---|
| Held in its threads: after 24 / after the second round | +219 / +244 MB | **+24 / +24** |
| The tab: after 24 / after the second round | +235 / +183 MB | +118 / +18 |

**Times:** 12 pairs by turns on six of GitHub's computers, helpers alive in every ride. A whole ride: middle 8.9 / 8.9 ms, one in twenty 19.5 / 19.5, pictures over 35 ms 25.6 / 22.3. NOT A MISS. The stopwatch (`cost.cjs`) was mended first: main's helpers came too late, which had made the rides of the 26th void.
**Pictures:** ten worlds 0 cells apart from main; back to the first three 394 of 8,478 differ, at most 2,925 cells of 57,600, while the ground comes in again: to the number what the lane had.
**One mend:** the fresh read found that a world edited into a gas giant after its ground had gone was waited for for good; claim 11 (GROUNDLESS) with its plant.
**Checks:** 257 of 258 green on the join, before that mend; `check-record-alive` is red on main too (SAME, level 8). Here its PAGE was over as well, 1.002 ms one in a thousand where 1 is allowed: a stopwatch, and it reads none of the files changed. After the mend a short run: types, lint, tokens, build, this check with its plants and five others.

## What isn't right, first
- **Coming back shows its fine ground a moment later than `main`, which still had it.** It is what a first visit shows: some of the pictures on the way in and in the first second in orbit differ, by at most 5% of the cells (numbers below).
- **Out on the web the last galaxy's worlds stay**, up to the 40 MB, till one goes into another galaxy: nothing of the ground runs there to let them go.
- **`main` holds on to galaxies as well, apart from their ground.** The first galaxy one enters is held for good by `dive.ts` `foreseeOmega` (its `looked` remembers that first galaxy; it should ask `state.galaxy`), and a few small stores keep the last one. I left that alone: this branch empties their ground, whoever holds them. It is a one-line mend for another day.
- **The feedback asks that an edited world never goes, the brief that its ground does.** I followed the brief: the edit and the world stay, the ground goes, and it comes back 0 cells apart.
- **With FLY THE LAND's key nothing is let go.** Worlds are drawn from afar there by what is kept of them, and one of them isn't of its seed.
- **Main's page ride broke off at the 9th world of its second round**: the page was no longer in a galaxy. Why, I don't know; its first round is whole. This branch's ride went to the end with no error. The rides were in different galaxies, for they ran in different hours.
- **The stopwatch is a rented machine**, in turns, six pairs; not a laptop, which the feedback asks for. It ran before the last change to the rule of a galaxy left, which adds next to nothing a step (not timed again).
- **My first rule for a galaxy left was wrong**, and the fleet found it: two skies that move side by side threw away each other's ground (`check-starfieldplus-descent`, 7,771 cells). Mended, and the check has a claim for it, BESIDE.

## What one will notice
The tab no longer grows with every world one looks at. The last worlds one was at (three, as most are) are kept as they are; the ground of those before is forgotten and made again while one flies back.

## The fault, seen and proved
24 worlds one after another, each from orbit and down to its ground, then the same 24 again. The site's own sky without a browser (`Temp/worlds-let-go/ride.cjs`), after clearing up, over the page that had seen one world:

| | after 8 | after 24 | the second round over the same 24 |
|---|---|---|---|
| Today's `main` | +101 MB | +318 MB | +323 to +387 MB |
| `main`, every world but the last taken out by hand (the cause taken away) | | +13 | +10 to +14 |
| This branch | +36 | +39 | +38 to +43 |

What a world weighs: its river net 6.6 MB, its tiles 3 to 8, its clouds 0.5, the world itself 1.2. Nothing else grows with it: of the other stores in the brief `made`, `madeDetail`, `madeFrom` and `worlds` go together with the ground, `bodies` is one list for a galaxy, `firstWorlds` holds only worlds somebody has edited. The helper threads hold the one world they bake for, and end after 2.5 s with nothing to do.

**The real page**, built with mock data, in Chromium, the tab's process weighed from outside (`Temp/worlds-let-go/page.cjs`). 24 worlds in under five minutes, from orbit, each ball 36 to 81 cells across its half, only worlds whose sun shone:

| Over the page that has seen one world | after 24 | the second round |
|---|---|---|
| `main`: the tab | +159 MB | +149 to +168 (8 worlds of it) |
| `main`: held in its threads | +218 | +219 to +226 |
| This branch, first ride: the tab | **+13 MB** | -4 to +23 |
| This branch, first ride: held in its threads | +35 | +24 to +36 |
| This branch as it is now: the tab | **-24** | -54 to -14 |
| This branch as it is now: held in its threads | +27 | +27 to +32 |

(The aim was 60 at most. The tab goes up and down by tens of MB by itself, so what its threads hold is the steadier number. The first ride took under five minutes for 24 worlds, the last one six.)

**Another galaxy** (the feedback's third point): true in effect, though not by the keep of thirty galaxies, which holds none of the ground. Every galaxy's sky I left was still held by something, on `main` too, with its worlds: +162 MB after three galaxies and ten worlds, here +87. A sky that has stood still for two seconds of another's steps counts as left, and its ground goes, a world a step.

## The mend
One file of its own, `terrain/let-go.ts`, one call in `step.ts`, two short functions in `globe.ts` for edited worlds, two lines in `own-ink.ts`. No switch.
- **The limit is 40 MB** (`WORLDS_KEPT.bytes`). The heaviest world there can be is 17 MB, so any two always both fit, and three as most are: to and fro finds both.
- **Which stay:** the one followed or flown to, always; then the ones followed last. A world made only for its colour from afar goes before any that was visited. (That colour is behind THE NEAR WAYS' switch, off today; checked with it on.)
- **When:** one world a step at the most, once one has arrived and the camera rests in orbit. In a flight or a fall only past twice the limit.
- **Coming back:** the world is asked for as one sets off, then its rivers. Without that it came as late as at a first visit, and at one world of five its ground was whole 12 pictures after arriving, not 4.
- **An edited world** is put aside as it is, 1.2 MB, and only its ground goes. It has to be: made again from its edited body, up to 1,781 cells near its ground were others in the check's desert, and 15,751 in another test.

## The check
`Temp/check-terrain-let-go.cjs`: ten claims, all green, each with a planted fault that turned it red. LIMIT is the one that is red on `main` as it is.

| Claim | What it found | With its fault planted |
|---|---|---|
| LIMIT: 24 worlds, twice | 26.4 and 28.5 MB held, of 38.1 at the most | 212.9 and 233.5 |
| THERE: the world followed, with room for none | 1,241 pictures, none without its ground | 306 without |
| EDITED: turned otherwise, left, come back to; then RESET | 0 cells apart, both | 1,737 and 1,781 |
| SAME: six worlds, in orbit and near the ground | 0 cells apart, all | up to 12,560 |
| BOTH: to and fro between two systems of six worlds | never gone | gone 4 times of 4 |
| SOON: on the way back | there 328 to 595 steps before arriving, ground whole within 1 | 50 to 87 before, whole within 12 |
| QUIET | one a step, none in a flight or a fall | 5 of 5 in flights |
| COLOURS: with room for none | all six learnt, each world made once | made 12 times over |
| ANOTHER galaxy | the 3 worlds of the one left gone | all 3 still there |
| BESIDE: two skies by turns, 400 steps | never without its ground | 300 without |

## Pictures, `main` beside this branch
`Temp/worlds-let-go/same.cjs`: ten worlds, from orbit and near their ground, then back to the first three. 8,478 pictures.
- The ten worlds: **0 cells apart in every picture.**
- Back to the three: 394 of 1,743 pictures differ, by 2,925 of 57,600 cells at the most. That is fine ground dissolving in again where `main` still had it. Once it is in, the same world is 0 cells apart from the first visit (the check's claim SAME).

## What it costs
`Temp/worlds-let-go/cost.cjs`: 600 x 323, six pairs by turns, a fresh process each, real helper threads, six worlds and back to two of them. ms a picture, middle / one in twenty / worst, and how many took over 35:

| | `main` | this branch |
|---|---|---|
| New world: flight | 8.2 / 18.0 / 90.6, 93 | 8.2 / 18.4 / 103.9, 65 |
| orbit | 9.7 / 13.8 / 29.5, 0 | 9.6 / 14.3 / 33.4, 0 |
| down | 13.0 / 19.3 / 63.8, 17 | 12.8 / 18.7 / 63.2, 11 |
| **Back: flight** | 9.9 / 18.8 / 37.8, 1 | 9.7 / 19.2 / 32.4, **0** |
| orbit | 9.1 / 11.8 / 17.0, 0 | 8.8 / 10.6 / 15.5, 0 |
| down | 12.8 / 17.5 / 26.2, 0 | 12.8 / 17.5 / 32.6, 0 |

The middle is nowhere slower, one in twenty at most 0.5 ms more. The heights of the sun are those of six different worlds, not set by hand.

## Checks run
On the fleet, on the last code: types, lint, tokens, the build (the four steps of `npm run verify`), the four parts of `check-omega-laws`, and the checks this can affect: 253 green, `check-structure` among them, one red.
- **`check-record-alive` is red, and on `main` too**, in the same words (SAME, its level 8 empty), run side by side here. On the fleet its PAGE was over as well, twice: 1.055 ms one in a thousand, where 1 is allowed. That is a stopwatch on a shared computer; here it holds on both sides (0.51 and 0.61). It reads none of the files changed here.
- `check-fly-the-land` is red on `main` too (QUIET, a file `paper-dead.js`): seen in this container, where it was run; the fleet did not run it.
- The whole suite was not run, only what this can affect.
