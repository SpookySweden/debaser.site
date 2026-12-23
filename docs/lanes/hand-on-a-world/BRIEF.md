# A HAND ON A WORLD: pour, dig and burn on the ground of OMEGA itself (stands alone; everything named is in this repository)
Branch: `claude/hand-on-a-world`, cut from the newest `main`. One switch, `HAND.on` in `terrain/hand/switch.ts`; the last commit leaves it **off** until Luke has seen it move. **Size: two sessions.** The first ends at step 4, the second does the rest.

# Background
DEBASER_OS is Luke's comic companion site (https://debaser.site, built from `main`). CYCLICAL OMEGA is one of its backgrounds: a small universe drawn in dots that you fly through without a cut, down to the ground of its worlds. Luke doesn't write code, has poor eyesight and judges by looking and playing. House rules: `AGENTS.md`, `.claude/rules/core.md`, `docs/omega-files.md`.
A bench page stands and works: a block of land where a hand rains, pours sand, raises rock, pours lava, freezes, seeds and burns, and the land answers by itself. It is on `origin/claude/planet-hand-1223-70f2e8`, folder `Temp/planet-hand/`. This lane brings that hand onto the worlds of OMEGA.

# His words
- 2026-12-23, passing on his girlfriend's idea: "the best way of interacting with the universe sim, is if it was slowed right down, engaging with the life sim on individual planets, curating the planets elements ... with particle and fluid simulations very similar, almost like noita"
- 2026-12-23, asked what should happen to a world somebody has shaped: **"everyone can see the changes, no ink required yet."** (In this lane "everyone" is two windows on one machine: no database.)
- 2026-12-23, on an early ground: "a lot of visual artificts ... detract from the gains of readability". Clean first.
- On time: "slow down to such a crawl that things are moving at about an hour per second".

# What he will see
He flies down to a world. Near the ground stands `[ HAND ]`. With it on, he holds the mouse on the land and it rains there: the water runs down the real valleys of that world, gathers, cuts. He dams a river with rock. He pours lava and it stiffens. He flies up: his lake is there from the sky. A second window shows the same land. With HAND off, and on every world nobody has touched, nothing is different at all.

# The one idea: the ground's own tiles wake up
The ground is baked in square tiles on the world's six faces (`terrain/tiles.ts`, `TILE` 17 samples, 16 steps a side). **A level 11 tile's step, 2 / 2048 / 16 of a face, is one PLACE of the hand** (about 390 m on an Earth-sized world; the bench's own scale).
- **Asleep:** nearly every tile. Drawn exactly as `main` draws it.
- **Awake:** a level 11 tile that a stroke reached, or that matter ran into from an awake neighbour. Its 256 places hold whole-number columns and the laws run there. It falls asleep when nothing has moved for 900 steps; what it became is kept.
- **Kept and drawn is only the DIFFERENCE:** place now, minus place as it was before any hand. Height on the screen = the tile's own height + the difference. So it stands on whichever ground is switched on, and at no stroke the difference is nought and nothing changes.
- No window that moves with the hand, and no rim.

# What stands (read first)
| Where | What is there |
|---|---|
| bench `land.js` | the laws, whole numbers only: sky, water by pipes, carrying and laying down, slides, ice creep, lava, fire, warmth, green, the eight hands (`act`), exact totals. Start here |
| bench `test-land.cjs` | totals, the same land twice, the laws, 14,000 steps; its planted faults |
| bench `prof.cjs`, `laptop.cjs`, `stills.cjs` | where a step's time goes; how the laptop is timed; pressing buttons and measuring flicker picture by picture (`motion-*`) |
| `terrain/tiles.ts` | `Tile`, `bakeTile`, `readTile`, `facePoint`, `faceOf`, `footprintAt`; `bakeSome`, `sendMore`: the helpers |
| `terrain/globe.ts`, `raycast.ts`, `heights.ts` | read `t.height`, `t.slope`, `t.raw`, `t.biome`; the camera's floor |
| `terrain/planet.ts` | `World.key` is `galaxy seed:body`; `RELIEF`; height 1 is about its tallest peak |
| `terrain/camera.ts` | the drag that grabs the ground: it already knows which place is under the pointer |
| `cyclical/sandbox-tools.ts`, `components/backdrops/OmegaInspect.tsx`, `omega-keys.ts` | how tools and keys are offered now |
| `cyclical/home-store.ts` | one store, several versions behind one shape: the pattern for step 5 |

Bench units: 1024 to one unit sheet, which is 0.1 of a tile's height. So `whole = round(height x 10240)`, rounded the same in every browser.

# What can start today, and what waits
**Nothing here waits.** Build on `main`'s ground as it is.
| Branch, not on `main` yet | What this lane does for it | What it must give, later (not your work) |
|---|---|---|
| `claude/land-by-rain-2` (valleys grown by rain) | add the difference where a finished tile is taken in, not inside `bakeTile`: its door (`landUnder.read`) is in there, and so stays under yours | a way to ask "is the finest land here yet?": the hand opens only then. Its drawn river lines give way where a tile is awake |
| `claude/paper-fast` (the ground as paper sheets) | give each tile one number, `changed`, that goes up whenever the hand changed it | it keeps a smooth ground of its own for each tile, a level coarser, so it will not notice the hand by itself: it makes that again when the number has moved, while he pours too |
Read both branches' `REPORT.md` and their `tiles.ts`. Merge neither. Few lines in shared files, and together.

# Build, in this order. Push after each
**1. The laws, on tiles, in the site's code** (`terrain/hand/`, TypeScript, one file a law, flat arrays, no picture code). A pool of awake tiles, each knowing its four neighbours, over a cube's edge too. Beside a sleeping tile water neither piles up nor runs dry: a sleeping river gives and takes as much as it has, sand and lava stop, and the book counts all of it. Matter goes at most 12 tiles from the nearest stroke. At most 256 tiles awake; past that no new one wakes.
**2. A step that costs a third.** On the laptop the bench's whole land (256 tiles) takes 5 ms a step: water 57%, slides 22%, warmth 16%. Letting water skip dry places gained nothing, it was tried: the cost lies in the wet places. In this order, each measured before the next: a wet place costs less (no division, no chance-number where water is too slow to carry); slow laws on fewer rows; two helpers only if that isn't enough. **Aim: 1.7 ms for 256 awake tiles on the laptop.** The coordinator runs `laptop.cjs` for you.
**3. The difference, in the picture.** Heights, water and cover (green, sand, ice, lava, ash as the biomes `biome.ts` has already) on top of a baked tile. Finer tiles read between the places, coarser ones their mean. The camera's floor and landing height go by it. `bakeTile` takes about a millisecond, so live ground must not go through it: add to what a tile has, only where it changed.
**4. The hand.** `[ HAND ]` appears below 0.05 radii over the ground, and while it is on: left pours, right takes back, the wheel sets its width, middle drag and arrows move the view, ESC ends it. RAIN, SAND, RAISE ROCK, LOWER, LAVA, FROST, SEEDS, FIRE as words, keys 1 to 8. A ring on the ground. The first drop falls in the picture after the press. Steps run at 90 a second in a helper thread, whatever the picture does. Only at the live moment (`[ NOW ]` first, if he watches another time). **Film A here, then the first session ends.**
**5. Strokes and the store.** A STROKE is one hand for up to three seconds: world, layout version, face, tile, second of the shared clock, hand, give or take, width, up to 16 points as small steps. About 100 bytes. No letters can stand in it. One shape for the store (`strokesOf(world)`, `add`, `undo`, `watch`), two versions: in memory for the checks; in this browser (IndexedDB) with `BroadcastChannel`, so that two windows share. The database version comes later and is **not** yours. Every stroke has a `cost`, and it is 0.
**6. The land from its strokes.** Ten seconds after the last stroke near a place, it is worked out afresh from the list, in the list's order, and eases over into that. That is the truth for everybody: two windows may see a splash fall a little differently, never the land that is left. Coming to a shaped world: first all strokes added up as amounts and 900 steps (a second or two), then the exact land when it is ready, both begun while he is still coming down.
**7. Limits.** A well for each person: three minutes of pouring at width 12, full again in fifteen; twice the width empties it four times as fast; a thin bar shows it. No place more than 12 unit sheets over or under its own ground. TAKE BACK LAST and TAKE BACK ALL MINE HERE: the strokes go, and the land heals in both windows.

# Hold
- **At no stroke, and with the switch off: `main`, cell for cell,** and STARFIELDPLUS always (`node Temp/SPLIT-OMEGA/same-sky.cjs origin/main . --jobs 3`). Off, nothing of it is downloaded.
- **Whole numbers decide land.** Chance only from a table of place, step and world. Never the machine's clock, the screen or `Math.random`.
- Nothing under two cells wide, no crumbs, no blinking: the bench's cures are in `land.js` `show` (water made calm, a resting time for trickles, walls read broad).
- No artwork by code: no tool pictures, no drawn plants, words on buttons. Splashes and sparks are plain dots, and nothing true depends on them.
- The page never waits for the land. His laptop is the floor: 16.7 ms a picture, and the ground is not alone in it.

# Prove (new `Temp/check-omega-hand.cjs`, about a minute; long parts split and side by side). Each claim seen red first with its planted fault
1. Totals of water, sand and rock exact over 900 steps with all eight hands, what left counted. (Plant: a slide that loses one grain.)
2. No stroke: no cell differs, on six kinds of world, at three heights. (Plant: a difference of one unit.)
3. A tile that sleeps and one kept awake by force end alike. (Plant: a tile not woken by its neighbour.)
4. A river nobody touched, beside an awake tile, is as deep after 3,000 steps as before. (Plant: no water from the sleeping side.)
5. Over a cube's edge a poured lake lies level. (Plant: the edge as a wall.)
6. The same strokes, any order of arriving, in one window or two, with delays of 50, 300 and 1,500 ms: the same land to the last number. The same on Linux and Windows. (Plant: strokes counted in the order they arrive.)
7. Somebody alone: what they see while pouring and what is worked out afterwards differ by less than a quarter of a unit sheet at 99 places in 100. Say the number. (Plant: the waits between strokes left out.)
8. A lake 60 places wide is seen from 1.05 radii where it was poured, and is there after the page is closed and opened.
9. The well: 200 strokes in a row stop where it is empty. TAKE BACK ALL gives back the untouched ground, cell for cell. (Plant: one tile's difference kept.)
10. Flicker: hand off after pouring, the view still, ten seconds: no more cells go to and fro than on the untouched ground.
11. The work of a picture is counted, and falls to nothing when all sleeps.
Then `npm run verify`, the changed checks, the terrain checks, the laws check, one build **with the switch on** and a start, and a fresh review by a helper that hasn't seen your reasoning, 0 must-fix left.

# Films (for Luke, H.264 MP4 under 15 MB, `-crf 16`, in `docs/lanes/hand-on-a-world/`)
1920 x 1080, DOT SIZE 4, one green world of the home galaxy.
- **A**, after step 4 (commit it with **HAND FIRST FILM** in the subject): down to a river, rain on a hill, a dam of rock and the lake behind it, lava into the lake, up to orbit: it is there.
- **B**, at the end: the same land in two windows side by side; a hand in the left one, then TAKE BACK ALL.
Look at them yourself first, still by still, and say honestly what is not right yet.

# Rules
Your own machine for every test; never push `main`; no pull request; **no database**; no artwork by code. Push within 20 minutes and after every step. Files of yours under `Temp/` need `git add -f`. One check: `npm run checks -- --names x.cjs`. Red twice on the same thing: stop on that and write what you know. Don't end your turn while a test still runs. Read `docs/lanes/hand-on-a-world/FEEDBACK.md` on `main` whenever you push, if it exists.
Report: `docs/lanes/hand-on-a-world/REPORT.md`, short: what a person sees, each claim with the fault you saw red, the numbers of claim 7, what `land-by-rain-2` and `paper-fast` have to know, what isn't proved. The first session's last commit begins with exactly **HAND ON A WORLD 1 READY**, the second's with **HAND ON A WORLD 2 READY**.

# From the coordinator
- Two sessions: **the first ends at step 4 with film A.** Its last commit's subject starts with exactly **HAND ON A WORLD 1 READY**.
- One `npm run build` and one start with `HAND.on` true (`node Temp/switch-on.cjs`, on `main`: read its head): switched off, the packer throws the code away.
- The laptop's truth at 600x323 is 16.7 ms a picture for everything, and any busy helper slows the page by a third there: while the hand is open but nothing moves, the helper sleeps.
- `docs/lanes/hand-on-a-world/FEEDBACK.md` on `main`, if it is there: look whenever you push. Red twice on one thing: last commit STOPPED.
