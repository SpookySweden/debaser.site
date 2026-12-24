# NO HITCH: report (2026-12-24)

(In progress: part 1, the flight after the click on a meeting, stands; the last proofs are still running.)

**What Luke will feel:** a click, and the flight goes at once and evenly; the map at rest no longer hangs every second and a half; ESC, and he is home without a jerk.
**No switch:** every picture is `main`'s, cell for cell.

## Before and now
Engine alone, 384 x 216, CYCLE 10, hour 414, this cloud machine, old and new by turns in one run (`Temp/no-hitch/laptop.cjs`); ms, middle / one in twenty / worst:

| `MEET.on` on | before | now |
|---|---|---|
| the map at rest | 7.5 / 10.5 / **72** | 7.9 / 12.2 / 26 |
| the click on a meeting and the flight there | 7.7 / 17.9 / **193** | 8.4 / 13.5 / 29 |
| ESC, the ride lets go | 6.2 / 8.2 / 9 | 6.1 / 8.5 / 17 |
| ESC again, home | 6.7 / 9.9 / **62** | 6.7 / 8.5 / 22 |

## What each long picture did (`main` at e6fb2f761, before a line was changed)
Engine alone in Node, 384 x 216, CYCLE 10, hour 414, `Temp/no-hitch/prof.cjs` (the processor's own sampler; ms with what a function calls counted in).

| where | picture | what it did | now |
|---|---|---|---|
| **map at rest**, every 1.5 s | 72 to 78 | the dark threads' next set takes the old one's place, and each of its 59,000 specks looks for its twin in the old set, all in one picture: `pairLaid` 67 | a bite a picture (counted, not timed), and a fifth of the looking; the new set is there at the very picture it always was |
| **home to the whole map** | 58 to 110 | the same, longer the longer one was away | the same cure; more to find takes more pictures, the old set stands meanwhile |
| **click and flight**, `MEET.on` on or off | 90 to 130 | HOME's galaxy, made "ahead" because the pointer now touches the map: its suns placed, `layoutGalaxy` | made a sun or so at a time |
| | 160 to 220 | its clouds, `makeClouds` 95 to 148, of it the gas's noise 68 to 87 | a few at a time, the noise a slab at a time |
| | 200 to 270 | the warm-up's first small picture, all of it in one piece, `drawStars` | a stage at a time; what it makes once is made before it |
| | 45 to 67 | the warm-up: the sky's band 25 to 34, its first weather 13 to 27 | in pieces |
| | 28 to 67 | the galaxy flown to: suns 17 to 28, chart 16 to 18, variety 12, grains 10 to 15 | in pieces, before any other |
| | 72 to 100 | the threads again | as above |
| the same, `MEET.on` on only | 38 to 44 | the first picture of the pair in its grains over its ovals, `drawPairs` | drawn small and unseen while its next moments are worked out |
| **ESC, the ride lets go** | 11 to 15 | nothing long found here | |

So the click itself cost nothing: it was the first time the pointer was on the map, and all that is made "ahead" fell into the flight.

## What was done
- **The warm-up begins while he looks,** with the map, not with the pointer's first touch: 4 ms every second picture, some six seconds, once for the page. Paused, or with motion off, nothing.
- **The galaxy clicked, or rolled in on, is made before any other.** If one goes in before it is made, the web stands, as near as it goes, for the few pictures it takes; all that was left used to be made in the one picture of the dive.
- **Work begun on a galaxy is kept** when another is asked for in between.
- HOME is switched off, so the warm-up practises on the last galaxy made; only if there is none is HOME made for it.
- Every way in made some things that are the same for all galaxies (the far stars' places, what they read): made once now. The sky round the galaxy entered is picked out quicker.

## Decided on the way
- The warm-up runs before the pointer is on the map, which the old note in `dive.ts` ruled out ("nothing is made while the pointer is off the web"). It costs under a second of work, once.
- The threads' bites are counted, not timed, so that the same moment is the same picture on every machine. On a screen of more than about 700 x 400 cells the new set may come a few pictures later than on `main`.
- Two checks counted the chart's pauses exactly; they now ask for at least as many.

## Checks
(to come)
