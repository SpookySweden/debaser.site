/* TRUE SIZES 3: low over a world, `high` radii up, `round` how far from under the sun (1.57: the sun on the horizon). node low.cjs <out.png> <high,high,...> [page] [round] [nth] [kind] ; EVENING=1, TILT=, STORM=1 (over its worst storm) */
const B = require('./bench.cjs');
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function over(p, { nth = 0, kind = 'temperate', high = 0.0157, round = 0.82, tilt = 0, storm = false } = {}) {
  if (!p.sky) B.into(p);
  const it = B.worlds(p).filter((o) => o.kind === kind)[nth], t = B.down(p, it.k, it.n);
  return Object.assign(it, { t, to: (h, r = round, tl = tilt, want = 0.45) => {
    const sun = p.L.of('starfieldplus/step-ground.ts').sunOver(p.sky, t), G = p.L.of('starfieldplus/terrain/globe.ts'), { sample } = p.L.of('starfieldplus/terrain/index.ts');
    const g = [...p.sky.weather.grids].find(([k]) => k === it.k * 16 + it.n)?.[1], view = { cloud: g.cloud, storm: g.storm, rows: 24, cols: 48, sunAt: g.sunAt }, C = p.L.of('starfieldplus/climate.ts');
    [view.rows, view.cols] = [C.LAT, C.LON];
    const detail = (it.detail ??= G.detailOf(it.w)), sunLon = Math.atan2(sun[2], sun[0]), drift = p.L.of('starfieldplus/state.ts').airClock(p.sky) * 0.004;
    const cloud = (q) => G.cloudAt(view, detail, q[0], q[1], q[2], sunLon, drift);
    // Of the places as far from under its sun, the one that looks on a sky some of it cloud, over land and sea both.
    const side = Math.abs(sun[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], q0 = cross(sun, side), l = Math.hypot(...q0), e1 = q0.map((c) => c / l), e2 = cross(sun, e1);
    let best = null;
    for (let n = 0; n < 90 && !it.held; n += 1) for (const way of [1, -1]) {
      const a = n * 0.0698, out = e1.map((c, i) => c * Math.cos(a) + e2[i] * Math.sin(a)), at = sun.map((c, i) => c * Math.cos(r) + out[i] * Math.sin(r)), ahead = cross(at, sun).map((c) => c * way), al = Math.hypot(...ahead);
      let [clouds, land, of, storm] = [0, 0, 0, 0];
      const reach = Math.sqrt(2 * Math.max(h, 0.004));
      for (let i = 1; i <= 8; i += 1) for (let j = -3; j <= 3; j += 1) { const d = (reach * i) / 9, w = (d * j) / 5, u = cross(at, ahead), v = at.map((c, m) => c + (ahead[m] / al) * d + (u[m] / al) * w), vl = Math.hypot(...v), z = v.map((c) => c / vl); if (cloud(z) > 0) clouds += 1; if (sample(it.w, z[0], z[1], z[2], 0.004, false) > 0) land += 1; of += 1; const c = Math.floor(((Math.PI / 2 - Math.asin(z[1])) * view.rows) / Math.PI) * view.cols; storm += c >= 0 ? 0 : 0; }
      const score = -Math.abs(clouds / of - want) - 0.35 * Math.abs(land / of - 0.55);
      if (best === null || score > best.score) best = { score, at, ahead, clouds: clouds / of, land: land / of };
    }
    if (process.env.STORM && !it.held) {
      // Over its worst storm (or under it), looking across it from a little way off.
      const s = [...p.sky.storms.list].sort((a, b) => b.top - a.top)[0];
      if (s) { const c = [s.x, s.y, s.z], u = cross(c, sun), ul = Math.hypot(...u), off = Number(process.env.STORM); best = { at: c.map((v, i) => v * Math.cos(off) + (u[i] / ul) * Math.sin(off)), ahead: c.map((v, i) => v * Math.sin(off) - (u[i] / ul) * Math.cos(off)), clouds: s.top, land: 0 }; console.log('storm', s.name, s.top, s.size); }
    }
    if (it.held) best = it.held; else if (process.env.HOLD !== '0') it.held = best;
    B.pose(p, best.at, best.ahead, h, tl);
    return best;
  } });
}
module.exports = { over };
if (require.main === module) (async () => {
  const [out, highs, page = 'black', round = '0.82', nth = '4', kind = 'temperate'] = process.argv.slice(2);
  const shots = [[], []];
  await Promise.all([[], ['deck']].map(async (on, n) => {
    const p = B.start(B.ROOT, { on, page }).open(24);
    if (process.env.EVENING) p.L.of('starfieldplus/terrain/sunair.ts').EVENING.on = true;
    const it = over(p, { nth: Number(nth), kind, round: Number(round), tilt: Number(process.env.TILT ?? 0) });
    for (const h of highs.split(',').map(Number)) { it.to(h, Number(round), Number(process.env.TILT ?? 0), Number(process.env.CLOUD ?? 0.45)); p.st.passage = undefined; for (let k = 0; k < 40; k += 1) { p.skip(1); p.draw(); } shots[n].push([`${n ? 'NEW' : 'BEFORE'} · ${Math.round(it.q.radius * 12.5 * 6371 * (p.P.terrainAway(p.sky) - 1))} KM UP`, B.shown(p)]); }
  }));
  for (let i = 0; i < shots[0].length; i += 1) await B.beside([shots[0][i], shots[1][i]], shots[0].length > 1 ? out.replace('.png', `-${i}.png`) : out);
  process.exit(0);
})();
