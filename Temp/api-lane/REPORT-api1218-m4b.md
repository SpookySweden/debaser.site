STATE: done

## 1. What Luke would see
Nothing on the site: `CHART.on` is still false and nothing reads the chart. What changed is the chart each galaxy carries: giants now have trunk lines
(10 to 13 on the sheet's two, 0 before), a group that a trace joins to the web is made of PLACEs, and a HUB is a seat only (spiral HUBs 66-88 -> 11-22).
The nine-galaxy sheet is drawn again for him to judge by eye: `I:\DEBASER\sessions\handovers\galaxy-meaning-m0b-sheet.png` (and `.svg`), 1702 x 7546.
Not proved: I did not look at the picture (only its numbers and tables were read from the SVG text), and no test compares OMEGA "cell for cell" with the
chart off beyond the fact that nothing reads `structure.chart` (grep of `app/`: only chart.ts and structure.ts mention it).

## 2. The change, and where it is wired
- `structure.ts` `buildSteps` (line ~141): `trunks: skeleton.edges.map(([a, b]) => [a, b])` in place of `skeleton.trunks.flatMap((t) => t.runs)` (R3 change 1; the sheet's `adapter` the same).
- `chart.ts` tiers (R3 changes 2 and 3): after the traces are made they are added to `joined` and `reached` is worked out again over every line.
  ANCHOR: anchor seat. HUB: a charted seat that is not an anchor (the `LANES.hubLanes` clause and constant are gone). PLACE: reaches an anchor over every line and has a trunk or lane
  of its own. OUTLIER: has a line but is not that. REMOTE: no line.
- `chart.ts` `LANES.reachGiant = 620` (R3's reach rule, needed: see section 3), `const R = layout.kind === 'giant' ? LANES.reachGiant : LANES.reach`.
- Not touched: skeleton.ts, layout.ts, LAYOUT_VERSION, sim.ts, Temp/check-structure.cjs (no line needed there).
Files changed: chart.ts, structure.ts (the call), `Temp/check-omega-chart.cjs`, `Temp/check-omega-chart-hookup.cjs`, `Temp/cyclical/mutate-chart.cjs`, `mutate-chart-hookup.cjs`,
`scripts/omega-chart-sheet.cjs`, new `Temp/m4b/` (run-all.cjs, before/after sheets, logs).

## 3. Before (M0) and after (M0b), measured with scripts/omega-chart-sheet.cjs on SERVER (trace 900; a giant's reach 620)
Cells are before>after; "before" is the M0 run of this script on the same checkout before my change (`Temp/m4b/before.svg`).

| galaxy | trunk | trace | anchor | HUB | PLACE | OUTLIER | REMOTE |
|---|---|---|---|---|---|---|---|
| HOME | 12>21 | 6>6 | 6>6 | 88>15 | 167>242 | 7>5 | 22>22 |
| barred spiral | 9>19 | 3>3 | 4>4 | 69>15 | 114>168 | 3>3 | 11>11 |
| three-armed | 14>23 | 5>5 | 5>5 | 82>20 | 97>161 | 6>4 | 13>13 |
| two-armed | 8>18 | 3>3 | 7>7 | 66>11 | 110>165 | 3>3 | 9>9 |
| two-armed B | 7>15 | 0>0 | 6>6 | 67>10 | 116>173 | 0>0 | 7>7 |
| giant A | 0>10 | 57>33 | 5>5 | 101>5 | 52>255 | 135>29 | 1>0 |
| giant B | 0>13 | 42>25 | 4>4 | 123>8 | 69>283 | 116>18 | 8>7 |
| dwarf A | 0>0 | 3>3 | 1>1 | 16>0 | 46>68 | 8>2 | 0>0 |

(HOME's HUB 15 and the HUB counts of the others are read from the sheet's `hub` lines: HOME 15, barred 15, three-armed 20, two-armed 11, B 10; the sheet's table itself is the source, please read it there.)
Against R3's "expected after": spiral trunks 15 to 23 (expected 20 to 30: a little under for the two-armed and barred ones); spiral HUBs 10 to 20 (expected 15 to 25: a little under); giant OUTLIERs 29 and 18 (expected 30 to 50: under, good).
Skeleton's own share of the disc (new line on each card): HOME 28.7%, barred 26.9%, three-armed 25.5%, two-armed 28.8%, two-armed B 28.3%, giant A 14.9%, giant B 0% (wholly charted), dwarf A 17.6%, dwarf C 100%.

**Giant reach sweep (R3), mean of the sheet's two giants** (target OUTLIER <= 15% of charted suns, <= 40 traces, <= 3.6 lines a sun):
| reach | trunks A/B | OUTLIER A/B | OUTLIER % | traces | lines/sun | REMOTE A/B | meets |
|---|---|---|---|---|---|---|---|
| 520 | 10/13 | 69/35 | 17.2% | 49.5 | 3.0 | 1/8 | no |
| 620 | 10/13 | 29/18 | 7.7% | 29 | 3.2 | 0/7 | YES |
| 720 | 10/13 | 6/10 | 2.6% | 12.5 | 3.5 | 0/4 | YES |
| 820 | 10/13 | 1/6 | 1.1% | 4 | 3.7 | 0/2 | no (3.7 lines a sun) |
520 missed the target, so the smallest that meets it, 620, became `LANES.reachGiant`. The five giants of the hook-up check agree: at 520 their mean is 22.7% OUTLIER and 50 traces (red); at 620 it passes.
Spirals' REMOTE and OUTLIER at trace 900: REMOTE 7 to 13 (HOME 22), REMOTE + OUTLIER at most 14.4% on the hook-up check's ten dealt spirals (9.1% to 14.4% printed by the plant; the unplanted check passed with <= 14%).
The sheet's trace sweep (900 to 1400) is unchanged for REMOTE (the trace number swaps no line for a long line, as R2 said); OUTLIER rises with it.

## 4. Proof (all through heavy-step, machine SERVER: its second lane or the turn; the gaming PC was not offered these steps because the runner starts `cmd`)
`npm run checks -- --only check-omega-chart` (final run, `Temp/m4b/checks4.log`):
```
ok   check-omega-chart-hookup.cjs       giants (charted ball seats / trunk lines / OUTLIERs): 10b/10t/29o 12b/13t/18o 13b/13t/31o 10b/11t/29o 11b/10t/25o; HUBs a dealt spiral: 17 17 17 22 14 15 17 16 12 11
ok   check-omega-chart.cjs              spiral lanes 177 to 325; giant 328/493/377/507/345; dwarf 149/149/152/157/137
2/2 checks passed
```
`tsc --noEmit -p .`: exit 0. `eslint chart.ts structure.ts`: exit 0 (no output).

New or restated claims: hook-up check: 4 (every PLACE reaches an anchor over every line, traces too), 4c (no HUB off a seat; a PLACE has a trunk or a lane; an OUTLIER is trace-only or cut off; a REMOTE has no line),
6 (every trunk line joins the two seats of one skeleton edge, and every clear edge is a trunk line; replaces the runs test), 8 (a giant with two or more charted ball seats has a trunk line),
(c2) REMOTE + OUTLIER <= 14% of a dealt spiral's charted suns (R2 proof 5 as replaced; the old 3..18 REMOTE guard kept), (d) giants' mean OUTLIER <= 15%, <= 40 traces, <= 3.6 lines a sun.
check-omega-chart: PLACE for a trace-joined island, OUTLIER out of reach, a five-lane non-seat is a PLACE, a seat that is no anchor is a HUB, every PLACE reaches an anchor over every line, no HUB off a seat, no giant lane over 620.

## 5. Plants (every one red on the check it is for; unplanted green)
mutate-chart.cjs: 17 of 17 as they should be, including the new ones: "the lanes clause put back for HUB" (red: a five-lane non-seat is a PLACE), "tiers judged before the traces" (red: island PLACEs),
"a trace-only sun a PLACE" (red: it is an OUTLIER). The old "no hub by its lanes" plant was removed (the clause it broke is gone).
mutate-chart-hookup.cjs: 16 of 16: "the runs handed in place of the edges" (red: claim 8, giant 50000 has no trunk), "no trunks handed in" (red), "the first edge only" (red: claim 6), "the lanes clause put back for HUB" (red: claim 4),
"tiers judged before the traces" (red), "a trace-only sun a PLACE" (red), "a giant on a spiral's reach" (red: (d) 22.7% / 50.0 traces), "the ball test off" (red: lanes crossing 43.97%), "lanes half the reach" (red: (c2) 14.4% on one spiral... see the line),
and the older ones kept (chart not carried, every sun charted, no sun on a seat, uncharted part never read, no anchor, lanes without a reach). No plant dropped as an equivalent mutant; the two plants edited ("no trunks handed in", "the first run only" -> "the first edge only") were reworded for the new call.
Proof 5 of R3 (same seed same chart; `routeOf` equals the brute search) holds unchanged: the check passes with the court ring now ridden at trunk speed; its expected times needed no change.

## 6. R9.1 (read only): where the RICH suns stand
`layout.ts` ~779-792: the suns past `core` (role `ROLE.rich`; `RICH_SUNS` dwarf 144, spiral 320, giant 320 against COUNTS 96/224/320, so a giant has none) are dealt last by the same `shape()`, with the spiral's star field
(`random() < stars/0.1`), clear of other suns (`minApart`), the gulf and the holes. They are NOT kept out of the uncharted part and carry no seat. So at the dial's rich end about 96 extra suns of a spiral stand inside the arms among charted suns, with no lines.
The chart is built on the first `core` only (`structure.ts` slices `core`). The hook-up is as designed, not a bug, so I changed nothing. The choice (chart every laid sun, which re-counts the whole sheet, or leave them lineless on purpose) is for the coordinator/thinker.

## 7. Commits and branch
Branch `claude/api1218-m4b`. Commits: "M4b: the chart gets every skeleton link as a trunk, tiers are judged after the traces, a HUB is a seat only; checks, plants and the sheet (M0b additions) follow", "M4b: a giant's lane reach 620 (LANES.reachGiant), the checks and sheet follow", then the report. Not pushed to main.

## 8. Not proved, choices, questions
- The sheet's picture was not looked at by me; the numbers above are read from its SVG text. Its six R5 additions are in: tier counts before and after, one spiral at trace 900 and 1400 side by side, the giants' reach table and the giants at 520 and 620 side by side, skeleton share per card, dwarf C (wholly uncharted) in place of dwarf B, 28-cell ovals with only the bite and anchors as single cells.
- Dwarf C's seed: the first dwarf whose skeleton uncharted shape is `all` in dwarf B's seed series (`dwarfAll()` in the sheet).
- "Before" is hard-coded in the sheet as `BEFORE` (read off the M0 run of this script), because the old tier rules no longer exist in code.
- The lobe-crossing tree fix (R3's last paragraph) is not needed by the numbers I have: giants' trunk counts are 10 and 13 and no hook-up giant lacks a trunk. I did not look for a single cut-off ball by eye; if the picture shows one, that is the separate skeleton card.
- The brief said "the hook-up check's off-claim": that file has no explicit `CHART.on` claim; I did not add one (the chart is not read anywhere).
- Spiral trunk (15 to 23) and HUB (10 to 20) counts are a little under R3's guesses; they are counts, not faults. Question for coordinator: is that fine, or should R3's numbers be re-judged by Luke's eye first?
- Cost: the run waited long in heavy-step's queue (about 20 minutes twice); no step ran on the gaming PC.
