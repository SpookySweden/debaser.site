# REEFS AND RINGS: strings of islands, from a green peak to an empty ring
Branch: `claude/reefs`, cut from `main` once DRIED SEA is on it (it brings `terrain/drowned.ts` and the reading of a world's age; until then from `claude/dried-sea`). Behind `NEW_KINDS`' neighbour `GROWN.reefs` (new, in `terrain/grown/reefs.ts`), **off**. It waits for nothing else: laws of one place, no pieces.

Luke, 2026-12-23: "i want a way of terrain gen that accounts for natural structures and biology and ecosytems"; of the ten lands (7, REEFS ON SINKING ISLANDS): "i like all". Of the paper: "from afar it even feels map like"; "a lot of visual artificts … detract from the gains of readability".

**What he will see:** on a sea world, from orbit, a string of islands across the open water. At one end a green peak with bare rock on top; the next is lower with a thin pale ring round it; then a small hill in a wide pale lagoon; then only the ring, with sandbanks on it and nothing inside. He can read the age of each off the next. Along warm coasts a pale line runs a little way out, with quiet water behind it. In cold seas none of this: there the old islands simply go under.

## The law
`Temp/living-ground/reefs.cjs` on `origin/claude/laughing-tesla-a81b0e` (`stringsOf`, `isle`, `coastReef`). Take its laws, not its style.
1. **One cause makes the string** (`stringsOf`): a hot place under a floor that drifts over it. It makes one island after another, and each sinks as it is carried away. So along a string only the AGE changes; size and height are each island's own. Up to five strings a world, 6 to 9 islands each, slightly bent, none in step.
2. **Coral stays where the first shore was** (Darwin, 1842). The hill sinks by 0.135 heights an age; the coral keeps growing up to the light where the shore lay when the island was young. Fringe, lagoon with a hill, empty ring: nobody chose which is which.
3. **Only in warm water:** none under 19 degrees, all of it over 23. **Ask the warmth ONCE, at the island's middle:** asked place by place, a line of warmth sliced rings off straight.
4. **The rim** is ragged, low sandbanks on it where it is old, a few passes through it. The hill's valleys cut deeper with age.
5. **Along a warm coast** (`coastReef`): a crest where the floor lies 0.075 deep, never above -0.004, so **no coast moves and no water becomes land.** That depth is read from the ground's own height at a COARSE footprint (0.012). Asked of the fine height it came out as a scatter of dots; now it is a line.

| Bench: strings on 10 sea worlds, coasts on 4 sea and 12 green worlds | |
|---|---|
| The hill, of its island's square, ages 0 to 6 | 15, 9, 5, 2, 1, 0, 0% |
| The lagoon, the same ages | 0, 2, 6, 9, 11, 12, 12% |
| Islands with more hill than the younger one before them | 0 of 138 |
| Coast reef | on 7% of the shallow floor; places that came out dry: 0 |
| Specks (under 8 cells) of a coast's reef, a view 0.2 radians wide | 2 of 20 pieces |
| The same, 0.6 radians wide | **122 of 183** |

**What is wrong on the bench, and yours to better**
1. **Specks from afar:** see the last row. A reef thinner than two cells must not be drawn as dots: from there it is a tint of the shallows, or nothing. Sink it with the footprint, as `drowned.ts` sinks its small islands (`SINKS`, `SUNK`).
2. In water of middling warmth the ring lies under and a dark moat shows round the hill. Let half-warm coral be low and thin, without a moat.
3. The rings are a little too round and all of one size of raggedness.
4. The islands stand in deep sea; where a string runs into a coast nothing settles which wins. Leave out an island whose middle lies over 0.1 above the deep floor.
5. The hills are plain cones with folds. If grown land can take them as ground to rain on, better; not now.

## Which worlds
- **OCEAN and TEMPERATE worlds with sea:** strings (temperate: at most two, only over deep sea) and coast reefs.
- **DROWNED worlds:** no strings. They ARE the end of this story: their hot places died long ago, and their ring islands stand. Don't touch their shape. Their rings take the same inks (reef, lagoon, sand), so that he sees it is one thing at two ages.
- **EYE worlds:** coast reefs only if their ring sea is warm enough by the same number. No other kind.

## Build. Push after each, with a still
1. The strings, in `sampleRaw` after the ground (as `drownedAt` is called), height AND its slope exact, sinking with the footprint. Everybody asks one height: tiles, camera, landing, weather, towns.
2. What lies there: the island's green by its climate (`WHO LIVES WHERE` if it is on), rock on the young peak, SAND on the rim, and one new kind REEF, for the shallows' rim. No colour of your own: until INKS come, the shelf's lightest.
3. The coast's reef.
4. The faults above, in that order.

## Prove (each with a planted fault, seen red; about a minute a check, long ones split and side by side)
- Off: `main`, cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`). On: every world without warm sea or strings the same, sample for sample.
- Age goes one way: no island has more hill than the younger one before it (plant: two ages changed about).
- No reef where the water is under 19 degrees (plant: warmth left out). No ring sliced: each island's rim is met on at least 70% of the directions round it, or on none (plant: warmth asked place by place).
- The coast's reef moves no coastline: the same samples are land with it and without (plant: the crest at +0.004).
- The slope is the height's own (against small differences, as `check-terrain-*` do it).
- No specks: from orbit to 0.02 radians wide, at most one reef piece in twenty is under 8 cells.
- From afar and near the same islands at the same places.
- `check-terrain-*`, the laws check, `npm run verify`.
- **A fresh clone of the pushed branch, your checks run THERE,** before READY (`git add -f` for new files under `Temp/`). **A build with the switches ON** (`node Temp/switch-on.cjs`, on `main`), a start, a look; off again for the last commit. Say so in the report.

**Time.** Luke's laptop: 16.7 ms a picture at 600 x 323. A sample asks some 40 islands: throw them out by one distance first, keep a world's list. The coarse height is a second question of the ground: ask it only where the fine one lies between -0.2 and 0. Leave a `laptop.cjs` for the coordinator (a sea world: orbit, a fall of 3 s, a slow drag; on and off).

**Film:** 40 s, `-crf 16`, under 25 MB: a sea world from orbit, down to a string, along it from the peak to the empty ring at one height, then low over a lagoon; then a warm coast. Four stills first. Ask of each: could he tell which island is the oldest?

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md`, the reports of DRIED SEA and WHO LIVES WHERE in `docs/lanes/`. Only `+ - * /`, `floor`, `sqrt` and the world's own noise in what decides land (the bench uses `exp`, `log` and powers: small tables instead; `cos` and `sin` only to lay the islands once, rounded to whole millionths); no draw from a world's `random()`. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code. Red twice on the same thing: last commit STOPPED. Don't end your turn while a test still runs. Read `docs/lanes/reefs/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/reefs/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **REEFS READY**.

# From the coordinator (2026-12-24)
- **Your base stands:** `claude/land-by-rain-3` is finished (4ec7cb3a), `claude/dried-sea` too (f194d977). Begin from what your brief names. Another lane, `claude/lands-together`, joins rain, dried sea, dunes, thirst and fire on one branch; its commit **LANDS TOGETHER BASE** comes within some hours. If it stands before your last piece, merge it in and end on it; don't wait for it.
- **New kinds of ground go at the end of `BIOMES`,** never counted by hand: others add theirs at the same time.
- **ONE LAND AT EVERY HEIGHT** (Luke: "when zooming in a lot of structure changes and pops in"): what is large enough to be seen from a height is there, same place, same kind, at every lower one; small things are a tint first and grow in evenly. An edge means something: no border because of a height or a tile's depth. A claim over a fall from orbit to the ground, with its plant.
- Luke's laptop decides at 384 x 216: 16.7 ms a picture for everything. Tiles are made by helpers, and a busy helper slows his page by a third. Leave a `laptop.cjs`.
- Look yourself at full size, near, standing and from orbit, before you report; say what is worse than before. Artifacts spoil a picture for him.
- `node Temp/switch-on.cjs` for one build and start with the switch ON; new files under `Temp/` with `git add -f`; your checks in a fresh clone before the end; `FEEDBACK.md` beside this brief on `main`, if it is there, whenever you push. Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED.
- Done, off: the last commit's subject starts with exactly **REEFS READY**.
