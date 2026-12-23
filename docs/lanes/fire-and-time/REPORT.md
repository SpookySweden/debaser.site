# FIRE AND TIME, steps 1 and 2: what was done

The law of one fire, the woods' past, and the helper that works it out are there and proved. **Nothing is drawn yet**: on today's ground old and young wood share one ink.
**The switch is `GROWN_FIRE.on` in `terrain/grown/fire.ts`, and it is off** (it also needs `GROWN.on`). Off, nothing of it runs and its helper is never started.

**To look at: `eight-moments.png`.** One square of a real world from straight above, before a stroke of lightning and up to 12 minutes after it. Orange burns, black has just burnt, then pale grass, light young wood, dark old wood (blue-green: needle wood). The stepped edges between two greens are this bench's, not the site's.

## How it works
| File in `terrain/grown/` | What it does |
|---|---|
| `fire.ts` | the law: a record in, the step each cell catches out. All at once (`atOnce`) or a step at a time (`Stepper`). No picture, no clock, whole numbers only. **This is the file THINK PLANET HAND shares.** |
| `fire-past.ts` | the sky: dry spells, lightning, and what each fire found of earlier ones |
| `fire-land.ts` | the grown ground as a fire's cells, read 16 x 16 at a time, only where a fire comes |
| `fire-thread.ts`, `.worker.ts`, `fire-boot.ts` | the helper and the page's side of it |

`globe.ts` has one line for it; `rivers.ts` and `subrivers.ts` only let more of their own names be read.

## Where I left the brief, and why
1. **The past has no beginning.** The bench began at one moment, 960 before the cycle, and lived through all of it: dearer the later you come (a cycle may be 180 minutes long). Now each fire is settled in four rounds, on nothing but the 2,000 seconds before it and the countries next to it. Coming at 100 or at 3,500 costs the same.
2. **So no kept marks every 600 seconds.** The page holds the fires themselves, each with its cells and moments, for a span about now. Any moment in it, forwards or back, is laid out from those; going on costs only new fires, and a fire is known at least 30 seconds before it starts.
3. **Nothing burns while still black.** The bench had 3.4% burnt again too soon. The third round makes it none between neighbours.
4. **A fire tires** in its last 14 seconds and beyond 84 cells, instead of stopping dead at a time and a distance.
5. **A country's dryness is partly its own.** With one spell for a whole region every wood in it burnt within ten minutes on dry worlds (14% old at the worst moment; now 44%).
6. **The sky's cells aren't the mean of 16 places.** Reading all 16 takes 5 seconds a country. Kinds, damp and height come from every eighth cell, rivers and brooks from their own lines. For the hand's land, where the 16 are there already, the mean is right.

FEEDBACK's points: a step of 4/90 s, no sine, many starting cells, a fixed dryness of 0.85 and the record's own wind for all but the sky, the ground taken as it was at the fire's own moment (`Land.page(country, at)`), a hand's reach of 48 cells: all in.

## What it costs (this cloud machine, alone, one helper, nothing kept from before)
| | First working cut | Now |
|---|---|---|
| The country under him: middle, worst | 0.40 s, 1.47 s | **0.1 s, 0.4 s** |
| Thirty countries in view, their neighbours shared: middle, worst | 2.2 s, 4.3 s | **0.7 to 0.8 s, 1.5 to 1.9 s** |
| One country's ground, read in full | 85 ms | 47 ms |
| A picture's own share on the page | | 0.01 ms |

(Not the same measure throughout: half as much lightning is part of the gain, and "now" has one world more. The bench's 0.8 s for one country had left out reading the ground.)
Reading the ground was 85% of it, so that is what was cut. The country under him runs without a rest; everything after it rests twice as long as it works, so thirty take some two to six seconds on the clock. It starts below 2 radii over the ground, does nothing while the view flies, and sleeps when all is there. Until it answers, all wood would stand old.
**For the laptop:** `node Temp/fire-and-time/arrival.cjs 0,1,2,4,5`.

## The proof
`node Temp/check-fire-and-time.cjs`: 16 claims in about a minute; `--plants`: 17 planted faults, each seen red.
| Claim | Found |
|---|---|
| At once and a step at a time | the same on 50 of 50 fires, 140,453 places, rain on 25, 8 over a cube's edge |
| A moment asked for alone, lived through, run back to, at 100 and 3,500 | the same, 12 of 12 |
| From three sides, and in a helper made from a copy, 40 s later | the same, 24 of 24 (with five times the lightning) |
| Drawn water | 0.44% of 15,535 burnt cells can't be reached over dry ground (limit 0.5%); none lies under water |
| Two waters that meet at a corner | no leap; wet ground: a fire of 2 cells, in dry wood 6,393 |
| Borders | a fire stops at 1.3% of the lines between countries, 1.0% at a cube's edge, 2.0% anywhere else |
| Old wood, 11 worlds (a twelfth had no place green enough), a whole cycle, squares of 3 x 3 countries | 76 to 94% on the middle moment, never under 44% |
| The largest fire | 5.1% of a square 0.1 wide |
| Burnt again while black; single cells left standing | none; none |
| A front of ninety cells on ground too damp to burn | does not get through (a number for each cell: it does) |

**Nothing else moved** (switch off, against `main` at e06adb5f):
- `same-sky.cjs`: all 1604 pictures in 27 scenes the same, STARFIELDPLUS among them.
- All 11 `check-terrain-*`, `check-starfield-terrain`, `check-starfieldplus-worker` and `check-who-lives-where` hold; that one with this switch on too (17 claims).
- **The laws check in real browsers:** 726 cells, 16 red and all of them on the known list, none new.
- `npm run verify` passes (in a fresh copy `npx next typegen` has to run before it).
- **A build with both switches on** starts and draws without an error (`switch-on.cjs`). Then, in a real browser down on a green world of OMEGA (`Temp/fire-and-time/drive.cjs`), the helper started and all 32 countries answered.
- **A fresh clone of the pushed branch:** my checks hold there (75 s), and the picture comes out the same to the byte.

## What looks wrong, or isn't proved
- **Fires are rather round** where nothing stops them: a disc with a ragged rim, longer down the wind but not by much. Brooks give them their shape. The wind's number (`WIND`) is the one to raise if Luke wants tongues.
- **Old wood is more than the brief's 40 to 85%** on wet worlds (up to 94%): little burns there. `SPARKS` in `fire-past.ts` raises it for all, and dry worlds then fall under 40%.
- **World 1 of the twelve hardly burns.** Its woods are cut small by brooks.
- Cells are smaller near a cube's corners, so scars are too, by up to a half.
- The law is whole numbers, but the ground under it isn't: `biome.ts` and `planet.ts` use sines and powers. A cell right on a limit could read otherwise in another browser. I saw none, and tried only one browser and Node.
- Only the levels up to 11 count: the finest brooks, drawn only from the ground itself, stop nothing.
- Not tried: the laptop; a world whose SPIN or AXIS is edited (it asks afresh, by the code); fires on a hand's land.
- In a real browser I saw the helper start and all 32 countries answer, on one green world. That says nothing of how it looks.

## For step 3
`firePast.now.ground(country, step)` gives a country's fires (`Told`), `groundAt` lays them out for a moment, `standsAs(kind, age)` says what stands there. `changes` goes up with every answer.
No free models or helpers were used.
