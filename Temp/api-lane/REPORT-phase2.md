STATE: done

# API-LANE phase: the phase layer (CYCLICAL push 3)

## The API (`app/lib/backdrops/cyclical/phase-layer.ts`, new, pure, imports nothing)
```ts
import { phaseLayer, weights } from './phase-layer';
// per galaxy the dive lands in; own = the reader's knob values (never written)
const ph = phaseLayer({ stage: place.stage, age: place.age, home: seed === 1998, pointB }, own /*, { homeFollows: false } */);
const state = makeStarState({ ...ph.values /* holes, systems, glow laid over */ });
ageStars(state, ph.age);            // undefined for home = STARFIELDPLUS as ever
if (ph.stepped) stepGalaxy(dt);     // false at POINT B for non-home galaxies: truly still
const w = weights(place.stage, place.age, state.systems.length); // { hot, dwarf, holeGrowth } per-system counts
```
- Stage union defined locally (same strings as fate.ts; fate.ts is not imported).
- Knob keys/ranges (from starfieldplus/def.ts, none missing): `holes` 0..100 step 5 (default 50), `systems` 20..320 step 10 (220), `glow` 0..100 step 5 (50). A missing/odd own value uses that default (stand-in), then is clamped.
- Look: progress p = 0 unlit, 0.1..0.9 by age through young/burning/fading/spent (age held to each stage's band 0-.25/.25-.6/.6-1/1, so order holds even for an off-band age), 1 swallowed. holes -> max, systems -> min, glow -> min by p, snapped to the step. Swallowed = holes 100, systems 20, glow 0.
- age out: clamp 0..1; NaN/Infinity/non-number -> undefined (what `ageStars` itself does); swallowed -> 1.
- Home: values deep-equal own (a copy), age undefined, stepped true, in every stage and at POINT B; `homeFollows:true` makes it follow like any galaxy.
- weights: dwarf = round(n*age*0.5), hot = n - dwarf, holeGrowth = 1+1.5*age; swallowed = hot 0, dwarf 0, full growth. Junk: n hot, no dwarfs, growth 1.
- AGE_DWARFS / AGE_HOLES copied locally (no engine import); the check reads sim.ts and fails if they drift.

## Check output (heavy-step, gaming PC)
```
phase layer: all 7 promises hold (AGE_DWARFS 0.5, AGE_HOLES 1.5, ranges from def.ts)
```
Covers all 7 "done means" points: (1) home neutral/homeFollows, (2) monotone + swallowed end, (3) frozen own + ranges and steps (incl. out-of-range and junk own), (4) POINT B stepped, (5) age clamp, (6) weights vs constants read from sim.ts AND ageStars's real dwarf count (its ageDraw copied, tolerance max(6, 8% of n)), (7) junk never throws.

## Plants (`node Temp/cyclical/mutate-phase.cjs`, whole run via heavy-step): all 25 turned red; unplanted green
```
green  unplanted: phase layer: all 7 promises hold ...
mutate-phase: unplanted green, all 25 plants turned the check red
```
Plants (all red): home follows by default; homeFollows does nothing; home gets an age; home at POINT B not stepped; holes fall; systems rise; glow untouched; swallowed no further than spent; off-band age not held; POINT B still stepped; no snap to step; no range clamp; own written (frozen throws); age not clamped to 1; NaN age -> 0; swallowed keeps its age; AGE_DWARFS drift; AGE_HOLES drift; weights ignore age; hot+dwarf != n; swallowed keeps suns; unknown stage throws; unknown stage treated as burning; null `at` throws; neutral returns own object uncopied. No equivalent mutants dropped. (First run had 2 plants whose text didn't match the source; fixed the plant text, re-ran: 25/25.)

## tsc / lint
`npx tsc --noEmit -p .` through heavy-step: exit 0 (45 s). eslint on phase-layer.ts: 0 errors, 0 warnings (Temp/*.cjs is lint-ignored by the repo).

## Branch / commits
claude/omega-api-phase; one commit (see `git log`), pushed to origin on that branch only. Not main.

## Not proved / choices beyond the brief / questions for CYCLICAL
- Nothing is wired: no sandbox/engine/sheet hookup (forbidden files untouched). The look curve (p 0.1..0.9 linear in age; systems and glow reach their floor only at `swallowed`) is a first pick for CYCLICAL to tune; ranges and steps are held, so the sheet will accept the values.
- Brief says systems/glow non-increasing from `unlit`, so an UNLIT galaxy has the MOST systems/glow (p=0). SPEC prose says before FRICTION a dive finds "dark-matter threads with no stars yet". If unlit should show few suns, that is a different curve (systems start low at unlit): QUESTION for CYCLICAL; I took the brief literally.
- `weights.dwarf` is the expected count (rounded); ageStars's real count differs by a few (checked within tolerance). Per-system "hot" does not model AGE_COOL (colour only, applied by ageStars itself).
- `stepped` is false for a junk-stage galaxy? No: junk is neutral, stepped true (stated), even at POINT B.
- Lint on Temp check files not possible (ignored); only syntax/run proof.

## Launcher (2026-12-07T01:20:56.753Z)
api-lane: phase ended: success; claude-sonnet-5-5, 466 s, 22 turns, $0.5233 (CLI $0.5233, watchdog $0.2978) of the $25.00 cap; key source ANTHROPIC_API_KEY; ledger line written (caller API-LANE)
Log: I:\DEBASER\sessions\api-lane\2026-12-07T0113-phase.log

## Fix (2026-12-07): an UNLIT galaxy is dark (coordinator's ruling, brief CYCLICAL-API-PHASE fix)
What changed in `phase-layer.ts` (API unchanged; same snippet as above):
- `unlit`: holes 0, systems 20, glow 0 (the knobs' minimums, whatever the reader's own); `age` undefined (also in `weights`: n hot, no dwarfs, growth 1); `stepped` still false only at POINT B (the check's POINT B promise covers every stage).
- `young` at age 0 is the reader's own values (the brightest; `PROGRESS_LIT_FROM` 0.1 -> 0). Lit stages run p 0..0.9 by age, swallowed 1: holes up, systems and glow down, as before.
- Home stays neutral in every stage; homeFollows unchanged.
Check's promise 2 now: unlit is the dark end (systems min, glow 0, holes min, no other stage darker); a newborn young keeps own; from young on monotone; swallowed is the hole-dominated end. Promise 5 (age) and 6 (weights) read unlit as no-age.

Check output (`node Temp/check-cyclical-phase.cjs`, heavy-step light lane):
```
phase layer: all 7 promises hold (AGE_DWARFS 0.5, AGE_HOLES 1.5, ranges from def.ts)
```
Plants (`node Temp/cyclical/mutate-phase.cjs`, heavy-step), word for word:
```
green  unplanted: phase layer: all 7 promises hold (AGE_DWARFS 0.5, AGE_HOLES 1.5, ranges from def.ts)
red  home follows the cycle by default: home neutral values at unlit pointB=false
red  homeFollows does nothing (home stays neutral): homeFollows makes home follow like any galaxy at unlit
red  home is neutral in values but gets an age: home age undefined at unlit
red  home at POINT B is not stepped: home stepped at unlit pointB=false
red  holes fall instead of rising: young never brighter than newborn (holes)
red  systems rise instead of falling: young never brighter than newborn (holes)
red  glow is left alone: swallowed: glow at min
red  swallowed is no further along than spent: swallowed: holes at max
red  a stage age outside its band is not held to the band: banded: fading at age 0 is not younger than burning at 0.99
red  POINT B is still stepped: unlit at POINT B is not stepped
red  values are not snapped to the knob step: holes=61.25 on its step
red  values can leave the knob range (no clamp): systems non-increasing spent -> swallowed
red  own is written (holes written back into the reader’s values): <anonymous_script>:110
red  age is not clamped to 1: age 1.7 at young
red  a NaN age becomes 0 instead of undefined: age Infinity at young
red  swallowed passes its own age, not 1: swallowed is fully aged
red  unlit is treated as the brightest (the old behaviour: own values): unlit: holes at the knob minimum (no grown holes)
red  unlit gets grown holes: unlit: holes at the knob minimum (no grown holes)
red  unlit keeps more than the minimum of suns: unlit: systems at the knob minimum
red  unlit has some glow: unlit: glow at 0
red  unlit gets an age: unlit has no age (given 0)
red  unlit is never stepped: unlit off POINT B is stepped
red  young starts dimmer than the reader’s own: a newborn young galaxy keeps the reader's own holes
red  AGE_DWARFS drifts from ageStars: AGE_DWARFS copied right
red  AGE_HOLES drifts from ageStars: AGE_HOLES copied right
red  weights: dwarf share ignores age: unlit weights: no age, n hot (n=1)
red  weights: hot + dwarf is not n: hot + dwarf = n (n=1, young, 1)
red  weights: a swallowed galaxy keeps its suns: swallowed: no suns
red  an unknown stage throws: Got unwanted exception: unknown stage  does not throw
red  an unknown stage is not neutral (treated as burning): unknown stage  is neutral
red  a null `at` throws: Got unwanted exception.
red  neutral hands back the reader’s own object (no copy): values is a copy, not own
mutate-phase: unplanted green, all 32 plants turned the check red
```
25 old plants kept (one's text updated to the new source) + 7 new (unlit as brightest, unlit holes, unlit suns, unlit glow, unlit age, unlit never stepped, young dimmer than own). No equivalent mutants dropped. (First run: unplanted was red because the check read AGES.young=0.12 as "own"; fixed the check to use age 0, re-ran.)

Not proved / notes:
- `npx tsc --noEmit -p .` on the worker exited non-zero with 16 errors, all `Cannot find name 'LayoutProps'/'PageProps'` in app/ route files (Next's generated route types are absent in that lane copy); none in phase-layer.ts or cyclical/. The previous run got exit 0 on a copy that had them. I could not get a clean tsc here; phase-layer.ts itself has no error listed.
- eslint on phase-layer.ts printed nothing (no findings); I did not see its exit code line.
- Choice beyond brief: `stepped` for unlit is `pointB !== true` (as every stage), not always true, because the original promise 4 says every non-home galaxy is still at POINT B. Question for CYCLICAL: if an unlit galaxy should keep moving at POINT B, say so.
