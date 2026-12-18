/**
 * GALAXY MEANING M0 (GALAXY-MEANING-BUILD.md, wave 3: THE SHEET): nine galaxies' charts drawn from above as dot maps, so the
 * numbers (how much is uncharted, how busy the lanes are, how many suns are REMOTE) are judged by eye before anything is drawn in
 * the sky. HOME first, four more spirals, two giants, two dwarfs. A row a galaxy:
 *   1. THE MAP: the galaxy looking down the disc (x, z). Suns coloured by SORT (anchor gold, full cream, giants orange, barren
 *      grey, dim red; HOME is unsorted, pale blue). Trunks white, lanes cyan, traces magenta dashed. Anchors ringed (a hidden
 *      anchor, inside the uncharted part, dashed). The uncharted part hatched inside the disc's dotted edge (`roughAt` of 0.5 and over, read in the plane y = 0).
 *      A sun the chart calls REMOTE has a red ring, an OUTLIER an orange one. Black holes are white-edged discs.
 *   2. and 3. THE SAME SKELETON squashed into the universe map's oval at 64 and at 28 cells (the long half of the oval):
 *      the disc scaled to the oval's long half, flattened by the galaxy's own `endFlat`, turned by its `endTilt`, drawn in cells.
 *      The disc's x axis lies along the oval's long axis (the cosmos has no preferred turn of the disc inside the oval).
 * Above the rows: the sweep of `LANES.trace` (900 the table's number, up to 1400) as REMOTE / OUTLIER counts a galaxy.
 * Writes a PNG (and the SVG it came from) with no browser: sharp renders the SVG. Pure reading of `cyclical/`; nothing is touched.
 * Run: node scripts/omega-chart-sheet.cjs [out.png]      (default I:/DEBASER/sessions/handovers/galaxy-meaning-m0-sheet.png)
 */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const CY = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical');
const cache = new Map();
const resolveTs = (from, spec) => {
  const base = path.resolve(path.dirname(from), spec);
  for (const c of [`${base}.ts`, path.join(base, 'index.ts')]) if (fs.existsSync(c)) return c;
  throw new Error(`cannot resolve ${spec} from ${from}`);
};
const load = (file) => {
  if (cache.has(file)) return cache.get(file);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod.exports);
  const req = (name) => (name.startsWith('.') ? load(resolveTs(file, name)) : require(name));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
};
const ST = load(path.join(CY, 'structure.ts'));
const SK = load(path.join(CY, 'skeleton.ts'));
const SE = load(path.join(CY, 'seats.ts'));
const CH = load(path.join(CY, 'chart.ts'));
const LY = load(path.join(CY, 'layout.ts'));

const out = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'I:/DEBASER/sessions/handovers/galaxy-meaning-m0-sheet.png';

// ---- which galaxies ----
const spiralWhere = (from, want) => { for (let s = from; s < from + 2000; s += 1) { if (want(LY.armsOf('spiral', s))) return s; } return from; };
const GALAXIES = [
  { name: 'HOME', kind: 'spiral', seed: 1998, spec: { kind: 'spiral', heart: { r: 10, suns: 4000000 }, home: true, tilt: 0 }, home: true },
  { name: 'barred spiral', kind: 'spiral', seed: spiralWhere(1, (a) => a.bar > 0) },
  { name: 'three-armed spiral', kind: 'spiral', seed: spiralWhere(1, (a) => a.arms === 3) },
  { name: 'two-armed spiral', kind: 'spiral', seed: spiralWhere(1000, (a) => a.arms === 2 && !(a.bar > 0)) },
  { name: 'two-armed spiral B', kind: 'spiral', seed: spiralWhere(20000, (a) => a.arms === 2 && !(a.bar > 0)) },
  { name: 'giant A', kind: 'giant', seed: 50000 },
  { name: 'giant B', kind: 'giant', seed: 50000 + 104729 },
  { name: 'dwarf A', kind: 'dwarf', seed: 90000 },
  { name: 'dwarf B', kind: 'dwarf', seed: 90000 + 1299709 },
];
const TRACES = [900, 1000, 1100, 1200, 1400];

// ---- build every galaxy, and the sweep ----
const tierCount = (chart, tier) => { let n = 0; for (let i = 0; i < chart.tier.length; i += 1) if (chart.tier[i] === tier) n += 1; return n; };
const adapter = (g, built, skeleton) => {
  const count = g.home ? built.systems.length : Math.min(built.systems.length, LY.COUNTS[g.kind]);
  const systems = built.systems.slice(0, count);
  const seats = SE.seatPlaces(skeleton, count);
  const charted = Uint8Array.from(systems, (s) => (skeleton.roughAt(s.x, s.y, s.z) < 0.5 ? 1 : 0));
  return [{ kind: g.kind, systems, holes: built.holes, seats, charted }, { seats: skeleton.seats, trunks: skeleton.trunks.flatMap((t) => t.runs), roughAt: skeleton.roughAt }, charted];
};
const rows = GALAXIES.map((g) => {
  const spec = g.spec || { kind: g.kind, heart: null };
  const t0 = performance.now();
  const built = ST.finishBuild(ST.buildSteps(g.seed, spec));
  const buildMs = performance.now() - t0;
  const heartR = g.home ? spec.heart.r : g.kind === 'dwarf' ? 0 : LY.heartRadius(g.kind, g.seed);
  const skeleton = SK.skeletonOf(g.kind, g.seed, LY.RADIUS[g.kind], heartR);
  const [lay, sk, charted] = adapter(g, built, skeleton);
  const sweep = TRACES.map((trace) => {
    const keep = CH.LANES.trace;
    CH.LANES.trace = trace;
    const c = CH.chartOf(lay, sk);
    CH.LANES.trace = keep;
    return { trace, remote: tierCount(c, CH.TIER.remote), outlier: tierCount(c, CH.TIER.outlier), traces: Array.from(c.kind).filter((k) => k === CH.LINE.trace).length };
  });
  const own = built.structure.chart;
  const same = sweep[0].remote === tierCount(own, CH.TIER.remote) && own.count === CH.chartOf(lay, sk).count;
  return { g, built, skeleton, lay, charted, chart: own, sweep, same, buildMs, heartR };
});

// ---- drawing ----
const SORT_INK = { anchor: '#ffe27a', full: '#f4ecd0', giants: '#ff9a3c', barren: '#9a9088', dim: '#d2553d' };
const HOME_INK = '#b8c6ff';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const f1 = (n) => (Math.round(n * 10) / 10).toString();
const MAP = 520, OVAL64 = 3, OVAL28 = 6;
const COLW = { text: 370, map: MAP + 24, o64: 2 * 64 * OVAL64 + 24, o28: 2 * 28 * OVAL28 + 24 };
const CARD_H = MAP + 40;
const TOP = 70 + 36 + (rows.length + 2) * 20 + 30;
const W = COLW.text + COLW.map + COLW.o64 + COLW.o28 + 20;
const H = TOP + rows.length * CARD_H + 20;
const parts = [];
const add = (s) => parts.push(s);
add(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
add('<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="#7a7490" stroke-width="1.2"/></pattern></defs>');
add(`<rect width="${W}" height="${H}" fill="#0e0c16"/>`);
const T = (x, y, s, fill = '#d8d4e8', size = 13, extra = '') => add(`<text x="${x}" y="${y}" font-family="Consolas, monospace" font-size="${size}" fill="${fill}" ${extra}>${esc(s)}</text>`);

// header and the sweep table
T(14, 26, 'GALAXY MEANING M0: THE SHEET (the chart of nine galaxies from above, CHART.on still off)', '#ffe27a', 18);
T(14, 46, 'sort: anchor gold, full cream, giants orange, barren grey, dim red (HOME unsorted: pale blue). trunk white, lane cyan, trace magenta dashed, anchor ringed (hidden: dashed), uncharted hatched, REMOTE red ring, OUTLIER orange ring.', '#9a96b0', 12);
T(14, 64, 'ovals: the same skeleton in the universe map\u2019s oval, long half 64 and 28 cells, one cell a square; the galaxy\u2019s own flatness and tilt.', '#9a96b0', 12);
let ty = 70 + 36;
T(14, ty, 'THE TRACE SWEEP (LANES.trace, the reach a trace may stretch to; 900 is the table\u2019s number). REMOTE / OUTLIER suns a galaxy:', '#e8c05a', 13);
ty += 20;
T(14, ty, 'galaxy'.padEnd(22) + TRACES.map((t) => String(t).padStart(9)).join('') + '    traces at 900', '#9a96b0', 13, 'xml:space="preserve"');
rows.forEach((r) => {
  ty += 20;
  T(14, ty, r.g.name.padEnd(22) + r.sweep.map((s) => `${s.remote}/${s.outlier}`.padStart(9)).join('') + `    ${r.sweep[0].traces}`, '#d8d4e8', 13, 'xml:space="preserve"');
});
{
  const sp = rows.filter((r) => r.g.kind === 'spiral' && !r.g.home);
  ty += 20;
  T(14, ty, 'mean of the 4 spirals'.padEnd(22) + TRACES.map((_, i) => `${f1(sp.reduce((a, r) => a + r.sweep[i].remote, 0) / sp.length)}/${f1(sp.reduce((a, r) => a + r.sweep[i].outlier, 0) / sp.length)}`.padStart(9)).join('') + '    (M4 table asked REMOTE 3 to 9)', '#ffe27a', 13, 'xml:space="preserve"');
}

// each galaxy
rows.forEach((r, row) => {
  const { g, built, skeleton, lay, charted, chart } = r;
  const y0 = TOP + row * CARD_H;
  const n = lay.systems.length;
  // extent: the map shows the whole of the galaxy's own suns
  let ext = skeleton.radius;
  for (const s of lay.systems) ext = Math.max(ext, Math.abs(s.x), Math.abs(s.z));
  const span = ext * 1.06;
  const mx = COLW.text + 12, my = y0 + 8;
  const sx = (x) => mx + ((x / span) * 0.5 + 0.5) * MAP;
  const sy = (z) => my + ((z / span) * 0.5 + 0.5) * MAP;
  add(`<rect x="${mx}" y="${my}" width="${MAP}" height="${MAP}" fill="#12101c" stroke="#2c2840"/>`);
  // the uncharted hatch (read in the plane y = 0), merged along each row
  const GRID = 104;
  for (let j = 0; j < GRID; j += 1) {
    let start = -1;
    for (let i = 0; i <= GRID; i += 1) {
      const hx = ((i + 0.5) / GRID * 2 - 1) * span, hz = ((j + 0.5) / GRID * 2 - 1) * span;
      const rough = i < GRID && Math.hypot(hx, hz) <= skeleton.radius && skeleton.roughAt(hx, 0, hz) >= 0.5;
      if (rough && start < 0) start = i;
      if (!rough && start >= 0) { add(`<rect x="${f1(mx + (start / GRID) * MAP)}" y="${f1(my + (j / GRID) * MAP)}" width="${f1(((i - start) / GRID) * MAP)}" height="${f1(MAP / GRID + 0.4)}" fill="url(#hatch)"/>`); start = -1; }
    }
  }
  add(`<circle cx="${f1(sx(0))}" cy="${f1(sy(0))}" r="${f1((skeleton.radius / span) * 0.5 * MAP)}" fill="none" stroke="#3a3652" stroke-dasharray="2 4"/>`);
  // lines
  const LINE_INK = ['#ffffff', '#4fd0e8', '#ff6bd6'], LINE_W = [2, 0.9, 1.1];
  for (const pass of [1, 2, 0]) {
    for (let i = 0; i < chart.count; i += 1) {
      if (chart.kind[i] !== pass) continue;
      const a = lay.systems[chart.a[i]], b = lay.systems[chart.b[i]];
      add(`<line x1="${f1(sx(a.x))}" y1="${f1(sy(a.z))}" x2="${f1(sx(b.x))}" y2="${f1(sy(b.z))}" stroke="${LINE_INK[pass]}" stroke-width="${LINE_W[pass]}" stroke-opacity="${pass === 1 ? 0.65 : 0.9}"${pass === 2 ? ' stroke-dasharray="4 3"' : ''}/>`);
    }
  }
  // holes
  for (const h of lay.holes) add(`<circle cx="${f1(sx(h.x))}" cy="${f1(sy(h.z))}" r="${h.giant ? 7 : 3}" fill="#000" stroke="#fff" stroke-width="1"/>`);
  // suns, then tier rings and anchor rings
  lay.systems.forEach((s, k) => {
    const ink = g.home ? HOME_INK : (SORT_INK[s.sort] || '#f4ecd0');
    const tier = chart.tier[k];
    const lit = charted[k] === 1;
    add(`<circle cx="${f1(sx(s.x))}" cy="${f1(sy(s.z))}" r="${s.sort === 'anchor' ? 3 : 1.9}" fill="${lit ? ink : 'none'}" stroke="${ink}" stroke-width="${lit ? 0 : 0.9}"/>`);
    if (tier === CH.TIER.remote) add(`<circle cx="${f1(sx(s.x))}" cy="${f1(sy(s.z))}" r="5.2" fill="none" stroke="#ff3b3b" stroke-width="1.3"/>`);
    else if (tier === CH.TIER.outlier) add(`<circle cx="${f1(sx(s.x))}" cy="${f1(sy(s.z))}" r="5.2" fill="none" stroke="#ff9a3c" stroke-width="1.1"/>`);
  });
  for (const k of chart.anchors) { const s = lay.systems[k]; add(`<circle cx="${f1(sx(s.x))}" cy="${f1(sy(s.z))}" r="9" fill="none" stroke="#ffe27a" stroke-width="1.8"/>`); }
  const lay2seat = lay.seats;
  skeleton.anchors.forEach((si) => {
    if (!skeleton.seats[si].hidden) return;
    const k = lay2seat[si];
    const s = k >= 0 ? lay.systems[k] : skeleton.seats[si];
    add(`<circle cx="${f1(sx(s.x))}" cy="${f1(sy(s.z))}" r="9" fill="none" stroke="#9a96b0" stroke-width="1.3" stroke-dasharray="3 2"/>`);
  });
  // scale bar
  T(mx + 6, my + MAP - 8, `frame ${Math.round(span)} each side; ${f1(skeleton.radius)} = disc radius`, '#6a6680', 11);

  // the text block
  const lines = [];
  const kinds = [0, 1, 2].map((q) => Array.from(chart.kind).filter((k) => k === q).length);
  const unch = n - charted.reduce((a, b) => a + b, 0);
  const wholly = unch === n;
  const tiers = ['anchor', 'hub', 'place', 'outlier', 'remote', 'uncharted'].map((nm, q) => `${nm} ${tierCount(chart, q)}`);
  lines.push([r.g.name, '#ffe27a', 17]);
  lines.push([`${g.kind}, seed ${g.seed}${g.home ? ' (THE universe)' : ''}`, '#d8d4e8', 13]);
  lines.push([`${skeleton.arms.arms} arm${skeleton.arms.arms === 1 ? '' : 's'}${skeleton.arms.bar > 0 ? ' + bar' : ''}, heart r ${f1(r.heartR)}`, '#9a96b0', 12]);
  lines.push([`suns ${n}; charted ${n - unch}; uncharted ${unch} (${f1((unch / n) * 100)}%)${wholly ? ' WHOLLY' : ''}`, '#d8d4e8', 13]);
  lines.push([`skeleton says: ${skeleton.words}`, '#9a96b0', 12]);
  lines.push([`lines ${chart.count}: trunk ${kinds[0]}, lane ${kinds[1]}, trace ${kinds[2]}`, '#d8d4e8', 13]);
  lines.push([`lines a sun: ${f1((2 * chart.count) / Math.max(1, n - unch))} (charted suns)`, '#d8d4e8', 13]);
  tiers.forEach((t, q) => lines.push([t, q === 4 ? '#ff6b6b' : q === 3 ? '#ffb070' : '#d8d4e8', 13]));
  lines.push([`anchors lit ${chart.anchors.length}, hidden ${chart.hidden.length}`, '#ffe27a', 13]);
  lines.push([`REMOTE by trace: ` + r.sweep.map((s) => `${s.trace}:${s.remote}`).join(' '), '#ff6b6b', 12]);
  lines.push([`chart built in the galaxy ${r.same ? 'matches the rebuild' : 'DOES NOT MATCH the rebuild'}; galaxy ${f1(r.buildMs)} ms`, r.same ? '#6a6680' : '#ff3b3b', 11]);
  lines.push([`oval at 48: ${f1(built.portrait.endCells)} cells long half, flat ${f1(built.portrait.endFlat)}`, '#6a6680', 11]);
  lines.forEach(([s, c, z], q) => T(14, y0 + 24 + q * 20, s, c, z));

  // the ovals
  [[64, OVAL64, COLW.text + COLW.map], [28, OVAL28, COLW.text + COLW.map + COLW.o64]].forEach(([cells, cp, ox]) => {
    const half = cells * cp;
    const cx = ox + 12 + half, cy = y0 + 8 + half;
    add(`<rect x="${cx - half}" y="${cy - half}" width="${2 * half}" height="${2 * half}" fill="#12101c" stroke="#2c2840"/>`);
    const flat = built.portrait.endFlat, tilt = built.portrait.endTilt;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    // galaxy (x, z) to the oval's cell (u, v), and back
    const toOval = (x, z) => { const a = (x / skeleton.radius) * cells, b = (z / skeleton.radius) * cells * flat; return [a * ct - b * st, a * st + b * ct]; };
    const fromOval = (u, v) => { const a = u * ct + v * st, b = -u * st + v * ct; return [(a / cells) * skeleton.radius, (b / (cells * flat)) * skeleton.radius]; };
    // the oval's edge, then its uncharted cells
    add(`<ellipse cx="${cx}" cy="${cy}" rx="${cells * cp}" ry="${cells * flat * cp}" transform="rotate(${f1((tilt * 180) / Math.PI)} ${cx} ${cy})" fill="none" stroke="#4a4660" stroke-dasharray="2 3"/>`);
    for (let v = -cells; v < cells; v += 1) {
      for (let u = -cells; u < cells; u += 1) {
        const [x, z] = fromOval(u + 0.5, v + 0.5);
        if (Math.hypot(x, z) > skeleton.radius * 1.0001) continue;
        if (skeleton.roughAt(x, 0, z) >= 0.5 && (u + v) % 2 === 0) add(`<rect x="${cx + u * cp + (cp > 3 ? 1 : 0)}" y="${cy + v * cp + (cp > 3 ? 1 : 0)}" width="${cp > 3 ? cp - 2 : 2}" height="${cp > 3 ? cp - 2 : 2}" fill="#4a4660"/>`);
      }
    }
    // trunks: the skeleton's links, cell by cell
    const cellsOn = new Set();
    for (const [i, j] of skeleton.edges) {
      const [u0, v0] = toOval(skeleton.seats[i].x, skeleton.seats[i].z), [u1, v1] = toOval(skeleton.seats[j].x, skeleton.seats[j].z);
      const steps = Math.max(1, Math.ceil(Math.hypot(u1 - u0, v1 - v0) * 2));
      for (let q = 0; q <= steps; q += 1) cellsOn.add(`${Math.floor(u0 + ((u1 - u0) * q) / steps)},${Math.floor(v0 + ((v1 - v0) * q) / steps)}`);
    }
    for (const key of cellsOn) { const [u, v] = key.split(',').map(Number); add(`<rect x="${cx + u * cp}" y="${cy + v * cp}" width="${cp}" height="${cp}" fill="#ffffff" fill-opacity="0.85"/>`); }
    skeleton.seats.forEach((s, si) => {
      const [u, v] = toOval(s.x, s.z);
      const lit = !s.hidden && skeleton.roughAt(s.x, s.y, s.z) < 0.5;
      add(`<rect x="${cx + Math.floor(u) * cp}" y="${cy + Math.floor(v) * cp}" width="${cp}" height="${cp}" fill="${lit ? '#ffe27a' : '#6a6680'}"/>`);
    });
    skeleton.anchors.forEach((si) => {
      const s = skeleton.seats[si], [u, v] = toOval(s.x, s.z);
      add(`<circle cx="${cx + (Math.floor(u) + 0.5) * cp}" cy="${cy + (Math.floor(v) + 0.5) * cp}" r="${cp * 2.2}" fill="none" stroke="${s.hidden ? '#9a96b0' : '#ffe27a'}" stroke-width="1.4"${s.hidden ? ' stroke-dasharray="2 2"' : ''}/>`);
    });
    T(cx - half + 4, cy + half - 6, `${cells} cells`, '#6a6680', 11);
  });
});
add('</svg>');

fs.mkdirSync(path.dirname(out), { recursive: true });
const svg = parts.join('\n');
fs.writeFileSync(out.replace(/\.png$/i, '.svg'), svg);
sharp(Buffer.from(svg), { limitInputPixels: false }).png().toFile(out).then((info) => {
  console.log(`wrote ${out} (${info.width}x${info.height}) and the .svg beside it`);
  console.log('galaxy'.padEnd(22) + TRACES.map((t) => `trace ${t}`.padStart(12)).join(''));
  rows.forEach((r) => console.log(r.g.name.padEnd(22) + r.sweep.map((s) => `${s.remote} REM/${s.outlier} OUT`.padStart(12)).join('') + `   uncharted ${r.lay.systems.length - r.charted.reduce((a, b) => a + b, 0)} of ${r.lay.systems.length}; chart ${r.same ? 'matches' : 'MISMATCH'}`));
});
