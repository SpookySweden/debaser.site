# CANYONS IN BEDS: dry land cut in steps
Branch: `claude/canyons`, cut from `claude/land-by-rain-3` once it is READY, newest `main` merged in. Behind `GROWN.beds` (new, in `terrain/grown/strata.ts`), **off**. The SHAPE waits for nothing else and can run beside ICE (each its own file; both hang a last step on a piece: agree on one hook in `pieces.ts`, whoever comes second takes the first one's). The COLOURS in the cliff wait for the new ground (THINK GROUND's one brief): until then the cliffs show by light alone, on the readable ground.

Luke, 2026-12-23, on beds in the rock: **"C"**: colour only where the land is really cut. His sheet 3, A RIVER SAWS THROUGH LAYERS; "i like all". Of the paper before: "lacking some substance"; "in the messiness of before your brain could render more detail". And what the ground designers found in it: twelve equal ribbons round a hill read as cake.

**What he will see:** sand worlds and the dry sides of green ones get flat-topped mountains with one great cliff round them, and here and there a low one; a river from far away in a narrow deep cut, its side streams falling to it; the same bed at the same height on both banks and round every hill. Where it rains the hills stay round.

## The law: two causes, each a last step that no rain reads
`Temp/living-ground/canyon.cjs` on `origin/claude/laughing-tesla-a81b0e`, tried on YOUR base's own land (`canyon.sh` runs it).
1. **The cut** (`cut`). A river that brings its water from afar into a dry land saws down by its own water; the sides get no rain and hardly give way. So the cut is deep and narrow where it is dry, and there is none where it rains. No bed lies higher over the next one down than its own fall allows, so side streams follow the great one. Never deeper than 0.36 under the land, never under the sea.
2. **The beds** (`bedsOf`, `drawn`). **The height is drawn through one rising curve:** slow through soft beds, steep through hard ones. A curve of the height alone, so it makes no joint and turns no water round, it runs level round every hill by itself, and it is as sharp as the eye is near: ask it for each sample of a tile, never in the piece.
   - Few and unequal, by the world's seed: a great hard bed after 0.1 to 0.16 of soft (three quarters of that climb is its cliff), then a low one after 0.05 to 0.09. Never a row of equal steps.
   - All beds tilt by 0.05 up or down, very slowly over the ground.
   - Whole where rain (`climateAt`'s wetness) is under 0.16, none over 0.30, none in hard frost.
3. **`of(height)`** gives a bed's number, hard or soft, and its ink: cliff and colour come from the same number and can't disagree. Colour only where the drawn land is truly steep; flat ground keeps one ink, whatever bed lies under it.

| Bench, on `land-by-rain-3`'s land, 12 worlds of each kind | Sand worlds | Green worlds |
|---|---|---|
| Rock lies bare (rain under 0.23) on | 81% of the land | 35%, on the dry sides |
| Joints before the blend, one in a hundred over: the land; with cuts; with beds | 0.091; 0.093; 0.103 | 0.092; 0.129; **0.186** |
| Water running up in a cut bed | 0 of 2874 | 0 of 2335 |
| Cliffs that stand in hard beds | 80% | 75% |
| The cut, for one piece | 4 ms (fleet) | 3 ms |

**What is wrong on the bench, in this order, and yours to better**
1. **Thin contour lines on the plain:** a bed that crosses nearly flat ground leaves a step one or two cells high that winds about for miles. That is the very line that was thrown out of the paper. Not cured. My first thought: the beds come in only where the land falls broadly (read some 0.02 radians wide), from none on a plain to whole on a mountain's side; take care that this going-over makes no hollow. If a line is still left, the drawing must drop every step under three cells tall.
2. **Green worlds:** a third of the land in cliffs is too much, and the joints there are worse. Dry foothills yes, high ranges no: LAND BY RAIN's own `range` can hold the beds back.
3. Hills in dry land have more round knobs than table mountains should: the curve flattens tops only where a hard bed is near them.

## Build. Push after each, with a still from standing height
1. The beds alone, on sand worlds: slope and all (the slope is the curve's own steepness times the land's). Everybody who asks the height gets the drawn one: tiles, camera, landing, weather, towns, rivers' lines.
2. Point 1 of the list above, before anything else.
3. The cut, with its side streams; the river's line on its floor, green only as WHO LIVES WHERE has it.
4. Green worlds' dry sides.
5. **Who makes the walls** (settled with THINK GROUND): on bare rock the beds do, elsewhere the new ground's own steps; where rock goes under soil the wall sinks in over a tile's breadth, never both on one hill.
6. For the new ground: `bedAt(place)` with number, ink, hard or soft, and whether the rock is bare there. No colours of your own.

## Prove (each with a planted fault, seen red; about a minute a check, long ones split and side by side)
- **FIRST, before anything is built on the beds: no line on a plain that isn't a wall one could stand against.** Every step the beds make is at least three cells tall in the picture where it is seen, or it isn't there; and where the land falls broadly by less than 2 heights a radian (read 0.02 radians wide) not a sample has moved. Counted from a third of a radian up as well as from standing height. (Plant: the beds let in everywhere, as on the bench.)
- **How much may be cliff:** at most 5% of a green world's land, and at most 15% of a sand world's. (The bench had 16% and 12% of the ground in chosen places, not of whole worlds: measure whole worlds, twelve of each. If 5% leaves green worlds without one good canyon, say so with a still; don't move the limit.)
- Off: the base, and `main` with all switches off, cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`).
- The curve never falls and never leaves the land by more than 0.16, on 200 seeds (plant: one bed turned round). Water runs down in the drawn land wherever it ran down before.
- A bed is met at the same height, less its tilt, on both sides of a canyon and round a hill.
- Joints after the blend: no step across one steeper than the steepest in open ground beside it; sheer cliffs count by how far they stand aside, not by height.
- The same place the same, from orbit to the ground: no cliff moves aside by more than two samples of the coarser land.
- Where it rains over 0.30 not a sample has moved.
- LAND BY RAIN 3's own checks, `check-terrain-*`, the laws check, `npm run verify`.
- **A fresh clone of the pushed branch, your checks run THERE,** before READY (`git add -f` for new files under `Temp/`). **A build with the switch ON** (`node Temp/switch-on.cjs`, on `main`), a start, a look; off again for the last commit. Say so in the report.

**Time.** Luke's laptop: 16.7 ms a picture at 600 x 323. Nothing in a picture; a sample asks one short list. Leave a `laptop.cjs` for the coordinator (a sand world: orbit, a fall of 3 s, a slow drag; on and off).

**Film:** 40 s, `-crf 16`, under 25 MB, BEFORE beside NEW: a sand world from orbit, down along a great river, low through its cut, standing under a cliff; then a dry side of a green world. And four stills, pushed as soon as they stand. Ask of each: is it a place, or a cake?

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md`, `docs/lanes/land-by-rain-2/REPORT.md` and `land-by-rain-3/REPORT.md`. Only `+ - * /`, `floor`, `sqrt` and the world's own noise in what decides land (the bench uses powers: small tables instead); no draw from a world's `random()`. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code. Red twice on the same thing: last commit STOPPED. Don't end your turn while a test still runs. Read `docs/lanes/canyons/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/canyons/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **CANYONS READY**.

# From the coordinator (2026-12-24)
- **Your base stands:** `claude/land-by-rain-3` is finished (4ec7cb3a), `claude/dried-sea` too (f194d977). Begin from what your brief names. Another lane, `claude/lands-together`, joins rain, dried sea, dunes, thirst and fire on one branch; its commit **LANDS TOGETHER BASE** comes within some hours. If it stands before your last piece, merge it in and end on it; don't wait for it.
- **New kinds of ground go at the end of `BIOMES`,** never counted by hand: others add theirs at the same time.
- **ONE LAND AT EVERY HEIGHT** (Luke: "when zooming in a lot of structure changes and pops in"): what is large enough to be seen from a height is there, same place, same kind, at every lower one; small things are a tint first and grow in evenly. An edge means something: no border because of a height or a tile's depth. A claim over a fall from orbit to the ground, with its plant.
- Luke's laptop decides at 384 x 216: 16.7 ms a picture for everything. Tiles are made by helpers, and a busy helper slows his page by a third. Leave a `laptop.cjs`.
- Look yourself at full size, near, standing and from orbit, before you report; say what is worse than before. Artifacts spoil a picture for him.
- `node Temp/switch-on.cjs` for one build and start with the switch ON; new files under `Temp/` with `git add -f`; your checks in a fresh clone before the end; `FEEDBACK.md` beside this brief on `main`, if it is there, whenever you push. Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED.
- Done, off: the last commit's subject starts with exactly **CANYONS READY**.
