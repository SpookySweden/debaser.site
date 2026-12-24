/*
 * TO SCALE, the ladder: one way in by the wheel, from the whole web to a world's ground, measured at every roll as the site draws it TODAY.
 *   node Temp/TO-SCALE/ladder.cjs <copy> [stops=30] [out=docs/lanes/to-scale/LADDER.md]
 * The way: the web to a galaxy; that galaxy's far end to one of its suns; that sun to one of its worlds; down to the ground. Between them the site flies, and that is said.
 */
process.env.TS_W ??= '480'; process.env.TS_H ??= '270';
const fs = require('node:fs'), path = require('node:path');
const B = require('./bench.cjs');
const [copy, stops = '30', out = path.join(__dirname, '../../docs/lanes/to-scale/LADDER.md')] = process.argv.slice(2);
const { W, H } = B, seen = {}, KINDS = ['galaxy', 'hole', 'cloud', 'sun', 'world', 'moon'];
const note = (kind, x, y, r) => { if (r > 0 && x > -r && y > -r && x < W + r && y < H + r) seen[kind] = Math.max(seen[kind] ?? 0, 2 * r); };
let stand = [];
globalThis.__TS = { note, told: (s) => { stand = s; } };
const s = B.start(copy, { way: 'today', page: 'brown' }), p = s.open(24), rows = [];
const DL = p.L.of('starfieldplus/draw-lists.ts'), F = p.L.of('starfieldplus/framing.ts'), WH = p.L.of('starfieldplus/whereabouts.ts');
function measure(where, leg) {
  p.skip(14); p.draw();
  for (const k of KINDS) delete seen[k];
  DL.scratch.rad.fill(0); DL.heartSR.fill(0);
  p.skip(1); p.draw();
  const g = p.st.rung === 'galaxy' ? p.st.galaxy : null;
  if (g !== null) {
    for (const k of ['galaxy', 'hole']) delete seen[k];
    const low = g.visit?.terrain != null, c = WH.galaxyCameraOf(g), { kind, rad, sx, sy, system } = DL.scratch;
    for (let n = 0; n < rad.length; n += 1) if (rad[n] > 0) { const k = [ 'sun', 'world', 'moon'][kind[n]]; if (k && !(low && k === 'world' && rad[n] >= H / 2)) note(k, sx[n], sy[n], rad[n]); else if (k) seen.world = Infinity; }
    void system;
    if (!low) for (let n = 0; n < DL.heartSR.length; n += 1) if (DL.lensX.length > 0 && DL.heartSR[n] > 0) note('hole', DL.heartSX[n], DL.heartSY[n], DL.heartSR[n]);
    if (!low) for (const { n } of stand) { const [x, y, z] = [n.x - c.x, n.y - c.y, n.z - c.z], d = x * c.fx + y * c.fy + z * c.fz; if (d > n.size) note('cloud', W / 2 + ((x * c.rx + y * c.ry + z * c.rz) * c.focal) / d, H / 2 - ((x * c.ux + y * c.uy + z * c.uz) * c.focal) / d, (n.size * c.focal) / d); }
    // The galaxy itself, from far out.
    if (!low && leg === 'galaxy') { const d = Math.hypot(c.x, c.y, c.z); if (d > g.portrait.radius) note('galaxy', W / 2, H / 2, (g.portrait.radius * c.focal) / d); }
  }
  let empty = 0;
  for (const c of p.px) if ((c & 0xffffff) === 0) empty += 1;
  const read = p.O.omegaEngine.meters(p.st, p.v, p.env), ruler = read.find((r) => r.id === 'ruler-ly').value;
  // The width, as the site's corner says it on the web, as its ruler does from there to a system; at a world, across what is straight under you, by the world's own size
  // (the ruler goes on measuring to the sun).
  let ly = g === null ? read.find((r) => r.id === 'view-ly').value : ruler;
  if (g !== null && g.visit.planet >= 0) {
    const q = g.systems[g.visit.system].planets[g.visit.planet], at = WH.planetPlace(g, g.visit.system, g.visit.planet, { x: 0, y: 0, z: 0 }), c = g.camera;
    const away = p.P.terrainAway(g) ?? Math.hypot(at.x - c.x, at.y - c.y, at.z - c.z) / q.radius;
    ly = (((W / c.focal) * (away - 1) * q.radius * 12.5 * 6371) / 9.4607e12);
  }
  if (g === null) seen.galaxy = Math.max(1, seen.galaxy ?? 1);
  if (rows.length === 0) console.log(`at rest the corner says ${(ly / 1e9).toFixed(0)} billion ly, the ruler ${(ruler / 1e9).toFixed(0)}`);
  rows.push({ where, leg, ly, empty: empty / p.px.length, ...seen });
}
const best = B.best;
// 1. The web, to the last roll before a galaxy opens; then the galaxy, by the wheel.
{ const G = p.L.of('cyclical/galaxies.ts'), FT = p.L.of('cyclical/fate.ts'), m = p.st.cosmos.cycle.matter; let dot = -1, left = 11;
  for (let i = 0; i < m.n && dot < 0; i += 1) { if (p.st.cosmos.rails.matterIn[i] === 1) continue; const seed = G.galaxySeed(p.st.cosmos.u, p.st.cosmos.n, m, i); if (G.specOfDot(p.st.cosmos.cycle, m, i, seed).kind !== 'spiral') continue; const l = FT.stageOf(FT.fateOf(FT.fateAt(p.st.cosmos.cycle, i, FT.newFate())), 0.4); if (l.stage === 'burning' && l.age <= 0.45 && left-- === 0) dot = i; }
  measure('the whole web', 'web');
  for (let z = p.st.cosmos.root.cam.z * 1.25; z <= p.Z.ZOOM.most * 1.0001; z *= 1.25) { p.Z.centreOnDot(p.st.cosmos, dot, z); measure('the web', 'web'); }
  p.Z.centreOnDot(p.st.cosmos, dot, p.Z.ZOOM.most);
  p.act('wheel-in'); for (let k = 0; k < 900 && p.st.rung !== 'galaxy'; k += 1) p.skip(1);
  p.sky = p.st.galaxy; p.skip(120); for (let k = 0; k < 60; k += 1) { p.skip(2); p.draw(); } }
const g = p.sky, all = B.worlds(p).filter((o) => /temperate|ocean/.test(o.kind)), it = all[0];
const roll = (until, where, leg, most) => { let was = Infinity; for (let n = 0; n < most; n += 1) { measure(where(), leg); if (until(was)) return; was = g.visit.zoom; p.act('zoom-in'); p.skip(6); } };
// 2. From the galaxy's far end, to a sun.
p.P.goTo(g, it.k, p.gv(), -1); p.skip(700); g.visit.zoom = g.visit.shown = F.zoomMost(g, g.visit, p.gv()) * 0.98; p.skip(10);
roll(() => g.visit.zoom <= 1, () => (g.visit.zoom > 200 ? 'the galaxy' : g.visit.zoom > 6 ? 'between the suns' : 'the system'), 'galaxy', 140);
// 3. To its world, and down.
p.P.goTo(g, it.k, p.gv(), it.n); p.skip(760); g.visit.zoom = g.visit.shown = F.planetMost(g, g.visit, p.gv()); p.skip(10);
roll(() => (p.P.terrainAway(g) ?? 9) < 1.0032, () => { const a = p.P.terrainAway(g); return a === null ? 'the world' : a > 1.02 ? 'over the world' : 'near the ground'; }, 'world', 90);
const said = (v, by) => (by !== undefined ? (v < 10 ? v.toFixed(2) : `**${Math.round(v).toLocaleString('en-US')}**`) : v === undefined || v < 0.005 ? '-' : v === Infinity ? 'all' : v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : String(Math.round(v)));
const wide = (ly) => { const km = ly * 9.4607e12; return ly >= 1e9 ? `${Number((ly / 1e9).toPrecision(2))} billion ly` : ly >= 1e6 ? `${(ly / 1e6).toPrecision(2)} million ly` : ly >= 1 ? `${Number(ly.toPrecision(2)).toLocaleString('en-US')} ly` : km > 1.496e8 ? `${Number((km / 1.496e8).toPrecision(2)).toLocaleString('en-US')} AU` : `${Number(km.toPrecision(2)).toLocaleString('en-US')} km`; };
const pick = [...new Set(Array.from({ length: Number(stops) }, (_, n) => Math.round((n * (rows.length - 1)) / (stops - 1))))];
const table = pick.map((i, n) => { const r = rows[i], last = n === 0 ? null : pick[n - 1], by = last === null ? '-' : rows[last].leg !== r.leg && r.leg === 'world' ? 'a flight' : said(Math.max(...rows.slice(last, i).map((q, j) => q.ly / rows[last + j + 1].ly)), 2); return `| ${n + 1} | ${i} | ${r.where} | ${wide(r.ly)} | ${by} | ${KINDS.map((k) => said(r[k])).join(' | ')} | ${(r.empty * 100).toFixed(0)}% |`; });
const steps = rows.slice(1).map((r, i) => ({ i: i + 1, by: rows[i].ly / r.ly, from: rows[i], to: r })).sort((a, b) => b.by - a.by).slice(0, 5);
fs.writeFileSync(out, `# THE LADDER: one way in, from the whole web to a world's ground, as it is today

Written by \`node Temp/TO-SCALE/ladder.cjs\` (never by hand). ${rows.length} rolls of the wheel, 30 of them shown. Sizes are the widest thing of its kind in view, in cells across (the screen is ${W} x ${H} cells, a 1920 x 1080 window). "-": none in view. "all": it fills the screen.

**Where the scale leaps.** A roll narrows the picture 1.25 times. In three places far more goes by at once:
${steps.slice(0, 3).map((q) => `- **${Math.round(q.by).toLocaleString('en-US')} times** (${Math.round(Math.log(q.by) / Math.log(1.25))} rolls' worth): from ${wide(q.from.ly)} to ${wide(q.to.ly)}, ${q.from.leg === 'web' && q.to.leg !== 'web' ? 'going into a galaxy' : q.to.leg !== q.from.leg ? 'the flight from a system to its world' : 'coming to a system. The picture itself goes on smoothly here: it is the RULER that changes, from light-years to AU, so the number and the picture part'}.`).join('\n')}

Where the width comes from: on the web what the corner says; from there to a system the site's ruler; at a world the width of what lies straight under you, by the world's own size.

| Stop | Roll | Where | Picture's width | Most it narrows in one roll | Galaxy | Hole | Cloud | Sun | World | Moon | Empty |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n${table.join('\n')}\n`);
console.log(fs.readFileSync(out, 'utf8'));
console.log(rows.length, 'rolls; biggest steps', steps.map((q) => `${q.i}: ${q.by.toFixed(1)}x ${wide(q.from.ly)} -> ${wide(q.to.ly)}`).join(' | '));
process.exit(0);
