STATE: done

# API1218-TWIGS: M4c THE TWIGS (branch claude/api1218-twigs, cut from claude/api1218-m4b e6ecf40a)

## 1. What Luke would see once the chart is drawn, and what I could not prove
- At the sky dial's default (50) exactly today's chart, line for line. Above 50, each extra sun in a spiral's arms (up to 96) or a dwarf (up to 48) gets one line
  to an earlier sun: a short dotted lane to its nearest neighbour, else one faint lead, else nothing. Nothing already drawn moves; giants and HOME are unchanged.
  Nothing on the site changes now: `CHART.on` is still false and no drawing code was touched.
- Proved by running (below): the 21 galaxies' charts are the same as e6ecf40a builds them; the sheet's two SVGs are identical; the seven proofs and 26 plants.
- NOT proved: how it looks (nothing is drawn); anything on the live site (not asked, not touched); time (below: stage two costs about 3.5 ms a spiral on a loaded SERVER, not "well under 1 ms").

## 2. The API and where it is wired
- `chartOf(layout, skeleton)`: `ChartLayout` gained `core?: number` (suns of the galaxy's own; default `systems.length`, so a call that hands only its own suns builds today's chart).
  `Chart` gained `core: number` and `pushed: { farther, toTrace }` (twigs pushed past the nearest neighbour by the crossing test or the six-line limit, for the printed count); `tier`, `first`, `link`, lines now cover every handed sun.
- The one call, `app/lib/backdrops/cyclical/structure.ts:139-142`:
  `chartOf({ kind, systems: lay.systems, holes: lay.holes, seats: lay.seats, charted: lay.charted, core: lay.core }, { seats, trunks: skeleton.edges.map(...), roughAt })`.
- Stage one is the old code unchanged on the first `core` suns (its lines first, same order, tiers over the whole chart judged after, which cannot change a own sun's tier: twigs only hang
  a tree off reached or unreached suns, they never join two groups). Stage two (`chart.ts`, "Stage two (M4c, R10)"): for each extra in list order, charted only: candidates = EARLIER charted suns with a trunk or a lane
  (`solid`), nearest first; LANE to the nearest within `LANES.reach` (a giant's `reachGiant`) that is clear of holes and the uncharted part, has fewer than 6 lines, and whose line crosses no line already there seen from above (x,z, strict opposite sides, lines sharing the target's end skipped);
  else TRACE to the nearest within 900 clear of holes and the uncharted part; else nothing. Extras are only PLACE (lane, reaching an anchor), OUTLIER, REMOTE or UNCHARTED.
- `scripts/omega-chart-sheet.cjs`: `adapter` now also returns `full` (the structure call's input: all laid suns, all charted marks, `core`); the sheet's maps, counts and sweeps read the galaxy's own suns only (`coreView` cuts the built chart to `core` and its first lines); `same` also checks that `chartOf(full)` equals the chart built in the galaxy.

## 3. Outputs (word for word, trimmed to the lines that matter; machine: heavy-step lines, the hook-up and plants and the sheet ran in SERVER's SECOND LANE; `tsc --noEmit -p .` ran on the GAMING PC in 43s; `npm run checks -- --only check-omega-chart` went to "SERVER (the GAMING PC ...)" after an npm ci)
`OK check-omega-chart-hookup: 37 claims (the chart built with the galaxy on 20 dealt galaxies and HOME, judged by the gate answers)`
`npm run checks -- --only check-omega-chart`: `ok check-omega-chart-hookup.cjs` / `ok check-omega-chart.cjs  spiral lanes 177 to 325; giant 328/493/377/507/345; dwarf 149/149/152/157/137` / `2/2 checks passed`
`tsc --noEmit -p .`: exit 0 (no errors; "Types generated successfully"). `npx eslint chart.ts structure.ts`: `ESLINT CLEAN`.
Older plant runner `mutate-chart.cjs`: `mutate-chart: 17 of 17 as they should be` (unchanged, no edit needed). Hook-up plants: `mutate-chart-hookup: 26 of 26 as they should be`.

Proof 6 (the comparison against e6ecf40a's own output): I kept the unchanged tree with `git archive e6ecf40a app/lib/backdrops` into `Temp/twigs/base` (before any chart.ts edit ran; scratch, not committed), built the 21 galaxies from it and from this branch (`Temp/twigs/snap.cjs`) and compared (`Temp/twigs/compare.cjs`; count, a, b, kind, tier, anchors, hidden):
`COMPARE OK: all 21 charts as e6ecf40a builds them (giants and HOME whole; spirals and dwarfs on their first lines and own tiers)`; e.g. `g468916: base 464 lines/320 suns, now 464/320 WHOLE same`, `sH1998: base 411 lines/320 suns, now 411/320 WHOLE same`, `d90000: base 103 lines/96 suns, now 149/144 prefix same`, `d5288836: base 0 lines/96 suns, now 0/144 prefix same`.
Sheet (R-5 of the head): base script (e6ecf40a's) and this branch's, out under `Temp/twigs/`: `SHEET SVGs IDENTICAL apart from the galaxy ms lines (25268 lines)`; every galaxy `chart matches`.

Proof 7 and the time (printed, not judged), 10 dealt spirals, laid with 96 extras each (P = PLACE, O = OUTLIER, R = REMOTE, U = UNCHARTED; pushed = refused nearest by crossing/6-line, got a farther lane / went to a trace):
```
77P/1O/0R/18U (31 farther, 0 to trace)   57P/0O/0R/39U (19, 0)   92P/1O/3R/0U (18, 0)   79P/2O/0R/15U (23, 2)   78P/2O/0R/16U (21, 2)
89P/0O/0R/7U (23, 0)   94P/2O/0R/0U (28, 0)   94P/2O/0R/0U (26, 2)   80P/2O/0R/14U (33, 2)   62P/1O/0R/33U (18, 0)
dwarfs (48 each): 46P/0O/0R/2U (9, 0)  43P/0O/0R/5U (11, 0)  44P/0O/0R/4U (8, 0)  0P/43O/0R/5U (8, 0)  0P/0O/0R/48U (0, 0)
```
Reading: R10 expected about 85 of 96 charted and nearly all PLACEs. The charted count here is 57 to 96 (mean about 82): in some spirals 33 to 39 extras lie in the uncharted part, more than reasoned. The charted extras are nearly all PLACEs, REMOTE is 0 to 3. Dwarf 4 (0P/43O) is a dwarf whose own chart reaches no anchor (its own suns are OUTLIERs too), so its twigs are OUTLIERs as the rule says. Roughly 1 twig in 4 got a farther lane because the nearest was refused; 0 to 2 went to a trace.
Time of `chartOf` (measured on SERVER's second lane, loaded, printed): the galaxy's own suns alone mean 4.51 ms (0.0 to 9.2); on every laid sun mean 8.01 ms, worst 14.81 (spirals 9.7 to 14.8). So stage two costs about 3.5 ms on a spiral: more than the brief's "well under 1 ms" estimate (the way of each twig is read every 5 units; see 6).

## 4. Plants (hook-up check; each turned it red, the unplanted run green: `ok nothing broken: passed`). The runner's text now matches tsc's compile (it puts `continue;` on its own line)
- the ball test reading the extras (stage one on every laid sun): red on `6: core is the galaxy's own suns` (and proof 1's claims)
- a twig to a later sun: red `1: the tiers of the galaxy's own suns are the chart built on its own suns alone` (my first guess for claim 2 did not fire first; it fired on proof 1; claim 2 also holds)
- a twig to a sun with no trunk or lane: red on proof 1 as well
- the uncharted test skipped in the extras' tiers: red `3: an extra sun in the uncharted part has no line and the tier UNCHARTED`
- two lines to an extra sun: red `2: an extra sun has at most one line to an earlier sun (2)` (the runner shows only the first failing claim; proof 4 (routeOf) is the second line of defence, it is judged by seconds, not by the stops, see 6)
- the crossing test off: red `2: a twig lane crosses no other line seen from above (39)`
- the six-line limit off: red `2: a twig lane goes to a sun with fewer than 6 lines (6)`
- an extra a HUB: red `4: no HUB off a seat`
- core not carried (structure.ts): red `6: core is the galaxy's own suns`
- the extras charted to the nearest of any kind (a trace twig over 900): red, but on `6: the uncharted part is under 0.5 along every line (0.508)`, not on a length claim: a trace over 900 does not occur on the ten spirals, so this is nearly an equivalent mutant for the length claim, and I say so rather than count it as a catch of "no twig over 900".
- the older 16 plants (incl. "every sun counted charted", re-aimed at the new text `charted: lay.charted,`) all stay red.

## 5. Commits (branch claude/api1218-twigs, not pushed, never merged)
- 07a9bb7a M4c THE TWIGS: the chart covers the dial's extra suns, one line each
- 36834c69 M4c: a twig's way is read every 5 units too; the hook-up check and its plants fixed
- plus the report's commit after this file.
Files: chart.ts, structure.ts (the call), `Temp/check-omega-chart-hookup.cjs`, `Temp/cyclical/mutate-chart-hookup.cjs` (`git add -f`), `scripts/omega-chart-sheet.cjs`, this report. `Temp/check-omega-chart.cjs` and `mutate-chart.cjs` were not changed (they stayed green: the new `Chart` fields forced nothing). Scratch in `Temp/twigs/` not committed.

## 6. What I chose beyond the head, what was not proved, questions
1. **A twig is read finer than a stage-one lane.** The first run failed the hook-up's old claim "the uncharted part is under 0.5 along every line" on a twig TRACE between two extras (0.573, spiral 72271): `clearOfRough` reads every 20 units and trusts its ease slope, and a 700-long trace can climb over the edge between two readings. Stage one's lines are not read again (so they stay as M4b built them), but a twig must also pass a plain read of every 5 units (`clearFine`, the same points the check reads). It costs part of the extra milliseconds. QUESTION for the owner: the same leak is possible in a stage-one lane or trace on some galaxy not in these 20; M4b's claim never saw one. Not changed (it would move stage one).
2. **Proof 4 is judged by seconds, not by the stops.** The first run showed 1 of 20 routes between two own suns differing in its stops with the extras laid. The extras form a forest hanging off the web (never a loop), so no route can get shorter; the difference was an equal-time tie (the court's ring is symmetrical) broken the other way by the heap once extra suns sit in it. So the claim is: same seconds, null-ness, and the route never visits an extra. If M5's ride needs identical stops on ties, say so; I did not change `routeOf`.
3. **Crossing claim reads earlier lines only**: a twig lane is tested against the lines already there (R10: "no line already there"); a later twig TRACE has no crossing test by the brief, so it may cross it. The check counts only lines before the twig.
4. **The six-line limit counts every line at the target** (trunks, lanes, traces, earlier twigs); a trace twig has no limit, so a sun may end above 6 lines.
5. The time estimate in the head ("well under 1 ms") did not hold: about 3.5 ms a spiral measured (loaded SERVER). Not judged by any check. If it matters for the frame budget, the chart's piece could be split into the two stages with a yield between (structure.ts, the owner's choice); I did not.
6. Extras in the uncharted part are 0 to 39 of 96 in a spiral (see 3): R10 expected about 11 on average; the layout puts them by the field, not by the chart. Not a fault of this piece, worth the owner's look.
7. `tsc` on the hook-up compile (no `--strict`) printed no errors; `tsc --noEmit -p .` exit 0. Not run: `verify`, `verify:clean`, capture/audit (pure code, nothing visible), the live site.
8. R10's "what Luke sees" (the picture with twigs, M5a's three stills) cannot be judged until something draws the chart.
