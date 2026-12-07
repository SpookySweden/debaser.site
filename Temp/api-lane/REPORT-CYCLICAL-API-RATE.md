STATE: done

# CYCLICAL-API-RATE report

## The API (`app/lib/backdrops/cyclical/rate-ladder.ts`, PORTABLE: RATE, imports only `../shared/time-scale`)
```ts
import { rateAcross, wordsFor } from './rate-ladder';
const r = rateAcross({ rung, fade, cosmosRate, galaxyRate }); // { cosmos, galaxy, shown }
cosmosEngine.rate = r.cosmos; galaxyEngine.rate = r.galaxy;   // each engine's own, never 0
label.third = wordsFor(r.shown);                              // = scaleWords(shown): `1 S = 28 MILLION YEARS`
```
Also exported: `FALLBACK_RATE` (1), `stepFactor(cosmosRate, galaxyRate, d)` (the most the shown rate may move in a fade step d), types `Rung`, `RateAt`, `Rates`.

## Stated answers (junk and choices)
- shown = geometric blend: exp(ln c + t (ln g - ln c)); t = fade on 'in', 1 - fade on 'out', 0 at 'cosmos', 1 at 'galaxy'. Ends taken exactly.
- One fade step of 1/60 moves it by at most (larger/smaller)^(1/60) (2.0x at 1e18 apart).
- cosmos / galaxy = each engine's own given rate, constant through the hand-over (so trivially monotone, never frozen), in view or not. The shown rate is the one that is monotone in fade.
- Bad rate (NaN, 0, -0, negative, infinite, non-number) = 1 sim s per real s. Fade: held to 0..1, +-Infinity held, NaN / missing = 0. Unknown or missing rung = 'cosmos'. Missing `at` = all fallback. Never NaN, never 0.
- wordsFor is scaleWords as it is (so wordsFor(0) = TIME STOPPED, as the shared scale says; rateAcross never gives 0).

## Check output (`node Temp/check-cyclical-rate.cjs`, via heavy-step --light)
`check-cyclical-rate: OK`
Asserts 1 to 8: continuity (1/60 and 1/600 steps, 8 rate pairs up to 1e18 apart, rungs meeting), never frozen, monotone and in range, words equal scaleWords over a sweep, in(f) = out(1-f), the ends, junk, purity (frozen inputs, fresh objects, only the time-scale import).

## Plants (`node Temp/cyclical/mutate-rate.cjs`)
Output: `green  unplanted: check-cyclical-rate: OK` ... `mutate-rate: unplanted green, all 17 plants turned the check red`. All 17 red:
fallback 0; rate 0 accepted; linear blend; smoothstep ease; out same direction as in; in/out swapped; fade wraps (1 becomes 0); NaN fade uncaught; galaxy rung = cosmos; cosmos rung shows galaxy; ends not exact; cosmos engine frozen at galaxy; galaxy engine frozen at start; words lower-cased; unknown rung = galaxy; input written to; extra import.
Dropped as equivalent: "fade not held to 0..1" (and an unused shared-state plant): with t compared <=0 / >=1 first, an unclamped fade gives identical answers, so the clamp is belt and braces.

## Commits / branch
Branch `claude/omega-api-rate` (commit below; not pushed: pushing the branch needs the coordinator's word here, no one to ask).

## Not proved
- `dive.ts` is not in this worktree (not on this branch), so I could not read how rungs and fade run today; I took the brief's shape. Question for CYCLICAL: does 'in'/'out' fade run linearly in time? The step bound assumes fade moves 1/60 per frame of a 1 s hand-over; a shorter hand-over scales the factor as (ratio)^(dt/duration).
- `npx tsc --noEmit -p .` reports 16 errors, all `LayoutProps` / `PageProps` not found (Next's generated types, absent without a build); none in the new file. eslint on rate-ladder.ts: clean, exit 0.
- Not wired anywhere (as briefed). No browser or visual proof.
