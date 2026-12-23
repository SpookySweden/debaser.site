# LOOSE ENDS: what was done (2026-12-23)

## What a person sees now

| # | Before | Now |
|---|---|---|
| 1. The sky before the first light | flown out into the gulf of an unlit galaxy, up to 149 far galaxies stood round you | a black sky, with the web's own faint matter at the galaxy's far end. A far galaxy comes into the sky as it lights on the map, and goes as it is taken, all the way out |
| 2. Rolling out from a world | letting go of its ground, the picture spun by up to 175 degrees at once; at its sun the view swung away at full speed | one turn: slowly off, about 2 degrees a picture, slowly in. The rolls answer at once meanwhile |
| 3. Rolling in past a great hole | five cells said the view was thrown back | nothing changed on the screen: it never was thrown back (below) |
| 4. A roll that ends a flight to a world | the view swung (up to 43 degrees in one picture) to put the world's SUN on the pointer's cell | it lands looking at the world |
| 5. The ground changing colour at once | the law said 90 to 100% of the picture | nothing changed on the screen: the site never showed it (below) |

**One thing is different by design:** rolled out from a world, the world stays in the middle until you step out to its sun. Before, its sun was drawn to the pointer's cell while you still looked at the world.

## The numbers (the laws)
- `0.002`, `0.05`, `0.15/unlit/gulf/before`: up to 149 galaxies, now 0.
- `0.3/burning/out/jump` 101.8 cells, now 1.6. `0.45/fading/out/jump` 52.7, now 0.8. `0.3/young/out/jump` 24, now 3.
- All six lines that were ours are off `known.cjs`.

## Two were the measure
- **3.** The law took how near the galaxy's MIDDLE is for how far in you are. Past the middle, towards a star beyond it, that falls. In the four red cells still looked at one by one, the star followed is nearer in every picture (in `0.3/unlit`: 1548, 1538, 1529, 1513, 1500, 1489, 1480) while the middle goes 18, 14, 16, 28, 39, 50, 58. The law now asks the star followed and the suns on the screen. A plant that throws the view back is caught by it (40 cells). (`0.3/burning/in`, the fifth, was not taken apart; it holds with the new measure.)
- **5.** The laws called the drawing under the engine's own `render`, so COLOURS TRUE was drawn with no way of seeing on. In that state a galaxy past half its life (age 0.51) changes its whole colour set at once. Drawn as the page draws, the picture changes 14%. Not looked at: the same moment with other COLOURS than TRUE, where it may be real.
- With both mended all 726 cells were measured again.

## 6. What still moves on a paused world (found out, not mended)
| Cell | What moves | From |
|---|---|---|
| `0.3/burning/world` (15%) | the view: it is still turning to the world's day side when time stops, so world and stars slide | `flights.ts` `keepDay` (`DAY_TURN`) |
| `0.3/fading/world` (6%) | the gas round the great hole, and the faint clouds: they go by the sky's own clock | `draw-behind.ts` 313 and 371 (`state.clock`), `draw-gas.ts` 248 to 277 (`state.t + state.heldT`) |

`claude/ground-and-clouds` doesn't mend it (13.7% and 6.1%). `claude/one-world-clock` does (4 cells and none), so nothing was built here. The other paused cells were not taken apart. That the drawing lines are the cause is read from the pictures and the code, not proved by switching each off.

## Where it touches other lanes
- `dive.ts` (`one-world-clock`, `mark-and-go`): the few lines in `renderOmega` that hand the sky its galaxies, `skyShown`, one import.
- `check-omega-rolls`: claims 16 and 17 are new; 14 and 15 are left for MARK AND GO. The frame its rule 15 leaves out (landing) can be asked again once both are on `main`.

## Proof
PROOF_HERE

## Not proved, and what to know
- Speed was not judged. **To time:** the gulf of a lit galaxy at `0.45` (the sky's list is made again 1,200 times a cycle), and rolling off a world's ground.
- `check-cyclical-dive` is red here on its speed limit, on plain `main` too (13 ms, limit 12).
- A gas giant left by the wheel tips the view by up to 7.5 degrees a picture as you rise out of its sky, as before: that goes by height, nothing changes hands there.
- Not looked at on the live site or on Windows.
