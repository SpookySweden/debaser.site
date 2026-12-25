# Three rare faults of the way in and out: report (branch `claude/roll-jump-2`, 2026-12-24)

(Two sessions answered the last list in FEEDBACK.md at once and found the same causes: the lane itself, and one that took its branch over when it seemed silent. This is both, the better of each. The code in `app/` is the lane's, unchanged since its own last mend.)

## What isn't right, or isn't as the brief had it
- **The third fault was not rare.** On `main` *every* long flight to a world ends with that world off the middle: 100 to 127 degrees off as you arrive, then about 50 pictures (most of a second) of turning back to it. So this mend is seen on ordinary flights, not only in galaxy 2015.
- **So four of `same-sky.cjs`'s 27 scenes are not `main`'s** (ground, giant, pair, neighbour). All four are such flights: on `main` 100 to 127 degrees off at arrival, now 0.0 (`node Temp/ROLL-JUMP/lag.cjs <folder> ground`). The other 23, STARFIELDPLUS's own among them, are cell for cell the same.
- **Those flights take up to about a second longer** (some 40 to 80 pictures on nine seconds): the time that was spent turning back once there is now spent going round the world with it in the middle.
- **Only one of the jumps was the clock's (road 63).** 27, 36 and the far hole's road 3 fell on slow roads by chance: nothing in their causes asks how fast the machine is, and each happens on a quick one too.
- **THE HOLE IS FAR is on `main` now and merged in here.** Its own third road broke there (4.64 cells, left to this lane in a note in the check): it was a jump of its own, the third line below. The note is gone. The 72 roads on a join with it (and with the new look of galaxies) were run in a throwaway copy *before* the last mend (the limit below), and broke nothing; the one who lands this runs them once more.
- **With time run fast, a world of a very short year is not in the middle on its day side at once.** At TIME 3 some turn their day side away by 10 to 24 degrees in a picture, and no view that turns 2.4 can follow. He arrives on the side he has come to, within two seconds of the flight's own time, and is brought on from there at the usual slow pace.
- **Leaving can take up to a second longer in two rare moments:** the map waits at the galaxy's far end while the view still comes round (a flight cut short by a roll with its star off the picture; a galaxy picked close to the far end, dragged steep, then flicked out).
- Not looked at in a browser, nor on a phone: all of it is the sky's own code, stepped and drawn by the checks.

## The three, each in a line
| | the cause | the mend |
|---|---|---|
| **THE JUMP**, road 63 | a dive waits while its galaxy is made; when it is, the web aims afresh at whatever the hand has drifted over, and *another* galaxy takes the camera | it goes on at the one it waited for (`dive.ts` `dueStep`) |
| **THE JUMP**, roads 27 and 36 | a flight cut short by a roll keeps its star at the cell it is at just then, even 200 cells off the side: all then goes round a star nobody sees, and the galaxy is out of sight as the map takes over | such a star is brought to the middle, gently (`road.ts` `stopFlight`), and the map waits for that (`comingRound`) |
| **THE JUMP**, the far hole's road 3 | picked close to the far end and then dragged, all of the view's way back to how the map has it was squeezed into the last three pictures (18 to 26 degrees in one), and the map took over in the middle of that | it comes back at a flight's pace, 2.4 degrees a picture (`step-visit.ts` `settling`), and the map waits for that |
| **THE TURN**, galaxy 65 | the world he set off from ends (its sun has it) while he is on his way to the marked star; the sky flies back to its sun, and begins that from where the *old* view last looked | he goes on to the star (`mark-live.ts` `goOn`); and any flight begun on the way starts from the view as drawn |
| **THE WORLD NOT IN THE MIDDLE** | the flight comes in past the world, round to its day side, in its last few pictures; the view may turn 2.4 degrees in one, and was left behind | the flight goes no faster than the view can turn, and ends going round the world (`step-visit.ts` `roundSun`, `goRound`) |

**Do 2 and 3 have one cause?** No. They share a law (what you fly to stays in the picture) and the view's limit of 2.4 degrees, but in 2 a flight began from the wrong view, in 3 a right one was outrun.

**Found beside them, and mended:**
- Rolled toward a star while still flying back to the open sky, then another star clicked: the view leapt 10 degrees and a sun came 6.7 times nearer. The flight back had gone on unseen (galaxy 65 again, the dice of 10).
- Flown to a world almost straight across its sun, the way round could flip over, by up to 19 degrees in a picture.

## The last list: five checks and a plant that asked nothing
**One cause for three of the four that fly to a world:** they had looked at a view that was still turning. Of 24 flights (`node Temp/ROLL-JUMP/arrives.cjs <folder>`), 20 pictures after arrival the world is 62 to 97 degrees off the middle on `main`, and 1 degree now. The fourth has to do with it only in where he stood.
And **the view is where it was:** on `same-sky`'s four flights its side of the world, its pitch, its nearness and whether it keeps to the day side are `main`'s to the last digit, 3, 6 and 9 seconds after arriving. What changed is when he arrives, and that he does so looking at the world.

| check | what it met | what was done |
|---|---|---|
| `starfieldplus-omega`, nothing to point at | he comes to a world's day side, so his sun is behind him; before, other bodies were in the picture only because the view was not there yet | he turns the view to them first, as a hand would |
| the same, 5.02 and 5.40 s | the flight goes on round the world, no faster than the view can turn | the new times pinned as closely as the old (5.02, 5.40, 8.28, 9.88), never over two seconds more; and a new claim: the world is in the middle as he arrives (under 3 degrees) |
| `starfieldplus-beacons` | from the day side the same three moons share two cells, twice: 4 where 5 are asked. By nothing but the moment: `main` has 4, 5 or 6 as one looks 0 to 110 pictures later | a third distance looked from; 5 still asked |
| `omega-true-moons` | cell for cell against `main`, but each sky at its own arrival: two moments of the worlds' clock | both are looked at 900 pictures after setting off; its five plants are seen red |
| `omega-seeing`, the horizon in HEAT and in WEIGHT | **no fault in the picture:** drawn from twelve sides it is in one place in both. The check took HEAT's steepest step of light, which is a coast or a cloud from ten sides of the twelve, on `main`'s flights as well; it had stood on a good one | HEAT's horizon is the first rows that are ground right across; and he stands over noon, told by its sun; still 3 rows; its plants all caught |
| the law `0.45/burning/air/steady`, 27.12% | the known fault of the dither, at another landing place: he arrives later and the world has gone on. `main`'s own code has from 1.5% to 85% there as the way down is begun 0 to 900 pictures later | the cell goes back to the known ones of `terrain-readable`, which it was let out of by luck |

**The plant "no cap on a world that sweeps by" never ran:** the runner took its claim's name, `3w`, for the part to run. Run at last it was still not seen, for in none of the nine ways does a world sweep by. Of 96 more ways two were added that have one (1.87 and 1.66 times nearer in a frame without the cap, 1.22 and 1.17 with it; 1.25 is allowed), and the check now fails if no world sweeps by at all.

**Seen on the way, not mended (it is so on `main` too):** at TIME 3 a world that comes at him by itself, as he sets off from another, may come up to 2.08 times nearer in a frame. The code lets such a one pass on purpose; the check does not stand there.

## Can anything wait for ever?
**The flight could, and I had not seen it:** at TIME 3, in galaxy 2015, four worlds of short years were not come to after 3,000 pictures (50 seconds); without the limit claim 13 still finds them. What waits now, and why it ends:

| what waits | the most it can | measured |
|---|---|---|
| a flight held back (`LATEST`, step-visit.ts) | 120 pictures in all; then he is there, where he has come to, with no jump | 59 past its own time |
| a view brought round to a star off the picture (`comingRound`) | 135: half a turn, eased, at 2 degrees; counted in pictures, whatever the clock | 76 |
| the view coming back to how the map has it (`settling`) | about 75: at most 3 radians at 2.4 degrees, to a goal that stands still | about 20 |

Claim 13 of `check-omega-mark-live` holds all of it to 140 pictures; without the limit it is seen red ("he never got there").

## Proof
- **72 roads in one run: none over the limit** (732,104 pictures, 779 times in, 767 out; the farthest off under 1.5 cells). No limit was widened: 2.7 cells stays.
- `check-omega-rolls`: roads 27, 35, 36 and 63 are now in every plain run, and galaxy 65 is walked by two more dice. A new rule 18 holds the pick, the drag and the flick. On `main`'s code: red on rules 1, 3, 15 (79.6 degrees) and 18. Now: 15 of 15. A plain run takes about a minute and a half longer.
- `check-omega-mark-live`: a twelfth claim, a star let go and a world flown to, in eight places nobody chose: 2015 at three moments, five galaxies drawn by fixed seeds. On `main`'s code red (110 and 113 degrees), now green. Its plant, "a flight that outruns the view", is seen red.
- The old check never drew while it flew, so it could not have told: a system opens only as it is drawn. The new claim asks where the flight has the world, and where the picture draws it.
- `same-sky` against `main` (the gentle map on): the four long flights to a world differ, on purpose; the other 23 of 27 are cell for cell the same.
- 120 random walks with stars marked (five galaxies, 24 dice): none broke a rule.
- On GitHub's clean computers, by name: types, lint, tokens and the build; `check-omega-rolls`; `check-omega-mark-live` 13 of 13 and every plant of it seen red; the five checks of the last list; the laws' 38 steady cells (22 hold, 16 red and known). Not run by this lane: the whole suite, and a browser on the live page.
