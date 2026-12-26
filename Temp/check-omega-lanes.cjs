/**
 * GALAXY MEANING M5a part 1 (THE LINES): `starfieldplus/lanes.ts` plans a galaxy's chart-line dots, pure. Run: node
 * Temp/check-omega-lanes.cjs after
 *   npx tsc app/lib/backdrops/starfieldplus/lanes.ts app/lib/backdrops/cyclical/structure.ts app/lib/backdrops/cyclical/chart.ts app/lib/backdrops/cyclical/skeleton.ts --outDir Temp/lanes-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * (LANES_OUT names a planted compile: Temp/cyclical/mutate-omega-lanes.cjs). Two kinds of case:
 *   A. real galaxies built the way the cosmos builds them (HOME, a dealt spiral, the five giants of check-omega-chart-hookup),
 *      put on a plain top-down screen: no line or ring dot on a body or a sun's own cell, never over the budget and thinning
 *      keeps every kind, the rings are exactly the anchors' and hubs' (no ring round any other sun), at the map view (span 64)
 *      a trunk dot on each giant, at the far end (span = endCells) no trunk, ring or anchor cell for any galaxy;
 *   B. small hand-made charts, where every dot can be attributed: each rung's edge one step either side, the ease, the fade's
 *      four steps, gone / not shown / behind the camera / past the chart's count, one extra line to a later sun, spacing,
 *      clipping (dots stay put), the budget, determinism, and the ring rule against `dottedRing` itself (sim.ts's text, run).
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const OUT = require('./cyclical/out-dir.cjs').outDir(process.env.LANES_OUT || path.join(__dirname, 'lanes-out'));
const LN = require(path.join(OUT, 'starfieldplus', 'lanes.js'));
const C = require(path.join(OUT, 'cyclical', 'chart.js'));
const ST = require(path.join(OUT, 'cyclical', 'structure.js'));
const { LINE, TIER } = C;
const { DOT } = LN;

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};
const near = (p, q, e = 1e-5) => Math.abs(p - q) <= e;

const LIGHT = 0xaa;
const ASH = 0xbb;

// ---------- the harness ----------
/** A chart by hand: tiers by sun, lines [a, b, kind]. */
function mkChart(tiers, lines) {
  const n = tiers.length;
  const per = Array.from({ length: n }, () => []);
  lines.forEach(([a, b], i) => {
    if (a < n) per[a].push(i);
    if (b < n) per[b].push(i);
  });
  const first = new Int32Array(n + 1);
  const link = [];
  for (let k = 0; k < n; k += 1) {
    first[k + 1] = first[k] + per[k].length;
    link.push(...per[k]);
  }
  return {
    count: lines.length,
    a: Int16Array.from(lines.map((l) => l[0])),
    b: Int16Array.from(lines.map((l) => l[1])),
    kind: Uint8Array.from(lines.map((l) => l[2])),
    length: new Float32Array(lines.length),
    seconds: new Float64Array(lines.length),
    first,
    link: Int32Array.from(link),
    tier: Uint8Array.from(tiers),
    anchors: [],
    hidden: [],
  };
}

/** Plans a frame. `pts`: [x, y] per sun in cells. Options: u, span (or radius), w, h, here, shown, gone, front, onBody, budget, cap. */
function plan(chart, pts, o = {}) {
  const u = o.u ?? 10;
  const radius = o.radius ?? (o.span ?? 100) * u;
  const n = pts.length;
  const out = LN.makeLanes(o.cap ?? 200000);
  const input = {
    chart,
    sx: Float64Array.from(pts.map((p) => p[0])),
    sy: Float64Array.from(pts.map((p) => p[1])),
    front: o.front ?? new Uint8Array(n).fill(1),
    shown: o.shown ?? new Uint8Array(n).fill(1),
    gone: o.gone ?? new Uint8Array(n),
    w: o.w ?? 300,
    h: o.h ?? 200,
    unitsCell: u,
    radius,
    here: o.here ?? -1,
    light: LIGHT,
    ash: ASH,
    onBody: o.onBody ?? (() => false),
    budget: o.budget ?? 1e9,
  };
  LN.planLanes(input, out);
  const dots = [];
  for (let i = 0; i < out.count; i += 1) dots.push({ x: out.x[i], y: out.y[i], ink: out.ink[i], colour: out.colour[i], kind: out.kind[i] });
  return { out, dots, input };
}
const of = (dots, kind) => dots.filter((d) => d.kind === kind);
const key = (d) => `${d.x},${d.y}`;

// ---------- B. hand-made charts ----------
const X0 = 20.5;
const X1 = 120.5;
// H1: row y 20 a trunk (anchor - hub), 40 a lane with a hub at one end, 60 a lane of two places, 80 a trace.
const H1 = mkChart(
  [TIER.anchor, TIER.hub, TIER.hub, TIER.place, TIER.place, TIER.place, TIER.place, TIER.outlier],
  [[0, 1, LINE.trunk], [2, 3, LINE.lane], [4, 5, LINE.lane], [6, 7, LINE.trace]],
);
const P1 = [[X0, 20.5], [X1, 20.5], [X0, 40.5], [X1, 40.5], [X0, 60.5], [X1, 60.5], [X0, 80.5], [X1, 80.5]];
const rowOf = (dots, y) => dots.filter((d) => d.y === y);
const lineDots = (dots) => dots.filter((d) => d.kind <= DOT.trace);

{
  // The rungs by span (u 15, so no units rung but the lanes, which this H1 has at 15: lane dots are tested apart).
  const at = (span) => plan(H1, P1, { u: 15, span });
  const trunkAt = (span) => of(at(span).dots, DOT.trunk);
  ok(trunkAt(39.9).length === 0, 'a trunk is not planned at span 39.9');
  ok(trunkAt(40).length === 0, 'a trunk is not planned at span 40 (ink 0)');
  ok(trunkAt(40.1).length > 0, 'a trunk is planned at span 40.1');
  ok(of(at(39.9).dots, DOT.ring).filter((d) => d.y < 30 && d.x < 60).length === 0, 'the anchor rings are not planned at span 39.9');
  ok(of(at(40.1).dots, DOT.ring).filter((d) => d.y < 30 && d.x < 60).length > 0, 'the anchor rings are planned at span 40.1');
  ok(of(at(23.9).dots, DOT.bright).length === 0, 'the bright cell is not planned at span 23.9');
  ok(of(at(24).dots, DOT.bright).length === 0, 'the bright cell is not planned at span 24 (ink 0)');
  const b = of(at(24.1).dots, DOT.bright);
  ok(b.length === 1 && b[0].x === 20 && b[0].y === 20 && b[0].colour === LIGHT, 'the bright cell is the anchor\'s own cell, in the light colour, from span 24.1');
  ok(of(at(60).dots, DOT.bright).length === 1 && of(at(60).dots, DOT.ring).length > 0, 'the bright cell stays inside the rings');
  // The ease in the ink.
  const ink = (span, kind) => {
    const d = of(at(span).dots, kind);
    return d.length === 0 ? null : [Math.min(...d.map((x) => x.ink)), Math.max(...d.map((x) => x.ink))];
  };
  const t44 = ink(44, DOT.trunk);
  ok(t44 !== null && near(t44[0], 0.55 * 0.5) && near(t44[1], 0.55 * 0.5), `a trunk's ink is half at span 44 (${t44})`);
  const t48 = ink(48, DOT.trunk);
  ok(t48 !== null && near(t48[0], 0.55) && near(t48[1], 0.55), `a trunk is at full ink 0.55 at span 48 (${t48})`);
  const t90 = ink(90, DOT.trunk);
  ok(t90 !== null && near(t90[0], 0.55) && near(t90[1], 0.55), 'a trunk stays at 0.55 beyond span 48');
  const r44 = of(at(44).dots, DOT.ring).filter((d) => d.y < 30 && d.x < 60);
  ok(r44.length > 0 && r44.every((d) => near(d.ink, 0.55 * 0.5)), `an anchor ring's ink eases in too (${r44.length ? r44[0].ink : 'none'})`);
  const bright26 = ink(26.4, DOT.bright);
  ok(bright26 !== null && near(bright26[0], 0.5), `the bright cell's ink eases in: half at span 26.4 (${bright26})`);
  const bright29 = ink(29, DOT.bright);
  ok(bright29 !== null && near(bright29[0], 1), 'the bright cell is at full ink from span 28.8');
  // Trunk spacing: a dot every 2 cells along the row, colour the galaxy's light.
  const tr = of(at(90).dots, DOT.trunk).sort((p, q) => p.x - q.x);
  ok(tr.length > 30 && tr.every((d, i) => i === 0 || d.x - tr[i - 1].x === 2 || d.x - tr[i - 1].x === 4), 'trunk dots stand every 2 cells');
  ok(tr.every((d) => d.colour === LIGHT) && tr.every((d) => d.y === 20), 'trunk dots are in the galaxy\'s light colour');
}

{
  // The rungs by units a cell, at span 30 (no trunk, no anchor ring; the bright cell is there).
  const at = (u, o = {}) => plan(H1, P1, { u, span: 30, ...o });
  const rowDots = (u, kind, y) => rowOf(of(at(u).dots, kind), y);
  ok(rowDots(25, DOT.lane, 40).length === 0 && rowDots(25, DOT.lane, 60).length === 0, 'no lane at 25 units a cell');
  ok(rowDots(20, DOT.lane, 40).length === 0, 'a lane with a hub at an end is not planned at 20 units a cell (ink 0)');
  ok(rowDots(19.9, DOT.lane, 40).length > 0, 'a lane with a hub at an end is planned at 19.9');
  ok(rowDots(15, DOT.lane, 40).length > 0 && rowDots(15, DOT.lane, 60).length === 0, 'at 15 a lane of two places is not planned yet; the hub\'s is');
  ok(rowDots(10, DOT.lane, 60).length === 0, 'a lane of two places is not planned at 10 (ink 0)');
  ok(rowDots(9.9, DOT.lane, 60).length > 0, 'a lane of two places is planned at 9.9');
  ok(rowDots(10, DOT.trace, 80).length === 0 && rowDots(9.9, DOT.trace, 80).length > 0, 'a trace is planned at 9.9, not at 10');
  ok(of(at(20).dots, DOT.ring).length === 0 && of(at(19.9).dots, DOT.ring).length > 0, 'a hub ring is planned at 19.9, not at 20');
  const lanInk = (u, y) => {
    const d = rowDots(u, DOT.lane, y);
    return d.length === 0 ? null : [Math.min(...d.map((x) => x.ink)), Math.max(...d.map((x) => x.ink))];
  };
  const l16 = lanInk(16, 40);
  ok(l16 !== null && near(l16[0], 0.32) && near(l16[1], 0.32), `a lane of 20 is full (0.32) at 16 (${l16})`);
  const l18 = lanInk(18, 40);
  ok(l18 !== null && near(l18[1], 0.32 * 0.5), `a lane of 20 is half at 18 (${l18})`);
  const s8 = lanInk(8, 60);
  ok(s8 !== null && near(s8[0], 0.32) && near(s8[1], 0.32), 'a lane of 10 is full at 8');
  const tr8 = rowDots(8, DOT.trace, 80);
  ok(tr8.length > 0 && tr8.every((d) => near(d.ink, 0.22) && d.colour === ASH), 'a trace is ink 0.22 in ash at 8');
  const ln = rowDots(8, DOT.lane, 60).sort((p, q) => p.x - q.x);
  ok(ln.length > 20 && ln.every((d, i) => i === 0 || d.x - ln[i - 1].x === 3) && ln.every((d) => d.colour === ASH), 'lane dots stand every 3 cells, in ash');
  // A trace is pairs of dots: neighbouring cells, pairs 6 apart.
  const tp = tr8.sort((p, q) => p.x - q.x);
  const gaps = tp.slice(1).map((d, i) => d.x - tp[i].x);
  ok(tp.length >= 20 && gaps.every((g, i) => g === (i % 2 === 0 ? gaps[0] : 6 - gaps[0])) && (gaps[0] === 1 || gaps[0] === 5), `trace dots come in pairs on neighbouring cells, pairs 6 apart (gaps ${gaps.slice(0, 6)})`);
  // The rings: only on the anchor (from span 40) and the hubs (from u<20), exactly dottedRing's cells less sun cells.
  const rings = (span, u) => {
    const r = plan(H1, P1, { u, span, w: 300, h: 200 });
    return new Set(of(r.dots, DOT.ring).map(key));
  };
  const expect = (rs) => {
    const s = new Set();
    for (const [k, radii] of rs) for (const r of radii) {
      const cells = LN.ringCells(P1[k][0], P1[k][1], r, 300, 200);
      for (let i = 0; i < cells.length; i += 2) s.add(`${cells[i]},${cells[i + 1]}`);
    }
    for (const p of P1) s.delete(`${Math.floor(p[0])},${Math.floor(p[1])}`);
    return s;
  };
  const same = (p, q) => p.size === q.size && [...p].every((c) => q.has(c));
  ok(same(rings(30, 8), expect([[1, [3]], [2, [3]]])), 'span 30: the rings are the hubs\' one ring of 3 and no other');
  ok(same(rings(60, 8), expect([[0, [3, 5]], [1, [3]], [2, [3]]])), 'span 60: the anchor\'s two rings (3 and 5) and the hubs\' one; no ring round a PLACE or an OUTLIER');
  ok(same(rings(60, 30), expect([[0, [3, 5]]])), 'span 60 at 30 units a cell: the anchor\'s two rings only');
}

{
  // The fade, by lines away: a chain of lanes, five suns then a separate pair.
  const tiers = [2, 2, 2, 2, 2, 2, 2];
  const chain = mkChart(tiers, [[0, 1, LINE.lane], [1, 2, LINE.lane], [2, 3, LINE.lane], [3, 4, LINE.lane], [5, 6, LINE.lane]]);
  const pts = [[10.5, 50.5], [70.5, 50.5], [130.5, 50.5], [190.5, 50.5], [250.5, 50.5], [10.5, 120.5], [70.5, 120.5]];
  const lane = (o) => plan(chain, pts, { u: 5, span: 100, w: 300, h: 200, ...o }).dots;
  const stretch = (dots, x0, x1, y) => dots.filter((d) => d.y === y && d.x > x0 + 1 && d.x < x1 - 1);
  const want = [1, 0.6, 0.3, 0.12];
  const faded = lane({ here: 0 });
  for (let i = 0; i < 4; i += 1) {
    const d = stretch(faded, pts[i][0], pts[i + 1][0], 50);
    ok(d.length > 10 && d.every((x) => near(x.ink, 0.32 * want[i])), `the fade's step ${i}: a line ${i} away has ink ${0.32 * want[i]} (${d.length ? d[0].ink : 'no dots'})`);
  }
  const cut = stretch(faded, pts[5][0], pts[6][0], 120);
  ok(cut.length > 10 && cut.every((x) => near(x.ink, 0.32 * 0.12)), 'a line with no way to the sun you are at has the last step, 0.12');
  const mid = lane({ here: 2 });
  ok(stretch(mid, pts[1][0], pts[2][0], 50).every((x) => near(x.ink, 0.32)) && stretch(mid, pts[0][0], pts[1][0], 50).every((x) => near(x.ink, 0.32 * 0.6)), 'the fade counts the lesser of a line\'s two suns (here = 2)');
  ok(lane({ here: -1 }).every((x) => near(x.ink, 0.32)), 'with no sun given there is no fade');
  // Trunks and traces fade too, rings and the bright cell do not; from 20 units a cell outward none.
  const T = mkChart([0, 1, 1, 1, 0], [[0, 1, LINE.trunk], [1, 2, LINE.trunk], [2, 3, LINE.trunk], [3, 4, LINE.trunk]]);
  const tp = [[10.5, 50.5], [70.5, 50.5], [130.5, 50.5], [190.5, 50.5], [250.5, 50.5]];
  const tdots = plan(T, tp, { u: 8, span: 100, here: 0 }).dots;
  for (let i = 0; i < 4; i += 1) {
    const d = stretch(of(tdots, DOT.trunk), tp[i][0], tp[i + 1][0], 50);
    ok(d.length > 10 && d.every((x) => near(x.ink, 0.55 * want[i])), `a trunk ${i} away fades to ${0.55 * want[i]}`);
  }
  ok(of(tdots, DOT.ring).every((d) => near(d.ink, 0.55)) && of(tdots, DOT.bright).every((d) => near(d.ink, 1)) && of(tdots, DOT.ring).length > 0, 'rings and the bright cell are not faded');
  const far = plan(T, tp, { u: 25, span: 100, here: 0 }).dots;
  ok(of(far, DOT.trunk).length > 10 && of(far, DOT.trunk).every((d) => near(d.ink, 0.55)), 'from 20 units a cell outward there is no fade');
  const trT = mkChart([2, 2, 2], [[0, 1, LINE.lane], [1, 2, LINE.trace]]);
  const trD = plan(trT, [[10.5, 50.5], [70.5, 50.5], [130.5, 50.5]], { u: 5, span: 100, here: 0 }).dots;
  ok(of(trD, DOT.trace).length > 5 && of(trD, DOT.trace).every((d) => near(d.ink, 0.22 * 0.6)), 'a trace fades too');
}

{
  // Who is planned: gone, not shown, behind the camera, past the chart's count.
  const base = (o) => plan(H1, P1, { u: 8, span: 100, ...o }).dots;
  const nowhere = (dots) => !dots.some((d) => d.y === 20 && d.kind !== DOT.ring);
  const gone = new Uint8Array(8);
  gone[1] = 1;
  const g = base({ gone });
  ok(of(g, DOT.trunk).length === 0 && !of(g, DOT.ring).some((d) => d.x > 100 && d.y < 30), 'a line to a gone sun is not planned, nor is its ring');
  const shown = new Uint8Array(8).fill(1);
  shown[0] = 0;
  const s = base({ shown });
  ok(of(s, DOT.trunk).length === 0 && of(s, DOT.bright).length === 0 && !of(s, DOT.ring).some((d) => d.x < 40 && d.y < 30), 'a line to a sun that is not shown is not planned; nor are its rings or bright cell');
  const front = new Uint8Array(8).fill(1);
  front[1] = 0;
  const f = base({ front });
  ok(of(f, DOT.trunk).length === 0 && !of(f, DOT.ring).some((d) => d.x > 100 && d.y < 30), 'a line with an end behind the camera is not planned');
  ok(of(base({}), DOT.trunk).length > 0 && nowhere(g) === false, 'with all suns up the trunk is planned (the control)');
  // A line to a sun index at or past the chart's count.
  const short = mkChart([TIER.place, TIER.place], [[0, 1, LINE.lane], [0, 5, LINE.lane]]);
  const sp = [[10.5, 50.5], [70.5, 50.5], [10.5, 90.5], [10.5, 100.5], [10.5, 110.5], [100.5, 140.5]];
  const sd = plan(short, sp, { u: 5, span: 100 }).dots;
  ok(sd.length > 5 && !sd.some((d) => d.y > 60), 'a line to a sun index past chart.tier.length gets nothing');
  // One extra line to a later sun: its dots appear exactly when that sun is shown.
  const ex = mkChart([2, 2, 2, 2, 2, 2], [[0, 1, LINE.lane], [1, 5, LINE.lane]]);
  const ep = [[10.5, 50.5], [70.5, 50.5], [10.5, 90.5], [10.5, 100.5], [10.5, 110.5], [70.5, 150.5]];
  const extra = (flag) => {
    const sh = new Uint8Array(6).fill(1);
    sh[5] = flag;
    return plan(ex, ep, { u: 5, span: 100, shown: sh }).dots.filter((d) => d.x === 70 || d.x === 71 || d.x === 69 || d.y > 60);
  };
  ok(extra(1).length > 5, 'the extra line to a later sun is planned while that sun is shown');
  ok(extra(0).length === 0, 'the extra line to a later sun is not planned while it is not shown');
  ok(plan(ex, ep, { u: 5, span: 100 }).dots.filter((d) => d.y < 60).length > 5, 'the first line is planned either way (control)');
}

{
  // Bodies: no line or ring dot on a body, none on a sun's own cell; the bright cell sits on its own sun.
  const r0 = plan(H1, P1, { u: 8, span: 100 });
  const bodies = new Set();
  r0.dots.forEach((d, i) => {
    if (i % 3 === 0 && d.kind !== DOT.bright) bodies.add(key(d));
  });
  const r1 = plan(H1, P1, { u: 8, span: 100, onBody: (x, y) => bodies.has(`${x},${y}`) });
  ok(bodies.size > 20 && !r1.dots.some((d) => bodies.has(key(d))), 'no line or ring dot on a body cell');
  ok(r1.dots.length >= r0.dots.length - bodies.size - 1 && r1.dots.length > 0.4 * r0.dots.length, 'bodies take only their own cells');
  const suns = new Set(P1.map((p) => `${Math.floor(p[0])},${Math.floor(p[1])}`));
  ok(!r0.dots.some((d) => d.kind !== DOT.bright && suns.has(key(d))), 'no line or ring dot on a sun\'s own cell');
  const br = of(r0.dots, DOT.bright);
  ok(br.length === 1 && suns.has(key(br[0])), 'the bright cell is on its own sun');
  const onSun = plan(H1, P1, { u: 8, span: 100, onBody: () => true });
  ok(onSun.dots.every((d) => d.kind === DOT.bright), 'with everything a body only the bright cell stands');
}

{
  // Clipping: a line's dots keep their places whatever the screen shows. Shifts by whole cells, points on eighths: exact.
  const wide = plan(H1, P1.map(([x, y]) => [x + 40, y + 40]), { u: 8, span: 100, w: 400, h: 300 });
  const cropped = plan(H1, P1.map(([x, y]) => [x + 40 - 70, y + 40 - 10]), { u: 8, span: 100, w: 90, h: 70 });
  const want = new Set();
  for (const d of wide.dots) {
    const [x, y] = [d.x - 70, d.y - 10];
    if (x >= 0 && x < 90 && y >= 0 && y < 70) want.add(`${x},${y},${d.kind}`);
  }
  const got = new Set(cropped.dots.map((d) => `${d.x},${d.y},${d.kind}`));
  ok(want.size > 20 && want.size === got.size && [...want].every((c) => got.has(c)), `a clipped view plans exactly the on-screen part of the whole (${got.size} of ${want.size})`);
  // A slanted line, clipped from its a end both ways.
  const S = mkChart([2, 2], [[0, 1, LINE.lane]]);
  const sl = plan(S, [[-60.25, -20.5], [200.5, 80.75]], { u: 5, span: 100, w: 150, h: 60 });
  const slWide = plan(S, [[-60.25 + 100, -20.5 + 100], [200.5 + 100, 80.75 + 100]], { u: 5, span: 100, w: 450, h: 260 });
  const sw = new Set(slWide.dots.map((d) => `${d.x - 100},${d.y - 100}`));
  const inside = [...sw].filter((c) => {
    const [x, y] = c.split(',').map(Number);
    return x >= 0 && x < 150 && y >= 0 && y < 60;
  });
  ok(inside.length > 10 && inside.length === sl.dots.length && sl.dots.every((d) => sw.has(`${d.x},${d.y}`)), 'a slanted line clipped at both screen edges keeps its dots in place');
  ok(sl.dots.every((d) => d.x >= 0 && d.x < 150 && d.y >= 0 && d.y < 60), 'every planned cell is on the screen');
  ok(plan(S, [[-5000.5, 10.5], [-4000.5, 10.5]], { u: 5, span: 100, w: 150, h: 60 }).dots.length === 0, 'a line wholly off the screen plans nothing');
}

{
  // The budget: every kind present when thinned, evenly, never over; the same input gives the same dots; no input changed.
  const full = plan(H1, P1, { u: 8, span: 100 });
  const kinds = [DOT.trunk, DOT.lane, DOT.trace, DOT.ring, DOT.bright];
  ok(kinds.every((k) => of(full.dots, k).length > 0), 'the control case holds every kind of dot');
  for (const budget of [200, 60, 25, 10]) {
    const t = plan(H1, P1, { u: 8, span: 100, budget });
    ok(t.dots.length <= budget && t.dots.length >= budget - 5, `budget ${budget}: ${t.dots.length} dots planned`);
    ok(kinds.every((k) => of(t.dots, k).length > 0), `budget ${budget}: every kind is still present (${kinds.map((k) => of(t.dots, k).length).join('/')})`);
  }
  const t60 = plan(H1, P1, { u: 8, span: 100, budget: 60 });
  const total = full.dots.length;
  const share = 60 / total;
  ok([DOT.trunk, DOT.lane, DOT.ring].every((k) => { const f = of(full.dots, k).length; const g = of(t60.dots, k).length; return g >= 0.5 * f * share && g <= 1.5 * f * share + 1; }), 'thinned evenly: each kind keeps about its own share');
  const tk = of(t60.dots, DOT.trunk);
  ok(tk.length > 3 && Math.min(...tk.map((d) => d.x)) < 40 && Math.max(...tk.map((d) => d.x)) > 100, 'thinning is spread along the line, not the first few');
  const a = plan(H1, P1, { u: 8, span: 100, budget: 60 });
  ok(JSON.stringify(a.dots) === JSON.stringify(t60.dots), 'the same input gives the same dots');
  // The same `out` handed back, a frame later, gives the same again.
  const out = LN.makeLanes();
  const inp = plan(H1, P1, { u: 8, span: 100, budget: 60 }).input;
  LN.planLanes(inp, out);
  const c1 = out.count;
  LN.planLanes(inp, out);
  ok(c1 === out.count && c1 === t60.dots.length, 'a reused out gives the same count');
  const before = JSON.stringify([[...inp.chart.a], [...inp.chart.tier], [...inp.sx], [...inp.sy], [...inp.shown]]);
  LN.planLanes(inp, out);
  ok(before === JSON.stringify([[...inp.chart.a], [...inp.chart.tier], [...inp.sx], [...inp.sy], [...inp.shown]]), 'no input is changed');
  ok(LN.makeLanes().capacity === 6000 && plan(H1, P1, { u: 8, span: 100, budget: 1e9, cap: 6000 }).dots.length <= 6000, 'the default cap is 6,000 cells');
}

{
  // The ring rule, against dottedRing itself: sim.ts's text is read, transpiled and run on a pixel buffer (never imported or edited).
  const src = require('./omega-sim.cjs').simText();
  const m = src.match(/function dottedRing\([^)]*\): void \{[\s\S]*?\r?\n\}\r?\n/);
  ok(m !== null, 'dottedRing is found in sim.ts');
  if (m !== null) {
    const ts = require('typescript');
    const js = ts.transpileModule(m[0], { compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS } }).outputText;
    // (`laidOn`, on-page.ts, says only how bright a dot is laid; which cells it has is what is asked: here the colour as it comes, as with that rule off.)
    const dottedRing = new Function('laidOn', `${js}; return dottedRing;`)((_under, colour) => colour);
    const W = 90;
    const Hh = 70;
    let seed = 7;
    const rnd = () => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) / 4294967296);
    let same = 0;
    let tried = 0;
    for (let t = 0; t < 400; t += 1) {
      const cx = (rnd() - 0.2) * W * 1.4 - 10;
      const cy = (rnd() - 0.2) * Hh * 1.4 - 10;
      const r = [3, 5, 3, 5, 0.5 + rnd() * 40, 100 + rnd() * 100][t % 6];
      const px = new Uint32Array(W * Hh);
      dottedRing(px, W, Hh, cx, cy, r, 1);
      const theirs = new Set();
      px.forEach((v, i) => v !== 0 && theirs.add(`${i % W},${Math.floor(i / W)}`));
      const mine = new Set();
      const cells = LN.ringCells(cx, cy, r, W, Hh);
      for (let i = 0; i < cells.length; i += 2) mine.add(`${cells[i]},${cells[i + 1]}`);
      tried += 1;
      if (theirs.size === mine.size && [...theirs].every((c) => mine.has(c))) same += 1;
    }
    ok(same === tried, `ring cells equal dottedRing's for ${tried} centres and radii (${same} agree)`);
    ok(LN.ringDots(3) === 12 && LN.ringDots(5) === 16, 'a ring of 3 cells has 12 dots and one of 5 has 16');
    // No two dots of a ring of 3 or 5 share a cell.
    const cells = LN.ringCells(40.3, 30.7, 5, W, Hh);
    ok(new Set(cells.map((v, i) => (i % 2 === 0 ? `${v},${cells[i + 1]}` : null)).filter((v) => v)).size === 16, 'a ring of 5 plants 16 distinct cells');
  }
}

// ---------- A. real galaxies ----------
const build = (spec, seed) => ST.finishBuild(ST.buildSteps(seed, spec));
const jobs = [['HOME', 'spiral', 1998, { kind: 'spiral', heart: { r: 10, suns: 4000000 }, home: true, tilt: 0 }], ['spiral 1000', 'spiral', 1000, undefined]];
for (let i = 0; i < 5; i += 1) jobs.push([`giant ${50000 + 104729 * i}`, 'giant', 50000 + 104729 * i, undefined]);

const printed = [];
for (const [name, kind, seed, own] of jobs) {
  const built = build(own ?? { kind, heart: null }, seed);
  const { chart, portrait } = { chart: built.structure.chart, portrait: built.portrait };
  const sys = built.systems;
  const n = chart.tier.length;
  const cx = sys.slice(0, n).reduce((p, s) => p + s.x, 0) / n;
  const cz = sys.slice(0, n).reduce((p, s) => p + s.z, 0) / n;
  const screen = (u, w, h, ox, oz) => sys.slice(0, n).map((s) => [w / 2 + (s.x - ox) / u, h / 2 + (s.z - oz) / u]);
  const sunCells = (pts) => new Set(pts.map((p) => `${Math.floor(p[0])},${Math.floor(p[1])}`));
  const anchorsOf = (tier) => [...chart.tier].map((t, k) => (t === tier ? k : -1)).filter((k) => k >= 0);
  const farU = portrait.radius / portrait.endCells;
  printed.push(`${name}: far end u ${farU.toFixed(1)}, span ${portrait.endCells.toFixed(1)}`);

  // (5) The map view: a trunk dot on each giant (and any galaxy with a trunk line).
  {
    const u = portrait.radius / 64;
    const pts = screen(u, 400, 400, cx, cz);
    const r = plan(chart, pts, { u, radius: portrait.radius, w: 400, h: 400 });
    const trunks = [...chart.kind].filter((k) => k === LINE.trunk).length;
    if (kind === 'giant' || trunks > 0) ok(of(r.dots, DOT.trunk).length > 0, `${name}: at the map view (span 64) a trunk dot is planned (${of(r.dots, DOT.trunk).length} of ${trunks} trunk lines)`);
    ok(of(r.dots, DOT.lane).length === 0 && of(r.dots, DOT.trace).length === 0 && of(r.dots, DOT.ring).length > 0 === anchorsOf(TIER.anchor).length > 0, `${name}: at the map view no lane or trace yet, the anchors' rings are there`);
  }
  // (5) The far end: no trunk, ring or anchor cell; nothing of the chart at all.
  {
    const pts = screen(farU, 400, 400, cx, cz);
    const r = plan(chart, pts, { u: farU, radius: portrait.radius, w: 400, h: 400, here: anchorsOf(TIER.anchor)[0] ?? 0 });
    ok(r.dots.length === 0, `${name}: at the far end (u ${farU.toFixed(1)}, span ${portrait.endCells.toFixed(1)}) no trunk dot, ring dot or anchor cell is planned (${r.dots.length})`);
  }
  // Region and visit views, and the heavy one: (2) (3) (4).
  const centre = anchorsOf(TIER.anchor)[0] ?? anchorsOf(TIER.hub)[0] ?? 0;
  const views = [['region u 12', 12, 480, 270, sys[centre].x, sys[centre].z], ['visit u 2', 2, 480, 270, sys[centre].x, sys[centre].z], ['crowd u 2.5', 2.5, 1800, 1100, cx, cz]];
  for (const [vname, u, w, h, ox, oz] of views) {
    const pts = screen(u, w, h, ox, oz);
    const suns = sunCells(pts);
    const here = centre;
    const free = plan(chart, pts, { u, radius: portrait.radius, w, h, here });
    const kindsHere = [DOT.trunk, DOT.lane, DOT.trace, DOT.ring, DOT.bright].filter((k) => of(free.dots, k).length > 0);
    // (2) bodies: every third dot's cell is a body; none of those, and no sun cell, carries a dot.
    const bodies = new Set();
    free.dots.forEach((d, i) => {
      if (i % 3 === 0 && d.kind !== DOT.bright) bodies.add(key(d));
    });
    const hit = plan(chart, pts, { u, radius: portrait.radius, w, h, here, onBody: (x, y) => bodies.has(`${x},${y}`) });
    ok(!hit.dots.some((d) => bodies.has(key(d))), `${name} ${vname}: no line or ring dot on a body cell (${bodies.size} body cells)`);
    ok(!free.dots.some((d) => d.kind !== DOT.bright && suns.has(key(d))), `${name} ${vname}: no line or ring dot on a sun's own cell`);
    ok(of(free.dots, DOT.bright).every((d) => suns.has(key(d))), `${name} ${vname}: a bright cell is a sun's own cell`);
    // (4) rings: exactly the anchors' and the hubs' (no ring round any other sun).
    const want = new Set();
    for (const k of [...anchorsOf(TIER.anchor), ...anchorsOf(TIER.hub)]) {
      const radii = chart.tier[k] === TIER.anchor ? [3, 5] : [3];
      for (const r of radii) {
        const cells = LN.ringCells(pts[k][0], pts[k][1], r, w, h);
        for (let i = 0; i < cells.length; i += 2) want.add(`${cells[i]},${cells[i + 1]}`);
      }
    }
    for (const c of suns) want.delete(c);
    const ringSet = new Set(of(free.dots, DOT.ring).map(key));
    ok(ringSet.size === want.size && [...ringSet].every((c) => want.has(c)), `${name} ${vname}: ring dots are exactly the anchors' and hubs' rings (${ringSet.size} cells), none round a PLACE, OUTLIER, REMOTE or uncharted sun`);
    // (3) the budget, and thinning keeps every kind.
    for (const budget of [6000, 300, 60]) {
      const t = plan(chart, pts, { u, radius: portrait.radius, w, h, here, budget });
      ok(t.dots.length <= budget, `${name} ${vname}: budget ${budget}: ${t.dots.length} dots`);
      const present = [DOT.trunk, DOT.lane, DOT.trace, DOT.ring, DOT.bright].filter((k) => of(t.dots, k).length > 0);
      ok(kindsHere.every((k) => present.includes(k)), `${name} ${vname}: budget ${budget}: every kind is still present (${kindsHere.join('')} in ${present.join('')})`);
    }
    if (vname.startsWith('crowd')) {
      const capped = plan(chart, pts, { u, radius: portrait.radius, w, h, here, budget: 6000, cap: 6000 });
      ok(capped.dots.length <= 6000, `${name} ${vname}: at the shared cap, ${capped.dots.length} dots of ${free.dots.length} asked`);
      printed.push(`${name} ${vname}: ${free.dots.length} dots free, ${capped.dots.length} capped`);
    }
  }
}
console.log(`  ${printed.join('\n  ')}`);

if (bad.length > 0) {
  console.log(`FAIL check-omega-lanes: ${bad.length} of ${count}`);
  for (const b of bad) console.log(`  - ${b}`);
  process.exit(1);
}
assert.ok(count > 0);
console.log(`OK check-omega-lanes: ${count} claims (the planner of a galaxy's chart-line dots: rungs, ease, fade, bodies, budget, rings, on hand charts and six real galaxies)`);
