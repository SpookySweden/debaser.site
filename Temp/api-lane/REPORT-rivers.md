STATE: done

# TERRAIN-API-RIVERS: `terrain/rivers.ts` (rivers and lakes as pure functions, for TERRAIN T5)

Branch `claude/omega-api-rivers` (this worktree), commit `24371931` (+ one for the `--speed` flag and this report). Not pushed: no push word.
Files: `app/lib/backdrops/starfieldplus/terrain/rivers.ts`, `Temp/check-terrain-rivers.cjs`, `Temp/terrain/mutate-rivers.cjs`. Nothing else touched
(no globe/tiles/planet/biome/index, no STARFIELD or CYCLICAL file, no database, keys or env).

## The API as built
```ts
import { makeRivers, bakeRiversSome, riverAt, makeRiverOut, RIVER_SHOW } from './rivers';
const net = makeRivers(world);              // 6 x 96 x 96 cells; nothing read yet (cheap)
const out = makeRiverOut();                 // one scratch, reuse it
// each frame while SKY begins: a slice, at most about 1.5 ms (a slice always does some work)
if (!net.baked) bakeRiversSome(net, 1.5);   // true when done; a world with no rivers is baked at once
// per sample of a tile (x, y, z a unit point, fp its footprint in radians):
riverAt(net, x, y, z, fp, out);
// out.river 0..1  out.flow  out.width (rad)  out.lake 0..1  out.level (planet.ts height units)  out.carve (lower the ground by this)
const ground = h - out.carve;
const wet = out.lake > 0.5 && ground < out.level;   // the lake's real shore: the caller meets `level` with the real ground
```
- `riverAt` before the bake is done, and on airless / volcanic / metal / gas / anomaly worlds, writes zeros. Ice worlds report theirs (frozen: the caller draws the ice).
- `RIVER_SHOW = 6` (flow where a channel begins; it fades in from 3). Also exported: `RIVER_WIDTH` (5e-4: width = RIVER_WIDTH * sqrt(flow) radians), `LAKE_DEPTH`, `CARVE_MAX/K`, `VALLEY`, `MEANDER_*`, `WET_*`, `rainOf`, `DIRS`, and the whole `RiverNet` (public arrays: `down`, `flow`, `lake`, `filled`, `height`, `rain`, `maxFlow`).
- The bake (all in slices, resumable, same result as one go): cell heights (`sample` at the cell's footprint) and rain (`climateAt` wetness) and the eight neighbours of each cell (a point one cell over, mapped back with `faceOf`, so the cube's edges are exact); priority flood from every cell under height 0 (sea, or a dry world's basins; a world with fewer than 1% of cells under 0 floods from its lowest 1%); the way down of a cell is the cell the flood reached it from, so every pit is filled to its spill and every way down ends at a root with no loop (by construction, and proved); lakes = land under its filled level by more than LAKE_DEPTH (one basin, one level); flow added up from the highest filled level down.
- `riverAt`: the point is moved by a tangent meander noise (octaves from 6 cells down, each shown while it spans two footprints and fading over the next doubling), then the nearest segments (cell to its way down) of the 3 x 3 cells round it are measured; the flow along a segment rises from its own to its mouth's (t squared), width = RIVER_WIDTH * sqrt(flow); soft banks; faded by footprint (gone under 1 footprint wide, whole at 2); valley = 5 half-widths either side, depth min(CARVE_MAX, CARVE_K * sqrt(flow)); no river over a lake; segments end where the ground meets the sea (linear in height between the two cell centres).

## The check, word for word (the latest run, on the gaming PC)
```
1 DETERMINISTIC ok (278 slices of 0.3 ms; worlds differ in 97% of river cells)
2 DRAINS temperate ok: 1174 river cells of 55296, max flow 493, rain 10366
2 DRAINS temperate ok: 1518 river cells of 55296, max flow 430, rain 17201
2 DRAINS ocean     ok: 1355 river cells of 55296, max flow 297, rain 15205
2 DRAINS ice       ok: 426 river cells of 55296, max flow 27, rain 10594
2 DRAINS desert    ok: 265 river cells of 55296, max flow 17, rain 276
3 LAKES ok: 1265 lakes, 13186 cells, 1917 riverAt points on their level
4 SEAMLESS ok: 6888 links across edges, 18 rivers cross, 806 river pairs at edges, worst jump 0.040
5 RAIN ok: temperate 1518, desert 265 (17.5%), ocean 1355, ice 426; airless, volcanic, metal none
6 WIDTH ok: 285 points obey sqrt; a 39-cell river widens 2.0x (4.90e-3 to 9.81e-3 rad)
7 BLOCKY ok: 6.5% of 5202 channel runs centred on a grid line (bound 15%)
8 ORBIT ok: at 0.01 3 points show (lowest flow 480, needs 400), at 0.0005 114; maxFlow 493
9 NO POP ok: worst step 0.024 over 60 points descending 0.01 to 1e-6 (bound 0.06)
10 ALLOC ok: heap grew 58.3 MB over 400,000 calls against 32.0 MB for the one noise call alone
11 CARVE ok: 43 of 71 big river cells carved, deepest 0.0300 (cap 0.03)
check-terrain-rivers: all claims held (4 s)
```
Run: `node Temp/check-terrain-rivers.cjs` (through heavy-step; it needs only `typescript`, transpiles the `.ts` in memory).

## The plants (`node Temp/terrain/mutate-rivers.cjs`: unplanted green, 23 of 23 red)
Every one turned the check red. Each plant, and the first claim that caught it:
1. no priority flood (cell fills only to its own ground): "flows uphill on the filled surface"
2. flow not accumulated: "flow falls going downstream"
3. flood takes the highest cell first (flow uphill): "a lake's rim is lower than its level"
4. a face edge read from the wrong neighbour (clamped to its own face): "edge cell has no neighbour across the edge"
5. rain ignored (constant rain, no world scale): desert 6550 river cells vs temperate 995
6. a world's own mean wetness ignored: desert 1771 vs temperate 1260
7. width fixed: "width is not RIVER_WIDTH * sqrt(flow)"
8. a lake not flat (filled level drifts): "a lake has two levels"
9. riverAt's lake level drifts across the lake: "not a lake cell's level"
10. every land cell a lake: "a lake cell has ground above its level"
11. no meander (grid-straight): 22.3% of channel runs on grid lines (bound 15%; real 6.5%)
12. no fade by footprint: at 0.01 417 points show (real: 3)
13. the fade is a hard step: river steps 1.000 for a 1% footprint step
14. meander octaves pop in: river steps 0.091 (bound 0.06)
15. Math.random in the rain: two bakes differ
16. the world is written to (frozen input): "Cannot assign to read only property"
17. rivers on airless, volcanic, metal too: "airless riverAt found something"
18. a slice that runs out loses the queue: "a sliced bake differs from one go"
19. a river runs over a lake
20. valleys not carved (0 of 71 big river cells)
21. valleys not capped (carve 0.51 over the 0.03 cap)
22. roots wrongly high: "points inside lakes found (7)"
23. riverAt allocates an array per call: 265 bytes a call over the bound 120
No equivalent mutants dropped. One plant (no meander) first stayed GREEN: my first BLOCKY measure was too coarse, so I changed it (run centres on a 24-pixels-a-cell raster, bound 15%) and it went red.

## Speed (nothing asserted)
On the gaming PC (DESKTOP-E824OMR, AMD Ryzen 5 3600, node v24.21.0), alone, through `heavy-step --alone --worker-only` (`node Temp/check-terrain-rivers.cjs --speed`), a temperate world:
- full bake: 168 ms in 68 slices of 2 ms (cells' height + rain + neighbours, flood, flow); a slice stops at a 128-cell, 256-pop or 1024-cell batch boundary, so it overruns its `ms` by one batch (well under a millisecond here).
- 20,000 `riverAt` calls: 39.8 ms at fp 0.01, 58.2 ms at fp 0.0003, 48.9 ms at fp 1e-5 (2 to 3 microseconds a call).

## Typecheck and lint
- `npx tsc --noEmit -p .` through heavy-step: 16 errors, all `Cannot find name 'PageProps'/'LayoutProps'` in `app/` pages (Next's generated types, missing in a fresh worktree: not mine); none in `rivers.ts`.
- `npx eslint` on `rivers.ts`: clean (the two `Temp/` files are ignored by the repo's eslint config).

## Choices beyond the brief (tell CYCLICAL / TERRAIN)
- **Flow directions are the flood's own parents**, not a separate steepest-descent pass with an epsilon slope: the same "nothing loops" guarantee, no tuning, and flats/lakes drain toward their spill.
- **The world's rain is scaled by its own mean land wetness** (`(mean / 0.35)^2`, at most 2; an ice world at least 2). Reason: per-cell wetness alone gave a desert world MORE river cells than a temperate one (one 95%-land continent collects long catchments from a little rain). Now: desert 17.5% of temperate. The brief says flow never falls downstream, so a "dry ground loses water" rule was not possible.
- **RIVER_WIDTH = 5e-4 rad per sqrt(flow)**: a flow-6 stream is ~1.2e-3 rad (about 8 km on an Earth), a flow-480 river ~1.1e-2 rad (70 km). That is stylised wide, so that the few great rivers can show from orbit (fp 0.01); "only rivers above a stated flow show": flow 400 at fp 0.01. Tune RIVER_WIDTH to taste: the check derives its orbit bound from it.
- Orbit gives only 3 river points of 12,000 at fp 0.01 on this world: the great rivers of a 6 x 96 x 96 grid are few. If TERRAIN wants more rivers from orbit it can draw `net.flow` itself or raise the width constant.
- Lakes: `LAKE_DEPTH = 0.01` (about 75 m): at 0.002 there were 1,800 micro-lakes on a temperate world. 1,265 lakes remain (13k cells; the coarse heights are hilly); a larger depth would thin them.
- `out.lake` is the grid's lake (soft shore, 1 cell wide-ish); it does not know the real ground: the caller meets `out.level` with the real height (snippet above).
- The check's ALLOC claim cannot demand "zero bytes": V8 boxes doubles passed to non-inlined calls (the noise calls the same, as in `sample`). It compares against one bare noise call and bounds the excess at 120 bytes a call, plus a scan that `riverAt` has no `new`/`slice`/`map`/spread/`Array(`.
- `Temp/check-terrain-rivers.cjs` also asserts 'unfilled ground never drains uphill' and 'the roots' flow adds up to all the rain' (conservation).
- The brief names `Temp/cloud/REPORT-terrain-rivers-api.md`; the run's own instruction named `Temp/api-lane/REPORT-rivers.md`: this is the latter; the former is a copy.

## Not proved
- Nothing is wired or drawn: no look at a river on screen. The shape (meander wavelength 6 cells, valley 5 half-widths, widths) is by number, not by eye.
- Only two temperate worlds, one ocean, ice, desert and three airless-like worlds were baked; not every world in the universe.
- The meander can fold at the very finest footprints (octaves cap at 9, wavelength ~1.5e-4 rad): beyond that fp, new bends stop appearing (the river is smooth below that scale). TERRAIN may add its own finer wobble from `out.width`.
- The speed numbers are one machine's.

## Questions for CYCLICAL / TERRAIN
- Do you want rivers to feed the biome's "river nearness" through `net.flow` directly (cheaper than `riverAt`)? It is public.
- Should `index.ts` call `bakeRiversSome(net, 1.5)` from the tile-bake slice budget, or its own?

## Launcher (2026-12-07T04:54:35.195Z)
api-lane: rivers ended: success; claude-sonnet-5-5, 2852 s, 87 turns, $3.3636 (CLI $3.3636, watchdog $2.1607) of the $25.00 cap; key source ANTHROPIC_API_KEY; ledger line written (caller API-LANE)
Log: I:\DEBASER\sessions\api-lane\2026-12-07T0407-rivers.log
