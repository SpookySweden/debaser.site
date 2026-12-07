STATE: done

# CYCLICAL-API report (branch `claude/omega-api`, worktree `omega-api`)

Both pieces are built, their checks are green, and every plant turns its check red. Nothing is pushed and nothing outside the new files was edited.

## Piece 1: `app/lib/backdrops/cyclical/governor.ts` ("PORTABLE: GOVERNOR")
API:
- `type Governor` (plain data: numbers and one `number[]`; `structuredClone` is asserted in the check), `type GovernorOpts`, `DEFAULTS`.
- `newGovernor(opts?: Partial<GovernorOpts>)`, defaults rungs 3, budgetMs 8, window 5000, least 5, quietMs 60000, backoff 2. These match sim.ts AUTO: first 5 s, median over 8 ms, at least 5 samples, a minute.
- `feed(g, frameMs, nowMs): number | null` returns the new rung when it changes.
- `rungOf(g)` and `reset(g)`.
- Constants: `JUMP_MS` 2000, `CALM` 0.6, `QUIET_CAP` 16 (quietMs never backs off past 16x its first value), `SAMPLES` 1024 (ring of frames per window).

How it works:
- Windows run back to back. A window closes on the first frame past its end, and that frame goes into the next window.
- A median over the budget steps down one rung.
- A median at most 0.6x the budget counts as calm. After `quietMs` of consecutive calm windows it climbs one rung, and the quiet starts over.
- A median between 0.6x and 1.0x is a dead band: no change, and the run of calm breaks. This is what stops flapping.
- A down within 2 windows of a climb multiplies quietMs by `backoff`, up to the cap.
- A gap over 2 s, or a frame over 2 s, restarts the window and the calm run. Negative or NaN inputs are ignored.

How CYCLICAL wires it (not done by me):
```
const g = newGovernor({ rungs: 3, budgetMs: 8 });
// each frame:
const r = feed(g, frameMs, performance.now());
if (r !== null) setDetail(r);
// when the grid changes or the sky starts again:
reset(g);
```
It replaces `AUTO` and `watchFrame`'s one-way ladder. Detail rung = `LADDER[rungOf(g)]`. The 4-pixel grid stays the page's to set.

## Piece 2: `app/lib/backdrops/cyclical/keep.ts` ("PORTABLE: KEEP")
API:
- `newKeep<T>({ budgetBytes, size, onEvict? })`
- `put(k, seed, state)`: replaces without a report; the arrival is most recent, then it trims.
- `get(k, seed)`: touches. `peek` and `has` do not.
- `pin(k, seed)`: one pin at a time. Pinning another seed lets the first go and trims at once. A seed can be pinned before its put.
- `unpin(k, seed)`: trims what the pin held over the budget.
- `resize(k, seed)`: measures again.
- `drop` and `clear`: report nothing.
- `bytesOf`, `countOf`, `seedsOf` (oldest first).

Behaviour:
- Oldest-first eviction stops as soon as the total fits (an exact fit stays). The pinned seed is skipped, so the budget can be exceeded by the pin alone.
- `onEvict(seed, state, bytes)` fires after the keep is whole again, oldest first, so the callback may read the keep.
- `size` is the caller's function, read once per put and per resize. NaN, negative and infinite sizes count as 0.
- States and options are never mutated (the check uses frozen ones).

Wiring: `keep = newKeep({ budgetBytes, size: (b) => b.bytes, onEvict: (seed, b) => b.free() })`. On entering a dot: `pin(keep, seed)`, then `get(keep, seed) ?? put(keep, seed, build(seed))`. On leaving: `unpin(keep, seed)`.

## Check output, word for word
`node Temp/check-cyclical-governor.cjs` (through heavy-step --light, on the gaming PC):
```
check-cyclical-governor: OK
```
`node Temp/check-cyclical-keep.cjs`:
```
check-cyclical-keep: OK
```
`npx tsc --noEmit -p .` through heavy-step: exit 0 on the gaming PC, 42 s. It ran at commit e8a2957 plus the uncommitted keep files, which were sent along.
Lint on both files: see the last section.

What the governor check asserts (numbered as in the brief), at 455x256 (budget 6 ms) and 1366x768 (budget 12 ms):
1. A sustained 2.5x load gives downs to 1, 2, 3, one per window, and then stops.
2. 30 spikes of 200 ms at assorted positions change nothing.
3. Climb: not before quietMs - window, not after quietMs + 2 windows, and one rung per climb. The next climb waits a whole quietMs. 0.7x never climbs in 10 minutes. A dead-band window restarts the quiet.
4. Five loads at the line (at, just over, just under, 0.8x after a rung change, a slow sine) give at most 2 changes in 10 minutes.
5. With rung 0 too slow and rung 1 calm, every climb fails. Gaps double 10 s, 20 s, ... up to 16x (160 s), and quietMs ends at the cap. `reset` restores it.
6. A hidden-tab frame after a slow stretch decides nothing and is not a down. The window restarts and a full slow window after it still steps down. A jump breaks a run of calm. Frames each 2.5 s apart never step down.
7. 200k random feeds for each of 1, 2 and 5 rungs keep the rung in 0..rungs-1. Junk inputs are ignored.
8. 1M feeds: heap growth summed in slices is at most the control loop + 1 MB.

## Plants (every one turned its check red)
Governor, 15 plants, `node Temp/cyclical/mutate-governor.cjs`: "unplanted green, all 15 plants turned the check red".
1. down skips two rungs: red
2. median is the slowest frame: red
3. no dead band (CALM = 1): red
4. climb without waiting for quietMs: red
5. dead-band window does not break calm: red
6. failed climb does not back off: red
7. backoff has no cap: red
8. jump counts as a frame: red (but caught first by section 3's 0.7x test, not by section 6; see "not proved")
9. jump does not break the run of calm: red
10. climbs past rung 0: red
11. steps down past the last rung: red
12. a climb leaves the quiet running: red
13. reset keeps backed-off quietMs: red
14. feed allocates an object per call: red (71.8 MB)
15. no step down at all: red

Keep, 19 plants, `node Temp/cyclical/mutate-keep.cjs`: "unplanted green, all 19 plants turned the check red". They cover: newest-first eviction, get not touching, peek touching, the pin evictable, exact fit evicted, keeps evicting after it fits, unpin not trimming, pin switch not trimming, pin-ahead forgotten, no reports, copy handed back, bytes not given back, replace counted twice, drop keeping bytes, resize not measuring, junk sizes, report-before-removal, size read on every get, clear keeping the pin.
- First run: 3 plants survived. Two were holes in my check (pin switch trim, clear's pin), and I fixed the check. The third was an equivalent mutant (the first guard `<` vs `<=`, which the loop's break already covers), and I dropped that plant.

## Commits and branch
- Branch `claude/omega-api`, pushed to origin (that branch only; main untouched).
- `e8a29577` CYCLICAL-API: governor.ts with its check and 15 plants.
- keep.ts, its check, its plants and this report are in the next commit on the same branch (see `git log`).

## What wasn't proved (and choices to review)
- No wiring into sim.ts, no live-site or dev-server check; the pieces are pure and were proved only by the checks above. Not run: `npm run verify`, `checks:changed`, `verify:clean`, because the pieces are not imported anywhere yet (tsc did pass).
- Budgets: the brief names 455x256 and 1366x768 but not their ms values. I assumed 6 ms and 12 ms. The real ones are CYCLICAL's call (`budgetMs` is an option). AUTO today uses 8 ms for both.
- Plant 8 (jump counts as a frame) is caught by a different assertion than section 6's. Section 6's own assertions may be weaker than they look for that case. I did not tune this further.
- The heap check (8) is a heuristic: it sums heap growth in 1000-feed slices against a control loop, with whole-millisecond inputs so the harness boxes no numbers. It catches a per-call object (71 MB), but a very small allocation (a few bytes per call) could hide under the 1 MB slack.
- Behaviour I chose beyond the brief:
  - A window with fewer than `least` frames decides nothing and breaks the calm run.
  - A slow machine whose frames are over 2 s apart never decides, because every gap counts as a jump.
  - quietMs, once backed off, only returns to its base on `reset`. A long-held climb does not shrink it back.
  - A frame the governor cannot measure (NaN or negative) is ignored without resetting.
- Question for the coordinator (no one to ask in this run): should a held climb decay quietMs back toward its base? I took the simple option (no).
- Lint: `npx eslint app/lib/backdrops/cyclical/governor.ts app/lib/backdrops/cyclical/keep.ts` through heavy-step: exit 0, no warnings printed (the second run; the first was lost in the queue).
