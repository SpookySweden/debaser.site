STATE: done

# CYCLICAL-API-LOD report

## The API (`app/lib/backdrops/cyclical/lod.ts`, "PORTABLE: LOD")
- `newLod(bands, opts?: { hysteresis, prefetchS })` (defaults 0.1 and 2 s). Throws RangeError for: empty or non-array bands, a band that is not a finite number, bands not strictly ascending, hysteresis outside 0..<1, prefetchS not finite or negative. (I chose "refuse" over "handle quietly".)
- `lodAt(l, z, vz, opts?: { teleport?: boolean }) -> { rung, prefetch }`. No dt argument was needed: prefetch uses `prefetchS` held in the Lod.
- Extras: `placeLod(l, z)` (settle a fresh Lod on its rung for the very first call), `resetLod(l)`, `rungOfLod(l)`.
- The result object is the Lod's own `l.out`, reused every call (documented in the header): read both fields at once. Pass no fresh `opts` object (hold a constant `{ teleport: true }`) or it allocates.
- Edge e is crossed upward at z >= e + |e|*hysteresis and downward at z < e - |e|*hysteresis (|e| so negative/log edges keep the margin the right way round). One rung per call unless teleport. Prefetch = the rung beyond the edge heading toward, when z + vz*prefetchS passes that hysteresis line; null when still, moving away, on the end rung, or vz/z not finite.

Wiring snippet:
```
const l = newLod([2, 9, 40], { hysteresis: 0.1, prefetchS: 2 });
// each frame
const r = lodAt(l, z, vz);
if (r.rung !== shown) { shown = r.rung; load(shown); }
if (r.prefetch !== null) warm(r.prefetch);
// sky starts at a depth: placeLod(l, z); a cut: lodAt(l, z, 0, TELEPORT)
```

## Check output (`node Temp/cyclical/mutate-lod.cjs`, through heavy-step --light, run on SERVER's light lane / PC)
```
green  unplanted: check-cyclical-lod: OK
red  no margin on the way up (flaps at the edge): 1: just under 2.2 stays on rung 0
red  no margin on the way down (flaps at the edge): 1: just over 1.8 keeps rung 1
red  the margin is signed (a negative edge inverts it): 1: negative edge: inside the margin keeps rung 0
red  a jump skips rungs (loops without a teleport): 2: mid-walk it names the rung after the one just reported
red  teleport is ignored (walks instead): setup: standing on rung 2
red  a step down goes two rungs: 1: under 1.8 drops to rung 0
red  prefetch names two rungs ahead: 2: 1 + 0.7 x 2 = 2.4, past the up line 2.2 within 2 s: rung 1
red  prefetch names the rung it is on (going down): 2: heading down: 5.5 - 4 = 1.5 under 1.8: rung 0
red  prefetch looks at the bare edge, not the hysteresis line: 2: 1 + 0.5 x 2 = 2.0, short of 2.2: null
red  prefetch ignores the horizon: 2: 1 + 0.5 x 2 = 2.0, short of 2.2: null
red  a non-finite z is not ignored: 6: z = Infinity is ignored
red  lodAt allocates an object per call: 4: lodAt grew the heap by 71909832 bytes over 1M calls (control 63272)
red  lodAt returns a fresh result each call: the result object is reused
red  a function in the Lod (not clone-safe): Got unwanted exception: plain data
red  unsorted bands accepted: Missing expected exception (RangeError): 6: unsorted bands are refused
red  empty bands accepted: Missing expected exception (RangeError): 6: empty bands are refused
red  NaN and Infinity bands accepted: Missing expected exception (RangeError): 6: Infinity bands are refused
red  the caller's bands are kept, not copied: <anonymous_script>:65
red  a hysteresis of 1 or more accepted: Missing expected exception (RangeError): 6: hysteresis 1 is refused
mutate-lod: unplanted green, all 19 plants turned the check red
```
All 19 plants (brief asked 8+) turned it red. Dropped as equivalent before running: removing the `r < bands.length` / `r > 0` guards (an undefined threshold compares false, so behaviour is identical).

## Typecheck and lint
- `npx tsc --noEmit -p .` (heavy-step): 16 errors, all `Cannot find name 'PageProps'/'LayoutProps'` in app/ pages (Next's generated route types are absent in this fresh worktree); none in lod.ts (log: Temp/api-lane/tsc.log, not committed). Not proven clean project-wide, only clean for the new file.
- `npx eslint app/lib/backdrops/cyclical/lod.ts`: no output (clean).

## Commits / branch
Branch claude/omega-api-lod, pushed to origin (never main). Files: lod.ts, Temp/check-cyclical-lod.cjs, Temp/cyclical/mutate-lod.cjs, this report.

## Not proved
- Allocation: the heap method is the governor's; it catches an object per call (71 MB in the plant) but cannot catch a few bytes per million calls (1 MB slack).
- Not wired to anything, no real zoom data, no timing on the LAPTOP. The check proves the behaviour of the rules, not that the chosen bands/hysteresis/prefetchS feel right.
- `verify`/build not run (new files only, nothing imports them yet).

## Choices beyond the brief / questions for CYCLICAL
- A fresh Lod starts at rung 0 and walks (the brief's rule 3 taken literally). If your first frame can be deep, call `placeLod(l, z)` first. Question: do you want the first call to auto-place instead?
- Reused result object lives on the Lod (`l.out`), so it is clone-safe and not shared between Lods.
- Prefetch uses the hysteresis line, not the bare edge, so it fires when the rung will really change.
- z is any unit (log depth works); edges at exactly 0 have no margin.
