STATE: done

# CYCLICAL-API-SCALE: report (API-LANE "scale")

Branch `claude/omega-api-scale` in `.claude/worktrees/omega-api-scale`, base d5c3ab84. Nothing pushed, nothing merged. Touched only `cyclical/live-step.ts`, the two new files and their checks (plus Temp/ bench and check scripts). No dive.ts wiring, no starfieldplus/, no database, keys, env, DNS or live site.

## The API as built

- **A** `live-step.ts`: `outer` goes through a grid (cells of REACH = 90 on x/z, candidates gathered from the 9 cells and sorted ascending by system index, gone systems left out). The old loop is kept verbatim as `outerAll`. New option `grid?: boolean` (default on; `false` = `outerAll`). Falls back to `outerAll` for non-finite systems or a universe too wide for `MOST_CELLS = 1 << 18` cells. A body with no finite place gets every system, as before. No typed array is built per call after warm-up.
- **B** `card-forces.ts`: `cardForces(opts?) : Forces & { path: 'card'|'cpu'; reason: string; dispose(): void }`. Options `{ probe, canvas, least, cpu }`. One all-pairs pass per call on a hidden WebGL2 OffscreenCanvas, synchronous readback into `ax/ay/az`. Positions go up minus the centre of mass. Falls back to `pairsOrOctree()` (exact same numbers) when the probe is false, the card won't start, the context is lost (found at the start of a call or by the read: that call is then done on the CPU) or the call throws. `dispose` loses the context; later calls run on the CPU. Reuses gpu-gravity's `probe`.
- **C** `live-cap.ts`: `makeLiveCap({ least = 100, most = 2000, step = 50 })` returns `(frameMs) => number`. 3 s window; up a step while median ≤ 8 and 95th ≤ 12; down a step at once when over; never under `least`; quiet period after a step down before climbing (starts 10 s; doubles on a failed climb, capped at 160 s). Pure, no clock, no per-call allocation, ignores NaN/negative frame times.

Wiring in CYCLICAL:

```ts
import { makeLiveStepper } from './live-step';
import { cardForces } from './card-forces';
import { makeLiveCap } from './live-cap';

const forces = cardForces();                 // default least = 400: under 400 bodies it uses the CPU itself
galaxy.sb.stepper = makeLiveStepper({ forces });   // grid is on by default
const cap = makeLiveCap();
// each frame:  galaxy.sb.mostFree = cap(frameMs);
// on teardown: forces.dispose();
```

## Check output (gaming PC, through heavy-step, commit 35ad247)

`node Temp/check-cyclical-scale.cjs`:
```
check-cyclical-scale: OK
```
(8 numbered checks plus a speed gate; claim 1: grid and `outerAll` bit-identical over 2,000 calls, 400 bodies, 320 systems, a free sun, a hole and the well. Claim 3: C climbs to what a made-up cost curve allows and stops, drops at once, never under `least`, waits the quiet.)

`node Temp/gravity/check-card-forces.cjs` (Chrome, headless, on the PC):
```
the card path runs here (probe): WebGL2 with float colour buffers
card path: path card, reason ""
card against allPairs at 64 bodies: worst relative error 5.73e-7
inputs untouched at 64: positions and masses are as they were
second call after the bodies moved at 64 bodies: worst relative error 5.72e-7
card against allPairs at 512 bodies: worst relative error 3.94e-6
inputs untouched at 512: positions and masses are as they were
second call after the bodies moved at 512 bodies: worst relative error 4.79e-6
card against allPairs at 1000 bodies: worst relative error 1.39e-5
inputs untouched at 1000: positions and masses are as they were
second call after the bodies moved at 1000 bodies: worst relative error 5.53e-6
card against allPairs at 64 bodies: worst relative error 5.73e-7
inputs untouched at 64: positions and masses are as they were
second call after the bodies moved at 64 bodies: worst relative error 5.72e-7
still on the card after all sizes: card
a crowd under least runs on the CPU (exact numbers): identical
a crowd over least runs on the card: worst against the CPU 8.87e-6
by default 300 bodies run on the CPU (exact numbers): identical
by default 500 bodies run on the card: float32 numbers, not the CPU numbers
forced probe false: path cpu with a reason (512): path cpu, reason "no WebGL2 with float colour buffers"
forced probe false gives pairsOrOctree's numbers exactly (512): identical
forced probe false: path cpu with a reason (1500): path cpu, reason "no WebGL2 with float colour buffers"
forced probe false gives pairsOrOctree's numbers exactly (1500): identical
the card runs before the loss: card
WEBGL_lose_context is there to lose it with: yes
a lost context: path cpu, reason says lost: path cpu, reason "the card was lost"
a lost context: the next call gives pairsOrOctree's numbers: identical
and it stays on the CPU: identical
live before dispose: context alive
dispose loses the context: lost
after dispose it runs on the CPU: path cpu
check-card-forces: OK
```
Also: `tsc` exit 0 and `eslint` exit 0 on the PC. (On SERVER tsc shows PageProps/LayoutProps errors that are environmental, unrelated to these files.)

## Measures (nothing asserted)

Machine: gaming PC, RTX 3060, Chrome via ANGLE D3D11 (renderer string printed by the bench: `ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 ... Direct3D11)`), heavy-step `--alone`. Whole OMEGA galaxy frame (step + drawing, 455x256), median / 95th ms. "alive" is below requested because bodies merge. A+B here used `least: 0` (card for every crowd) to show the card's own cost.

| bodies (alive) | base | A | A + octree | A + B (card) |
|---|---|---|---|---|
| 100 (92) | 3.80 / 5.60 | 3.50 / 4.30 | 3.30 / 4.10 | 6.30 / 8.40 |
| 200 (175) | 4.50 / 5.70 | 4.30 / 5.30 | 4.50 / 5.90 | 7.10 / 9.20 |
| 400 (285) | 7.50 / 8.60 | 7.70 / 8.60 | 7.50 / 8.10 | 9.70 / 11.40 |
| 800 (433) | 15.60 / 21.30 | 15.80 / 20.20 | 15.80 / 25.30 | 14.40 / 17.80 |
| 1600 (577) | 31.80 / 65.60 | 30.80 / 61.70 | 30.80 / 58.90 | 24.80 / 40.10 |

B alone, ms per call (median of 40 samples of 8 calls):

| bodies | allPairs | pairsOrOctree | cardForces | verdict |
|---|---|---|---|---|
| 64 | 0.013 | 0.012 | 0.450 | loses (0.03x) |
| 128 | 0.063 | 0.063 | 0.363 | loses (0.17x) |
| 256 | 0.250 | 0.262 | 0.438 | loses (0.57x) |
| 384 | 0.588 | 0.575 | 0.525 | beats (1.12x) |
| 512 | 1.013 | 1.038 | 0.762 | beats (1.33x); in the second run 0.850, 1.19x |
| 640 | 1.625 | 1.725 | 0.500 | beats (3.25x) |
| 1,000 | 4.063 | 3.975 | 1.237 | beats (3.28x); second run 0.625, 6.32x |
| 2,000 | 16.725 | 10.450 | 0.950 | beats (17.6x) |
| 4,000 | 65.050 | 26.288 | 1.575 | beats allPairs 41x, octree 17x |

Plainly: **B beats `allPairs` at 512, 1,000 and 4,000** (1.2-1.3x, 3-6x, 41x). It loses below about 350 bodies (card round trip about 0.4 ms whatever the crowd). Hence `least` defaults to 400. In whole frames B is worse up to ~400 live bodies (+2-3 ms), a win at 800 (14.4 vs 15.6) and a clear win at 1,600 (24.8 vs 31.8; 95th 40 vs 66). A alone is a marginal gain (a few percent at 100-200, nothing at 400+); it is not where the time goes at these counts. The frame cost at 1,600 is still far over the 8 ms cap line, so C will hold the cap well under that either way.

## Plants (Temp/cyclical/mutate-scale.cjs, 32 plants, final run on the PC)

Output word for word (last lines: `mutate-scale: unplanted green, all 32 plants turned the check red`):
```
green  unplanted A and C: check-cyclical-scale: OK
green  unplanted B: check-card-forces: OK
red  A visits only its own cell: call 0: body 0 x differs (79.6950832544748 vs 79.69509198129944)
red  A sums the candidates in cell order, not system order: call 0: body 21 vy differs (-0.19607266206876756 vs -0.19607266206876758)
red  A cuts the cells wrongly for the body (double-width cells): call 0: body 0 vx differs (-1.2443571404125835 vs -1.2443571404127765)
red  A drops the last row of cells from every list: call 0: body 0 vx differs (-1.2443571404127771 vs -1.2443571404127765)
red  A shares one list between cells that differ in z: call 0: body 0 vx differs (-1.2443571404114757 vs -1.2443571404127765)
red  A builds an array every call: no typed array built in 300 warm calls (600 built)
red  A gives a body with no place no systems: a body with no place: body 5 y differs (24.848784290777957 vs NaN)
red  A never gives way to the plain loop for a wide universe: (threw at Temp/check-cyclical-scale.cjs:69)
red  A is never switched on (the plain loop always): the grid is at least 1.4x as quick as the plain loop (plain 531 ms, grid 529 ms for 150 calls)
red  B has no fallback when the card is lost: a crowd under least runs on the CPU (exact numbers): different
red  B readback stale (never reads this call's pass): card against allPairs at 64 bodies: worst relative error 1.00e+0
red  B no softening: card against allPairs at 64 bodies: worst relative error 5.01e-1
red  B reads one row short: card against allPairs at 1000 bodies: worst relative error 1.00e+0
red  B dispose keeps the context: dispose loses the context: still alive
red  B ignores the probe it is given: forced probe false: path cpu with a reason (512): path card, reason ""
red  B never notices a lost context: a lost context: path cpu, reason says lost: path card, reason ""
red  B ignores `least`: a crowd under least runs on the CPU (exact numbers): different
red  B never grows its texture: card against allPairs at 512 bodies: worst relative error NaN
red  B never sends the count: card against allPairs at 64 bodies: worst relative error 1.00e+0
red  B uses G = 1: card against allPairs at 64 bodies: worst relative error 9.49e-1
red  C no quiet after a step down: at the line it settles: at most 8 changes in 10 minutes (376)
red  C goes under least: never under least, whatever the frames
red  C drops two steps at once: every change is one step
red  C judges a window of a few frames (a spike drops it): one step per slow stretch, not one per frame (9 in 60 frames)
red  C the median is the slowest frame: a single 400 ms frame changes nothing
red  C a failed climb does not back off: at the line it settles: at most 8 changes in 10 minutes (118)
red  C the back-off has no cap: the quiet stops doubling at 160 s (longest 320.0 s)
red  C climbs without a whole window: a window whose 95th is over 12 ms drops it, though the median is fine
red  C climbs past most: stays in 300..400 (300,370,440)
red  C builds an array every call: no typed array built over 29,500 warm calls (59000 built)
red  C reads a clock: cap.ts reads no clock and draws no random
red  C trusts a NaN frame time: after stray bad frame times it still climbs (100)
```
The brief's seven plants are all there (A own cell only; A sum reordered; B no fallback; B stale readback; B no softening; C no quiet; C under least), plus 25 more.

Caveats on a few reds, said plainly:
- "A never gives way to the plain loop for a wide universe" is red because the check script threw at line 69 (an exception in the planted run), not because of a clean assertion message. It is red for the right cause (the grid blows up on a wide universe) but the reason line is not tidy.
- "B has no fallback when the card is lost" went red on an earlier assertion (the under-`least` CPU numbers differ), meaning the plant broke more than the fallback itself. Its own target assertion ("a lost context...") is also covered by the plant "B never notices a lost context", which fails on exactly that line.
- Dropped as equivalent mutants (no observable change): B "includes self in the sum" (d = 0 gives zero force with softening), B "no origin shift" (undetectable at the sizes tested), A "non-finite check" (not exercised, so skipped rather than claimed).
- An earlier full run on a lane copy before a page fix showed B plants "red" for a wrong reason (page timeout). Those results were discarded; the run above is the valid one.

## Commits (branch `claude/omega-api-scale`, none pushed)

35ad2472 check-card-forces: fix a quote in the page, stop at the first page error · 6bb0c53c card-forces: least defaults to 400 · df5a9d27, 41d63563, a450d8f3, 96f56eb7, 2442fb05, dd78b827, 07ae6608, ab34aa63, b93448c3, cdb22dde bench-scale fixes and bench · 9d7b5898 check: stray NaN frame time · 1dff0cd6 per-cell candidate lists, mutate-scale · fbe79ce4 WIP: A, B, C and checks.

## Not proved

- Not wired into dive.ts, so nothing here is proved inside the real CYCLICAL worker or the real frame. B was never run in a worker with OffscreenCanvas there (the checks use a page's OffscreenCanvas).
- The 1e-4 accuracy is relative to the body's own pull floored at 5% of the median pull (a body in a balanced spot has almost no pull, so a raw relative error is meaningless). Measured worst 1.39e-5.
- C's "frame time" is the sum of the lengths fed in, not wall-clock. Question for CYCLICAL: feed it the whole frame's work time or the frame interval? With the frame interval it will never climb past 60 fps's 16.7 ms, i.e. the median ≤ 8 test would fail at 60 Hz vsync; whole-frame work time is what the bench measures.
- The bench's alive counts are well under the requested (merges): "1600" is 577 live bodies.
- The A check's 1.4x speed gate could be flaky on a loaded machine (plain 531 ms vs grid is ~half that when quiet; it passed on the PC).
- The B check runs with the machine's own card on the PC (heavy-step said real card); the check does not print the renderer, the bench does (RTX 3060).
- B's "lost context" is simulated with `WEBGL_lose_context`; a real driver reset was not tried.
- Bench timings were taken once per variant; the two B-alone runs differ by up to 2x at 1,000 bodies (1.24 vs 0.63 ms), so treat the card's numbers as about 0.5-1.2 ms, not exact.

## Choices beyond the brief

- `grid?: boolean` option on `LiveStepOptions` (default on) so CYCLICAL can turn the grid off.
- `least` option on `cardForces`, default 400 (`MOST_CPU`), from the measured crossover; the brief did not ask for one. Pass `least: 0` to force the card.
- `MOST_CELLS = 1 << 18` fallback to `outerAll`.
- C: back-off doubling on a failed climb capped at 160 s, minimum 20 frames in a window, NaN/negative frame times ignored (brief said quiet 10 s; doubling is mine).
- A: one lazily built candidate list per cell per pass, shared by the bodies in it.

## Questions for CYCLICAL

1. What does C get fed: whole-frame work ms or frame interval? (see above)
2. Should `forces.dispose()` be called from the backdrop's teardown? Browsers keep only ~16 WebGL contexts.
3. Is a 400-body `least` right for the real galaxy, or should it be tuned in the real frame once wired?

## Launcher (2026-12-07T09:25:30.486Z)
api-lane: scale ended: success; claude-sonnet-5-5, 6045 s, 134 turns, $7.0082 (CLI $7.0082, watchdog $5.5772) of the $25.00 cap; key source ANTHROPIC_API_KEY; ledger line written (caller API-LANE)
Log: I:\DEBASER\sessions\api-lane\2026-12-07T0744-scale.log
