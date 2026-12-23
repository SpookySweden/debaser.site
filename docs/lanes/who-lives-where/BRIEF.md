# WHO LIVES WHERE: life settles by its own needs
Branch: `claude/who-lives-where`, cut from the newest `main`. Behind a switch, `GROWN.on`, **off**: Luke sees a film first.

**Luke's words (2026-12-23):** "the planets and their terrain needs to be pretty intricate, so trees like that dont suit, i want a way of terrain gen that accounts for natural structures and biology and ecosytems". And of the ground before: "lacking some substance and those visual artifacts detract from the gains of readability".
**The rule behind it:** nothing is set down on the land; each kind of life settles where it lives best, so provinces and their borders come out by themselves. Rich and clean at once: a crumb is a fault.

The laws and their first numbers are written: `git fetch origin claude/laughing-tesla-a81b0e` and read `Temp/living-ground/life.cjs` there (`KINDS`, `settle`, `besideStreams`). Take the rules, never merge that branch.

## The card
## 1. WHO LIVES WHERE
**He sees:** from orbit, provinces with reasons: a wet side and a dry side to every range, and woods that follow rivers through dry land. Near: a tree line at one height, reed at flat shores.
**Work:** `settle` instead of the table at the end of `biomeAt`, for worlds with life. Warmth and rain as `climateAt` has them. How high a place stands over its water comes from the river net (`rivers.ts` knows each cell's way down). A stream waters only the ground beside it, and only as much as the rain that fed it (`besideStreams`), or every desert plain turns to wood. Leaf colour by the sun's heat comes as a step of its own at the end, and may be left for card 2.
**Proof:** the same place is the same kind from orbit to the ground (at most a border's width moves). Along a river in dry country at least a named share is green, and ten widths away it isn't (plant: height over water set flat). No crumbs under a named size. Seas, airless and volcanic worlds unmoved. `check-terrain-readable` STEADY.
**Cost:** once a sample, in the helper threads; nothing a picture. Time a tile's bake before and after on the laptop.
**Needs:** nothing but today's `main`. No new land. **Size:** one session, Opus.

### Card 1 on today's `main`, for a cloud lane (nothing from PAPER LAND)
- **No new kinds of ground in this card.** The contest's winners are written as kinds that `main` has: CRUST and bare ground as COLD_DESERT or HOT_DESERT by warmth, MOSS as TUNDRA, GRASS as GRASS (SAVANNA where it is hot), NEEDLE WOOD as BOREAL, BROADLEAF WOOD as FOREST (JUNGLE where it is hot and wet), REED AND PEAT as WETLAND. So no palette, hue or drawing code is touched, and the readable ground and PAPER LAND both show it at once. CRUST, STRIPES and SCAR get their own inks later, with cards 2 and 8.
- **Where it goes in:** a new file `terrain/grown/life.ts`; one line in `biomeAt` (`biome.ts`), in place of "The Whittaker table" at its end, behind `GROWN.on`. What stands before that line stays: seas, volcanic, airless, metal, EYE's middle, snow, steep rock, coast sand, the desert's pans and dunes.
- **What it reads:** warmth and wetness from `climateAt`, as now; height and slope as `biomeAt` is handed them; and from the river net (`RiverNet` in `rivers.ts`: `down`, `flow`, `rain`, `height`, `filled`, `order`) three new numbers a cell, worked out once in its last phase: how high the place stands over the water it drains to, how many cells away that water is, and how much rain fed it.
- **Three traps.** (1) The net's cells are 0.02 radians wide, so a ribbon of green read from them alone would be a blocky band. Near a river take the distance from `riverAt` (it already has the channel's own bends); the net only says how well fed it is. (2) `biomeAt` is also called before the net is baked (`tiles.ts` bakes dry first, then again) and by `read.ts`, which counts a world's kinds: both need an answer without the net, from warmth and rain alone. (3) The helper threads get the net by copy: the new arrays must travel with it (`NetData`).
- **Its laws and first numbers:** `KINDS`, `settle` and `besideStreams` in `Temp/living-ground/life.cjs`. Ragged edges: ask for the noise only where it can still decide (three times faster, the same answer).
- **Left out here:** what neighbours do to each other (it needs the pieces of card 3). Each place is judged alone, but for its water.

## Holds for it
- One law, one file, in `terrain/grown/`. The fewest lines elsewhere. Only `+ - * /`, `floor` and `sqrt` in what decides land. No draw from the world's own `random()` stream: another one moves every world.
- Nothing under two cells wide, no line that ends nowhere, no crumbs.
- With the switch off everything is as it was, cell for cell (`same-sky.cjs`), STARFIELDPLUS always.
- Every claim has a planted fault, seen red. Checks under a minute each; long ones split and run side by side.

## Order
1. Read `AGENTS.md`, `.claude/rules/core.md`, `frontend.md`, `art.md`, `docs/omega-files.md`, `SPEC-starfield-terrain.md`, `docs/lanes/terrain-readable`.
2. The law, the three numbers in the river net, the line in `biomeAt`. Stills early: four worlds of different warmth and wetness from orbit, 1.05 and near the ground, switch off beside on, with today's ground and with the readable one (`READ.on` true, in your bench only). Look at each at full size.
3. The proof as the card says, `npm run verify`, the terrain checks, the laws check.
4. A film of 30 s, BEFORE beside NEW: orbit to the ground over a range with a wet and a dry side, along a river through dry land. `-crf 16`.
5. The time to bake a tile before and after, here only as a pointer: the laptop is asked later.

## Rules
Your own machine for every test; never push `main`; no pull request; no database; no artwork by code. Push early and after every step. Red twice on the same thing: stop and report. Don't end your turn while a test still runs. Read `docs/lanes/who-lives-where/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/who-lives-where/REPORT.md`, short; say plainly what was not checked and what looked wrong. Last commit's subject starts with exactly **WHO LIVES WHERE READY**.
