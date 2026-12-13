STATE: done

# API-HEARTSEED report

## What was built
`app/lib/backdrops/starfieldplus/heartseed.ts`: `seedHeart(seed, params): HeartGas` (the exact `HeartGas` type of heartgas.ts, unchanged; heartgas.ts and unlitgas.ts untouched). `params` is `stepHeartGasInput` minus `dt` (`HeartSeedParams`). Also exported: `densityAt`.

How it works: the steady stream's density along the orbit follows from heartgas's own law (speed in goes as rho^-0.5, so the share found at a distance is sqrt(rho) x the chance a deal lay at or beyond it, thinning over the top tenth). Each slot gets one stratum of that density (inverse of its running sum) and one stratum of the circle, both shuffled by the seed, height as the deal's own. Slots take the nearest lit wisps in the reach (as a frame would), at the wisp's own full light. A final zero-time `stepHeartGas` lays out position / way / run / heat and `stillOff`, moving nothing.

## Call site (for the owning lane)
Where the heart's state is made on entering a heart (`newHeartGas(list.length)`):
```ts
import { seedHeart } from './heartseed';
const { dt: _dt, ...rest } = frameInput;   // the same input stepHeartGas takes
heartGas = seedHeart(seedOfThisGalaxy, rest); // seed: e.g. the galaxy's seed, so re-entering looks the same
```
then `stepHeartGas(heartGas, {...rest, dt})` every frame as now. Nothing else changes.

## Check output (Temp/check-starfield-heartseed.cjs, run through heavy-step)
```
long run: 28824 places sampled over 1201 looks, steady fall rate 1.068 a second
distance share-curves: Kolmogorov gap 0.0048 (tolerance 0.02) over 7200 seeded and 28824 long-run places
first 3 s: mean fall rate 1.050 a second (steady 1.068), worst 3 s over the steady count by 0.79, worst second 2
tolerances: KS 0.02, sector premise 0.5, rate 35%, slack 3 whole
heartseed check: green
```
Tolerances named: KS gap on distance 0.02; every 12th of the circle holds n/12 within one on every seed (observed exactly even); fall rate within 35% of steady (observed 1.050 vs 1.068); any 3 s loses at most steady count + 3 whole (observed worst +0.79).

## Plants (Temp/starfield/mutate-heartseed.cjs): 14, all caught (unplanted green)
1 today's empty start; 2 all at one phase; 3 burst at start (all just over the edge); 4 seed ignored; 5 even spread in distance (not the stream's density; was MISSED at KS 0.06, tolerance tightened to 0.02, now gap 0.054, caught); 6 unstratified angles; 7 light starts at 0; 8 farthest wisps taken; 9 no layout/stillOff frame; 10 writes to its input; 11 half the slots; 12 flat height; 13 Math.random; 14 share ignored.
Equivalent mutant dropped: unshuffled orbit strata (slot k always the k-th stratum): still the same distribution and per-seed different by jitter, so no claim can tell it apart.

## Commits / branch
Branch `claude/api1213-heartseed`; not pushed (no word to).

## Not proved / choices
- Tested on a synthetic wisp list (70 lit, 30 far, static), not on real `stepWisps` output; the wisps move in the real thing, and a streamer's own place is independent of its wisp once held, so I expect no difference, but it is untested live.
- tsc and eslint were NOT confirmed: both were asked through heavy-step but sat in its queue behind other lanes for over 30 min (one earlier attempt was killed at its time limit, a second tsc was still queued when I stopped, output empty). The file is plain TypeScript using only heartgas.ts exports (`edgeOf`, `hash01`, `newHeartGas`, `stepHeartGas`, types), and the check transpiled and ran it, but a type error is not ruled out. Run `npx tsc --noEmit -p .` and `npx eslint app/lib/backdrops/starfieldplus/heartseed.ts` before wiring.
- Choice: the long run (premise) is heartgas from an empty start, 800 s at 30 fps, sampled after 200 s. A static list means slots never swap wisps; with a drifting list a veil whose wisp goes dark fades and is retaken (that is heartgas's own behaviour, not the seed's).
- Beyond the head: `rate` (C8) is accepted via params but does not change the distribution (it only scales time, so the shape is the same); the fall rate after seeding scales with it as for a long run.
- Question for the owning lane: which seed to pass (galaxy seed suggested).
