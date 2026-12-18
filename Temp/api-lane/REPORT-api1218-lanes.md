STATE: done

# API1218-LANES: M5a THE LINES, part 1 (the pure planner of a galaxy's chart-line dots)

## 1. What Luke would see, and what is not proved
Nothing yet: this part draws nothing. Once STARFIELD wires it (part 2) and `CHART.on` is true, each galaxy shows its map lines as
dots in the sky: trunks and the anchors' two rings and bright cell from the map view in, hub rings and lanes below 20 units a
cell, faint traces below 10, a fade by lines away from the sun you are at. At the far end (span about 20) nothing of the chart is
drawn, as R11 rules. Not proved: how it looks (no capture; that is part 2), and cost inside sim.ts (only the planner alone is timed).

## 2. The API, and how it is wired
New `app/lib/backdrops/starfieldplus/lanes.ts` (pure; imports only `../cyclical/chart`).
```ts
const lanes = makeLanes();                    // once; 6,000 cells, typed arrays, no object per dot
planLanes({ chart, sx, sy, front, shown, gone, w, h, unitsCell, radius: portrait.radius, here, light, ash, onBody, budget? }, lanes);
for (let i = 0; i < lanes.count; i++) /* cell (lanes.x[i], lanes.y[i]), ink lanes.ink[i] (0..1), colour lanes.colour[i], kind lanes.kind[i] (DOT) */;
```
`sx`/`sy` are the suns' float screen positions (`s.sx`, `s.sy`), `front`/`shown`/`gone` flags per sun, `here` the sun you are at or nearest
(-1 none), `light` the galaxy's own light colour as a pixel, `ash` = `dye(palette, 'ash')` as a pixel, `onBody(x, y)` the body test. Part 2 mixes
`colour` with `ink` over the pixel as it does for other dots. Call site: one call in `starfieldplus/sim.ts` beside the orbit lines (STARFIELD), behind `CHART.on`;
`dottedRing` exported (or `ringCellX/Y`, `ringDots` of lanes.ts made the one rule: they are written to give its cells bit for bit).
`Temp/check-structure.cjs` has the one WAITING_WIRING line; part 2 takes it off.

## 3. Proof (every run through heavy-step)
`npm run checks -- --only check-omega-lanes` (the gaming PC, lane copy API1218-LANES):
```
ok   check-omega-lanes.cjs              HOME: far end u 130.3, span 20.2
1/1 checks passed
```
The check's own printout (SERVER light lane, `node Temp/check-omega-lanes.cjs`, earlier build of the same file; the budget fix came after):
far end u / span: HOME 130.3 / 20.2, spiral 1000 112.4 / 20.2, the five giants 148.8 / 20.2 each (the same figures the brief measured; `endCells` is 20.2).
Crowded view (u 2.5, 1800 x 1100): dots asked free / capped at 6,000: HOME 7549 / 5676, spiral 1000 7463 / 5733, giants 10350 / 5865, 13982 / 5814, 10399 / 5824, 12087 / 5826, 11029 / 5821
(capped is a little under 6,000 because each kind's share is rounded down; see 6).
Claims (about 320): the real galaxies (HOME, spiral 1000, five giants) at the map view (a trunk dot on each giant; no lane or trace; the anchors' rings),
at the far end (nothing planned for any), at a region (u 12), a visit (u 2) and a crowd (u 2.5): no line or ring dot on a body or a sun's own cell, a bright cell
is a sun's own cell, ring dots are exactly the anchors' and hubs' rings (set equality), never over 6,000 / 300 / 60, every kind still present when thinned.
Hand charts: each rung one step either side (trunk and anchor rings span 39.9 / 40 / 40.1; bright 23.9 / 24 / 24.1; lane 20 and 10, trace 10, hub ring 20 in units a cell),
the ease (trunk half at 44, full at 48; bright half at 26.4; lane of 20 half at 18, full at 16; anchor rings ease), the spacings (2, 3, trace pairs 6 apart), the fade's four steps
and "no way" = 0.12, the lesser of two suns, none with no sun given, none from 20 outward, trunks and traces fade but rings and the bright cell do not, gone / not shown /
behind the camera / index past `chart.tier.length`, the extra line to a later sun (planned exactly while it is shown), bodies, clipping (a clipped view equals the on-screen
part of the whole, for a straight and a slanted line), budgets 200 / 60 / 25 / 10 (every kind kept, evenly, spread along the line), determinism, a reused `out`, inputs unchanged,
and the ring cells against `dottedRing` itself (sim.ts's text read, transpiled and run on a pixel buffer for 400 centres and radii: all agree).
`tsc --noEmit -p .` (gaming PC): no output, no error. `eslint` on lanes.ts: clean (the Temp files are ignored by the repo's eslint config).

Timing (measured, heavy-step --alone --worker-only, on the GAMING PC: Ryzen 5 3600, node 24; 2,000 frames after 200 warm-up, HOME 320 suns / 411 lines, no bodies, 480 x 270): region u 12: 898 dots, median 0.129 ms, p95 0.214, max 0.710 (target 0.25 met); visit u 2: 1130 dots, median 0.209, p95 0.309, max 0.541 (a little over at p95; not the named view); map view span 64: 241 dots, median 0.057, p95 0.079. A gaming-PC figure standing in for SERVER's; SERVER itself untimed. The planner alone, with a free onBody; a real body test in sim.ts adds to it.

## 4. Plants (`node Temp/cyclical/mutate-omega-lanes.cjs`, SERVER light lane; 15 of 15 as they should be)
```
ok   nothing broken: passed
ok   lines over bodies (the body and sun test off): red (51 claims)
ok   the fade off: red (9 claims)
ok   the budget removed: red (61 claims)
ok   a ring on a PLACE: red (33 claims)
ok   a lane to a gone sun: red (1 claims)
ok   a trunk at a lane's spacing: red (3 claims)
ok   a line drawn to a sun that is not shown: red (2 claims)
ok   thinning that drops traces first: red (35 claims)
ok   the trunk rung read in units a cell: red (7 claims)
ok   no ease (full ink from a rung's first step): red (4 claims)
ok   dots counted from the clip, not from the a end: red (2 claims)
ok   a line to a sun behind the camera: red (1 claims)
ok   a sun past the chart's count planned: red (1 claims)
ok   a ring not dottedRing's rule: red (3 claims)
mutate-omega-lanes: 15 of 15 as they should be
```
The brief's nine plants are all there (the "trunk rung in units a cell" and "no ease" ones as it names them); six more were added.

## 5. Commits (branch `claude/api1218-lanes`, nothing pushed)
- f3842f02 the planner, its check, the WAITING_WIRING line
- 9357d4ca the body test moved before the count, the plants file
- (this report, committed after)
Files: `app/lib/backdrops/starfieldplus/lanes.ts`, `Temp/check-omega-lanes.cjs`, `Temp/cyclical/mutate-omega-lanes.cjs`, `Temp/check-structure.cjs` (one line), `Temp/lanes/time.cjs` (scratch, not committed).
A first draft (run 2's lanes.ts, old rungs) was reused for the walk, the table and the two-pass thinning; the rungs, ease, `radius` input and body-before-count are new.

## 6. Choices beyond the head, and what was not proved
Named numbers are at the top of lanes.ts (`LANE_CHOICES`, `SPAN_*`).
- Trace in ash; trace pair = two dots on neighbouring cells along the longer way, pairs 6 apart; the rings in the light colour at 0.55; the bright cell = the anchor's own cell, in light, ink 1 (times its ease), kept inside the rings.
- The fade multiplies every line dot (trunks, lanes, traces), never the rings or the bright cell.
- A mark whose ease is 0 is not planned at all (so at exactly `span` 40 there is no trunk: ink would be 0). Hub rings and lanes ease by units a cell as ruled.
- The body test runs before counting (not after thinning): a sun's own cell or a body cell is never "asked for", so a kind that asked for any free cell keeps at least one. An earlier version tested after thinning and a trace kind lost its only kept dot to a sun's cell (the check caught it).
- Budget thinning keeps each kind's share (floor, at least 1), so the total can sit a few dots under the budget (budget 10 gave 8 before a tolerance of 5 in the check; crowded views give about 5,700 to 5,870 of 6,000). Never over.
- `radius` (the galaxy's `portrait.radius`) is an input beside `unitsCell`, not `span`; the planner works span out.
- Two passes over the same walk cost about twice a single one; the timing above is for both.
- The check's real-galaxy views are top-down with a plain test camera, bodies are made up (every third planned dot's cell), so the picture on screen with real bodies is part 2's.
- `npm run checks -- --only check-structure`: ok (structure checks passed) with the WAITING_WIRING line (gaming PC / SERVER light lane via heavy-step).
- Questions for STARFIELD (part 2): (a) `light` and `ash` as pixel values and `colour` handed back is the planner's; if part 2 wants the colour mixed by ink there, nothing changes here. (b) The `blocked` scratch grows once to the most cells asked in a frame (a few thousand); it is kept in `out`.
- Design notes: the R10 hub/seat ruling needs no code here (tiers read from the chart). M4c's twigs need nothing here either: a twig line to a later sun is planned like any line.
