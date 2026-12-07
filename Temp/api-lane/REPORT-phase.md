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
