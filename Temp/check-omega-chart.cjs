/*
 * GALAXY MEANING part M4, THE CHART (thinker OMEGA-STRUCTURE, GALAXY-MEANING.md "PART M4", 2026-12-12): lanes, trunks,
 * traces, tiers, hopsFrom and routeOf, pure (`cyclical/chart.ts`). Until M1's skeleton and M2's seats exist, the chart is
 * read on hand-made layouts (each rule alone) and on today's layouts (version 3) with a hand-made skeleton stub over them.
 *   npx tsc app/lib/backdrops/cyclical/chart.ts app/lib/backdrops/cyclical/layout.ts app/lib/backdrops/starfieldplus/universe.ts --outDir Temp/omega-chart-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 * Alone: `node Temp/check-omega-chart.cjs [compiled folder]`. Plants: `node Temp/cyclical/mutate-chart.cjs`.
 */
const path = require('node:path');
const { inTime } = require('./speed.cjs');

const ROOT = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(__dirname, 'omega-chart-out'));
const OUT = path.join(ROOT, 'backdrops');
const C = require(path.join(OUT, 'cyclical/chart.js'));
const L = require(path.join(OUT, 'cyclical/layout.js'));
const U = require(path.join(OUT, 'starfieldplus/universe.js'));

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const { LINE, TIER } = C;

// ---------------------------------------------------------------------------------------------------------------------
// 1. Hand-made layouts: each rule alone.
const make = (pts, o = {}) => {
  // Drawn as (across, up) on paper: the disc's plane is x and z, so paper's up is z, and y (the thin side) is the third number.
  const systems = pts.map(([x, up, y = 0]) => ({ x, y, z: up }));
  const rough = o.rough ?? (() => 0);
  const roughAt = (x, _y, z) => rough(x, z);
  const seatList = o.seats ?? [0];
  const layout = {
    kind: o.kind ?? 'spiral',
    systems,
    holes: (o.holes ?? []).map(([x, up, r]) => ({ x, y: 0, z: up, r })),
    seats: seatList,
    charted: systems.map((p) => (roughAt(p.x, p.y, p.z) < 0.5 ? 1 : 0)),
  };
  const anchors = o.anchors ?? [0];
  const skeleton = { seats: seatList.map((_, s) => ({ anchor: anchors.includes(s) })), trunks: o.trunks ?? [], roughAt };
  return { layout, skeleton, chart: C.chartOf(layout, skeleton) };
};
const lineOf = (chart, a, b) => {
  for (let i = 0; i < chart.count; i += 1) if ((chart.a[i] === a && chart.b[i] === b) || (chart.a[i] === b && chart.b[i] === a)) return i;
  return -1;
};
const linesAt = (chart, k) => chart.first[k + 1] - chart.first[k];

{
  // The ball: a third sun inside the ball the two span keeps them apart.
  const { chart } = make([[0, 0], [400, 0], [200, 50]]);
  ok(lineOf(chart, 0, 1) < 0, 'the ball: a sun inside the ball between two keeps them from a lane');
  ok(lineOf(chart, 0, 2) >= 0 && lineOf(chart, 2, 1) >= 0, 'the ball: the sun in the ball is laned to both');
  const { chart: wide } = make([[0, 0], [400, 0], [200, 260]]);
  ok(lineOf(wide, 0, 1) >= 0 && wide.kind[lineOf(wide, 0, 1)] === LINE.lane, 'the ball: a sun outside the ball leaves the lane');
  // A sun 300 above the middle (the thin side): in a spiral it still keeps them apart (seen from above), in a giant not.
  const above = [[0, 0], [400, 0], [200, 0, 300]];
  ok(lineOf(make(above).chart, 0, 1) < 0, 'the ball: in a spiral it is read in the plane (a sun above the middle keeps them apart)');
  ok(lineOf(make(above, { kind: 'giant' }).chart, 0, 1) >= 0, 'the ball: in a giant it is read in space (a sun 300 above the middle does not)');
}
{
  // The reach: 510 apart a lane, 530 none.
  ok(lineOf(make([[0, 0], [510, 0]]).chart, 0, 1) >= 0, 'reach: suns 510 apart are laned');
  ok(lineOf(make([[0, 0], [530, 0]]).chart, 0, 1) < 0, 'reach: suns 530 apart are not');
}
{
  // The uncharted part: a strip across x = 200 cuts the lane through it, not the one beside it.
  const strip = (x) => clamp01(0.5 + (40 - Math.abs(x - 200)) / 120);
  const { chart } = make([[0, 0], [400, 0], [0, 400]], { rough: (x, y) => (y < 200 ? strip(x) : 0) });
  ok(lineOf(chart, 0, 1) < 0, 'rough: no lane through the uncharted part');
  ok(lineOf(chart, 0, 2) >= 0, 'rough: the lane beside it stays');
  // A sun inside it: UNCHARTED, no line, its anchor seat hidden.
  const inside = (x, y) => clamp01(0.5 + (150 - Math.hypot(x, y - 600)) / 120);
  const u = make([[0, 0], [300, 0], [0, 600]], { rough: inside, seats: [0, 2], anchors: [0, 1] });
  ok(u.chart.tier[2] === TIER.uncharted && linesAt(u.chart, 2) === 0, 'rough: a sun inside the uncharted part is UNCHARTED with no line');
  ok(u.chart.hidden.join() === '2' && u.chart.anchors.join() === '0', 'rough: its anchor is hidden, the charted one kept');
  // A trunk into it is cut as well.
  const t = make([[0, 0], [300, 0], [0, 600]], { rough: inside, seats: [0, 1, 2], anchors: [0], trunks: [[0, 1, 2]] });
  ok(lineOf(t.chart, 1, 2) < 0, 'rough: a trunk stops at the uncharted part');
  // A trunk across it, both its seats charted: cut too.
  const across = make([[0, 0], [800, 0]], { rough: (x, y) => (y < 200 ? clamp01(0.5 + (40 - Math.abs(x - 400)) / 120) : 0), seats: [0, 1], anchors: [0], trunks: [[0, 1]] });
  ok(across.chart.tier[1] !== TIER.uncharted && lineOf(across.chart, 0, 1) < 0, 'rough: a trunk across the uncharted part is cut, its two seats charted');
}
{
  // The small holes: within 120 of the line (from the hole's edge) no lane; the heart is not a small hole.
  ok(lineOf(make([[0, 0], [400, 0]], { holes: [[200, 100, 2]] }).chart, 0, 1) < 0, 'holes: a small hole 100 from the line takes it');
  ok(lineOf(make([[0, 0], [400, 0]], { holes: [[200, 130, 2]] }).chart, 0, 1) >= 0, 'holes: one 130 away leaves it');
  const heart = make([[0, 0], [400, 0]]);
  heart.layout.holes = [{ x: 200, y: 0, z: 20, r: 10, giant: true }];
  ok(lineOf(C.chartOf(heart.layout, heart.skeleton), 0, 1) >= 0, 'holes: the heart is not counted as a small hole');
}
{
  // At most five lanes a sun, the longest go.
  const ring = [[0, 0]];
  for (let i = 0; i < 8; i += 1) ring.push([(300 + 10 * i) * Math.cos((i * Math.PI) / 4), (300 + 10 * i) * Math.sin((i * Math.PI) / 4)]);
  const { chart } = make(ring);
  const hers = [];
  for (let i = 0; i < chart.count; i += 1) if (chart.kind[i] === LINE.lane && (chart.a[i] === 0 || chart.b[i] === 0)) hers.push(chart.a[i] + chart.b[i]);
  ok(hers.sort().join() === '1,2,3,4,5', `most: the middle keeps its five nearest lanes (${hers.sort().join()})`);
  // The middle not a seat (M4b): five lanes do not make it a HUB. A hub is a seat only; it is a PLACE (laned, reaching the anchor).
  const notSeat = make(ring, { seats: [1] });
  ok(notSeat.chart.tier[0] === TIER.place, `tiers: a sun with five lanes that is no seat is a PLACE, not a HUB (${notSeat.chart.tier[0]})`);
  const seatTiers = make(ring, { seats: [1, 0], anchors: [0] });
  ok(seatTiers.chart.tier[1] === TIER.anchor && seatTiers.chart.tier[0] === TIER.hub, `tiers: a charted seat that is no anchor is a HUB (${seatTiers.chart.tier[0]})`);
}
{
  // Traces and the remote: a lone sun 700 from the web gets one trace to the nearest; one 1,500 away gets nothing.
  const { chart } = make([[0, 0], [300, 0], [150, 250], [1000, 0], [0, 1800]]);
  const tr = lineOf(chart, 1, 3);
  ok(tr >= 0 && chart.kind[tr] === LINE.trace, 'trace: a lone sun within 900 is led to the nearest laned one');
  ok(chart.tier[3] === TIER.outlier, `trace: it is an OUTLIER (${chart.tier[3]})`);
  ok(chart.tier[4] === TIER.remote && linesAt(chart, 4) === 0, 'remote: a sun with nothing within 900 has no line');
  ok(chart.tier[1] === TIER.place && chart.tier[0] === TIER.anchor, 'tiers: the anchor and a PLACE');
  // An island: laned to itself, reaching no anchor by lanes: one trace joins it to the web when that is within 900, and then (M4b,
  // tiers judged after the traces) its laned suns are PLACEs; out of a trace's reach they stay OUTLIERs (below).
  const isle = make([[0, 0], [300, 0], [150, 250], [1100, 0], [1400, 0]]);
  ok(isle.chart.tier[3] === TIER.place && isle.chart.tier[4] === TIER.place, `island: joined to the web by a trace, its laned suns are PLACEs (${isle.chart.tier[3]}, ${isle.chart.tier[4]})`);
  const bridge = lineOf(isle.chart, 1, 3);
  ok(bridge >= 0 && isle.chart.kind[bridge] === LINE.trace, 'island: one trace from its nearest member to the web');
  const far = make([[0, 0], [300, 0], [150, 250], [2100, 0], [2400, 0]]);
  ok(far.chart.tier[3] === TIER.outlier && lineOf(far.chart, 3, 4) >= 0 && far.chart.count === 4, 'island: out of reach it keeps its lane and gets no trace');
}
{
  // Trunks: consecutive seats, whatever the length; seats are HUBs.
  const { chart } = make([[0, 0], [800, 0], [1600, 0]], { seats: [0, 1, 2], anchors: [0], trunks: [[0, 1, 2]] });
  const [t1, t2] = [lineOf(chart, 0, 1), lineOf(chart, 1, 2)];
  ok(t1 >= 0 && t2 >= 0 && chart.kind[t1] === LINE.trunk && chart.kind[t2] === LINE.trunk, 'trunk: consecutive seats 800 apart are joined');
  ok(lineOf(chart, 0, 2) < 0, 'trunk: seats not consecutive are not');
  ok(chart.tier[0] === TIER.anchor && chart.tier[1] === TIER.hub && chart.tier[2] === TIER.hub, 'trunk: the anchor, then HUBs');
}
{
  // M10's times, and the quickest way.
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  ok(near(C.legSeconds(LINE.lane, 300), 2.0) && near(C.legSeconds(LINE.trunk, 450), 0.96) && near(C.legSeconds(LINE.trace, 300), 3.2) && near(C.legSeconds(LINE.lane, 2000), 3.2), 'times: M10 table (lane 300 2.0 s, trunk 450 0.96 s, trace 1.6 x, at most 3.2)');
  // P0 to P2: a 600 trunk (1.08 s) beats two 300 lanes (4.0 s) though both are one way there.
  const { chart } = make([[0, 0], [300, 0], [600, 0], [900, 0]], { seats: [0, 2], anchors: [0], trunks: [[0, 1]] });
  const r = C.routeOf(chart, 0, 2);
  ok(r !== null && r.stops.join() === '0,2' && near(r.seconds, 1.08), `route: the trunk, the quicker (${r && r.stops.join()} in ${r && r.seconds})`);
  const r3 = C.routeOf(chart, 0, 3);
  ok(r3 !== null && r3.stops.join() === '0,2,3' && near(r3.seconds, 1.08 + 2.0), 'route: then on by lane');
  ok(C.routeOf(chart, 1, 1).seconds === 0, 'route: to itself, nothing');
  const lone = make([[0, 0], [300, 0], [0, 2000]]).chart;
  ok(C.routeOf(lone, 0, 2) === null && C.routeOf(lone, 2, 0) === null, 'route: null to or from a sun with no line');
  const hops = C.hopsFrom(make([[0, 0], [300, 0], [600, 0], [900, 0], [0, 3000]]).chart, 0);
  ok([...hops].join() === '0,1,2,3,-1', `hopsFrom: lines away, -1 where none leads (${[...hops].join()})`);
}

// ---------------------------------------------------------------------------------------------------------------------
// M4d (R12): the way of a line read in two levels, the chart in pieces, the group start, equal routes.
{
  // The edge of the uncharted part as steep as the skeleton can make it: M1's `roughAt` is `ease(argument / 120)` (smoothstep), the argument of a
  // wound band climbing at most 1 / sin(pitch) = 5.24 a unit at the arms' least pitch (11 degrees) and about 6.7 with the arms' differing pitches,
  // so r climbs at most 1.5 x 6.7 / 120 = 0.084 a unit: far steeper than the 1 / 120 the coarse read trusts. A ridge `w` each side of `c`.
  const ease = (t) => { const q = clamp01(t); return q < 1e-9 ? 0 : q * q * (3 - 2 * q); };
  const ridge = (c, w, slope = 6.7) => (x) => ease((slope * (w - Math.abs(x - c))) / 120);
  const across = (line, extra) => make([[0, 0], [80, 0], ...(extra ?? [])], { rough: (x) => line(x) });
  // 4. A ridge too steep for the coarse read: the readings 20 apart are 0.34 and 0 (mean plus the allowed rise 0.25, under 0.5), the crest between is 0.75.
  const steep = ridge(25, 12);
  ok(steep(20) > 0 && steep(40) === 0 && (steep(20) + steep(40)) / 2 + 20 / 2 / 120 < 0.5 && steep(25) > 0.5, 'steep edge: the made-up ridge passes the coarse reading and crests above 0.5');
  ok(lineOf(across(steep).chart, 0, 1) < 0, 'steep edge: a stage-one lane across it is refused');
  // ...and a twig across it: the galaxy's own suns are 0 and 1 (no ridge between them), the extra sun stands beyond the ridge.
  const twigIn = make([[0, 0], [0, 300], [80, 0]], { rough: (x) => steep(x) });
  twigIn.layout.core = 2;
  const twigChart = C.chartOf(twigIn.layout, twigIn.skeleton);
  ok(linesAt(twigChart, 2) === 0 && twigChart.tier[2] === TIER.remote, 'steep edge: a twig (lane or trace) across it is refused');
  // 5. A corner clipped: both readings either side are 0 (the ridge, 19 wide, lies between readings 20 apart), the crest 0.54.
  const clip = ridge(30, 9.5);
  ok(clip(20) === 0 && clip(40) === 0 && clip(30) > 0.5, 'clipped corner: the made-up ridge lies between two zero readings and crests above 0.5');
  ok(lineOf(across(clip).chart, 0, 1) < 0, 'clipped corner: a line that clips it is refused though the readings either side are 0');
  const clipTwig = make([[0, 0], [0, 300], [80, 0]], { rough: (x) => clip(x) });
  clipTwig.layout.core = 2;
  ok(linesAt(C.chartOf(clipTwig.layout, clipTwig.skeleton), 2) === 0, 'clipped corner: a twig that clips it is refused');
  // A plain line well clear of the ridge is kept (the second reading removes only what truly crosses).
  ok(lineOf(across((x) => ridge(500, 9.5)(x)).chart, 0, 1) >= 0, 'second reading: a line clear of the uncharted part is kept');
}
{
  // 1. Pieces: driven to its end, one step at a time (two walks taking turns), and from `chartOf`: the same bytes.
  const sameChart = (x, y) => ['a', 'b', 'kind', 'length', 'seconds', 'first', 'link', 'tier'].every((f) => x[f].length === y[f].length && x[f].every((v, i) => v === y[f][i])) && x.anchors.join() === y.anchors.join() && x.hidden.join() === y.hidden.join() && x.core === y.core;
  const a = make([[0, 0], [300, 0], [150, 250], [1000, 0], [0, 600], [400, 400], [-300, 100], [700, 300], [900, 700]]);
  const b = make([[0, 0], [250, 50], [500, 0], [250, 400]], { kind: 'giant' });
  const plain = C.chartOf(a.layout, a.skeleton);
  const [ga, gb] = [C.chartSteps(a.layout, a.skeleton), C.chartSteps(b.layout, b.skeleton)];
  let [ra, rb, pieces] = [null, null, 0];
  while (ra === null || rb === null) {
    if (ra === null) { const s = ga.next(); pieces += s.done ? 0 : 1; if (s.done) ra = s.value; }
    if (rb === null) { const s = gb.next(); if (s.done) rb = s.value; }
  }
  ok(sameChart(plain, ra) && sameChart(C.chartOf(b.layout, b.skeleton), rb), 'pieces: chartSteps taken turn by turn with another galaxy\'s is the chart chartOf makes');
  ok(pieces >= 3, `pieces: a galaxy with no extra suns pauses three times at least (${pieces}; NO HITCH put more of them in)`);
  // Twenty extra suns: the galaxy's own pauses, then one after every 16 extras (one here, between the 16th and the 17th).
  const many = make([[0, 0], [300, 0], [150, 250], ...Array.from({ length: 20 }, (_, i) => [60 * i - 300, 700 + 30 * (i % 3)])]);
  many.layout.core = 3;
  const pauses = (m) => { let seen = 0; const g = C.chartSteps(m.layout, m.skeleton); for (let s = g.next(); !s.done; s = g.next()) seen += 1; return seen; };
  const alone = pauses(make([[0, 0], [300, 0], [150, 250]]));
  const seen = pauses(many);
  ok(alone >= 3 && seen === alone + 1, `pieces: 20 extra suns make one pause more than their galaxy has without them (${alone}), after the first 16 (${seen})`);
}
{
  // Repair 1: no charted anchor and no charted seat (the only seat lies inside the uncharted part): the start is the largest group of suns joined by lanes.
  const inside = (x, z) => clamp01(0.5 + (150 - Math.hypot(x - 2000, z - 2000)) / 120);
  const web = make([[2000, 2000], [0, 0], [200, 0], [400, 0], [600, 0], [1300, 0], [1500, 0]], { rough: inside, seats: [0], anchors: [0] });
  ok(web.chart.anchors.length === 0 && web.chart.hidden.join() === '0', 'no anchor: the only seat is hidden, no charted anchor');
  ok([1, 2, 3, 4].every((k) => web.chart.tier[k] === TIER.place), `no anchor: the largest group of suns joined by lanes starts the chart: its suns are PLACEs (${[1, 2, 3, 4].map((k) => web.chart.tier[k])})`);
  ok(web.chart.tier[5] === TIER.place && lineOf(web.chart, 4, 5) >= 0 && web.chart.kind[lineOf(web.chart, 4, 5)] === LINE.trace, 'no anchor: the smaller group gets its one bridging trace to it');
  // Ties: the group holding the lowest list place (two groups of two).
  const tie = make([[2000, 2000], [0, 0], [200, 0], [1000, 0], [1200, 0]], { rough: inside, seats: [0], anchors: [0] });
  const bridge = lineOf(tie.chart, 2, 3);
  ok(bridge >= 0 && tie.chart.a[bridge] === 3 && tie.chart.tier[1] === TIER.place, 'no anchor: of two groups of the same size the one holding the lowest list place is the start (the island, 3, leads to 2)');
}
{
  // Repair 2: two routes of equal time (the diamond: 250 each way round), the one through the sun of the lower list place, either way round.
  for (const [pts, want] of [[[[0, 0], [400, 0], [200, 150], [200, -150]], '0,2,1'], [[[0, 0], [400, 0], [200, -150], [200, 150]], '0,2,1']]) {
    const d = make(pts);
    const r = C.routeOf(d.chart, 0, 1);
    ok(r !== null && r.stops.join() === want, `equal routes: the diamond rides through the lower list place (${r && r.stops.join()})`);
    // With one more sun beyond the diamond's corner, in the heap's way, the same stops.
    const more = make([...pts, [600, 0]]);
    const q = C.routeOf(more.chart, 0, 1);
    ok(q !== null && q.stops.join() === want, `equal routes: the same stops with a further sun laid (${q && q.stops.join()})`);
  }
}

// 2. Today's layouts with a skeleton stub (M1's shapes by hand: the court's ring, a trunk an arm, balls joined as a tree, the
//    uncharted part as a wound band of one arm that is not the lead one).
const TAU = Math.PI * 2;
const wrap = (a) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
function stub(kind, seed) {
  const lay = L.layoutGalaxy(kind, seed, U.makeUniverse(seed));
  const random = U.seeded((seed ^ 0x6c4f13a7) >>> 0);
  const sys = lay.systems;
  const R = lay.radius;
  const g = R / L.RADIUS[kind];
  const edge = (e) => clamp01(0.5 + e / 120);
  let part = () => -1e9;
  if (random() > 0.15) {
    if (kind === 'spiral') {
      const arm = 1 + Math.floor(random() * Math.max(1, lay.arms.arms - 1));
      const from = (0.45 + 0.2 * random()) * R;
      const half = Math.PI / lay.arms.arms;
      // Across a wound band, units along the circle shrink by the sine of the pitch: so the edge eases over 120 real units.
      const across = Math.sin((((lay.arms.each[arm] && lay.arms.each[arm].pitch) || lay.arms.pitch) * Math.PI) / 180);
      part = (x, y) => {
        const r = Math.hypot(x, y);
        return Math.min(r - from, (half - Math.abs(wrap(Math.atan2(y, x) - L.armAngle(lay.arms, arm, Math.max(r, 1), g)))) * r * across);
      };
    } else {
      const [a, wide] = [random() * TAU, (kind === 'giant' ? 0.35 + 0.15 * random() : 0.3) * R];
      const [cx, cy] = [0.5 * R * Math.cos(a), 0.5 * R * Math.sin(a)];
      part = (x, y) => wide - Math.hypot(x - cx, y - cy);
    }
  }
  // The disc lies in x and z (y is its thin side): `part` reads the plane.
  const roughAt = (x, _y, z) => Math.max(edge(part(x, z)), lay.gulf > 0 ? clamp01((lay.gulf - 60 - Math.hypot(x, z)) / 120) : 0);
  const charted = sys.map((p) => (roughAt(p.x, p.y, p.z) < 0.5 ? 1 : 0));
  const seats = [];
  const anchor = [];
  const trunks = [];
  const seat = (k, isAnchor) => {
    let s = seats.indexOf(k);
    if (s < 0) {
      s = seats.length;
      seats.push(k);
      anchor.push(false);
    }
    if (isAnchor) anchor[s] = true;
    return s;
  };
  const far = (k, from, least) => from.every((j) => Math.hypot(sys[k].x - sys[j].x, sys[k].z - sys[j].z) >= least);
  const rOf = (k) => Math.hypot(sys[k].x, sys[k].z);
  if (lay.court.length > 0) {
    const ring = [...lay.court].sort((p, q) => Math.atan2(sys[p].z, sys[p].x) - Math.atan2(sys[q].z, sys[q].x)).map((k) => seat(k, false));
    trunks.push([...ring, ring[0]]);
    seat(lay.court[0], true);
  }
  const chosen = [];
  if (kind === 'spiral') {
    for (let arm = 0; arm < lay.arms.arms; arm += 1) {
      const on = sys.map((_, k) => k).filter((k) => lay.armOf[k] === arm && lay.roles[k] === L.ROLE.spine).sort((p, q) => rOf(p) - rOf(q));
      const hubs = [];
      for (const k of on) if (rOf(k) > lay.gulf + 250 && far(k, hubs, 420)) hubs.push(k);
      if (hubs.length === 0) continue;
      const root = [...lay.court].sort((p, q) => Math.hypot(sys[p].x - sys[hubs[0]].x, sys[p].z - sys[hubs[0]].z) - Math.hypot(sys[q].x - sys[hubs[0]].x, sys[q].z - sys[hubs[0]].z))[0];
      trunks.push([seat(root, false), ...hubs.map((k) => seat(k, false))]);
      if (arm === 0) seat(hubs[hubs.length - 1], true);
      chosen.push(...hubs);
    }
    const anchors = [lay.court[0]];
    for (let k = 0; k < sys.length && anchors.length < 3; k += 1) if (lay.roles[k] === L.ROLE.cluster && charted[k] === 1 && far(k, anchors, 900)) anchors.push(k);
    for (const k of anchors) seat(k, true);
  } else if (kind === 'giant') {
    const balls = [];
    for (let k = 0; k < sys.length && balls.length < 7; k += 1) if (lay.roles[k] === L.ROLE.ball && far(k, balls, 700)) balls.push(k);
    const tree = [lay.court[0]];
    const left = [...balls];
    while (left.length > 0) {
      let best = null;
      for (const k of left) for (const j of tree) {
        const d = Math.hypot(sys[k].x - sys[j].x, sys[k].z - sys[j].z);
        if (best === null || d < best.d) best = { k, j, d };
      }
      trunks.push([seat(best.j, false), seat(best.k, false)]);
      tree.push(best.k);
      left.splice(left.indexOf(best.k), 1);
    }
    balls.slice(0, 3).forEach((k) => seat(k, true));
  } else {
    const clumps = [0];
    for (let k = 1; k < sys.length && clumps.length < 2; k += 1) if (far(k, clumps, 500)) clumps.push(k);
    clumps.forEach((k, i) => seat(k, i < seed % 3));
  }
  // One hidden anchor: the uncharted sun nearest the part's middle, if any.
  let deepest = -1;
  for (let k = 0; k < sys.length; k += 1) if (charted[k] === 0 && rOf(k) > lay.gulf && (deepest < 0 || part(sys[k].x, sys[k].z) > part(sys[deepest].x, sys[deepest].z))) deepest = k;
  if (deepest >= 0) seat(deepest, true);
  const layout = { kind, systems: sys, holes: lay.holes, seats, charted };
  const skeleton = { seats: anchor.map((a) => ({ anchor: a })), trunks: trunks.map((run) => run), roughAt };
  return { lay, layout, skeleton, roughAt, charted };
}

const GALAXIES = [];
for (let i = 0; i < 10; i += 1) GALAXIES.push(['spiral', 1000 + 7919 * i]);
for (let i = 0; i < 5; i += 1) GALAXIES.push(['giant', 50000 + 104729 * i]);
for (let i = 0; i < 5; i += 1) GALAXIES.push(['dwarf', 90000 + 1299709 * i]);

const crossesXY = (p, q, r, s) => {
  const side = (a, b, c) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  const [d1, d2, d3, d4] = [side(r, s, p), side(r, s, q), side(p, q, r), side(p, q, s)];
  return d1 * d2 < 0 && d3 * d4 < 0;
};

const facts = { lanes: [], remote: [], crossShare: [], trunkCross: [], ms: [], routeMs: [], tiers: { spiral: new Array(6).fill(0), giant: new Array(6).fill(0), dwarf: new Array(6).fill(0) }, worstRough: 0 };
const fails = {};
const note = (what, where) => {
  fails[what] = fails[what] ?? where;
};
let routes = 0;
let nullRoutes = 0;
for (const [kind, seed] of GALAXIES) {
  const s = stub(kind, seed);
  const sys = s.layout.systems;
  const n = sys.length;
  const t0 = process.hrtime.bigint();
  const chart = C.chartOf(s.layout, s.skeleton);
  facts.ms.push(Number(process.hrtime.bigint() - t0) / 1e6);
  const at = `${kind} ${seed}`;

  // (1) Same seed, same chart.
  const again = C.chartOf(stub(kind, seed).layout, stub(kind, seed).skeleton);
  const same = ['a', 'b', 'kind', 'length', 'seconds', 'first', 'link', 'tier'].every((f) => chart[f].length === again[f].length && chart[f].every((v, i) => v === again[f][i])) && chart.anchors.join() === again.anchors.join();
  if (!same) note('same seed, same chart', at);

  // (2) No line with the uncharted part over 0.5 anywhere along it (read every 5 units); none at an uncharted sun.
  for (let i = 0; i < chart.count; i += 1) {
    const [p, q] = [sys[chart.a[i]], sys[chart.b[i]]];
    if (s.charted[chart.a[i]] === 0 || s.charted[chart.b[i]] === 0) note('no line touches an uncharted sun', at);
    const steps = Math.ceil(chart.length[i] / 5);
    for (let j = 0; j <= steps; j += 1) {
      const t = j / steps;
      const r = s.roughAt(p.x + (q.x - p.x) * t, p.y + (q.y - p.y) * t, p.z + (q.z - p.z) * t);
      facts.worstRough = Math.max(facts.worstRough, r);
    }
  }
  // Lanes: at most 520 long, at most five a sun, none within 120 of a small hole.
  const lanesAt = new Array(n).fill(0);
  let lanes = 0;
  for (let i = 0; i < chart.count; i += 1) {
    if (chart.kind[i] !== LINE.lane) continue;
    lanes += 1;
    lanesAt[chart.a[i]] += 1;
    lanesAt[chart.b[i]] += 1;
    if (chart.length[i] > (kind === 'giant' ? C.LANES.reachGiant : C.LANES.reach) + 1e-3) note('no lane over 520', at); // 520, a giant's 620
    const [p, q] = [sys[chart.a[i]], sys[chart.b[i]]];
    for (const h of s.layout.holes) {
      if (h.giant) continue;
      for (let j = 0; j <= 50; j += 1) {
        const t = j / 50;
        if (Math.hypot(p.x + (q.x - p.x) * t - h.x, p.y + (q.y - p.y) * t - h.y, p.z + (q.z - p.z) * t - h.z) < 120 + h.r - 1) note('no lane within 120 of a small hole', at);
      }
    }
  }
  if (Math.max(...lanesAt) > 5) note('at most five lanes a sun', at);
  facts.lanes.push([kind, lanes]);

  // (3) Every PLACE reaches an anchor (or, with none charted, a seat) by the lines, traces too (M4b); a HUB is on a seat.
  const byLanes = Array.from({ length: n }, () => []);
  for (let i = 0; i < chart.count; i += 1) {
    byLanes[chart.a[i]].push(chart.b[i]);
    byLanes[chart.b[i]].push(chart.a[i]);
  }
  const onSeat = new Set(s.layout.seats.filter((k) => k >= 0));
  for (let k = 0; k < n; k += 1) if (chart.tier[k] === TIER.hub && !onSeat.has(k)) note('no HUB off a seat', `${at} sun ${k}`);
  const start = chart.anchors.length > 0 ? chart.anchors : s.layout.seats.filter((k) => s.charted[k] === 1);
  const seen = new Uint8Array(n);
  const queue = [...start];
  for (const k of queue) seen[k] = 1;
  for (let q = 0; q < queue.length; q += 1) for (const c of byLanes[queue[q]]) if (!seen[c]) (seen[c] = 1), queue.push(c);
  for (let k = 0; k < n; k += 1) {
    facts.tiers[kind][chart.tier[k]] += 1;
    if (chart.tier[k] === TIER.place && !seen[k]) note('every PLACE reaches an anchor by lanes', `${at} sun ${k}`);
  }
  if (kind === 'spiral') facts.remote.push([...chart.tier].filter((t) => t === TIER.remote).length);

  // (4) Lanes crossing in the disc's plane (their share of lanes that cross another lane).
  const laneIdx = [];
  for (let i = 0; i < chart.count; i += 1) if (chart.kind[i] === LINE.lane) laneIdx.push(i);
  const crossed = new Set();
  let trunkCrossed = 0;
  for (let x = 0; x < chart.count; x += 1) {
    for (let y = x + 1; y < chart.count; y += 1) {
      const [a1, b1, a2, b2] = [chart.a[x], chart.b[x], chart.a[y], chart.b[y]];
      if (a1 === a2 || a1 === b2 || b1 === a2 || b1 === b2) continue;
      if (!crossesXY(sys[a1], sys[b1], sys[a2], sys[b2])) continue;
      if (chart.kind[x] === LINE.lane && chart.kind[y] === LINE.lane) crossed.add(x).add(y);
      else if (chart.kind[x] === LINE.trunk || chart.kind[y] === LINE.trunk) trunkCrossed += 1;
    }
  }
  facts.crossShare.push([kind, laneIdx.length > 0 ? crossed.size / laneIdx.length : 0]);
  facts.trunkCross.push(trunkCrossed);

  // (7) Every trunk line joins two seats consecutive in a skeleton run.
  const pairs = new Set();
  for (const run of s.skeleton.trunks) for (let i = 0; i + 1 < run.length; i += 1) {
    const [a, b] = [s.layout.seats[run[i]], s.layout.seats[run[i + 1]]];
    pairs.add(`${Math.min(a, b)},${Math.max(a, b)}`);
  }
  for (let i = 0; i < chart.count; i += 1) if (chart.kind[i] === LINE.trunk && !pairs.has(`${Math.min(chart.a[i], chart.b[i])},${Math.max(chart.a[i], chart.b[i])}`)) note('every trunk line joins two consecutive seats', at);

  // (6) routeOf equals a brute search (every line relaxed until nothing changes) from 3 suns to every sun.
  const random = U.seeded(seed);
  for (let f = 0; f < 3; f += 1) {
    const from = Math.floor(random() * n);
    const best = new Float64Array(n).fill(Infinity);
    best[from] = 0;
    for (let changed = true; changed; ) {
      changed = false;
      for (let i = 0; i < chart.count; i += 1) {
        const [a, b, t] = [chart.a[i], chart.b[i], chart.seconds[i]];
        if (best[a] + t < best[b] - 1e-12) (best[b] = best[a] + t), (changed = true);
        if (best[b] + t < best[a] - 1e-12) (best[a] = best[b] + t), (changed = true);
      }
    }
    const hasLine = (k) => chart.first[k + 1] > chart.first[k];
    for (let to = 0; to < n; to += 1) {
      const t1 = process.hrtime.bigint();
      const r = C.routeOf(chart, from, to);
      facts.routeMs.push(Number(process.hrtime.bigint() - t1) / 1e6);
      routes += 1;
      const want = to === from ? 0 : !hasLine(from) || !hasLine(to) ? Infinity : best[to];
      if (r === null) {
        nullRoutes += 1;
        if (want !== Infinity) note('routeOf equals a brute search', `${at} ${from}->${to}: null, brute ${want}`);
        continue;
      }
      if (Math.abs(r.seconds - want) > 1e-9) note('routeOf equals a brute search', `${at} ${from}->${to}: ${r.seconds} against ${want}`);
      let sum = 0;
      let valid = r.stops[0] === from && r.stops[r.stops.length - 1] === to && r.lines.length === r.stops.length - 1;
      r.lines.forEach((line, i) => {
        const [p, q] = [r.stops[i], r.stops[i + 1]];
        if (!((chart.a[line] === p && chart.b[line] === q) || (chart.a[line] === q && chart.b[line] === p))) valid = false;
        sum += chart.seconds[line];
      });
      if (!valid || Math.abs(sum - r.seconds) > 1e-9) note('routeOf equals a brute search', `${at} ${from}->${to}: the route is not a way by lines`);
    }
  }
}

for (const what of ['same seed, same chart', 'no line touches an uncharted sun', 'no lane over 520', 'no lane within 120 of a small hole', 'at most five lanes a sun', 'every PLACE reaches an anchor by lanes', 'no HUB off a seat', 'every trunk line joins two consecutive seats', 'routeOf equals a brute search'])
  ok(fails[what] === undefined, `${what} (20 galaxies)${fails[what] ? `: first at ${fails[what]}` : ''}`);
ok(facts.worstRough <= 0.5, `the uncharted part is at most 0.5 anywhere along a line (worst ${facts.worstRough.toFixed(3)})`);
const worstCross = Math.max(...facts.crossShare.filter(([k]) => k !== 'giant').map(([, v]) => v));
ok(worstCross < 0.02, `lanes crossing in the plane under 2% in spirals and dwarfs (worst galaxy ${(100 * worstCross).toFixed(2)}%)`);
const sorted = [...facts.ms].sort((p, q) => p - q);
const median = sorted[Math.floor(sorted.length / 2)];
// M4d (R12): the whole chart's time is printed, not judged; what binds is any one piece between two pauses (Temp/chartsteps/time.cjs, run alone).
console.log(`  the whole chart a galaxy, ms (printed, not judged; the stub layouts, whatever else the machine is doing): median ${median.toFixed(2)}, worst ${sorted[sorted.length - 1].toFixed(2)}`);
const routeMean = facts.routeMs.reduce((p, q) => p + q, 0) / facts.routeMs.length;
ok(inTime(routeMean < 0.1), `a route under 0.1 ms (mean ${routeMean.toFixed(4)} ms over ${routes})`);
ok(routes - nullRoutes > routes * 0.5, `most routes found (${routes - nullRoutes} of ${routes})`);

const spiralLanes = facts.lanes.filter(([k]) => k === 'spiral').map(([, l]) => l);
const tierNames = Object.keys(TIER);
console.log(`  spiral lanes ${Math.min(...spiralLanes)} to ${Math.max(...spiralLanes)}; giant ${facts.lanes.filter(([k]) => k === 'giant').map(([, l]) => l).join('/')}; dwarf ${facts.lanes.filter(([k]) => k === 'dwarf').map(([, l]) => l).join('/')}`);
console.log(`  REMOTE in a spiral (stub layouts; M4 asks 3 to 9 on real ones): ${facts.remote.join(' ')}`);
for (const kind of ["spiral", "giant", "dwarf"]) console.log(`  tiers, ${kind}s: ${facts.tiers[kind].map((v, i) => `${tierNames[i]} ${v}`).join(", ")}`);
console.log(`  ms a chart: ${facts.ms.map((v) => v.toFixed(2)).join(" ")}`);
console.log(`  trunk lines crossing a lane or trunk, a galaxy: ${facts.trunkCross.join(' ')}`);
console.log(`  lane crossing shares (a giant is a cloud: its lanes may cross seen from above): ${facts.crossShare.map(([k, v]) => `${k[0]}${(100 * v).toFixed(1)}`).join(" ")}`);

if (bad.length > 0) {
  console.log(`FAIL check-omega-chart: ${bad.length} of ${count}`);
  for (const b of bad) console.log(`  - ${b}`);
  process.exit(1);
}
console.log(`OK check-omega-chart: ${count} claims (the chart: lanes, trunks, traces, tiers, hopsFrom, routeOf; hand-made layouts and 20 of today's with a skeleton stub)`);
