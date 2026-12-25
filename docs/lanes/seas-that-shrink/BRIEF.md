# THE SEAS THAT SHRINK: dried seas on sand worlds, come upon by oneself
Branch: `claude/seas-that-shrink`, cut from `claude/land-by-rain-3` once it is READY, with `claude/dried-sea` and the newest `main` merged in. Behind `GROWN.seas` (new, in `terrain/grown/seas.ts`), **off**. If DRIED SEA isn't READY yet, begin all the same: steps 1 to 3 don't need it.

Luke, 2026-12-23, on which land comes first: **"i like the dried and cracked sea, but i like all."** SALT worlds are 10 in 320 systems: he would have to be taken to one. Shown the bench's picture and told the price (a third of the sea floor on sand worlds falls dry, coasts change there), he said: **"Yes, let them".** **What he will see instead:** on every sand world some of the blue seas have sunk. Round a smaller, darker water lies a wide floor of cracked mud, a white rim, and where hardly any water is left a pink one. From orbit about ten such places a world. On green worlds a few inland seas in dry country; the oceans stand.

**Tried and thrown away:** that seas once stood HIGHER. Measured on the grown land (`seas.cjs`): 0.4% of the land laid bare, seen from orbit on 6 of 24 sand worlds. Don't build that.

## The law: a sea is as large as what it is paid
Read `Temp/living-ground/seas2.cjs` on `origin/claude/laughing-tesla-a81b0e` (`seasOf`, `moved`); its picture shows each world before and new. How far a sea falls hangs on one curve set by hand: how much more the sun takes where it is warmer.
1. **Each sea's book.** It gets the rain on all land that drains to it (the river net knows) and the rain on itself. It loses to the sun by its size and its warmth. How strong the sun is comes from the world: **all its seas together lose as much as they get.** So a sea in dry country is paid too little, and one in wet country too much.
2. **What runs over** goes to the world's great ocean, where it has one (over half of all its sea). That one is the world's level and never falls. Sand worlds have no such ocean mostly: there each sea stands alone.
3. **A sea paid too little falls** until its surface is as large as it can pay for. The shape of its own floor says how low that is. Paid under a fiftieth: gone, a pan.
4. **How much water is left gives the colour:** a third or more, blue still, with a thin pale rim; to a tenth, brine, darker and greener, a white rim; under a tenth salt falls: white, then pink, then red, as DRIED SEA has it.

| Measured on the bench | Sand worlds, all 45 | Green worlds, 40 | Ocean worlds, 10 |
|---|---|---|---|
| A dried sea seen from orbit (0.04 radians across or more) | on 45, about 10 a world | on 30, about 2 | on none |
| One of the salt kind among them | on 37 | on 12 | on none |
| Sea floor laid bare | 32% | 1% | 0 |

## The one trick that keeps everything else right: MOVE THE HEIGHT, NOT THE WATER
Half the code asks "is the height under 0?" for the sea. So the water stays at 0 everywhere, and the ground is moved (`moved`, one rising curve of the height alone):
- a sea's floor above its fallen water comes out dry: 0 at the water, 0.012 at the old shore;
- land by the old shore rises by as much, fading to nothing at a height of 0.08; above that nothing moves;
- what still lies under water keeps its depth under the new surface.

How far each sea has fallen is kept on the world's net (6 x 96 x 96), carried three cells past its shore and read smoothly between cells. On the bench: walked in 240,000 steps over three worlds no step grew by more than 0.004, and the curve never falls. So water still runs down where it ran down, and now on across the floor to what is left of the sea.

## What the code you stand on does to this (read by the thinker in `land-by-rain-3` aaddeec1 and `dried-sea` c21e20b7; not run)
1. **The climate must not see the new shore, in ANY thread.** `meansOf` (`biome.ts`) samples heights to know where sea is, and keeps its answer by the world OBJECT. A helper gets a copy of the world and so works its climate out AFRESH: if the copy already carries the fallen seas, its rain is another than the page's, and the two grow different land without a word. So `bakeSteps` asks for the height as it was before the move (a second door beside `sample`), always. Your check of "a helper and the page alike" must make its helper from a copy (`structuredClone`), or it can't see this. Plant: the climate asked through the moved height.
2. **Move after the finish, slope and all.** `sample` gives `finished(...)` or `sampleRaw(...)`: the move wraps both. It turns three things: the height, `OUT[1..3]`, and `RAW` (`finish.ts`; the light reads it). Each slope is multiplied by the curve's own steepness, and where the fall itself changes over the ground that change is added. `F_CACHE` keeps raw heights: leave it so.
3. **The floor would swell.** `worldSteps` (`grown/pieces.ts`) lifts every land cell by at least `LIFT x 0.12` a round: over its 8 solves worth 6 up to 0.07, six times the whole floor's height; then `tall` stretches it. On a fallen sea's floor: no lift, no stretch, here and in the pieces (`cLift`). Rain may still cut.
4. **The floor lies wholly within `COAST`** (`grown/rough.ts`), where the world's own finer land is asked for twice a sample. It is right there (the last water keeps its true shore), but dear: time a piece on a floor by itself.
5. **Nothing may push the floor under 0.** `layAt`'s cracks go DOWN (`RELIEF_LAID`), and under 0 is sea to everybody. Decide the kind first, then add the relief, never lower than `DRY` (1e-4) on ground that isn't water; or give the floor a little more height near the last water.
6. **Where the reader of the net lives.** `grown/ball.ts` imports `tiles.ts`, which imports `planet.ts`: if `planet.ts` reads the fallen seas through `ball.ts` the files load in a ring. WHO LIVES WHERE took the whole page down that way, switch off or on, with every Node check green. Put the small reader in a file that imports nothing of theirs, and look at the page in a real browser.
7. **DRIED SEA's door is `layAt` with `LAID`** (`grown/dry.ts`): `way` from the salt's edge (0) to the last water (1), `mud`, `shore`, `deep`, each with its slope. The sea's depth BEFORE the move, read broad (0.006), gives all four; no second set of zones.
8. **Everything a world carries travels to the helpers by copy:** the fallen seas as one flat array of numbers on the world itself, or the copy won't have them.

## Lakes by the same book (coordinator's wish: one function for both)
**A lake is a small sea whose surface isn't at 0.** The same book judges it: the rain on all that drains to it against what the sun takes off it when it stands full. Paid enough: it stands to its lip, and what is over runs out as its river. Paid less: it stands as low as it can pay for, with the same rims as a fallen sea. Paid nearly nothing: a pan.
Tried on `land-by-rain-3`'s worlds (`lakes.cjs` on the bench): on 24 green worlds about 30 lakes a world large enough to be seen from orbit (0.035 radians and more), middle 0.046 across; of 2401 hollows of three cells and more 916 stand full, 1185 sunk, 300 dry. The largest hollows are mostly the driest.
**What makes this more than a wish: the rain step cuts EVERY such hollow open again.** Of the lakes' floors 100% lay under their lip's way out after `worldSteps` (in the middle; 40 worlds). That is why the great lake at the range's foot vanished. So:
- **One function, `stillWater(world)`**, run on the world's OWN land before any rain: for each cell of the net which still water it belongs to, its level, how far that water has fallen, how much of it is left. Seas and lakes alike; the great ocean stands.
- **For the rain a paid lake is what the sea is:** its surface is a floor nothing cuts under, and its lip is rock (no cut there but by what runs over, and none under the level). In the pieces: where they ask "is this sea?" (`sea`, `own <= 0`) they ask "is this still water, and at what level?".
- **Few and large:** only lakes over 0.05 radians across are kept so, about ten a green world. Small hollows are cut open as now, or the land is full of ponds.
- **A lake isn't moved to 0** as a sea's surface is: it has its own level, as today's lakes have (`rivers.ts`: `lake`, `level`). Drawn as they are, with a level line for a shore.
- Ask LAND BY RAIN 3's report first: if that lane has built lakes meanwhile, take its way of holding them and give it this book. Not two.

## Build. Push after each
1. **The book** (`grown/seas.ts`), in slices, once a world, with the world itself: heights, a flood, rain by today's `climateAt`. One pass: the climate keeps the old seas' rain, or it would run in a circle. Nets half as fine are enough if the same seas fall. A helper thread must have the very same numbers. Print for ten worlds which seas fell and by how much.
2. **The height moved,** in the one place all heights come from (`planet.ts` `sample`), slope and all, so that rivers, grown rain, tiles, coasts, weather, towns, the camera's floor and landing all follow. Ponds the net doesn't know (under a cell), in dry country (wet under 0.22): lifted dry too, or the floor is full of blue specks.
3. **The grown land:** the floor is no hill: no lift from below and no "ranges at full height" on it; rain may cut shallow beds that lead to the last water. Coasts held as part 1 holds them, but at the NEW shore.
4. **Lakes,** as above: held in WORLD first (a still from orbit), then in the pieces. A step of its own; if it won't come right in two tries, leave it out, say why, and go on.
5. **What lies there:** DRIED SEA's own words for a place (its zone, how thick the mud is, how near the salt), now from the sea's depth: its cracks, ridges, kinds and inks as they are. Not a second set. The desert's old pans (`h < 0.06` and dry: a fifth of all sand worlds' land today) give way to this law.
6. **Cold:** no sun takes anything under 0 degrees, so frozen seas stay (the bench still lets a few fall there). A floor that lies cold is bare earth, without cracks or pink.
7. **Life:** nothing grows on salt; on mud only beside a river. The green that stood round the old shore may stay: it tells where the sea was.

## Prove (each with a planted fault, seen red; about a minute a check, long ones split and side by side)
- Off: the base branch, and `main` with all its switches off, cell for cell; STARFIELDPLUS always (`Temp/SPLIT-OMEGA/same-sky.cjs`).
- Oceans stand: on every world with a sea over half of all its water, that one's level is 0 (plant: what runs over is lost; on the bench a quarter of the green worlds' sea floor fell dry).
- The books balance: what all seas lose is what they get, to a thousandth. Each fallen sea's new surface pays for itself.
- At least nine in ten sand worlds have a dried sea to be seen from orbit; no ocean world has.
- The height moved: never falling as height rises, no step greater than before by 0.004 (plant: the fall read by cells, not smoothly). The floor stays between 0 and 0.02 on grown land (plant: the lift left on).
- Lakes: level, each with one way out if it stands full and none if it has sunk; the river below it begins there; none on a slope (plant: the lip cut by the rain).
- Rivers: none ends in the open on a floor; each runs to water or thins out in salt. Water never runs up.
- The same in a helper made from a COPY of the world and on the page, from every road. From orbit to the ground a shore moves by less than part 1's width.
- DRIED SEA's, LAND BY RAIN 3's and WHO LIVES WHERE's own checks with everything on; `check-terrain-*`, the laws check, `npm run verify`.
- **A fresh clone of the pushed branch, your checks run THERE,** before READY (`git add -f` for new files under `Temp/`). **A build with the switches ON** (`node Temp/switch-on.cjs`, on `main`), a start, a look; off again for the last commit. Say so in the report.

**Time.** Luke's laptop: 16.7 ms a picture at 600 x 323. Nothing in a picture. Once a world: say what the book costs, in slices no longer than those around it; it must be over before the ground is first drawn, or the seas would fall before his eyes. Leave a `laptop.cjs` for the coordinator (arrival at a sand world, orbit, a fall of 3 s onto a floor; on and off).

**Film:** 40 s, `-crf 16`, under 25 MB, BEFORE beside NEW: a sand world from orbit with several fallen seas, down to a salt one, low over the plates to the last water; then a green world's one inland sea. And four stills, pushed as soon as they stand. Ask of each: is it a place, or a map of a rule?

**What is wrong in the bench's picture, and yours to better:** specks of salt and mud; small craters as round pools in the floor; ragged rows of short cracks along the old shore; the floor is one flat tone from far (a hint of old waterlines would help: two or three steps, by height alone).

## Rules
Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md`, and the REPORTs of the lanes you stand on. Only `+ - * /`, `floor`, `sqrt` and the world's own noise in what decides land; no draw from a world's `random()`. Your own machine for every test, nothing on SERVER; never push `main`; no pull request; no database; no artwork by code. Red twice on the same thing: last commit STOPPED. Don't end your turn while a test still runs. Read `docs/lanes/seas-that-shrink/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/seas-that-shrink/REPORT.md`, short, with what looks wrong. Last commit's subject starts with exactly **SEAS THAT SHRINK READY**.

# From the coordinator (2026-12-24)
- **Your base stands:** `claude/land-by-rain-3` is finished (4ec7cb3a), `claude/dried-sea` too (f194d977). Begin from what your brief names. Another lane, `claude/lands-together`, joins rain, dried sea, dunes, thirst and fire on one branch; its commit **LANDS TOGETHER BASE** comes within some hours. If it stands before your last piece, merge it in and end on it; don't wait for it.
- **New kinds of ground go at the end of `BIOMES`,** never counted by hand: others add theirs at the same time.
- **ONE LAND AT EVERY HEIGHT** (Luke: "when zooming in a lot of structure changes and pops in"): what is large enough to be seen from a height is there, same place, same kind, at every lower one; small things are a tint first and grow in evenly. An edge means something: no border because of a height or a tile's depth. A claim over a fall from orbit to the ground, with its plant.
- Luke's laptop decides at 384 x 216: 16.7 ms a picture for everything. Tiles are made by helpers, and a busy helper slows his page by a third. Leave a `laptop.cjs`.
- Look yourself at full size, near, standing and from orbit, before you report; say what is worse than before. Artifacts spoil a picture for him.
- `node Temp/switch-on.cjs` for one build and start with the switch ON; new files under `Temp/` with `git add -f`; your checks in a fresh clone before the end; `FEEDBACK.md` beside this brief on `main`, if it is there, whenever you push. Own machine for every test; never push `main`; no pull request; no database; no artwork by code. Red twice on one thing: last commit STOPPED.
- Done, off: the last commit's subject starts with exactly **SEAS THAT SHRINK READY**.
