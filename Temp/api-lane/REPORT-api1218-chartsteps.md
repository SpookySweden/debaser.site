STATE: done

# API1218-CHARTSTEPS: M4d (branch claude/api1218-chartsteps, cut from claude/api1218-twigs 96bbfdf4; nothing pushed, nothing merged)

## 1. What Luke would see, and what I could not prove
- Nothing changes on the site (`CHART.on` is still false; no drawing code touched). The chart that is built for every galaxy while switched off now comes in pieces, so the sky does not miss a frame for it.
- **Repair 1, said first as the brief asks:** the one galaxy of the 21 with no charted anchor and no charted seat is dwarf 3989127 (96 own suns, 75 charted). It was 0 PLACE / 75 OUTLIER; it is now 73 PLACE / 2 OUTLIER, one bridging trace added (149 -> 150 lines). Its largest group is 68 of its 96 suns (71%, well over a third), so the "under a third" alarm does not ring and the rule is kept as ruled.
- NOT proved: SERVER's own timings (both timing runs went to the gaming PC; `--force-server` did not move the step, see 3); how anything looks (nothing is drawn); `scripts/omega-chart-sheet.cjs` was not changed and not re-run (`chartOf` keeps its signature); `verify`, `verify:clean`, the live site not run (pure code).

## 2. The API and where it is wired
- `chart.ts`: `chartSteps(layout, skeleton): ChartBuilding` (a `Generator<void, Chart, void>`), `chartOf` is the same walk run to its end (same signature, for the checks and the sheet). `EXTRAS_PER_PIECE = 16` is exported. New inside: `clearOfEdge` (the two-level read, below).
- The one call, `app/lib/backdrops/cyclical/structure.ts:139`: `const chart = yield* chartSteps({...same input...}, {...})` (import changed to `chartSteps`); the `yield;` after it was already there, so `buildSteps` passes every pause on.
- Pauses (counted by the hook-up check: `3 + floor((extras-1)/16)`): after the neighbour search; after the trunks and lanes; after the traces; after every 16 extra suns of stage two; the arrays and tiers come with the last piece. (Stage one's tiers are not a separate piece: the tiers were always judged once, after every line, and cannot be split without moving them; I kept the one tier pass in the last piece. A choice beyond the head.)
- **Two-level read (R12 2 and 3):** `clearOfRough` is untouched and first (it now also leaves its readings in a scratch array so no point is read twice). Then `clearOfEdge` reads the midpoints between the first reading's points (every 10 units or less) and, in a 10-unit gap where either end is above 0, one more at its middle (every 5 units or less). It is used for stage one's trunks, lanes and traces AND for the twigs, replacing the twigs' plain 5-unit read (`clearFine` is gone).
- **The steepness (brief proof 5):** M1's `roughAt` is `ease(argument/120)` (smoothstep, steepest part 1.5). For a wound band the argument climbs at most 1/sin(pitch) a unit: 5.24 at the arms' least pitch (`layout.ts` clamps an arm to 11..28 degrees) and about 6.7 counting the arms' differing pitches (a neighbour arm's gap changes with radius by cot(pitch) differences, up to about 2.4, half of it counted). So r climbs at most 1.5 x 6.7 / 120 = **0.084 a unit**, ten times the 1/120 the coarse read trusts. To crest at 0.5 (argument 60) a bump needs about 9 units each side, 18 or more wide: two zero readings **20** apart CAN hide one (a 19-wide bump: the made-up ridge below), two **10** apart cannot. So proof 5 could not be met by a trigger at 20, and, as the brief allowed, the trigger's own readings are every 10 (stage one's first reading stays at 20). This is a bound worked out by hand from the code, not a measured maximum over real galaxies.
- **Repair 1** (`chart.ts`, before the traces): when `targets` (charted anchors, else charted seats) is empty, the start is the largest group of suns joined by trunks and lanes (ties: the group whose lowest member is lowest); no anchor, no ring. **Repair 2** (`routeOf`): Dijkstra keeps `hops` and `via`; a time within 1e-9 s ties; the tie goes to fewer stops, then to the lower list place of the sun it came through. **Repair 3** untouched.
- One speed change beyond the head (inside chart.ts, so inside my files): stage two's `crossesAny` rejects a line by bounding box before the four cross products. Same answers (the 21 charts are byte-identical, 3); it took stage two from about 4.75 to about 2.5 ms a spiral on the PC.

## 3. Outputs (word for word, trimmed to the lines that matter; heavy-step machine given)
**Proof 2, the 21 charts against 96bbfdf4's own** (`Temp/chartsteps/run.cjs`: `git archive 96bbfdf4 app/lib/backdrops`, compile both, build the 21, compare; SERVER's light lane, this folder):
```
same   (all 20 of the other galaxies: s1000 398 lines/320 suns ... s1998H 411/320, d5288836 0/144)
DIFFER (no anchor: repair 1) d3989127: lines 149 -> 150; own suns anchor/hub/place/outlier/remote/uncharted 0/0/0/75/0/21 -> 0/0/73/2/0/21
COMPARE OK: 20 of 21 identical; differing: d3989127
```
(compares a, b, kind, tier, anchors, hidden of every galaxy; giants and HOME whole; the stage-one second reading removed no line on any of the 21.) Full text: `Temp/chartsteps/out-compare.txt`.

**Runs through heavy-step** (`npm run checks -- --only check-omega-chart`, SERVER's light lane; `Temp/chartsteps/out-checks.txt`):
```
ok   check-omega-chart-hookup.cjs       giants (charted ball seats / trunk lines / OUTLIERs): 10b/10t/29o ...
ok   check-omega-chart.cjs              the whole chart a galaxy, ms (printed, not judged; the stub layouts ...): median 3.70, worst 16.80
2/2 checks passed
ok   check-structure.cjs                structure checks passed
1/1 checks passed
```
Direct runs (`Temp/chartsteps/out-hookup.txt`, GAMING PC): `OK check-omega-chart-hookup: 40 claims`, `OK check-omega-chart: 66 claims`, and the printed facts:
```
extras a spiral (laid: PLACE/OUTLIER/REMOTE/UNCHARTED): 96: 77P/1O/0R/18U (pushed 31 farther, 0 to a trace); 96: 57P/0O/0R/39U ... (as M4c's report, unchanged)
extras a dwarf: 48: 46P/0O/0R/2U ...; 48: 41P/2O/0R/5U (pushed 8 farther, 0 to a trace); 48: 0P/0O/0R/48U
M4d repair 1, galaxies with lines and no charted anchor or seat (own suns): dwarf 3989127: 73P/2O of 96, largest group 68 (71%)
```
`npx tsc --noEmit -p .`: exit 0 (GAMING PC, 63 s). `npx eslint chart.ts structure.ts`: exit 0, nothing printed (SERVER light lane).

**Proof 3, the bound** (`Temp/chartsteps/time-run.cjs`, heavy-step `--alone --max-min 10`; machine: DESKTOP-E824OMR, AMD Ryzen 5 3600, i.e. the GAMING PC; the second run asked `--force-server` and was still run there, so I have no SERVER figure). Two PC runs; "first" = each galaxy's first walk (JIT cold for the first few), "warm" = least of 7 walks per piece:
```
run 1 first: 144 pieces over 21 galaxies; largest 4.87 ms, mean piece 1.05 ms
run 1 warm:  largest 3.31 ms, mean piece 0.64 ms
run 1 stage two, a dealt spiral (warm): mean 2.54 ms, worst 3.07 ms (aim 1.5 / 3)
run 1 the whole chart (printed, not judged): mean 4.40 ms, worst 6.49 ms (warm)
run 1 the bound (largest piece at most 5 ms, mean piece at most 3 ms): first INSIDE, warm INSIDE
run 2 first: largest 5.49 ms, mean piece 1.01 ms   <- over 5 once, a cold-JIT first walk on a PC (twice as slow as SERVER)
run 2 warm:  largest 3.05 ms, mean piece 0.61 ms; stage two mean 2.59, worst 3.12; whole chart mean 4.32, worst 6.62
run 2 the bound: first OVER, warm INSIDE
```
Reading: the largest piece is the trunks-and-lanes one (1.5 to 3.1 ms warm; 4.9 to 5.5 ms in a cold first walk, PC). Every piece's mean is 0.6 to 1.05 ms, so the 3 ms mean holds by a wide margin. The 5 ms worst holds warm in both runs and cold in one of two; the one cold figure over 5 is on the PC, which the brief counts as about twice SERVER's time, but I did not get that SERVER figure and say so. **Stage two's aim (1.5 ms average) is MISSED on the PC (2.5 ms); its worst (3.07 and 3.12) is at the 3 ms aim's edge.** The piece rule holds, so by the brief it lands with this figure said. Half of PC's 2.5 would be about 1.3 ms if the "twice as slow" holds; not measured. Reading costs (`Temp/chartsteps/count.cjs`, GAMING PC): stage two makes 1,600 to 2,500 `roughAt` reads (0.2 us each), so the reading is only 0.15 to 0.5 ms of stage two; the rest is the neighbour sort and the crossing test.

**Plants** (`Temp/chartsteps/out-plants.txt`; compile as the check headers say):
```
mutate-chart:         21 of 21 as they should be   (the 17 old plants, three re-aimed at clearOfEdge, + 4 new)
mutate-chart-hookup:  30 of 30 as they should be   (the 26 old plants + 4 new, one an equivalent mutant shown still green)
plant-compare:        plant "a pause that skips an extra sun" is RED against 96bbfdf4 (BAD DIFFER s1000 ... s24757 ...)
```

## 4. Every plant and what it turned red
New in `mutate-chart.cjs` (hand-made layouts, red lines quoted from its run):
- the second reading skipped: `steep edge: a stage-one lane across it is refused`
- the second reading made only for twigs (the three stage-one call sites back to `clearOfRough`): `steep edge: a stage-one lane across it is refused`
- the trigger read only at the coarse readings (the midpoint not judged): `clipped corner: a line that clips it is refused though the readings either side are 0` (proof 5)
- the start of a galaxy with no anchor or seat left out: `no anchor: the largest group of suns joined by lanes starts the chart: its suns are PLACEs (3,3,3,3)` (repair 1)
- re-aimed, still red: the lane/trunk plants now remove `clearOfEdge`; "the uncharted part read only where it is read" needed the second reading skipped too (`also` in the runner), or it was an equivalent mutant (the second reading refuses what the loosened coarse test let through); "the route the first found" re-aimed at `t < best[c] - TIE`.
New in `mutate-chart-hookup.cjs`:
- equal routes by whoever got there first (the old rule): `4: routeOf between the galaxy's own suns is the same with and without the extras (20 galaxies): first at spiral 8919 (1 of 20)` (repair 2, by stops)
- equal routes by the list place alone, the fewer-stops rule dropped: **an equivalent mutant: the check still passes**, shown as such (`equivalent: true`). Reason: any total tie-break gives one answer whatever else exists; the fewer-stops rule is as the brief asked but no check can tell it from list order. The brief's own plant "tie broken by list order of the destination, not by fewer stops" is this one.
- the start of a galaxy with no anchor or seat left out: `4: an OUTLIER is trace-only or cut off from every anchor (20 galaxies): first at dwarf 3989127 sun 5`
- a pause that leaves work behind (stage two's marks kept in a shared array between walks): `1: the tiers of the galaxy's own suns are the chart built on its own suns alone (20 galaxies): first at spiral 16838` (found by taking turns with another galaxy's walk)
- a pause that changes the order of work (one extra passed over at each pause): the hook-up check stays GREEN (every way of driving the same broken walk gives the same chart), so this one is judged by proof 2: `plant-compare.cjs` shows it RED against 96bbfdf4's charts. I dropped it from the hook-up runner, where it was a BAD (still passing) plant.
- A hand-made "diamond" tie plant in `mutate-chart.cjs` (the old rule) did not turn red (the heap happened to pick the lower sun), so that plant was removed there; the diamond claims stay as guards. The proof for repair 2 is the hook-up's, by stops.
Claims added: `check-omega-chart.cjs` (66 now): steep ridge (crest 0.75, coarse mean 0.25 under 0.5) refused for a stage-one lane and for a twig; clipped corner (19 wide ridge, readings 20 apart both 0, crest 0.545) refused for both; a line clear of a ridge kept; pieces (turn-by-turn with another galaxy's walk = `chartOf`; 3 pauses with no extras; 4 for 20 extras); group start (3 hand cases); diamond ties. `check-omega-chart-hookup.cjs` (40 now): `chartSteps` to its end / one step at a time with the walk before's / `chartOf` the same bytes and the same pause count; proof 4 by stops; repair 1 (a galaxy with lines and no charted anchor or seat has PLACEs; the PLACE-reaches-the-start claim starts from the largest group then).

## 5. Commits and branch
Branch `claude/api1218-chartsteps`, local only, not pushed, not merged. Code: `chart.ts`, `structure.ts` (the one call). Checks and plants: `Temp/check-omega-chart.cjs`, `Temp/check-omega-chart-hookup.cjs`, `Temp/cyclical/mutate-chart.cjs`, `Temp/cyclical/mutate-chart-hookup.cjs`. Scratch (`git add -f`): `Temp/chartsteps/` (run, snap, compare, plant-compare, time, time-run, count, chk, plants, patch-* one-off editors, `out-*.txt`). Not committed: `Temp/chartsteps/base*`, `*-out`, `*.json`, `Temp/chart-hookup-out`, `Temp/omega-chart-out` (rebuilt each run).

## 6. Not proved, choices beyond the head, questions for the owner
1. SERVER timing figure missing (see 3). If the owner wants it, run `node Temp/chartsteps/time-run.cjs` on SERVER alone. Stage two's aim missed on the PC (2.5 vs 1.5 average).
2. I changed one existing claim of `check-omega-chart.cjs`: "about 2 ms a galaxy (median < 6)" became a printed line, as R12 says the whole chart is "printed, not judged" (it failed at median 6.91 on a loaded light lane; it now prints the figure).
3. The trigger is every 10 units, not 20 (brief's fallback), because 20 cannot be shown safe by the arithmetic above; it costs one extra read per 10 units on every stage-one line, hidden in the 4.3 to 4.6 ms whole-chart figure. The slope bound 0.084 is by hand from `skeleton.ts` and `layout.ts`, not measured over every possible galaxy. The 5-unit second reading uses its own grid, not the hook-up check's, so a crest between two of my 5-unit points could in principle pass here and show in the check's grid (none does on the 21).
4. Stage one's tiers are not their own piece (2). `Chart.pushed` is unchanged. Nothing in `scripts/omega-chart-sheet.cjs` or any other file was edited.
5. The base snapshot method needs `git` and commit 96bbfdf4 reachable; `run.cjs` takes it from git each time (so it must be re-pointed if that commit is ever rebased away).
