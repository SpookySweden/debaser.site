STATE: done

# CYCLICAL-API-PREFETCH report

Branch `claude/omega-api-prefetch`. Files (all new): `app/lib/backdrops/cyclical/prefetch.ts` ("PORTABLE: PREFETCH"),
`Temp/check-cyclical-prefetch.cjs`, `Temp/cyclical/mutate-prefetch.cjs`. No shared or frozen file touched.

## The API
- `newPrefetch(opts?: Partial<{ holdMs: 400, switchMargin: 0.15, reach: 120, zoomShare: 0.6 }>)`: plain numbers/booleans (clone-safe). Junk options fall back to defaults.
- `prefetchAt(p, { px, py, heading: ArrayLike<number> | null, zoom, zoomMost }, dots, nowMs): number | null`
  `dots` = `{ seed, x, y }[]` or columns `{ n?, seed, x, y }` (typed arrays; n defaults to the shortest column).
- `resetPrefetch(p)`, `heldOf(p)`; exports `DEFAULTS`, `AHEAD` (0.2), `FADE` (0.25).
- Score = nearness (1 at the pointer, 0 at `reach`) + up to AHEAD for lying along the heading (minus for behind; fades in over the
  nearest 25% of reach so a dot under the pointer always beats an ahead one). Exact ties: first dot in the list.
- Hysteresis: rival replaces held only if it leads by `switchMargin` for `holdMs` unbroken (a lapse or a different rival restarts the hold; time going backwards restarts it). Held dot out of reach/list: best takes over at once.
- null: zoom < zoomShare*zoomMost (also forgets the held dot), no dot within reach (forgets too). Non-finite pointer/zoom/zoomMost/nowMs: null, state untouched. Bad heading = still. NaN dots/seeds skipped.

Wiring (CYCLICAL):
```ts
const pf = newPrefetch();            // once
// each idle frame (view + heading pair reused, to stay allocation-free):
const seed = prefetchAt(pf, view, { seed: dotSeeds, x: dotScreenX, y: dotScreenY }, nowMs);
if (seed !== null && !has(keep, seed)) makeAhead(seed);
```

## Check output (through heavy-step, gaming PC)
`check-cyclical-prefetch: OK` (also green as the "unplanted" line of the mutate run).

## Plants (`node Temp/cyclical/mutate-prefetch.cjs`), final run, word for word
```
green  unplanted: check-cyclical-prefetch: OK
red  switchMargin ignored (any lead counts): 3: a lead under switchMargin never wins
red  holdMs ignored (switches the moment a rival leads): 3: a pointer wobbling between two dots changed 300 times in a minute
red  a rival that loses the lead keeps its hold running: 3: it leads again: a fresh hold
red  a different rival inherits the first one's hold: 3: another rival does not inherit the first one's hold
red  time going backwards counts as held time: Expected values to be strictly equal:
red  heading ignored: 2: heading [1,0] picks 2
red  heading reversed (favours dots behind): 2: heading [1,0] picks 2
red  no fade: direction outranks a dot under the pointer: 2: under the pointer wins
red  no zoom gate (far out still picks): 4: zoomed fully out is null
red  zoom gate boundary: exactly at the share is null: 4: exactly at the share is not null
red  reach ignored (any dot on screen is a candidate): 3: out of reach hands over at once
red  reach edge is out: 4: a dot exactly at reach is in
red  zooming out keeps the held dot: 4: zooming out forgets the held dot
red  ties go to the last dot: 2: an exact tie goes to the first
red  distance ignores y (objects): 2: nearest in y too (a dot straight below)
red  a held dot out of reach is still held: 3: out of reach hands over at once
red  a non-finite seed is a candidate: 7: dots with a NaN seed or position are skipped
red  reads Math.random: 5: no random or clock in the source
red  allocates an object per call: 6: prefetchAt grew the heap by 41543440 bytes over 1M calls (control 944472)
red  the state holds a function (not clone-safe): Got unwanted exception: 1: structured-clone safe
red  a NaN clock is not refused: 7: NaN nowMs gives null
red  reorders the caller's dots: 2: an exact tie goes to the first
red  columns ignore n: Expected values to be strictly equal:
mutate-prefetch: unplanted green, all 23 plants turned the check red
```
23 plants, all red. No equivalent mutant dropped. Three plants were first STILL GREEN (margin ignored, lapse-not-reset, no
fade): the check's tests were too weak, so I sharpened those three tests (margin: a 0.017 lead held for 2 minutes; lapse: a pointer where
the rival is nearer but under the margin; fade: a dot 10 away ahead vs one under the pointer), then all went red.
Typecheck `npx tsc --noEmit -p .`: exit 0. `npx eslint app/lib/backdrops/cyclical/prefetch.ts`: exit 0.

## Things to know / choices beyond the brief
- Added a 4th option `zoomShare` (default 0.6) and `AHEAD` 0.2 / `FADE` 0.25 constants (judgement; tune on the LAPTOP).
- The heap check (1M calls, Float32/Uint32 columns) runs on a FRESH copy of the module. Run after the object/typed/plain-array
  tests on the same copy it showed ~27 MB growth: V8 had gone generic on the mixed input types and boxes the numbers it reads.
  The page uses columns only, so that is the real pattern; but if CYCLICAL ever feeds BOTH objects and columns to one `Prefetch`
  module instance, expect boxing. Seeds under 2^31 in that test; a returned seed over 2^31 may be boxed by the engine.
- The "reads Math.random" plant is caught by the source grep (the throwing stub also stands ready).
- The mutate script LF-normalises the source (the PC checkout has CRLF).

## Not proved
- Timing on the LAPTOP; cost of the loop for very many dots (it is a linear scan of all dots each call: fine for the cosmos's
  few thousand, CYCLICAL may want to pass only dots near the pointer).
- Nothing wired in; no browser or live check (not applicable).
- The picks' usefulness (the AHEAD/margin/hold values) is untested against real dives; defaults are reasoned, not measured.

## Questions for CYCLICAL
- Is `dots` x/y given in screen units for all dots (including off-screen ones)? Passing only the on-screen ones would cut cost.
