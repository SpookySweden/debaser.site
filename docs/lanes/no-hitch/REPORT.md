# NO HITCH: report (2026-12-24)

## What isn't right
- **`check-omega-rolls` is red here, and I left it so.** In one of its nine random roads the galaxy lands 4.6 cells off its way in one picture coming out, the view flying at 20 cells a picture. It isn't new: over 120 roads each,
  `main` does it 2 times in 1,281 ways out (and breaks another rule once), this branch 1 time in 1,211. The clock is read a different number of times now, so the check's nine roads are other roads, and one of them (seed 3) has
  it. Whoever mends the way out has a seed to start from; I did not widen its limit or choose other roads.
- **One picture is still over 33 every time:** in a galaxy, coming in at a star beside its giant hole, 36 to 45 ms (43 to 49 before). The gas is worked out afresh in the picture the hole begins to bend it; sharing that out
  would change those pictures, so it is left.
- **In a real browser the worst of the flight is 41 ms, of the way home 35** (173 and 174 before): two pictures in 416, two in 259. Nothing is over 50 any more.
- Now and then a single picture of 35 to 55 ms comes up in the engine's runs, each time somewhere else.
- **The way in is one or two ms heavier in the middle** while a galaxy is made for it (a second click, into it: 8.4 before, 10.2 now): that work is spread over it. One in twenty fell from 38 to 19.
- **Not timed on Luke's laptop:** all of it is from a cloud machine. The brief's 279 for the way home did not come up here (72 to 110 did; 174 in the browser): it is the same work, longer the longer one was away.

**What Luke will feel:** a click, and the flight goes at once and evenly; the map at rest no longer hangs every second and a half; ESC, and he is home without a jerk.
**No switch:** every picture `same-sky` looks at is `main`'s, cell for cell. (What is made ahead of time, by a real clock, may be there a few pictures sooner or later, as it always could.)

## Before and now
Engine alone, 384 x 216, CYCLE 10, hour 414, old and new by turns in one run (`node Temp/no-hitch/laptop.cjs`, about two minutes; WHOLE's rows with `--roads whole`); ms, middle / one in twenty / worst:

| | before | now |
|---|---|---|
| **the click on a meeting, `MEET.on` on** | | |
| the map at rest | 6.0 / 8.5 / **73** | 6.4 / 10.0 / 27 |
| the click on a meeting and the flight | 6.1 / 16.8 / **175** | 6.6 / 10.7 / 20 |
| ESC, the ride lets go | 5.7 / 7.4 / 9 | 6.0 / 7.5 / 11 |
| ESC again, home | 7.8 / 9.3 / **78** | 8.0 / 9.6 / 18 |
| **the click on a meeting, `MEET.on` off** | | |
| the map at rest | 6.6 / 8.1 / **73** | 7.0 / 9.8 / 25 |
| the click on a meeting and the flight | 3.3 / 13.1 / **177** | 3.3 / 12.9 / 25 |
| ESC, the ride lets go | 7.7 / 9.6 / **72** | 8.5 / 10.1 / 11 |
| ESC again, home | 8.1 / 9.5 / **73** | 8.7 / 9.9 / 11 |
| **into a galaxy, to stars, and out, `MEET.on` off** | | |
| the click on a galaxy, the glide | 6.6 / 26.6 / **181** | 7.6 / 17.2 / 26 |
| a second click, into it | 8.4 / 38.1 / **118** | 10.2 / 18.5 / 28 |
| inside, coming to its star | 4.1 / 8.8 / 14 | 4.2 / 9.8 / 14 |
| to the next star | 4.0 / 10.8 / **43** | 4.2 / 10.0 / **36** |
| to a far star | 5.7 / 9.2 / 15 | 5.7 / 9.1 / 16 |
| ESC, out to the web | 5.5 / 9.5 / 15 | 5.6 / 9.9 / 15 |
| ESC, home | 8.2 / 9.9 / **83** | 8.3 / 10.0 / 13 |
| **by the wheel, `MEET.on` off** | | |
| in by the wheel, to a galaxy | 6.5 / 26.5 / **177** | 6.4 / 14.0 / 32 |
| in by the wheel, to its star | 5.0 / 8.6 / 22 | 5.0 / 8.9 / 19 |
| out by the wheel, to the whole map | 6.4 / 9.3 / **74** | 7.3 / 9.8 / **48** |
| **WHOLE (W), `MEET.on` off** | | |
| WHOLE, from the map | 7.7 / 11.3 / **73** | 7.8 / 9.6 / 23 |
| WHOLE again, back to the map | 6.8 / 8.2 / **72** | 7.3 / 11.8 / 23 |
| a galaxy clicked, in to it | 9.2 / 38.9 / **185** | 10.4 / 18.1 / **55** |
| WHOLE, from inside the galaxy | 7.8 / 10.2 / **73** | 7.8 / 10.1 / 18 |
| WHOLE again, back into it | 5.2 / 9.8 / 24 | 5.1 / 9.0 / 19 |

In a real browser (`Temp/no-hitch/browser.cjs`: the page as it is served, a real mouse, `MEET.on` on), from asking the sky's thread for a picture to having it. The page itself had no long task, before or now: the sky has its own thread.

| | before | now |
|---|---|---|
| the map at rest | 7.0 / 9.4 / **51** | 6.8 / 7.6 / 10 |
| the click on a meeting and the flight there | 8.3 / 28.9 / **173** | 7.6 / 17.6 / 41 |
| ESC, the ride lets go | 9.1 / 11.4 / 16 | 8.8 / 11.3 / 15 |
| ESC again, home | 9.5 / 17.8 / **174** | 8.5 / 11.9 / 35 |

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
- Between the press and the dive a few pictures may pass now, if the galaxy isn't made yet (eight, in the check's case).
- Checks told of it: two counted the chart's pauses exactly (now: at least so many), one expected the dive in the very press, two held a plant to a line that moved, two older ones and `same-sky` learnt new names.
- HOME is switched off, so the way home timed is ESC's.

## The coordinator's three points of 07:05Z, on the newest `main`
1. `same-sky`, scene `follow`: the same now, 114 pictures. It was beside the picture, as you thought: a list of what the last sky drew, read on the map, held the warm-up's unseen picture.
2. `lump` and `another` are caught: all 13 are red.
3. `check-omega-gaslight-real`, `check-omega-gasflow-real` and `check-starfieldplus-grand-speed` are green.

Part 1 and the rest are the same few cures (the threads, the making in pieces, the warm-up), so they come home together: 0b6eee6d8 (NO HITCH 1 READY) has all the code, and the last commit changes only this report.
**For you to decide:** whether `check-omega-rolls` may be red over that old fault as this lands (first point at the top), or its way out is mended first.

## Checks
From a fresh clone of the pushed branch, the newest `main` in it:
- **`same-sky` against `main`: 1,604 pictures in 27 scenes, the same cell for cell,** STARFIELDPLUS's among them; a changed shade planted in a copy is red. It read, on the map, a list of what the last sky drew, which now holds the
  warm-up's unseen picture: it no longer asks for that there.
- `Temp/check-omega-no-hitch.cjs`: 6 claims, all 13 planted faults seen red, 20 seconds.
- `check-omega-pair-map` (11 claims, 23 plants red), `check-omega-pair-draw` (12, 13 red), `check-cyclical-fold` (23 red).
- The laws: 726 cells, 710 hold, 16 red and already known, 0 new.
- `npm run verify` passes. Built with `MEET.on` true and ridden in a browser: no error.
- Every check the change can touch (168) has been run. Red: `check-omega-rolls` (above), and `check-starfieldplus-descent` the same way on `main`. `check-build-trace` was not judged (it wants a build in its folder).
  `check-starfieldplus` has a limit of 1 ms that came out red with other work beside it and green, twice of twice, alone.
- STARFIELDPLUS alone is as quick as before (8.1 ms a picture, old and new).
- `Temp/no-hitch/made.cjs`: HOME and twelve galaxies made in pieces are the ones made whole, to the last number.
