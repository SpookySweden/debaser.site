STATE: done

## What Luke would see once it is wired
Coming down to a world's ground, the near tiles are baked by two helper threads and the page's own thread only puts answers in.
In my 60-frames-a-second emulation at range 1.01 the ground reaches "nothing wanted, nothing waiting, rivers in" in about
**1.3 s (helpers already running) to 1.8 s (helpers started fresh)**, against **10.5 s** for the single-thread bake under the page's
1.5 ms-a-frame budget. The page thread's own bake work falls from about 1,240 ms to about 20 to 100 ms in all. The finished
tiles and frames are bit-identical to the single-thread bake (12 planets, 6,103 tiles). The brief's target of about 1.0 s was
NOT reached: it is 1.3 s warm. What I could not prove: that it works in a real browser (nested workers inside the background's own
worker, the bundler's `new Worker(new URL())`), and the PC's timing is from a Node stand-in, whose cold start includes
transpiling TypeScript (a browser's helper starts from a built bundle, so its cold start should be faster, unmeasured).

One change in what is seen on the way: while the rivers are being baked the page no longer bakes finer tiles "dry" and then
again; the coarser parent shows a little longer (0.3 s warm, about 1 s cold) and then the finished tiles arrive. The settled picture is the same.

## What the brief's design could not do alone, and what I added
The brief's design (helpers take only tiles once the rivers are baked; stale re-bakes and roots stay on the page) cannot get near a
second: the river net is baked on the page at half of 1.5 ms a frame and is in only at about 5.5 s (measured), every tile before that is baked dry on
the page and again as stale on the page, so 0 tiles ever reached a helper in my first timing (single 11.5 s, "two helpers" 11.5 s,
page bake 1.4 s: the pool did nothing). So the helpers also (1) bake the world's river net in one go (`bakeRiversSome(net, Infinity)` in a helper,
its arrays copied back and put into the page's net in place, and the same data sent to the second helper), (2) tiles wait for the rivers instead of
being baked dry, (3) the stale re-bakes go to the helpers too (with `born` kept). Still no new maths: the same `bakeTile`, `bakeRiversSome`.
Beyond the brief (the rivers on a helper, stale on helpers, `makeTile` exported, `BakeHand` in `tiles.ts`): the coordinator should look at that.

## The API, and how the owning lane wires it
Files: new `terrain/bake-thread.ts` (pool + helper message loop), new `terrain/bake-thread.worker.ts` (the worker entry), `terrain/tiles.ts`
(`bakeSome` hand-off, a `BakeHand` seam, `makeTile` exported, `WorldTiles.hand`), `terrain/index.ts` (one export line). planet.ts, globe.ts,
finish.ts and the rest untouched.

**The one registration line.** Registration must run in the thread that runs the terrain. STARFIELDPLUS's engine runs inside
`backdrop.worker.ts` (its header says so), whose bundle does not contain `app/BackdropThreads.tsx`'s registration (that file runs on the page), so a line only
in `BackdropThreads.tsx` reaches the case where the background runs on the page. For the worker case a file the worker bundle imports needs it
(I may not edit `backdrop.worker.ts` or `sim.ts`; I did not create a boot file because it is outside my file list). The line:

```ts
import { registerBakeThreads } from './lib/backdrops/starfieldplus/terrain';   // app/BackdropThreads.tsx (page case)
registerBakeThreads({ bake: () => new Worker(new URL('./lib/backdrops/starfieldplus/terrain/bake-thread.worker.ts', import.meta.url)) });
```
and the same two lines (paths relative to that file) in a small module that `backdrop.worker.ts` imports (the lane may add `terrain/bake-boot.ts`
holding them plus one `import './starfieldplus/terrain/bake-boot';` in the worker). Nothing else is needed: `bakeSome` asks for helpers by itself the
first time it sees a world, and the helpers end themselves 2.5 s after the last bake call (the terrain left), on `pagehide` where the thread has it, and
`endBakeThreads()` (exported) ends them at once (call it where a world is let go, optional). Never more than two (`BAKE_HELPERS`), no SharedArrayBuffer/Atomics.
Without `Worker`, or on any failure, `bakeSome` runs the old code unchanged.

## Proof table (all heavy-step; "PC" = the gaming PC, "SERVER" = this machine)
| # | Claim | Result | Where |
|---|---|---|---|
| 1 | tiles bit-identical | 12 planets (temperate, desert, ice, volcanic, airless, ocean, two each) x 3 views (range 1.01, range 1.004, valley 1.004) = 36 runs, 6,103 tiles, 5,988 baked by helpers: every tile's five arrays (sha1) AND its birth equal, and the rendered frame (terrainDraw pixels) sha1 equal | PC: `SAME 12 planets, 6103 tiles in all (5988 baked by the helpers): arrays, births and frames equal to the bit` |
| 2 | fallback | pool refuses to start; helper dies on its 3rd tile; helper dies when asked for the rivers: tiles and frame equal to single thread, pool `alive()` false, 0 helpers live | `FALLBACK ...: 169 tiles and the frame equal to the single thread's; no helper left` |
| 4 | teardown | `end()` -> `live()` 0, `terminate` called on both; a late answer posted afterwards landed 0 tiles, tile unchanged, still wanted; helpers restart on demand; an idle pool ends them by itself (60 ms test) | `TEARDOWN end() terminated both helpers (0 live); ...` |
| 6 | tsc / eslint | `npx tsc --noEmit -p .` exit 0 (PC, "Types generated successfully"); `npx eslint` on the 4 touched terrain files: no output (clean) | PC / SERVER light lane |
| - | no shared memory | no SharedArrayBuffer, Atomics or import.meta in the new files (check reads the source) | check |

Last full run of `node Temp/check-terrain-bake2.cjs` (final code, PER_HELPER 8): `check-terrain-bake2: all claims held`.

## Looks-complete time (proof 3): `Temp/terrain-bake2/time.cjs`, range 1.01, 5 runs each, medians
Emulation: a fresh World each run, `terrainDraw` at 60 frames a second with the page's `BAKE_MS` (1.5 ms), until nothing is wanted/stale/baking and the rivers are in.
Helpers are Node worker_threads behind the same message protocol. "cold": helpers started inside the run. "warm": already running.
| machine | single thread | two helpers, cold | two helpers, warm | page-thread bake work (single / cold / warm) | worst frame of bakeSome |
|---|---|---|---|---|---|
| PC (Ryzen 5 3600, 12 cpus), PER_HELPER 8 | 10,773 ms | 1,762 ms | **1,304 ms** | 1,225 / 111 / 18 ms | 6.8 / 13.5 / 8.7 ms |
| PC, PER_HELPER 4 | 10,940 ms | 1,923 ms | 1,390 ms | 1,286 / 103 / 21 ms | 7.3 / 12.5 / 9.8 ms |
| PC, PER_HELPER 2 (first design) | 9,812 ms | 2,375 ms | 1,901 ms | 1,100 / 92 / 25 ms | 5.8 / 12.9 / 11.8 ms |
| SERVER (i5-8500, 6 cpus, `--alone --force-server`), PER_HELPER 8 | 10,463 ms | 1,772 ms | 1,260 ms | 1,237 / 96 / 18 ms | 8.0 / 12.8 / 9.7 ms |
(PC runs on `--worker-only`; the PC was free at those times. Single-thread rivers were in at about 5.5 s; helpers' at 0.33 s warm, about 1.1 s cold.)
The page thread's worst single frame in "cold" (about 13 ms) is above the single thread's (7 to 8 ms): the one-time cost of sending the world and the net (about 8 MB, structured clone) to two helpers and of taking the baked net back.
Every other frame costs less; total page bake work is 10 to 70 times lower. The target of about 1.0 s is not met (1.3 s warm): the rest is the descent itself
(a level of tiles is asked for only after its parent has landed, about 51 frames at 60 fps = 0.85 s minimum in this emulation).

## Plants (`Temp/terrain-bake2/mutate-bake2.cjs`, quick mode: 3 planets, 1 view; every plant red, unplanted green; 13 plants)
| plant | red line |
|---|---|
| (a) tile dated wrongly (born +1) | `SAME: airless 1998:s0p0 range 1.004: 168 things differ` |
| (b) a helper skips the river net | `SAME: the helpers baked 2 of 168 tiles (airless range 1.004)` |
| (c) answer applied to the wrong tile | `stuck: 1 tiles still wanted, 0 stale, rivers in after 3001 turns` |
| (d) world copy drops a noise table | `SAME: airless 1998:s0p0 range 1.004: 169 things differ` |
| (e) parent's data not arrived (zero slope) | `SAME: airless 1998:s0p0 range 1.004: 156 things differ` |
| (f) late answer after teardown applied | `TEARDOWN: a late answer after the world was let go landed 1 tile(s)` |
| (g) a helper left running | `TEARDOWN: terminate was not called on both helpers (0 of 2)` |
| (h) `eight` not carried | `SAME: airless 1998:s0p0 range 1.004: 169 things differ` |
| (i) three helpers | `TWO: 3 helpers started over the whole run (...)` |
| (k) wrong parent slope for non-roots | `SAME: airless 1998:s0p0 range 1.004: 156 things differ` |
| (l) a helper does not bake the rivers | `SAME: the helpers baked 0 of 198 tiles (temperate range 1.004)` |
| (m) second helper never given the baked net | `SAME: temperate 1998:s3p1 range 1.004: 45 things differ` |
| (n) re-bake dated by the frame, not its birth | `SAME: temperate 1998:s3p1 range 1.004: 6 things differ` |
Dropped as equivalent mutants: (j) tiles sent before the rivers are in (self-heals: they are baked dry and re-baked as stale, same final bytes; `room()` is also 0 then);
"no fall back after a helper failed" in `handOf` or in `bind` (each is covered by the other, so removing one changes nothing).
Plants a-d, f-i, k-n ran on the code with PER_HELPER 2; (e) was re-run on the final code (PER_HELPER 8, a constant no plant touches).

## Bake-order dependence (what I found, as the brief asked)
- **A real one, already in the single-thread bake (TERRAIN-2's, not caused by the helpers):** baking the SAME `World` object twice is not always the same bake. World
  1998:s46p0 (volcanic), view range 1.01: the second single-thread bake's root tile `0/0/0/0` differs from the first in its `biome` array. A freshly made World object
  (same body, same seed) is bit-equal to the first. So some cache keyed by the world object or its history (candidates: `F_CACHE`, `B_CELLS`, `shores`, hue/means caches, `KEPT`/`REUSE` scratch) changes
  a result. Nothing in the helpers inherits it (a helper's caches are fresh, like the first bake); my check makes a fresh World per run (`freshOf`) for that reason. Worth a look by TERRAIN-2: the page's re-bake of
  stale tiles (`bakeAgain`, a retune) is the same pattern. Reproduce: `node Temp/terrain-bake2/diag-volcanic.cjs` (prints "single vs single again: [ 'tile 0/0/0/0: biome differ' ]").
- `REUSE`/`KEPT`/`OUT`/`GRAD`/`NZ` scratch, `MOVES`, subrivers' tree cache (`slots`), `shores`, `F_CACHE`, `B_CELLS`, biome `mean`: all per thread by construction (module state, or WeakMaps keyed by the world object that the helper rebuilds);
  the 36 equal runs show the helper's cold state gives the cold-world bytes.
- `World` is plain data (numbers, strings, `Float64Array`/`Uint8Array`, `Noise`); no function or Map, so it crosses as structured clone with no rebuild. `bakeTile` reads of the parent: only `parent.biomeSlope` (and its corner and side), sent as a transferred copy.
  `R8.on` is read only when a world is made; the helper uses `world.eight`.

## Commits (branch `claude/api1218-bake2`, pushed)
See `git log`: pool and hand-off; plants runner and timing script; rivers on a helper and stale re-bakes on helpers; fresh-world check; eight tiles out per helper.

## Not proved, choices beyond the head, questions
- Not proved: the browser. Nested `new Worker(new URL(...))` from `backdrop.worker.ts` (supported by browsers; I could not run one) and the bundler's handling of the worker entry; browser cold-start time of a helper.
- Beyond the head (above): rivers baked on a helper; tiles wait for the rivers; stale re-bakes on helpers; helpers start the first time `bakeSome` sees a world with rivers unbaked (not only when a tile is wanted); a 2.5 s idle stop and an 8 s "silent helper" give-up that returns the work to the page.
- `PER_HELPER` = 8 tiles out per helper (measured 2: 1.9 s, 4: 1.39 s, 8: 1.30 s warm on the PC).
- `Temp/terrain-bake2/` is gitignored scratch by default; I committed its `*.cjs` and `r6-spots.json` with `git add -f` so the check can run from a clean copy (the PC worker needs them). `Temp/check-structure.cjs` (not mine) may want lines for the new `terrain/bake-thread*.ts` files.
- Question for the coordinator: may the lane add a small `terrain/bake-boot.ts` (the registration for the worker's thread) and one import in `backdrop.worker.ts`? Without it the helpers only exist where the terrain runs on the page.
- Question for TERRAIN-2: the re-bake-differs finding above.
