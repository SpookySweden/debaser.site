# OPENING FROM INSIDE, and MOMENTUM: report
Both are **ON** in the last commit (`OPENING_INSIDE.on` in `cyclical/opening-inside.ts`, `COAST.on` in `cyclical/darkmatter.ts`): Luke, "Yes, both" (FEEDBACK, 11:19Z).

## What a person sees now
**You were inside a galaxy when it ended, and have not touched the map since.** The crunch ends as one point. Out of that same point, in the same cells, coloured streaks fly past you, off every edge, and the point drifts to one side and is gone (0:14). Where the streaks end, the opening's colours stand all round you: soft areas, the nearest the largest, that swell and then pour into threads (to 3:00). The soup begins out of that very picture and clears to the dark. There you wait before one cloud of blue gas, about a third of the picture's height, until it lights. The view turns only by your hand. The wheel, ESC or WHOLE takes you out.

**Everybody, on the map too:** the coloured areas no longer stop at 0:14. They glide on the way they came, slower and slower (some 19 cells of 480, most of it in the first seconds), and the pour creeps on until the soup. Nothing goes past its place and swings back.

**Who touched the map** sees the opening from the map. The corner says `NO GALAXY HERE YET · ONE LIGHTS AT 15:20` in a galaxy not lit yet (02:32 on CYCLE 10). Those words are Luke's to choose.

## The films
| File | What |
|---|---|
| `a-inside.mp4` | a real browser, CYCLE 10: 9:40 to 0:35, both switches on |
| `momentum-before-new.mp4` | the map, 0:00 to 3:30, before beside new |
| `a-side-by-side.mp4` | the same minutes inside and on the map, one universe (the engine without a browser) |
| `b-clearing.mp4`, `c-lights.mp4` | a real browser: the soup clears into the dark; the first light |
| `sheet-twelve-moments.png`, `sheet-wheel-out.png` | stills with large labels |

The browser's films were made shortly before two late changes: the wait now moves nearer only as the cloud first shows, and with motion off the pour is as it was. Neither changes what they show.

**Where it is not yet right, to my eye**
1. The way out in the rush is abrupt: from bright streaks to the map's plain blue (accepted, 10:15Z).
2. The dark is long: from 4:58 to about 15:00 there is the cloud and nothing else.
3. The view looks at the galaxy, so the nearest colour is often to one side.

## The claims, and the faults each was seen red with
`Temp/check-omega-opening-inside.cjs`: 69 of 69 hold, in cycle 40 and in cycle 2660 (which has the black ending), and 31 of 31 planted faults are seen red, all from a fresh clone of the pushed branch, `main` merged in.
| | Claim | Faults seen red |
|---|---|---|
| 1 | Untouched (put out by the hole, by the edge of the dark, by the hour or by the turn): inside, in the galaxy the rule names. A roll, key or press since, or a tab asleep over the turn: the map | mark not cleared by a key; by a press; the last to light; a sleeping tab; only who a hole put out; who the edge took sent to some hole's place; DETAIL changed after the pick; the place lost with the DETAIL |
| 2 | First picture's brightest cell on the crunch's point, as bright, no flash after | a map picture between; the pale flash kept |
| 3 | At 0.002 all lit cells of the streaks go outward, each streak drawn by itself | streaks run inward |
| 4 | Brightest colour within 10 degrees of the nearest area, in ten universes; no white patch | directions dealt by chance; the nearest a white patch |
| 5 | Across 3:00, 0 in 100 lit cells differ | colours cut to the soup |
| 6 | Nothing but the opening on the sky until 3:00, in every way of seeing; no other galaxy until yours lights; the cloud a third of the height | far galaxies left on; the galaxy showing through; WEIGHT without it; seen from the far end |
| 7 | Rolled in at 0.03: 0 cells differ from who stayed | a clock of its own |
| 8 | Out at 0.002, 0.03, 0.2: that dot, that moment, never more than a roll at once; one roll is enough during the opening | camera left at the hole; rolls that show nothing |
| 9 | Time stopped: no cell changes. Motion off: no rush | cells dealt afresh; a rush with motion off |
| 10 | Looking still: nothing aimed but while the areas glide; at most 400 streaks; the view never turns by itself. Time stopped: no work | aimed every picture; the view turning by itself |
| 11 | MOMENTUM: no speed falls by more than 3.5 in 100 from one picture to the next; the picture's areas move as their law says; at 3:00 and after not a cell is moved; motion off as it was | the dead stop there was; areas that stand while their knots coast; a pour that stops; what is handed on moved; coasting, or a creeping pour, with motion off |

Three faults were first NOT seen, because the code had changed under them or guarded them twice. Each was mended until it was red.

## The other proofs
- **`npm run verify`** passes.
- **The map as `main`, cell for cell, with both switches off:** 8 scenes, 215 pictures (`Temp/OPENING-INSIDE/same-map.cjs`); with OPENING_INSIDE on, the 7 for people on the map by their own hand too. So what moves on the map is momentum alone.
- **STARFIELDPLUS** (`same-sky.cjs`, before the join): 24 of 27 scenes the same. In `sun` and `young` every cell is the same and only the corner's new line differs (switch off: the same). `edit` fails on `main` against itself.
- **The laws**, both switches on: 726 cells, 710 hold, 16 red and known already, none not as its list says.
- **Changed checks** (before the join): 148 run. Five failed: two of them described the old state and are mended (`check-cyclical-dive`: the corner's line; `check-omega-darkmatter`: a heart is looked for where it has glided to). `check-floating-player` and `check-starfieldplus-descent` fail on `main` too. `check-starfieldplus-grand` measures time: it fell with four at once and passes alone.

**Checks of others that I changed**, because they described what Luke has now changed: `check-omega-way-out` (an untouched stay ends inside the next opening), `check-omega-opening-motion` (its cell-for-cell part leaves momentum out; it also claims now that no knot goes back or past its place), `check-omega-laws` (THE END at 0.002 of the next cycle; the corner's new words), and the two above.

**Built with both on**, started, and lived through a galaxy's end and the turn: the rush and the colours are there, no page errors (`Temp/OPENING-INSIDE/built.cjs`; `Temp/switch-on.cjs` runs only on GitHub's computers).

**Joined with the black ending** (it reached `main` first). The first picture still comes out of the crunch's last point: claim 2, in cycles 2660 and 2661. A galaxy that goes by the edge of the dark has no hole, so its place is the one the map puts you over. The changed checks below were run before this join; after it `verify`, the laws, the map comparison and the ten checks nearest to the join were run again (`check-cyclical` measures time: it fell beside others, and passes alone). The films are from before it: the black ending is not in them.

**Two fresh reviews.** Must-fix, all mended: another DETAIL just before the turn put you in the wrong galaxy; planted faults that no longer matched the code; the pour's new pace showed with motion off.

## The work of a picture (this machine, 480 x 270 cells, step and picture)
Measured with other work about, so beside each other only: the soup alone at 3:34, 13.9 ms in that run. Looking still, the rush at its fullest 10.9, the colours coming up 11.4, later 5 to 6. On the map momentum adds about 2 ms from 0:13 to 0:18, then nearly nothing.
**The two heaviest moments, for the coordinator to time on the laptop:**
1. **3:00 to 3:12, turning by hand** (`f` 0.0500 to 0.0534), the opening under the soup: 17.9 beside 13.9. **Over the soup's own cost: the brief's limit is not met for those 12 seconds** (2 on CYCLE 10).
2. **0:12** (`f` 0.0033), streaks, colours and the glide at once: 11.4 looking still, 12.4 turning.

## Defaults I took, and why
- **A map with fewer dots (DETAIL MEDIUM, LOW) has not every galaxy on it.** There you get the first to light of those it has: one that is not on your map could not be rolled out of. On HIGH it is the brief's rule exactly. So the galaxy can differ between DETAILs, which the brief did not want.
- **Directions are the soup's:** it lays the map round you twice, your own place straight ahead. Another lay would not join at 3:00.
- **While you wait no other galaxy shows** and the view does not turn by itself. Both come back over 1.5 seconds as yours lights, or as you roll.
- **During the opening you are at the galaxy's far end,** so that one roll takes you out; the nearer view comes, unseen, at 3:00.
- **Over x100 in SANDBOX** nobody is taken in, as with the soup. **ESC takes two presses,** as in any galaxy.

## Not proved
- Luke's laptop: no times from it.
- **Motion off:** the engine does it right when stepped, but the page draws a new still only on a key, a resize or a setting, and a key is a touch. So with motion off hardly anybody will be taken inside.
- PARALLEL's panes: by reading only; nobody is taken in there.
