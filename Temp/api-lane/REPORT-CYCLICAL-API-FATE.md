STATE: done

# CYCLICAL-API-FATE: report

## The API (`app/lib/backdrops/cyclical/fate.ts`, "PORTABLE: FATE", imports `type Cycle` from `./rails` only)
```ts
import { fateAt, newFate, newPlace, stageIntoBuf, wordsOf, stageOf } from './fate';
// hot path, no per-dot objects (per galaxy dot i, at cycle share f):
const fate = newFate(), place = newPlace();            // once
fateAt(cycle, i, fate);                                // Float64Array [ignite, tau, swallow] <- the cycle's columns, allocates nothing
stageIntoBuf(place, fate, f);                          // place.stage, place.age (0..1 for ageStars), place.years
const words = wordsOf(place);                          // 'BURNING · 6.9 BILLION YEARS IN'
// one-off, the brief's shape:
const r = stageOf({ ignite, tau, swallow }, f);        // { stage, age, words }
// for phase-layer: r.stage is the rails stage; Stage = 'unlit'|'young'|'burning'|'fading'|'spent'|'swallowed'; STAGES lists them in order.
```
Stage rules (named constants): stage by age = (f - ignite)/tau clamped 0..1: young < YOUNG_TO 0.25 <= burning < BURNING_TO 0.6 <= fading < FADING_TO 1 <= spent;
a boundary belongs to the later stage. unlit before ignite or never lit (age 0). swallowed from f >= swallow (Infinity = never), age frozen at
what it had then (0 if never lit). age holds at 1 once spent. Odd input: NaN f = 0; NaN ignite = never lit; NaN swallow = never; NaN/<=0 tau = TAU_LEAST 1e-6 (burns out at once).
Words: `STAGE · N.N BILLION|MILLION YEARS IN`, plain `UNLIT` / `SWALLOWED`; years = share since ignition x YEARS_PER_CYCLE (13.8e9).

## Check output (word for word, through heavy-step on the gaming PC)
```
7: stageIntoBuf heap growth over 1M calls: 17581152 bytes (fateAt: 69512, control: 70712)
check-cyclical-fate: OK
```
Also: `npx tsc --noEmit -p .` exit 0; `npx eslint app/lib/backdrops/cyclical/fate.ts` exit 0.

## Plants (Temp/cyclical/mutate-fate.cjs): unplanted green, all 23 plants red
Final run output: "mutate-fate: unplanted green, all 23 plants turned the check red". Plants: the three stage boundaries as <= (x3); YOUNG_TO out of order; swallow `>` not `>=`;
swallow never wins; never-swallowed swallowed at f=Infinity; NaN f read as far end; NaN/zero tau uncaught; TAU_LEAST 0; age unclamped; age wraps;
age rises after swallow; never-lit lit at f=Infinity; unlit stage skipped; words not upper case; stage word not first; years uncapped (too long);
years unscaled; stageInto mutates its input (frozen -> throws); fateAt wrong column; fateAt allocates per call; fate.ts imports rails at run time.
First run had 2 still green: the BURNING_TO `<=` (rounding hid the boundary: fixed with an exact ignite 0 / tau 1 case) and "NaN f not caught"
(an EQUIVALENT mutant: NaN f gives unlit age 0 either way; replaced by "NaN read as the far end").

## Commits / branch
Branch claude/omega-api-fate. See `git log` (one commit: fate.ts, check, mutate, this report). Not pushed to main.

## Choices beyond the brief
- `fateAt` writes into a **Float64Array(3)** (`FateBuf`), not an `{ignite,tau,swallow}` object: measured, three double stores into an object field allocated
  ~47 bytes/call in this V8 (47 MB per 1M calls) and failed "allocates nothing"; the typed array measured clean. `fateOf(buf)` converts to the object `stageOf` takes.
- `stageInto`/`stageIntoBuf` (zero-object path) is NOT claimed allocation-free: writing doubles to the Place fields measured ~17 bytes/call; the check prints it, doesn't assert it.
  `fateAt` is the asserted one (brief item 7). If CYCLICAL needs the stage path free too, Place should become a typed array too: say so.
- Stage names follow brief's set; rails.ts names none (it speaks of ignites/burns/swallowed). Stage cut-offs (0.25/0.6/1 of tau) are my first picks, for OMEGA to tune.
- age = since/tau clamped (linear, 1 at ignite+tau) as the brief said; `spent` therefore starts at age 1 (p = 1/e of the light left), not at 3 tau.
- YEARS_PER_CYCLE = 13.8e9 is a stand-in: cycle.ts has no year scale. Question for CYCLICAL: what should one cycle be worth in years?
- The check compiles rails.ts (with its imports) to a temp folder via the TypeScript API to call makeCycle, then deletes it.

## Not proved
- Nothing was run in a browser or against phase-layer / ageStars; no wiring was done (new files only).
- Section 5 covers 3 low-detail cycles (u,n = 0/5, 0/6, 1/2) at 400 steps, not HIGH detail.
- The allocation figure is V8 version dependent (node v24.21 on the gaming PC).
