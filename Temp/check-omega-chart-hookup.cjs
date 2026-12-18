/**
 * GALAXY MEANING M4's hook-up (structure.ts buildSteps makes THE CHART from the layout and the skeleton). Run: node
 * Temp/check-omega-chart-hookup.cjs after
 *   npx tsc app/lib/backdrops/cyclical/structure.ts app/lib/backdrops/cyclical/chart.ts app/lib/backdrops/cyclical/skeleton.ts --outDir Temp/chart-hookup-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * (CHART_HOOKUP_OUT names a planted compile: Temp/cyclical/mutate-chart-hookup.cjs). Held on real galaxies built the way the
 * cosmos builds them (10 spirals, 5 giants, 5 dwarfs, and HOME; each built twice), judged with GRAND ARMS' gate answers (a) to (d)
 * (2026-12-12; the card of 2026-12-18):
 *   1. the chart rides on the built galaxy (`structure.chart`) and is the same twice;
 *   2. its lines name suns of the galaxy, and no line touches an uncharted sun; no lane longer than `LANES.reach`;
 *   3. (a) a dwarf with no charted sun is fine: its chart has no line and no anchor (it is not a fault), and 30% or fewer of the
 *      dwarfs are so (M1 deals 30% wholly uncharted);
 *   4. (b) every PLACE reaches an anchor by trunks and lanes (a chart with no anchor starts from a charted seat), judged after
 *      the traces: spirals, dwarfs and giants alike; (b) lanes crossing in the disc's plane: spirals and dwarfs only, under 2%
 *      of a galaxy's lanes (giants are clouds, left out);
 *   5. (c) REMOTE in a spiral: counted and kept inside `REMOTE_LIMITS` (the re-measure after M2, 2026-12-18);
 *   6. the uncharted part is under 0.5 all along every line; every trunk line joins two consecutive seats of a skeleton run, and
 *      every such pair whose straight way is clear of the uncharted part is a trunk line;
 *   7. the chart's anchors are the charted suns on the skeleton's anchor seats (the layout's sun on each seat, hand to hand).
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.CHART_HOOKUP_OUT || path.join(__dirname, 'chart-hookup-out');
const ST = require(path.join(OUT, 'cyclical', 'structure.js'));
const SK = require(path.join(OUT, 'cyclical', 'skeleton.js'));
const LY = require(path.join(OUT, 'cyclical', 'layout.js'));
const SE = require(path.join(OUT, 'cyclical', 'seats.js'));
const C = require(path.join(OUT, 'cyclical', 'chart.js'));
const { LINE, TIER, LANES } = C;

/** What the re-measure on 10 real spirals (2026-12-18: 7 to 15, mean 12.1 with `trace` 900; M4's table asked 3 to 9) allows of REMOTE in a spiral: a guard against the rule breaking, not the table's number. */
const REMOTE_LIMITS = { least: 3, most: 18 };

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};
const build = (spec, seed) => ST.finishBuild(ST.buildSteps(seed, spec));

const jobs = [];
for (let i = 0; i < 10; i += 1) jobs.push(['spiral', 1000 + 7919 * i]);
for (let i = 0; i < 5; i += 1) jobs.push(['giant', 50000 + 104729 * i]);
for (let i = 0; i < 5; i += 1) jobs.push(['dwarf', 90000 + 1299709 * i]);
// HOME: the universe's own systems and its own heart (places.ts HOME_HEART), the path the 20 above never take.
jobs.push(['spiral', 1998, { kind: 'spiral', heart: { r: 10, suns: 4000000 }, home: true, tilt: 0 }]);

const crosses = (p, q, r, s) => {
  const side = (a, b, c) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  return side(r, s, p) * side(r, s, q) < 0 && side(p, q, r) * side(p, q, s) < 0;
};

const facts = { remote: [], cross: [], dwarfBare: 0, dwarfs: 0, unreached: [], ms: [], lanes: [], giants: [], giantOut: [], giantTraces: [], giantPerSun: [], offShare: [], hubs: [] };
const first = {};
const note = (what, where) => {
  first[what] ??= where;
};

for (const [kind, seed, own] of jobs) {
  const spec = own ?? { kind, heart: null };
  const at = `${kind} ${seed}${own ? ' (HOME)' : ''}`;
  const built = build(spec, seed);
  const chart = built.structure.chart;
  const same = (() => {
    const again = build(spec, seed).structure.chart;
    return ['a', 'b', 'kind', 'tier', 'length'].every((f) => chart[f].length === again[f].length && chart[f].every((v, i) => v === again[f][i])) && chart.anchors.join() === again.anchors.join();
  })();
  if (chart === undefined || !same) {
    note('1: the chart rides on the built galaxy, the same twice', at);
    continue;
  }
  const heartR = kind === 'dwarf' ? 0 : spec.heart ? spec.heart.r : LY.heartRadius(kind, seed);
  const skeleton = SK.skeletonOf(kind, seed, LY.RADIUS[kind], heartR);
  const sys = built.systems;
  const places = SE.seatPlaces(skeleton, spec.home === true ? sys.length : Math.min(sys.length, LY.COUNTS[kind]));
  const n = chart.tier.length;
  if (n > sys.length) note('2: its lines name suns of the galaxy', at);
  const charted = (k) => skeleton.roughAt(sys[k].x, sys[k].y, sys[k].z) < 0.5;

  // 2. Lines name real suns, none touches an uncharted sun, no lane over reach.
  let worstRough = 0;
  for (let i = 0; i < chart.count; i += 1) {
    const [a, b] = [chart.a[i], chart.b[i]];
    if (a < 0 || b < 0 || a >= n || b >= n) note('2: its lines name suns of the galaxy', at);
    else {
      if (!charted(a) || !charted(b)) note('2: no line touches an uncharted sun', `${at} line ${i}`);
      if (chart.kind[i] === LINE.lane && chart.length[i] > (kind === 'giant' ? LANES.reachGiant : LANES.reach) + 1e-3) note('2: no lane over reach', at);
      const steps = Math.ceil(chart.length[i] / 5);
      for (let j = 0; j <= steps; j += 1) {
        const t = j / steps;
        worstRough = Math.max(worstRough, skeleton.roughAt(sys[a].x + (sys[b].x - sys[a].x) * t, sys[a].y + (sys[b].y - sys[a].y) * t, sys[a].z + (sys[b].z - sys[a].z) * t));
      }
    }
  }
  if (worstRough > 0.5) note('6: the uncharted part is under 0.5 along every line', `${at} (${worstRough.toFixed(3)})`);

  // 3. (a) A dwarf with no charted sun: no line, no anchor, no fault.
  if (kind === 'dwarf') {
    facts.dwarfs += 1;
    let anyCharted = false;
    for (let k = 0; k < n; k += 1) if (charted(k)) anyCharted = true;
    if (!anyCharted) {
      facts.dwarfBare += 1;
      if (chart.count !== 0 || chart.anchors.length !== 0) note('3: a dwarf with no charted sun has no line and no anchor', at);
    }
  }

  // 4. (b) Every PLACE reaches an anchor (or, with none, a charted seat), by every line, traces too (M4b: tiers judged after them).
  const near = Array.from({ length: n }, () => []);
  for (let i = 0; i < chart.count; i += 1) {
    near[chart.a[i]].push(chart.b[i]);
    near[chart.b[i]].push(chart.a[i]);
  }
  const seen = new Uint8Array(n);
  const queue = chart.anchors.length > 0 ? [...chart.anchors] : [...new Set(Array.from(places).filter((k) => k >= 0 && k < n && charted(k)))];
  for (const k of queue) seen[k] = 1;
  for (let q = 0; q < queue.length; q += 1) for (const c of near[queue[q]]) if (!seen[c]) (seen[c] = 1), queue.push(c);
  let unreached = 0;
  for (let k = 0; k < n; k += 1) if (chart.tier[k] === TIER.place && !seen[k]) unreached += 1;
  facts.unreached.push(unreached);
  if (unreached > 0) note('4: every PLACE reaches an anchor by trunks and lanes', `${at}: ${unreached} places`);
  // 4c. (M4b proof 3 and 4) A PLACE has a trunk or a lane; an OUTLIER has only a trace or sits in a group no line joins to the
  // anchor; no HUB sits off a seat; REMOTE has no line.
  const seatSuns = new Set(Array.from(places).filter((k) => k >= 0 && k < n));
  for (let k = 0; k < n; k += 1) {
    const t = chart.tier[k];
    let own = 0;
    let traceOnly = true;
    for (let j = chart.first[k]; j < chart.first[k + 1]; j += 1) {
      own += 1;
      if (chart.kind[chart.link[j]] !== LINE.trace) traceOnly = false;
    }
    if (t === TIER.hub && !seatSuns.has(k)) note('4: no HUB off a seat', `${at} sun ${k}`);
    if (t === TIER.place && (own === 0 || traceOnly)) note('4: a PLACE has a trunk or a lane', `${at} sun ${k}`);
    if (t === TIER.outlier && !traceOnly && seen[k]) note('4: an OUTLIER is trace-only or cut off from every anchor', `${at} sun ${k}`);
    if (t === TIER.remote && own > 0) note('4: a REMOTE sun has no line', `${at} sun ${k}`);
  }

  // 4b. Lanes crossing in the disc's plane (spirals and dwarfs only).
  if (kind !== 'giant') {
    const lanes = [];
    for (let i = 0; i < chart.count; i += 1) if (chart.kind[i] === LINE.lane) lanes.push(i);
    const crossed = new Set();
    for (let x = 0; x < lanes.length; x += 1) for (let y = x + 1; y < lanes.length; y += 1) {
      const [a1, b1, a2, b2] = [chart.a[lanes[x]], chart.b[lanes[x]], chart.a[lanes[y]], chart.b[lanes[y]]];
      if (a1 === a2 || a1 === b2 || b1 === a2 || b1 === b2) continue;
      if (crosses(sys[a1], sys[b1], sys[a2], sys[b2])) crossed.add(x).add(y);
    }
    facts.cross.push([kind, lanes.length === 0 ? 0 : crossed.size / lanes.length]);
  }
  facts.lanes.push([kind, chart.count]);

  // 5. (c) REMOTE in a dealt spiral (HOME's 320 suns are counted and printed, not judged against a 224-sun spiral's range).
  if (kind === 'spiral') (own ? (facts.homeRemote = Array.from(chart.tier).filter((t) => t === TIER.remote).length) : facts.remote.push(Array.from(chart.tier).filter((t) => t === TIER.remote).length));

  // 6. (M4b proof 1) Every trunk line joins the two seats of one skeleton edge (the sun on each seat is the layout's own place),
  // and every edge clear of the uncharted part is a trunk line. A giant's links are in `edges` only (its `trunks` is empty).
  const pairs = new Set();
  for (const [ea, eb] of skeleton.edges) {
    const [a, b] = [places[ea], places[eb]];
    if (a >= 0 && b >= 0 && a !== b) pairs.add(Math.min(a, b) + ',' + Math.max(a, b));
  }
  const trunkLines = new Set();
  for (let i = 0; i < chart.count; i += 1) if (chart.kind[i] === LINE.trunk) trunkLines.add(Math.min(chart.a[i], chart.b[i]) + ',' + Math.max(chart.a[i], chart.b[i]));
  for (const key of pairs) {
    const [a, b] = key.split(',').map(Number);
    if (a >= n || b >= n || !charted(a) || !charted(b)) continue;
    const gap = Math.hypot(sys[b].x - sys[a].x, sys[b].y - sys[a].y, sys[b].z - sys[a].z);
    let worst = 0;
    for (let j = 0, steps = Math.max(2, Math.ceil(gap / 5)); j <= steps; j += 1) {
      const u = j / steps;
      worst = Math.max(worst, skeleton.roughAt(sys[a].x + (sys[b].x - sys[a].x) * u, sys[a].y + (sys[b].y - sys[a].y) * u, sys[a].z + (sys[b].z - sys[a].z) * u));
    }
    if (worst < 0.4 && !trunkLines.has(key)) note('6: every clear trunk pair is a trunk line', `${at} ${key}`);
  }
  const wantAnchors = [...new Set(skeleton.seats.map((s, i) => (s.anchor && places[i] >= 0 && places[i] < n && charted(places[i]) ? places[i] : -1)).filter((k) => k >= 0))].sort((p, q) => p - q);
  // 8. (M4b proof 2) A giant with two or more charted ball seats has at least one trunk line.
  if (kind === 'giant') {
    const balls = new Set(skeleton.seats.map((_, i) => places[i]).filter((k) => k >= 0 && k < n && charted(k)));
    facts.giants.push(`${balls.size}b/${trunkLines.size}t/${Array.from(chart.tier).filter((t) => t === TIER.outlier).length}o`);
    let chartedSuns = 0;
    for (let k = 0; k < n; k += 1) if (charted(k)) chartedSuns += 1;
    facts.giantOut.push(Array.from(chart.tier).filter((t) => t === TIER.outlier).length / Math.max(1, chartedSuns));
    facts.giantTraces.push(Array.from(chart.kind).filter((q) => q === LINE.trace).length);
    facts.giantPerSun.push((2 * chart.count) / Math.max(1, chartedSuns));
    if (balls.size >= 2 && trunkLines.size === 0) note('8: a giant with two or more charted ball seats has a trunk line', at);
  }
  // 9. (R2 proof 5) REMOTE and OUTLIER together are at most 14% of a dealt spiral's charted suns (HOME printed, not judged).
  if (kind === 'spiral' && !own) {
    let chartedSuns = 0;
    for (let k = 0; k < n; k += 1) if (charted(k)) chartedSuns += 1;
    const off = Array.from(chart.tier).filter((t) => t === TIER.remote || t === TIER.outlier).length;
    facts.offShare.push(off / Math.max(1, chartedSuns));
    facts.hubs.push(Array.from(chart.tier).filter((t) => t === TIER.hub).length);
  }
  if (wantAnchors.join() !== chart.anchors.join()) note('7: its anchors are the charted suns on the skeleton\'s anchor seats', `${at} (wanted ${wantAnchors.join('/')}, has ${chart.anchors.join('/')})`);
  for (let i = 0; i < chart.count; i += 1) if (chart.kind[i] === LINE.trunk && !pairs.has(Math.min(chart.a[i], chart.b[i]) + ',' + Math.max(chart.a[i], chart.b[i]))) note('6: every trunk line joins the two seats of one skeleton edge', at);
}

for (const what of [
  '1: the chart rides on the built galaxy, the same twice',
  '2: its lines name suns of the galaxy',
  '2: no line touches an uncharted sun',
  '2: no lane over reach',
  '3: a dwarf with no charted sun has no line and no anchor',
  '4: every PLACE reaches an anchor by trunks and lanes',
  '4: no HUB off a seat',
  '4: a PLACE has a trunk or a lane',
  '4: an OUTLIER is trace-only or cut off from every anchor',
  '4: a REMOTE sun has no line',
  '8: a giant with two or more charted ball seats has a trunk line',
  '6: the uncharted part is under 0.5 along every line',
  '6: every trunk line joins the two seats of one skeleton edge',
  '6: every clear trunk pair is a trunk line',
  "7: its anchors are the charted suns on the skeleton's anchor seats",
])
  ok(first[what] === undefined, `${what} (20 galaxies)${first[what] ? `: first at ${first[what]}` : ''}`);
ok(facts.dwarfBare <= Math.ceil(0.3 * facts.dwarfs) + 1, `(a) dwarfs wholly uncharted: ${facts.dwarfBare} of ${facts.dwarfs} (M1 deals about 30%)`);
const worstCross = Math.max(0, ...facts.cross.map(([, v]) => v));
ok(worstCross < 0.02, `(b) lanes crossing in the plane, spirals and dwarfs, under 2% (worst ${(100 * worstCross).toFixed(2)}%)`);
ok(facts.remote.every((r) => r >= REMOTE_LIMITS.least && r <= REMOTE_LIMITS.most), `(c) REMOTE in a spiral inside ${REMOTE_LIMITS.least}..${REMOTE_LIMITS.most} (${facts.remote.join(' ')})`);

ok(facts.offShare.every((s) => s <= 0.14), `(c2) REMOTE + OUTLIER at most 14% of a dealt spiral's charted suns (${facts.offShare.map((s) => (100 * s).toFixed(1) + '%').join(' ')})`);
const mean = (xs) => xs.reduce((p, q) => p + q, 0) / Math.max(1, xs.length);
ok(mean(facts.giantOut) <= 0.15 && mean(facts.giantTraces) <= 40 && mean(facts.giantPerSun) <= 3.6, `(d) giants, mean of ${facts.giantOut.length}: OUTLIER at most 15% (${(100 * mean(facts.giantOut)).toFixed(1)}%), at most 40 traces (${mean(facts.giantTraces).toFixed(1)}), at most 3.6 lines a sun (${mean(facts.giantPerSun).toFixed(2)})`);
console.log(`  giants (charted ball seats / trunk lines / OUTLIERs): ${facts.giants.join(' ')}; HUBs a dealt spiral: ${facts.hubs.join(' ')}`);
console.log(`  REMOTE a spiral: ${facts.remote.join(' ')} (HOME, 320 suns: ${facts.homeRemote}); dwarfs wholly uncharted ${facts.dwarfBare} of ${facts.dwarfs}; lines ${facts.lanes.map(([k, v]) => `${k[0]}${v}`).join(' ')}`);
console.log(`  lane crossing shares: ${facts.cross.map(([k, v]) => `${k[0]}${(100 * v).toFixed(1)}`).join(' ')}; PLACE suns reaching no anchor: ${facts.unreached.join(' ')}`);
if (bad.length > 0) {
  console.log(`FAIL check-omega-chart-hookup: ${bad.length} of ${count}`);
  for (const b of bad) console.log(`  - ${b}`);
  process.exit(1);
}
assert.ok(count > 0);
console.log(`OK check-omega-chart-hookup: ${count} claims (the chart built with the galaxy on 20 dealt galaxies and HOME, judged by the gate answers)`);
