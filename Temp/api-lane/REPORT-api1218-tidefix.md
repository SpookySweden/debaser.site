# REPORT api1218-tidefix: GL7b's five fixes, finished by TRUE BODIES (branch claude/tidefix-tb, on top of 60436cc5)

Written 2026-12-18. Pure; nothing on the site changes (nothing reads tide.ts yet). Logs: `Temp/tidefix/` (`check1.log` and `plants1.log` the first
lane's, `check2.log`, `plants2.log`, `time2.log` this finish's).

## What the first lane left done (60436cc5)
`fold` and the path's mean radius required (tsc refuses a call without them); the path's own mean radius (`swingPath(...).mean`); proof 6 over all
stars (median 0.0956, 90th 0.4484, 99th 4.684 of the outer ring's circle speed; asserted under 0.2 and 1.0); the key plan's search in slices; the paired
stills on the sheet.

## What this finish did
1. **A hole in the --time block (found and closed).** The cost block called `makeTide(...)` with no mean (the .cjs is not type-checked), so the key
   plan ran on `TIDE.nearApart * undefined = NaN`: a bogus plan. The "worst slice 10.91 ms, 3 over 2 ms" of `Temp/tidefix/time1.log` measured that.
   Now every call to `makeTide` in the check goes through one `makeStrict` that throws when `fold` or the mean is not a finite number, and the timed
   make passes `SW.mean`. Plant `timing-make-called-without-the-mean`: red ("makeTide was called without fold or the mean radius").
2. **The plan search, counted.** New claim 8b: the search from M 400 down to the plan's M (317 walks) hands the turn back at least every 10 walks
   (159 times at `PLAN_SLICE` 2), and every hand-back before the first star slice is the search's. Plant `key-plan-search-in-one-go` (the `yield 0`
   removed): red ("0 hand-backs in 317 walks"). It was STILL GREEN before (`plants1.log`); it is now in `mutate-tide.cjs`.
3. **The worst slice.** Measured on the gaming PC, alone (`--alone --worker-only`), the make in a clean process (the cost section now runs FIRST in
   its own process: the check's other sections had filled the heap, and a 130 MB heap's scavenge pauses of 7 to 10 ms landed in the timed make).
   - 8 walks a hand-back, slices of 5000 star-steps: worst 7.3 ms at slice 36 (the plan search), one slice over 2 ms.
   - 2 walks a hand-back: the plan search is no longer the worst (slices #8 7.8 / #11 7.4 ms in the run still in the noisy process, then gone in
     the clean one). The remaining slow slices repeat at the SAME numbers run after run (#159, #176-178, #267-277, #347-350: the first star slice
     and the stretches where the stepper's path calls cost most), so they are real work, not noise: **at 5000 star-steps the worst is 5.0 to 5.3
     ms (15 to 19 slices over 2 ms, total 184 to 187 ms)**.
   - Splitting is the caller's `perSlice`: **at 2000 star-steps the worst is 3.9 and 4.1 ms (3 slices over 2 ms; 1091 slices; 95th percentile
     0.22 to 0.32 ms; total 173 to 183 ms)**, under 5 ms. The slowest is #159, the first star slice (cold code and the first job's arrays), about
     4 ms and not reducible by slicing: the margin to 5 ms is about 1 ms. The check now judges the cost at `PER_SLICE` = 2000 (the worker's size to
     use), a constant in the check. (The 5000 runs were made before the size became a constant; `TIDE_PER_SLICE` did not reach the PC through
     heavy-step, so both runs I tried to take at 1000 ran at 2000: 1000 was NOT measured.)
   - `PLAN_SLICE` went from 8 to 2 (each hand-back about 0.3 ms): same bytes (claim 2 holds at slice sizes 977 and 123457).
4. **The paired stills: the curly arcs are REAL, not the cubic overshooting.** The sheet's pairs (the moment of the largest blend error 0.546, and
   moment 0.330) show the same small curly arcs in the TRUTH (twice-keys) panels as in the blend panels, in the same places, WITH and ONE EACH. So
   no slope-limited cubic (nothing stored changes; proof 1 untouched; the bar stays tier B: EQUAL all 0..fold median 1.34%, 90th 10.8%, 99th 37.9%).
   Sheet: `Temp/tide/tide-sheet.png`, copy at `I:\DEBASER\sessions\handovers\tide-sheet-gl7b-2.png`.

## Proof (word for word where it matters)
- `npm run checks -- --only check-cyclical-tide`: `ok check-cyclical-tide.cjs ... 1/1 checks passed`; `node Temp/check-cyclical-tide.cjs` in full
  (`check2.log`, exit 0): bar tier B, foldstart median 0.0956 / 90th 0.4484 / 99th 4.684, REQUIRED ARGUMENTS lines 5 6 8 9 10 11 12 refused, "PLAN
  SEARCH SLICED: 317 walks ... handed the turn back 159 times before the star work began (slice 159)".
- `npm run checks -- --only check-structure`: passed.
- `node Temp/cyclical/mutate-tide.cjs` (heavy-step): "real tide.ts: green", **all 28 plants red** (`plants2.log`; the 26 earlier + the two new).
- `--time`, PC alone: `time2.log` (the runs above). tsc --strict on tide.ts: clean. eslint on tide.ts: see the push line (queued behind other lanes).

## Not done / honest limits
- Worst slice under 5 ms is met at a slice size of 2000 star-steps (3.9 to 4.1 ms), not at 5000 (5.0 to 5.3 ms). The first star slice, about 4 ms, is
  the floor at any size tried: its time is cold code, not the amount of work.
- The `--time` check can only run on the PC (heavy-step --worker-only); on SERVER it measures other lanes' noise.
- eslint result goes in the push line.
