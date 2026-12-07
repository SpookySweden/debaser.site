STATE: done (a real speed-up but short of the 2x asked: about 1.6x for the march itself, 1.25-1.35x with a sines-cost heightAt; see "Speed")

# TERRAIN-API-RAYSPEED report

Branch `claude/omega-api-rayspeed` (local, from cc039e64). Not pushed. Commits: `git log cc039e64..HEAD` (raycast.ts + check 9 and SPEED, plants, AWAY cameras, dropped plant, fresh-copy speed line, bench scripts, this report).
Files touched: `app/lib/backdrops/starfieldplus/terrain/raycast.ts`, `Temp/check-terrain-raycast.cjs`, `Temp/terrain/mutate-raycast.cjs`
(plus scratch under `Temp/rayspeed/`: bench.cjs, a copy of the old raycast.ts for timing, my edit scripts; delete freely).

## The API
Unchanged: `raycastGrid(cam, k, us, vs, heightAt, out, most?, step?)`, `makeRayGrid()`, every RayGrid field and meaning (`step`, `top`, `calls` kept).
CYCLICAL / globe.ts needs no change.

## What changed, and why it is the same answer
1. No atan2 per row or per step. A march point's view angle is kept as a KEY with the same order: the tangent b/a inside a quarter turn of forward
   (the only place a row can be), else +/-Infinity (beyond the screen). Rows are compared as tangents (v k / |A|). Which beyond-screen side is kept
   by counting turns about the camera (a crossing of the backward axis), as the old `prevPsi + wrap(...)` did. The skyline is the clamped key x |A| / k
   (= tan(psi)|A|/k as before). Measured: same to 1e-14.
2. The circle's points by a rotation recurrence: cos/sin of the step by a short series (error < 1e-12 below 0.25 rad, exact Math.cos/sin above), rotated
   onto the last point's pair, re-anchored on exact cos/sin every 16 steps and at the horizon and the end. Row hits rotate on from the previous march point by
   mu * span the same way. The horizon's cos/sin are rho/m and its complement: no trig.
3. `far` from one cross product (not two atan2 and a wrap); the base point and its angle once per column, not per side; the nearest-point height asked once
   per column (both sides share it: one heightAt call fewer a column, same values).
4. Hot arrays hoisted to locals. Footprint still continuous (k * pitch * distance, exact to 6e-16); no allocation; no Math.random.

## The check, word for word (gaming PC, node v24.21.0, AMD Ryzen 5 3600)
```
1 SPHERE ok (7 cameras, worst ground point 0.205 footprints)
2 HIDDEN ok (69 ridge, 1359 plain samples met, none hidden; peak top row 197 (analytic 196.66))
3 REFERENCE ok (1.4 tilt 40 99.9%, 1.1 tilt 70 99.9%, 1.03 tilt 82 100.0%, 1.012 tilt 86 100.0%, 1.0015 tilt 80 100.0%)
4 NOHOLES ok (5 cameras, every column one run)
4b SKYLINE ok (479 skylines on the screen, the same to 0.0e+0 with ten times the rows)
5 CURVE ok (1.0015: 0.047 vs 0.043, 1.01: 0.113 vs 0.113, 1.1: 0.366 vs 0.364, 1.4: 0.779 vs 0.778)
6 STEADY ok (flat p99 0.0095, worst 0.227 footprint a move; sines 0.45% over 0.1)
7 FOOTPRINT ok (11379 calls, fp exact to 6.4e-16, biggest rise 1.070x)
8 SAME ok (frozen = typed = twice; inputs untouched; Math.random throws if called)
9 SAMEANSWER ok (1.4 tilt 40 100.000% flags, 3411 hits, skyline 2.2e-15; 1.1 tilt 70 100.000% flags, 4699 hits, skyline 1.8e-15; 1.03 tilt 82 100.000% flags, 5406 hits, skyline 4.1e-15; 1.012 tilt 86 100.000% flags, 5793 hits, skyline 8.3e-15; 1.0015 tilt 80 100.000% flags, 7037 hits, skyline 1.8e-14; 1.01 straight up 100.000% flags, 0 hits, skyline 0.0e+0; 1.1 tilt 172 100.000% flags, 0 hits, skyline 0.0e+0; 1.003 tilt 165 100.000% flags, 0 hits, skyline 1.4e-13; 1.02 tilt 120 100.000% flags, 2172 hits, skyline 1.2e-14; 1.005 tilt 100 100.000% flags, 5017 hits, skyline 1.5e-14)
terrain raycast: 10 claims held
```
Every bar of claims 1-8 is today's, unchanged, and every number there equals the earlier version's. Claim 9 compares against raycast.ts as it stood at cc039e64 (embedded in
the check as REF_LINES). Bars: flags >= 99.9%, ground point within 0.05 footprint, t within 0.1%, skyline within 1e-6. Measured: no sample over any bar. It covers the five
REF_CAMS and five more cameras looking away from the planet or along its limb.

## Plants (`node Temp/terrain/mutate-raycast.cjs`: unplanted green; 22 plants, 22 red)
The 17 earlier plants were re-expressed for the new code (same intent) and all turn it red (skyline x2, no y-buffer, curvature, heights ignored, vertical planes, no
interpolation, fixed steps, fp stepped, hit inverted, gap wrong, input mutated, Math.random, no horizon landing, tallest ground ignored, second side never walked, far always up).
Five new, all red:
- the rotation recurrence's sine dropped -> SPHERE 1.4 nadir: 3792 of 3836 ground points further than 0.25 footprint
- a tangent compared past a quarter turn (no turn count) -> SPHERE 1.03 tilt 80 rolled: hit equals camRay on 66.41%
- the distance's sqrt dropped where fp needs it -> SPHERE 1.01 tilt 88: hit equals camRay on 84.53%
- the horizon's sin taken as 0 (far read from the wrong point) -> SPHERE 1.4 nadir: 85.33%
- the shared first-point height stale for the second side -> SAMEANSWER 1.4 tilt 40: 81 of 3411 distances off by over 0.1%
Equivalent mutants tried and DROPPED (they stay green; noted in the mutate file): "recurrence never re-anchored" (the series is exact to 1e-12, so the drift is under 1e-10 in
4000 steps: nothing could tell); "the turn count's direction flipped" (see below).

## Speed (the honest part)
Separate processes, JIT warmed (300 runs), typed arrays, step 3, 154 x 87, same machine (`Temp/rayspeed/bench.cjs <old|new> <cheap|sines>`):

| camera | march alone (cheap heightAt), old -> new | heightAt = sines, old -> new |
|---|---|---|
| 1.01  | 1.159 -> 0.703 ms (1.65x) | 2.252 -> 1.690 ms (1.33x) |
| 1.005 | 1.293 -> 0.778 ms (1.66x) | 3.294 -> 2.586 ms (1.27x) |
| 1.002 | 0.632 -> 0.397 ms (1.59x) | 3.355 -> 2.675 ms (1.25x) |

The march's own cost fell about 1.6x. The heightAt calls (same count, one fewer a column) are untouched, so the dearer a call, the smaller the frame's gain: with sines
plus ~0.15 us a call the frame is ~1.1-1.2x. The check's printed SPEED line shares one process with all the claims (call sites already shaped by them) and is noisy
(1.0-1.2x with busy work, 1.0-1.8x march alone): trust the separate-process figures. **The 2x was not reached.** At 1.002 most cells are misses and each miss near the limb asks heightAt
(13.4k of 13.5k calls there); the walk's 7-15k calls are the rest of the frame. Only fewer or cheaper heightAt calls (a cache across neighbouring columns, or skipping the gap call for rays
certainly clear of the ground) can give more; they change what is asked of heightAt, so I did not.

## What I could not prove / choices
- The turn count (`wind`) is exercised by no camera in the check (flipping its direction stays green). It guards a view angle crossing the backward axis against the walk's
  direction (a hill's reversal when the nearest ground is straight behind the camera); SKIP_MARGIN makes that rare. Kept for parity with the old unwrapped angle; unproven here.
  If you prefer deleting unproven code, drop it (zone from the sign of pb when pa <= 0).
- Order inside a beyond-screen zone is not kept (all +/-Infinity): nothing downstream needs it (all rows are then filled, or none).
- Not measured on the real tiles (heights.ts) nor in a browser.
- `npx tsc --noEmit -p .` exit 0; eslint on raycast.ts exit 0. All heavy steps ran on the gaming PC through heavy-step (`--light`).
- A copy of this report is in Temp/cloud/REPORT-terrain-rayspeed-api.md (the brief's path).
- No question for CYCLICAL. No free models used (numerical work needing judgement).

## Launcher (2026-12-07T08:13:54.705Z)
api-lane: rayspeed ended: success; claude-sonnet-5-5, 976 s, 42 turns, $1.4092 (CLI $1.4092, watchdog $0.7669) of the $25.00 cap; key source ANTHROPIC_API_KEY; ledger line written (caller API-LANE)
Log: I:\DEBASER\sessions\api-lane\2026-12-07T0757-rayspeed.log
