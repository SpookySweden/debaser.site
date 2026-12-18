STATE: done

# API-GASDRAW: how gassy a galaxy is, for its web dot from afar

Branch `claude/api1213-gasdraw` (pushed; never main). Files: `app/lib/backdrops/cyclical/gasdraw.ts`, `Temp/check-cyclical-gasdraw.cjs`, `Temp/cyclical/mutate-gasdraw.cjs`, this report.

## The API and where the owning lane (LIVING SKY) wires it
```ts
import { gassinessOf } from './gasdraw';
// per galaxy dot in the web, each frame (a Map lookup + arithmetic, ~300 ns warm):
const gas = gassinessOf(spec.kind, seed, age);   // 0..1; age = fate.ts's lit-life age, 0 young .. 1 spent
// the haze/dot colour then mixes toward the gas hue by `gas` (blue-ward for a gassy galaxy); the hue is the lane's choice.
```
- `f` is the age along the lit life, 0..1 (fate.ts: young to 0.25, burning to 0.6, fading to 1, spent 1). It is eased between stages through field.ts's own `gasShares`, so a dot never pops at a stage turn. NaN reads as 0, +Infinity as 1, negatives as 0.
- How it agrees with the close-up: the number is `1 - exp(-meanGas / 0.03)`, where `meanGas` is the mean of `fieldFor(kind, seed, RADIUS[kind], 'young').at(...).gas` over 1,200 fixed golden-angle points in the volume (disc to 1.15 R, +-300 up and down), times `gasShares(stage, f).gas`. It reads field.ts directly, so a change to field.ts's gas moves the dot with it.
- Cost: the first call for a (kind, seed) samples the field once (1.2 ms measured for a spiral) and keeps it (up to 4,096 galaxies per kind, oldest dropped). If a 1 ms first-call stall matters when many galaxies enter the web at once, warm with `gassinessOf(kind, seed, 0)` spread over frames.
- Unlit / swallowed are not stages here (f is a lit-life age): the caller shows swallowed galaxies without a dot, and unlit reads as young.

## Check output (node Temp/check-cyclical-gasdraw.cjs, on the gaming PC via heavy-step)
```
1. Spearman over 50 galaxies (30 spiral, 10 dwarf, 10 giant): 0.883; spirals alone: 0.903
2. mean gassiness at f 0: spiral 0.477, dwarf 0.479, giant 0.113
3. never rises with f, no step over 0.005 per 0.001, none across 0.25 / 0.6 / 1; young >= 4x spent: ok
4. deterministic (second call, reverse order, fresh module): ok
5. no NaN, always 0..1 over 3 kinds x 7 seeds x 12 odd f: ok
6. spirals span 0.383 .. 0.608; 50 distinct values of 50: ok
7. 294 ns per warm call (1,000,000 calls over 50 galaxies; sink 273094.1); first call of a new spiral 1.20 ms
check-cyclical-gasdraw: all green
```
The truth for claim 1 is an independent sample (6,000 random points, not the module's 1,200 golden-angle ones).
Claim 2 quotes LIVING-SKY.md's gas line "Times the kind (spiral 1, dwarf 1.2, giant 0.12)" and "a giant's `gas` never over 0.15" / "none in a giant or the bulge": the giant is the least gassy, at most a third of a spiral.

## Plants (node Temp/cyclical/mutate-gasdraw.cjs): unplanted green, all 14 red
red: ignores kind (0.533); ignores seed (0.524); a step in f halving at 0.5 (step 0.19); a step at the named 0.25 (0.146); constant 0.5 (Spearman NaN); inverted rank (-0.883); NaN at f 0 (-0.497); random (source scan: no Math.random); plus 1 (NaN: constant 1); ignores the stage (young not 4x spent); no cache (899,548 ns per call); one-point sample (0.272); NaN f reads as NaN (first run was STILL GREEN: the check did not test odd f read as the nearest end; I added that assertion, then it went red); reads a clock (source scan).
Equivalent mutant dropped: MOST_KEPT 4096 -> 8192 (only the cache size; no answer changes).

## Commits
GASDRAW module + check; "short timing run first so an uncached version fails fast" (the no-cache plant otherwise ran a million 1 ms calls, ~15 min); "odd f reads as the nearest end".
Typecheck `npx tsc --noEmit -p .` through heavy-step: exit 0. `npx eslint` on gasdraw.ts: exit 0.

## Choices beyond the head
- Calibration `ref: 0.03` (first draft 0.12 gave spirals only ~0.15): spirals now sit 0.38..0.61, giants ~0.11. Exposed in `GAS_DRAW`; the lane may retune the range for the colour.
- Spearman target is over a mixed 50 (30/10/10); within spirals alone it is 0.90 (check asks >= 0.6).
- Dwarf (0.479) is marginally gassier than the spiral (0.477) on average: LIVING-SKY.md gives the dwarf 1.2x but field.ts's dwarf smear covers less volume; the code wins, so they are about equal. The check does not require dwarf > spiral.

## Not proved / questions
- Not checked against a real picture of the web (no browser here): whether 0.1..0.6 reads well as a colour is the lane's look decision.
- Question for LIVING SKY: should `f` be the whole-cycle age including unlit/swallowed? I took lit-life 0..1 as `fate.ts` gives it.
- The hue mapping and the call site in the web's dot drawing are not built (shared hookup files are off limits to me).
