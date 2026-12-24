# ICE: where it lies, and what it left
Branch: `claude/ice`, cut from `claude/land-by-rain-3` once it is READY, newest `main` merged in. Behind `GROWN.ice` (new, in `terrain/grown/ice.ts`), **off**. It waits for nothing else; it meets DRIED SEA, THIRST and LEAF COLOUR nowhere.

Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"; of the ten lands: "i like all". His sheet 5, ICE CARVED IT AND LEFT LAKES. Standing: "artifacts detract from the gains of readability".

**What he will see**
- **On ice worlds** (105 of them: more than sand and ocean worlds together; none has grown land today): white domes of ice over the plains, tongues between bare peaks, and wide valleys the dry wind keeps free of snow, in the world's own rock colour.
- **On green worlds** (156): in high country tongues of ice that come down between the peaks and end in a meadow, a river running from their foot. Lower down, where a colder time had ice too: wide valleys with level floors, long lakes, a wall of rubble where the tongue once ended.

## The law: one book for all ice
Read `Temp/living-ground/ice2.cjs` on `origin/claude/laughing-tesla-a81b0e`, tried on YOUR base's own land (`other-round.cjs` lends it the pieces; `ice.sh` runs it).
1. **The book** (`budget`). Snow stays where it is cold and wet. The sun takes what is over 0 degrees, the dry wind takes from the driest ground. What is over runs down the rivers' own ways (`rec`), and is used up lower down: there the tongue ends. Nothing says where a tongue should be.
2. **Two climates.** Today's gives the ice that LIES. One 9 degrees colder gives the ice that CARVED.
3. **A frozen world has little snow but keeps it for ages:** there snow is counted by the world's own mean, and the driest four tenths are swept bare (`skyOf`).
4. **Carved** (`wideOf`, `deepOf`): under the river's old way a floor nearly level, wider and deeper with more ice, and sides that steepen. As a tongue is used up it cuts less, so its bed rises again toward its end: **a long lake by itself.** No lake is put anywhere.
5. **How thick it lies:** thickness times the steepness of its surface is one number everywhere (Nye 1951), worked out from the tongue's end upward. From that alone a plain gets a dome and a valley a tongue with a steep snout.
6. **A last step on each piece, after its rain.** Rain and rivers never read the iced land: pieces hand down the ground BEFORE ice, or a valley would be cut twice.
7. **GREAT ICE BELONGS TO THE COARSER PIECE.** A trough with a floor wider than 0.0052 radians is carved and filled in REGION; COUNTRY takes over how far it went down and how thick the ice is, and adds the small ones. COUNTRY's margin is too narrow for a great trough. Without this rule one joint place in a hundred was over 0.51 apart.

| Bench, on `land-by-rain-3`'s land (67474514 or a little later), 12 worlds of each kind | Ice worlds | Green worlds |
|---|---|---|
| Ice lies on so much of the land | 60% | 13% (11 to 20) |
| Once lay on | the same | 23% (19 to 53) |
| A valley 0.05 over its floor, the same places before and after | 0.006 to 0.007, then 0.017 to 0.022 radians | 0.005 to 0.009, then 0.017 to 0.019 |
| Lakes in four pieces, all level | none (all frozen under) | 7 and 15 (two looks) |
| **Joints before the blend, mean; one in a hundred over** (without ice) | **0.012; 0.19 (0.05)** | 0.013 to 0.017; 0.11 to 0.15 (0.07 to 0.15) |
| Ice for one piece, on the fleet | about 90 ms, plain code | about 75 ms |

**What is wrong on the bench, and yours to better:** the joints on ice worlds (four times the land's own); few lakes, so the falling-off toward a tongue's end may want to be sharper, or the rubble wall higher; dark specks in the white where rock comes through in single places; edges of thin snow that run dead straight for a way; the time.

## Build. Push after each, with a still
1. **Ice worlds get grown land:** `ice` into `KINDS` (`pieces.ts`). Its rain is small: see that valleys still come out. A still without any ice.
2. **The book and what it carved,** green worlds first. Lakes are the hollows of the new ground, level, each with one way out; the river's line runs through and on.
3. **The ice that lies:** height is ground plus ice for everybody who asks (camera's floor, landing, weather, towns). Under ice no river is drawn; one begins at each snout.
4. **What it is:** kinds that are there: ICE where a tongue lies thin and low, SNOW over it higher up, ROCK where steep, TUNDRA by the snout, COLD DESERT where the wind sweeps. The table's own snow line (`biomeAt`: under -12, or high and under -3) gives way where this law speaks, or two snow lines cross. A frozen lake is SEA ICE as today.
5. **Clean:** no piece of rock in snow or snow on rock under 16 samples unless it is steep; a snow edge follows the ground, ragged by a noise fixed to the place.
6. **If all is green and time is left:** frost cracks on flat frozen bare ground: `pan.cjs`' plates on this branch's bench (or DRIED SEA's own function, if it has landed), all of one size. Its own commit.

## Prove (each with a planted fault, seen red; about a minute a check, long ones split and side by side)
- Off: the base, and `main` with all switches off, cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`).
- The same place the same, in any order, in a helper and on the page. Pieces hand down the ground before ice (plant: the iced ground handed down).
- Joints: after the blend no step across one steeper than the steepest in open ground beside it, on ten worlds of each kind (plant: great ice carved in COUNTRY).
- By the same water a valley that held ice is at least twice as wide 0.05 over its floor.
- Every lake level, with one way out, none on a slope. No river under ice, none that begins or ends in nothing.
- Ice never ends in the open but where its book is used up, at the sea, or at a wall of rock. Its surface falls all the way to its end (plant: thickness from the ground's slope and not its own).
- Warmer by 3 degrees: less ice on every world; colder by 3: more.
- LAND BY RAIN 3's own checks, WHO LIVES WHERE's if it is in, `check-terrain-*` (snow's too), the laws check, `npm run verify`.
- **A fresh clone of the pushed branch, your checks run THERE,** before READY (`git add -f` for new files under `Temp/`). **A build with the switch ON** (`node Temp/switch-on.cjs`, on `main`), a start, a look; off again for the last commit. Say so in the report.

**His eyes.** Ice worlds are the brightest ground there is: SOFT SNOW's limits hold (0.7 to 0.8 of white's light near the ground), and shade in snow must be plainly darker, or a white world has no shape.

**Time.** Luke's laptop: 16.7 ms a picture at 600 x 323. Nothing in a picture. A piece may take a third longer than its rain alone; if it takes more, say by what. The bench's dear part is laying each trough down cell by cell: walk along the river every second sample instead. Leave a `laptop.cjs` for the coordinator (an ice world and a green range: orbit, a fall of 3 s, a slow drag; on and off).

**Film:** 40 s, `-crf 16`, under 25 MB, BEFORE beside NEW: an ice world from orbit, down over a dome to a dry valley, standing at the ice's edge; then a green range, down along a tongue to its snout and on to a long lake. And four stills, pushed as soon as they stand. Look yourself first: which of the two would you rather stay in?

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md`, `docs/lanes/land-by-rain-2/REPORT.md` and `land-by-rain-3/REPORT.md`. Only `+ - * /`, `floor`, `sqrt` and the world's own noise in what decides land (the bench uses powers: small tables instead); no draw from a world's `random()`. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code. Red twice on the same thing: last commit STOPPED. Don't end your turn while a test still runs. Read `docs/lanes/ice/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/ice/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **ICE READY**.

# From the coordinator (2026-12-24)
- **Your base stands:** `claude/land-by-rain-3` is finished (4ec7cb3a), `claude/dried-sea` too (f194d977). Begin from what your brief names. Another lane, `claude/lands-together`, joins rain, dried sea, dunes, thirst and fire on one branch; its commit **LANDS TOGETHER BASE** comes within some hours. If it stands before your last piece, merge it in and end on it; don't wait for it.
- **New kinds of ground go at the end of `BIOMES`,** never counted by hand: others add theirs at the same time.
- **ONE LAND AT EVERY HEIGHT** (Luke: "when zooming in a lot of structure changes and pops in"): what is large enough to be seen from a height is there, same place, same kind, at every lower one; small things are a tint first and grow in evenly. An edge means something: no border because of a height or a tile's depth. A claim over a fall from orbit to the ground, with its plant.
- Luke's laptop decides at 384 x 216: 16.7 ms a picture for everything. Tiles are made by helpers, and a busy helper slows his page by a third. Leave a `laptop.cjs`.
- Look yourself at full size, near, standing and from orbit, before you report; say what is worse than before. Artifacts spoil a picture for him.
- `node Temp/switch-on.cjs` for one build and start with the switch ON; new files under `Temp/` with `git add -f`; your checks in a fresh clone before the end; `FEEDBACK.md` beside this brief on `main`, if it is there, whenever you push. Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED.
- Done, off: the last commit's subject starts with exactly **ICE READY**.
