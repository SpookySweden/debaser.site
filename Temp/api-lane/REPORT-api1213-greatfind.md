STATE: done

# API-GREAT-FIND: GL2b the great meetings finder

Branch `claude/api1213-greatfind` (cut from claude/cyclical-omega fc7778d7). Nothing pushed, nothing merged. No database, keys or network used.
Files: `app/lib/backdrops/cyclical/great.ts`, `Temp/check-cyclical-great.cjs`, `Temp/cyclical/mutate-great.cjs`, this report.
(Temp/cyclical is git-ignored here: the two Temp files are committed with `git add -f`, as count.cjs's neighbours are.)

## The API and the call site I propose
```ts
import { GREAT, meetingsOf, keptOf, findMeetings } from './great';

// once per cycle, where CYCLICAL already has the cycle (rails.makeCycle result), off the frame path:
const meetings = keptOf(meetingsOf(cycle), GREAT.keep);   // GREAT.keep is 'all' until Luke answers
// meetings: readonly Meeting[] sorted by start
//   { i, j, start, end, len, tally: 'A'|'B'|'C', place: 'void'|'thread'|'knot', major }
//   i < j are indexes into HIGH's patch lattice (the same index patchRailsOf / placesOf / patchesAt use);
//   start/end are shares of the cycle; len is how long it RUNS (8 min, 4 from f 0.6: start + len <= either galaxy's swallow);
//   `end` is when one galaxy is taken (always after start + len).
// findMeetings(cycle, reach) also returns { flybys, unfit } (the counts the sheet shows).
```
- `meetingsOf(cycle, reach = GREAT.reach)`: cached per cycle (WeakMap on `cycle.ripples`) and per reach. Pure, no clock, no random, reads no dot.
- `keptOf(meetings, policy = GREAT.keep)`: `'all'` (the same list back), `'early'` (each kept with a chance of 1 until f 0.45, falling in a line to `GREAT.lateWeight` 0.1 at POINT B), or a number (that many, the lowest by a hash of the pair, so spread over the hour; sorted by start). The "chance" is a hash of (i, j, start), never Math.random.
- Defaults: `GREAT.reach = 1` (patch widths, as the sheet's middle reach) and **`GREAT.keep = 'all'`: NOT chosen** (waits on the design question to Luke: the rails' peak of meetings is LATE, minutes 36-42, against the design's early one; options a/b/c in cyclical-gl2a-finding.md). The check asserts the default is still 'all', so a change must be deliberate.
- Cost to call: one cycle is a 185-step search (f 0.08 to 0.85, four a minute, the count's own steps). CYCLICAL should call it where it makes the cycle / its rails (the lane that already runs patchRailsOf), not in a frame.

## What I proved (all through heavy-step; the output below is word for word)
Machine for the checks: the gaming PC (DESKTOP-E824OMR, Ryzen 5 3600) and SERVER.

1. **Exact against count.cjs.** `node Temp/check-cyclical-great.cjs --reference` runs count.cjs's own countCycle (copied at reach 1 onto these modules) and great.ts side by side on cycles 7, 54, 101:
```
7 {"A":414,"B":1,"C":163,"flyby":81014,"unfit":5061,"major":542,"knot":139,"thread":291,"void":148}
54 {"A":415,"B":6,"C":130,"flyby":85262,"unfit":5068,"major":518,"knot":126,"thread":290,"void":135}
101 {"A":145,"B":0,"C":83,"flyby":78313,"unfit":4995,"major":218,"knot":21,"thread":122,"void":85}
reference: great.ts equals count.cjs on cycles 7, 54, 101
```
A = 414 / 415 / 145 is also the count sheet's own "A per cycle" for cycles 7, 54, 101. (That first run was before the speed work; the check below holds the same numbers after it.)
2. **The check, final version, green** (SERVER and PC): `check-cyclical-great: green (17.5 s)`. It holds: no clock/random in the source; the full tuple above for the three cycles (GOLDEN); cycles 77, 7, 301 identical at LOW, MEDIUM and HIGH; a second separate makeCycle gives the same meetings; no galaxy in two meetings at once; every kept meeting fits (start + len <= both swallow times) and len is 8/60, 4/60 from f 0.6; one meeting per pair; sorted by start; frozen cycle and frozen meetings (cycle arrays digest unchanged; keptOf changes nothing); keptOf 'all' / number / 'early' / zero / over-count; reach 2 finds more than reach 1 and the cache is per reach.
3. **Speed, one cycle (rails and places warm), `node Temp/check-cyclical-great.cjs --time`, on SERVER (i5-8500, 6 threads) while it was not otherwise idle:**
```
machine server (Intel(R) Core(TM) i5-8500 CPU @ 3.00GHz, 6 threads); one warm cycle at reach 1: 1.17 s, 0.80 s, 0.62 s
```
(the first is cold JIT; cycles 7, 54, 101.) Under 1.5 s. Before the speed work it was 1.8 to 2.6 s on SERVER and 1.2 to 2.0 s on the PC, so the first version missed. The gaming PC was not re-timed after the speed work. Of the ~0.6-0.8 s, about 0.17 s is `patchesAt` itself (185 calls), which is not mine to change. Cold start also builds `patchRailsOf` (~50 ms) and `placesOf` (~10 ms).
   What made it fast without changing a number: 185 rail steps kept (so the counts are count.cjs's exactly: I did NOT take coarser steps), typed arrays only, a grid hash with coordinates held in cell order and half the neighbour cells, previous step's pairs found with a stamp array (no Map of pairs), squared-distance tests with `Math.hypot` only on the boundary and for newly met pairs (the nearest-first order), and pairs where a galaxy is already in a meeting skipped before they are sorted (a busy galaxy stays busy for the whole step, so the result is the same).
4. **Typecheck and lint:** `npx tsc --noEmit -p .` (whole project) through heavy-step on the gaming PC: 0 errors (`ran on the GAMING PC in 43s (exit 0)`). `npx eslint app/lib/backdrops/cyclical/great.ts`: no output (clean).
5. **Plants (mutate-great.cjs): unplanted green, 26 plants, all red.** Each plant is a copy of great.ts with one promise broken; the check pointed at it with GREAT_SRC fails with the line shown:
   - reads the detail's dots (spacing from the cycle's own lattice): red (LOW's meetings are not HIGH's)
   - two partners at once (busy test dropped): red (count)
   - an unfit one kept: red (count: unfit 0, A 4316)
   - widthAt dropped (comoving distance): red (count)
   - no wrap round the edge: red (count)
   - a flyby kept as a meeting: red (count)
   - not nearest first: red (count)
   - every pair within reach counts, not only the newly met (first step too): red (count)
   - the four-minute form lost from the fit: red (count)
   - the reported length always eight minutes: red (len)
   - major at one half, not a third: red (count)
   - B window closed: red (count)
   - the grid tries only a cell with itself: red (count)
   - the grid forgets the wrapped neighbour column: red (count)
   - a taken galaxy stays in the grid: red (count)
   - the previous step is not remembered (every pair new each step): red (count)
   - the squared-distance pre-cut too tight: red (count)
   - the reach argument is ignored: red (reach 2 finds the same as reach 1)
   - the cache ignores the reach: red
   - a number keeps the first N, not a spread: red (mean start 0.216 against 0.580)
   - 'early' never falls: red
   - not sorted by start: red
   - keptOf 'all' reorders the list it was given: red (frozen list throws)
   - the first step skipped: red (count)
   - place is the lower of the pair, not the higher: red (count)
   - the default policy is no longer 'all': red
   (26 plants. The full run (`node Temp/cyclical/mutate-great.cjs`) ran 25 red and reported the 26th, 'the previous step is not remembered', as MISSING because my speed work had changed the line it patches; I re-aimed it and re-ran it alone: `mutate-great: unplanted green, all 1 plants turned the check red`. The full run's last line was `mutate-great: 1 problem(s)` for that reason; a fresh full run of the final script has not been repeated.)
   - Equivalent mutant dropped: "meetings still open at POINT B counted as flybys". It is unreachable: every patch is taken by LAST_SWALLOW 0.845, before POINT B at 0.85, so nothing is ever still open at the end, and a plant there cannot change any output. The `close(m, GREAT.until, true)` line stays as a guard for a different rails.
   - First draft plants that STILL passed and were fixed: "a number keeps the first N" (the spread assertion was too weak: the early C meetings made the first sixty look spread; now compares the mean start with the whole's), and one plant whose target line I had changed (re-aimed).

## Where the code today disagrees with the document / the finding
- None found for the finder: the code and count.cjs agree, and GALAXY-LIFE's "same at LOW and HIGH" holds. The finding's own numbers (60% before 0.45 fails, voids not under 1/20) are untouched by this piece: `keptOf` is how the owning lane acts on them once Luke answers.
- Time units: the fit rule compares `f` with `rails.swallow` directly (as count.cjs does); `patchesAt` compares swallow with `universeTime(f)`. They agree from f 0.25; I kept count.cjs's way, since the sheet is built on it.

## Choices beyond the head
- `meetingsOf` returns only the true (taken + fit) meetings; `findMeetings` also gives flyby / unfit counts (the sheet's numbers).
- Ties between pairs at an equal distance are broken by (lower index, higher index); count.cjs breaks them by map order. They gave identical counts on all three reference cycles.
- A meeting carries `len` as well as `end`, since `end` is when one is taken (long after the 8 or 4 minutes it runs).
- 'early' weights: 1 until 0.45, falling in a line to 0.1 at POINT B (`GREAT.fallFrom`, `GREAT.lateWeight`): my numbers, to be tuned when Luke chooses. The number policy picks by hash so it spreads over the hour; "the first N" or "the N nearest the middle of the hour" are other readings.
- In a grid under 3 cells across the search falls back to one cell (every pair tried): correct but slow; not met at reaches 0.5 to 2 (the widths in the cycle never get that small).

## What was not proved
- The 1.5 s was measured on SERVER while it was shared with other sessions (not `--alone`: speed-measuring steps were queued for a long time); warm cycles 0.62 to 0.80 s, cold 1.17 s. On a loaded SERVER the cold first call could be over. The gaming PC was not re-timed after the speed work.
- Only reach 1 is held to count.cjs's numbers; reach 0.5 and 2 are not compared against its sheet (reach 2 is only checked to differ and be cached per reach).
- Cycles 7, 54, 101 are the exact-count cycles; LOW/MEDIUM/HIGH identity was held on 77, 7 and 301 (not on all 20 sheet cycles).
- Nothing is wired into the site (not my job): no picture was made, nothing seen in a browser.

## Questions for the owning lane / Luke
1. GREAT.keep default (left 'all'): a design question to Luke (keep the late peak, weight early, or retune BACK).
2. GREAT.reach = 1: the sheet's middle; the count differs by about 1.6x between reach 0.5 and 2.
3. Do you want `meetingsOf` called on the worker (it takes ~1 s once a cycle)?

## Commits
b4a2be31 (first draft), then the final commit on this branch (see `git log`).
