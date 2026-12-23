# OPENING FROM INSIDE: report
Built and switched **off** (`OPENING_INSIDE.on`, `cyclical/opening-inside.ts`). It goes on with Luke's yes to the film.

## What a person sees (switch on)
You were inside a galaxy when it ended, and have not touched the map since. The crunch ends as one point. Out of that same point, in the same cells, coloured streaks fly past you and off every edge, and the point drifts to one side and is gone (0:14). Where the streaks stop, the opening's colours stand all round you: soft areas that swell, then pour into threads (to 3:00). Then the soup begins out of that very picture, clears to the dark, and you wait before one small blue cloud of gas until it lights. The view never moves but by your hand. The wheel, ESC or WHOLE takes you out at any moment. Anybody who touched the map sees the map's opening, exactly as today.

The corner says `NO GALAXY HERE YET · ONE LIGHTS AT 15:20` until it lights (02:32 on CYCLE 10). The words are Luke's to choose.

## The films (a real browser, 1920 x 1080, CYCLE 10, soup on)
| File | What |
|---|---|
| `a-inside.mp4`, `a-map.mp4`, `a-side-by-side.mp4` | 9:40 to 0:35, from inside, on the map, and the two beside each other |
| `b-clearing.mp4` | 0:45 to 1:00, the soup clears into the dark |
| `c-lights.mp4` | half a minute before its first light, and after |
| `out-in-the-rush.mp4`, `sheet-wheel-out.png` | one roll out during the rush |
| `sheet-twelve-moments.png` | twelve moments, large labels, times of a 60-minute cycle |

**Where it is not yet right, to my eye**
1. **The way out in the rush is abrupt.** One roll goes from bright streaks to the map's plain blue floor, because the map is empty there, so close in and so early. The dot stays in place, but the picture changes wholly. Mending it means changing the map's opening, which the brief forbids.
2. **The first light is small.** From the far end the galaxy is a cloud some 40 cells wide. It turns from blue gas to warm suns almost at once, as today's code does it.
3. **The dark is long and nearly still:** from 4:58 to 15:00 only the blue cloud.
4. The nearest area is the largest and brightest, but the view looks at the galaxy, so the nearest is often to one side.

## The claims, and the fault each was seen red with
`Temp/check-omega-opening-inside.cjs`, 56 of 56 hold; 21 of 21 planted faults seen red, both from a fresh clone of the pushed branch.
| | Claim | Faults seen red |
|---|---|---|
| 1 | Untouched (put out by the hole, by the hour or by the turn): inside, in the galaxy the rule names. A roll, key or press since, or a tab asleep over the turn: the map | mark not cleared by a key; by a press; the last to light instead of the first; a sleeping tab taken in; only those a hole put out; DETAIL changed after the pick; the place lost with the DETAIL |
| 2 | First picture's brightest cell on the crunch's point (0 cells off), equally bright, no flash after | a map picture between; the pale flash kept |
| 3 | All lit cells of 131 streaks go outward at 0.002, each streak drawn by itself | streaks run inward |
| 4 | Brightest colour within 10 degrees of the nearest area: 1.7 to 8.4 in twelve universes | directions dealt by chance |
| 5 | Across 3:00, 0 in 100 lit cells differ | colours cut to the soup |
| 6 | Nothing but the opening on the sky until 3:00; no other galaxy until yours lights; then it lights. GASES, HEAT and WEIGHT have it too | far galaxies left on; the galaxy showing through; WEIGHT without it |
| 7 | Rolled in at 0.03: 0 cells differ from who stayed | a clock of its own |
| 8 | Wheel and ESC out at 0.002, 0.03, 0.2: that dot, that moment, under one roll | camera left at the hole |
| 9 | Time stopped: no cell changes. Motion off: no rush | cells dealt afresh; a rush with motion off |
| 10 | Looking still: no cell aimed, at most 400 streaks. Time stopped: no work | aimed every picture; the view turning by itself |

Claim 3 first failed four times because of how I measured it (whole pictures of crossing streaks). Worked out exactly, every streak went outward, so it is now followed streak by streak. Claim 4 first passed in one universe and failed in three of six; the picture was mended, not the limit.

## The other proofs
- **`npm run verify`** passes (switch off).
- **The map, cell for cell as `main`:** 8 scenes, 215 pictures, through the crunch, the turn and the opening (`Temp/OPENING-INSIDE/same-map.cjs`). With the switch ON the 7 for people on the map by their own hand are the same too.
- **STARFIELDPLUS:** `same-sky.cjs`, 1604 pictures in 27 scenes, all the same.
- **Changed checks:** 143 of 146. The three that fail (`check-floating-player`, `check-starfieldplus-descent`, `check-starfieldplus-grand`) fail with the same message on `main` (347ba053).
- **The laws:** `check-omega-laws.cjs` (switch off): 726 cells, 710 hold, 16 red and known already, none not as its list says.

**A build with the switch ON** (`npm run build`, `next start`): builds, starts, and from a real stay the rush and the colours are there, no page errors (`Temp/OPENING-INSIDE/built.cjs`).

**The fresh review** found two must-fix faults, both mended: DETAIL changed between 56:24 and the turn left you in the wrong galaxy, and two planted faults no longer matched the code.

## The work of a picture (this machine, 480 x 270 cells, step and picture)
Looking still: the rush 3 to 4 ms, the colours 4 to 5; the soup alone at 3:34, 8.3. Turning by hand: 5 to 8.6; the soup alone 8.3, so 0:12 is a hair over.
**The two heaviest moments, for the coordinator to time on the laptop:**
1. **3:00 to 3:12, turning by hand** (`f` 0.0500 to 0.0534), where the opening lies under the soup: 15 ms, against 8.7 for the soup without it. At rest 9.8 against 8.6. **This is over the soup's own cost, so the brief's limit is not met for these 12 seconds** (2 seconds on CYCLE 10).
2. **0:07, the rush at its fullest, turning by hand:** 8 ms.

## Defaults I took, and why
- **A map with fewer dots (DETAIL MEDIUM, LOW) has not every galaxy on it.** There you get the first to light of those it has: one that is not on your map could not be rolled out of. On HIGH it is the brief's rule exactly. So the galaxy can differ between DETAILs, which the brief did not want.
- **Directions are the soup's.** The soup lays the map round you twice, your own place straight ahead. The opening uses the same lay, or the two would not join at 3:00.
- **While you wait, the view does not turn by itself and no other galaxy shows.** Both come back over 1.5 seconds as yours lights, or as you roll.
- **At SANDBOX speeds over x100** nobody is taken in, as the soup does.
- **ESC takes two presses**, as in any galaxy today.

## For whoever switches it on
- `check-omega-laws.cjs` will be red until told of it: its `stay` trip expects the whole map at 0.002 of the next cycle, and its ONE MOMENT law expects the word UNLIT in the corner.
- The merge with `claude/soup-fast`: I read `soup-grid.ts` and `soup.ts` and changed neither. The way a cell looks is worked out in my own file by the same sums; if that lane changes them (`CAPS`, `ROUND`), claims 4 and 5 will say so.

## Not proved
- Luke's laptop: no times from it.
- **Motion off:** the engine does it right when stepped, but the page draws a new still only on a key, a resize or a setting, and a key is a touch. So with motion off, hardly anybody will be taken inside.
- PARALLEL's panes (more than one universe): by reading only; nobody is taken in there.
