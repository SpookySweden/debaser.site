# WORLD PASTS: one great event for each world, out of its own past
Read `docs/land-goal.md` first; it stands over this. Branch `claude/world-pasts` from the newest `claude/round-ground`; back into the line through its keeper (`docs/lanes/the-line`). No database.

**What one will see.** A dead world with a face. One ball has a round basin a third as wide as itself, a dark flood in it and pale rays over half the world. The next is cracked from pole to pole. The next is grey, pocked and dull, and that is right too. And who flies down stands under the basin's wall.

**Why.** Fifty worlds from orbit were laid side by side and shown to somebody who didn't know them: **8 of 50 known again, 25 mistaken for another, 19 with a near twin.** The three remembered best have one large thing each: a great crater, two islands in an empty sea, a dark cap. The rest differ by paint and hardly by what happened to them.

**Where it comes from (read in the code).** `terrain/planet.ts` `craters` gives every airless world the same past: the same share of places hit (`craterDensity` 0.85), the largest crater never over 0.11 of the radius, whatever its size, age or neighbours. And every world is made with `age` 0.5, though `hue.ts` `hueAge` has long told each sun an age.

**Yours:** a new `terrain/past.ts` (which events, where, how deep) and `terrain/round/paper-dead.ts` (the inks of a world without water), its checks. Shared, few named lines each: `planet.ts` (`makeWorld`, `sampleRaw`), `biome.ts`, `round/paper.ts`. `claude/climate-first` holds `kindOf` and `biome.ts`' warmth: don't touch those.

## 1. Kept
- Everything behind `PASTS.on`, **off**: every world as it is, to the last bit.
- `temperate:8` and `temperate:2` don't change by a cell, on or off: `KEPT_WORLDS`, one list with `claude/climate-first`; who comes first makes it.
- **The colours stay.** The owner asked for colourful worlds. An event changes light and dark and the kind of ground, never a world's own hue (its mean hue within 10 degrees of today's).

## 2. The causes, and what each leaves
Ask for causes, **never for the name** `airless`: that name may soon come from elsewhere.

| Cause | What it leaves | From orbit | As land |
|---|---|---|---|
| **Hits**, more the older the ground; many small and few great, as their sizes truly fall | **a basin**, the great ones with two or three rings | a round thing 0.2 to 0.9 of the radius | wall, terraces, a flat floor, a peak or a ring in it |
| the last great hit, if it is young | **rays** and a bright rim; dust and small hits dull them (on the Moon some are still seen after 800 million years) | pale lines over half the ball, from one point | blocks and strings of small craters pointing home |
| **Heat inside**: the larger, the longer | **a dark flood**: fills what lay low when it came, first the great basins, mostly where the crust is thin, so on one side | dark smooth ground with few craters, for it is younger | a plain, drowned rims standing out of it, a shore |
| heat under a crust that never moved | **one great fire mountain**, or a swelling with **a crack** a quarter of the way round | a dark cone; a black line | a slope without end; a gorge 7 km deep |
| **Cooling**: the whole ball shrinks | **scarps**, lobed, hundreds of km long, running through older craters | thin curved shade lines in one light | a wall of 1 to 3 km |
| **Kneading** by a near neighbour, a great moon or its sun | long arcs of cracks, heat again | a net on one side | trenches side by side |
| **Poles that never see the sun, or one face always turned away** | frost where it stays cold for good | a white or dark cap with an edge | ice in the shade of the walls |
| **Thin air** | belts of sand and streaks behind craters, down the wind | pale and dark tails all one way | dunes |

- **In the order they happened.** A later thing covers or cuts an earlier: flood over crater, scarp through flood, rays over all. One list for each world, oldest first; that list IS the past, and can be told in words.
- **One great, few middling, or none.** The number of hits comes out of the ground's age and size, then their sizes out of the law. Some worlds get nothing: leave them dull. **If too few have a face, a cause is missing or wrong. Never turn up a die to meet a count.**
- **The seed says only what no cause can:** where a hit fell, and when.
- **What is there to work with** (263 airless worlds of the plain universe, counted): 1.75 to 4.5 Earths wide, so all large and long hot inside: floods and scarps should be common · ages 0.05 to 0.85, one for each sun · 182 with a giant in their system · 33 with moons · 5 with one face to their sun. Look up how sizes fall, how deep a basin of a size is, how far rays reach, how long they last, how far a world shrinks (for Mercury the reckonings run from 1 to 7 km); write each source beside its number. A heavier world has lower walls.

## 3. The hand
Paper from the start, so that nothing is made twice: `docs/lanes/ball-and-map` (hard edges, three lights, shade an ink of deep blue, no soft spots, no dots). Six inks at the most, all from the world's own colour at fixed steps of light: **HIGH GROUND, DUST, FLOOD (darkest), RAY (lightest), FROST, ROCK** on walls. No sea and no sheet of air: the shade is the loudest thing, long at the edge of night.
**One land at every height.** The event is in the height and in the kind of ground, so whoever asks gets it: ball, map, wall. Below that the moon's ground has a bench already (`docs/lanes/valley-3`, A MOON WITHOUT AIR): not yours now.

## 4. In this order, a push after each
1. **Within two hours: one still.** One airless world from orbit with a basin, a flood in it and rays, beside itself today, near-black. Is it a place one wants to go to?
2. **Numbers:** over the 690 worlds with ground, how many got what and from which cause, how many none.
3. All causes for worlds without air, then **the same fifty** (section 5).
4. The way down: from orbit onto the wall, 12 seconds.
5. Metal and ice worlds. 6. Worlds with air: what rain leaves of a past, a round bay, a ring of hills, one great fire mountain.

## 5. The same fifty again
`Temp/fifty-worlds/` on `claude/fifty-worlds`: `draw.cjs` draws them (every fourteenth of 690, same place, light and distance), `sheet.cjs` lays the sheet and counts twins. Before and after side by side, no names on it, on your branch. **Push it with FIFTY in the subject; it is shown to two who don't know the worlds, not by you.** Hoped for, together with `claude/climate-first`: 25 of 50 known again, fewer than 8 with a twin. A hope to judge by, never a number to steer to.

## 6. The proof (`Temp/check-world-pasts.cjs`, each with its fault planted and seen red)
| Claim | Fault |
|---|---|
| Off: 200 worlds to the last bit. On: the two kept ones too | the list empty |
| The same world twice, asked in another order, to the last bit | a throw that hangs on what was asked before |
| Older ground has more craters; a flood fewer than the land beside it | the flood laid under the craters |
| Of all hits, those twice as wide are as many fewer as the law says, within what chance allows | all of one size |
| Take a world's heat, its neighbour or its age away: the thing that came of it is gone | an event dealt without its cause |
| 100 rims: where the ball shows one from orbit the land has its wall, within two cells, and as high | an event in the ink only |
| A later thing covers an earlier at 200 crossings | the list turned round |
| No line of `past.ts` asks for a name | one that does |

**Cost:** the list once a world, under 5 ms in the helper; a height no more than 5 in 100 dearer (an event is one distance and one table; far from it, nothing); in a picture nothing.

## Rules
`AGENTS.md`, `.claude/rules/core.md`, `art.md`. All proof on your own machine or GitHub's computers (`docs/sessions.md`, "The fleet"), about a minute a check, split and side by side. Only `+ - * /`, `floor` and `sqrt` in what decides land. Read `FEEDBACK.md` here at each push. Films and stills stay on your branch (`docs/lanes/README.md`). The repository is public: no names, no private paths, no quotes. Never push `main` or `claude/round-ground`, no pull request. `REPORT.md`: "Kept: ...", "Better: ...", then what isn't right. Last commit: `WORLD PASTS READY`.
