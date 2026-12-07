STATE: done

# TERRAIN-API-RAYCAST: `terrain/raycast.ts` (Voxel Space columns on a curved world, for TERRAIN T5, R1206-09)

Branch `claude/omega-api-raycast` (this worktree). Not pushed (no push word). Files: `app/lib/backdrops/starfieldplus/terrain/raycast.ts`,
`Temp/check-terrain-raycast.cjs`, `Temp/terrain/mutate-raycast.cjs`, this report. Nothing else touched. The brief also named
`Temp/cloud/REPORT-terrain-raycast-api.md`; the lane rules say `Temp/api-lane/REPORT-raycast.md`: this one is the report (copy it if wanted).

## The API as built
```ts
import { makeRayGrid, raycastGrid, RAY_MOST } from './raycast';
const grid = makeRayGrid();                 // once; grows itself, reused every frame
// cam: globe.ts CE (pos 0-2, u axis 3-5, v axis 6-8, forward 9-11); us/vs: sample screen coords over the half-height (vs ascending)
raycastGrid(CE, camK, us, vs, (x, y, z, fp) => tiles.heightAt(x, y, z, fp), grid, 0.008);
// sample (c, r) = r * grid.cols + c:  grid.hit[i] (1/0), grid.gx/gy/gz[i] (unit ground point; a miss: nearest sphere point as camRay),
// grid.t[i], grid.gap[i] (miss: ray's least height over the ground, camRay RAY[7]; 0 for a hit), grid.lift[i] (ground height, radii), grid.calls
```
Inputs may be frozen plain arrays or typed arrays (`ArrayLike<number>`); nothing is written. With every height 0 it gives camRay's hit flag,
point, t and gap.

## The method (Voxel Space, the published idea, own code; stated in the file's header)
- A sample column's rays lie in one plane through the camera (A = forward + u k right, and down: tilt and roll included). The plane cuts the
  unit planet in a circle. The walk goes along that circle from the point nearest the camera outward, on each side (a camera looking down needs both).
- Each march point is the circle point lifted, (1 + h) q, seen at its in-plane angle psi (atan2, unwrapped). A row's ray is atan(v k / |A|).
  The y-buffer is the farthest psi reached: a row is filled the first time the walk passes it, so a nearer hill hides what is behind it.
- A row meets the straight piece between the two march points that straddle it (exact intersection in the plane): no stair steps; the ground
  point, height and distance are taken there.
- Step = one sample's footprint at the point's distance over the circle's radius; fp handed to heightAt = k * pitch * |q - camera|, exactly,
  continuous. The walk lands exactly on the sphere's horizon, then goes on thT + acos(rho / rhoE) (as far as ground up to `most` shows over
  the sight line grazing the horizon). Rows no ground reaches are misses (camRay's formulas; with `most` > 0 a ray passing within 2 * most of
  the sphere has its gap lowered by the ground's height there, fading out, so it never jumps).

## The check, word for word (`node Temp/check-terrain-raycast.cjs`, heavy-step, SERVER)
```
1 SPHERE ok (7 cameras, worst ground point 0.205 footprints)
2 HIDDEN ok (69 ridge, 1359 plain samples met, none hidden; peak top row 197 (analytic 196.66))
3 REFERENCE ok (1.4 tilt 40 99.9%, 1.1 tilt 70 99.9%, 1.03 tilt 82 100.0%, 1.012 tilt 86 100.0%, 1.0015 tilt 80 100.0%)
4 NOHOLES ok (5 cameras, every column one run)
5 CURVE ok (1.0015: 0.047 vs 0.043, 1.01: 0.113 vs 0.113, 1.1: 0.366 vs 0.364, 1.4: 0.779 vs 0.778)
6 STEADY ok (flat p99 0.0095, worst 0.227 footprint a move; sines 0.45% over 0.1)
7 FOOTPRINT ok (11426 calls, fp exact to 5.9e-16, biggest rise 1.070x)
8 SAME ok (frozen = typed = twice; inputs untouched; Math.random throws if called)
SPEED (152 x 86 samples, Intel(R) Core(TM) i5-8500 CPU @ 3.00GHz, server, node v24.21.0, sines for heightAt): 1.4 tilt 40: 5875 heightAt calls, median 2.85 ms; 1.03 tilt 82: 16968 heightAt calls, median 4.56 ms; 1.0015 tilt 80: 31757 heightAt calls, median 6.86 ms
terrain raycast: 8 claims held
```
Thresholds: SPHERE hit equal to camRay on >= 99.5% and ground points within 0.25 footprint (worst seen 0.205). REFERENCE >= 98% (seen >= 99.9%).
STEADY: a tenth-of-a-sample move changes a sample's error against camRay by <= 0.02 footprint for 99% (seen 0.0095), <= 0.4 for all (worst 0.227,
near the horizon). FOOTPRINT: rise per call <= 1.1 (seen 1.07). Speed was measured on SERVER's i5-8500 through heavy-step (it chose SERVER), not
alone and not on the gaming PC: an upper bound; nothing asserted.

## Plants (`node Temp/terrain/mutate-raycast.cjs`, heavy-step): unplanted green, all 15 red
```
red  no y-buffer (far overwrites near): SPHERE 1.4 nadir: hit equals camRay on 83.29%
red  curvature's sign flipped (the walk circles from the far side): SPHERE 1.4 nadir: 86.84%
red  heights ignored: HIDDEN: sample (23, 34) met plain at y 0.106 that the ridge hides
red  columns taken as vertical planes (tilt dropped): SPHERE 1.4 nadir: 52.69%
red  no interpolation (stairs): SPHERE 1.4 nadir: 2972 of 3836 ground points further than 0.25 footprint
red  fixed steps: SPHERE 1.01 tilt 88: 86 of 5560 ground points further than 0.25 footprint
red  fp stepped (power of two): FOOTPRINT: fp is off k * pitch * distance by 4.14e-1
red  hit flag inverted for misses: SPHERE: 29.35%
red  gap wrong: SPHERE 1.4 nadir: 9236 samples with a wrong t, gap, lift or miss point
red  an input mutated: Cannot assign to read only property '0' (the frozen input)
red  Math.random: Math.random called
red  no landing on the horizon: STEADY: worst jump 0.695 footprint (want <= 0.4)
red  the tallest ground ignored (no walk past the horizon): HIDDEN: the peak's top is met at row 201, analytic row 196.66
red  the second side never walked: SPHERE 1.4 nadir: 85.33%
red  far is always up the screen: SPHERE 1.4 nadir: 85.33%
```
One plant first stayed green (the far peak stood only one row above the horizon); I made the peak taller and the grid finer rather than loosen
anything, and it went red. No equivalent mutants dropped.

## Typecheck and lint
`npx tsc --noEmit -p .` through heavy-step: no error mentions raycast.ts (the only errors are the usual `PageProps`/`LayoutProps` from Next's
generated types, missing in a fresh worktree). `eslint raycast.ts`: no output (clean).

## Not proved / limits / choices beyond the brief
- Not wired: globe.ts is untouched, as asked. "Swap it in with nothing moved" is proved by the SPHERE claim against a copy of camRay, not by globe.ts itself.
- The lifted ground point is taken as lying in its column's plane (it leaves it by h * the plane's distance from the planet's middle): ignored.
  REFERENCE (exact march) agrees within 2 footprints on >= 99.9% of samples at five cameras, so it is small there. A column whose plane skims the
  limb (distance from the middle past 1) shows no ground, even where a hill would stand over the limb.
- REFERENCE at 1.0015 uses sines peaking at 0.0008, not 0.006: that camera stands only 0.0015 up, so 0.006 hills would put it underground. The other four
  cameras use peaks to 0.006.
- The walk looks past the horizon only for ground above 0 (`most`); negative ground is walked and met, but a far peak seen over a sunken sight line is not looked for.
- Extra beyond the brief: with `most` > 0 a skimming miss's `gap` is lowered by the ground's height there (so a haze rim follows hills), and `grid.calls` reports the frame's heightAt count.
- Cost depends on `most`: the walk past the horizon is longer the taller it is. For TERRAIN pass the real tallest height.
- Question for CYCLICAL/TERRAIN (no one to ask; default taken: nothing wired): should globe.ts keep camRay for the pure sphere (high orbit, no heights) and call
  raycastGrid only below some altitude? raycastGrid gives the same answers either way but costs 3 to 7 ms where camRay costs far less.

## Launcher (2026-12-07T06:32:48.185Z)
api-lane: raycast ended: success; claude-sonnet-5-5, 1005 s, 32 turns, $1.7364 (CLI $1.7364, watchdog $0.7997) of the $25.00 cap; key source ANTHROPIC_API_KEY; ledger line written (caller API-LANE)
Log: I:\DEBASER\sessions\api-lane\2026-12-07T0616-raycast.log
