// Stills of a string or a coast by the site's own ground code.  node Temp/reefs/look.cjs out.png --id s18p1 [--string 0] [--isle 2] [--views 2.2,1.4,1.12,1.03] [--off] [--sun 0.62] [--clouds] [--size 480x270] [--scale 2] [--across 2] [--back 0] [--coast | --at x,y,z]
const D = require('./lib.cjs');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const has = (n) => process.argv.includes('--' + n);
const go = (p, u, t) => p.map((v, m) => v * Math.cos(t) + u[m] * Math.sin(t));
const toward = (p, q) => { const d = p.reduce((s, v, m) => s + v * q[m], 0); return D.unit(q.map((v, m) => v - d * p[m])); };
/** Over an island of a string, `back` radians before it, looking along the string to the older ones. */
function overString(L, w, string, isle, back = 0) {
  const s = D.stringsOf(L, w)[string];
  const a = s[Math.max(0, Math.min(s.length - 2, isle))].at, b = s[Math.min(s.length - 1, Math.max(1, isle + 1))].at;
  const t = toward(a, b), g = go(a, t, isle >= s.length - 1 ? 0.06 : -back);
  return { g, t: toward(g, go(a, t, 0.3)) };
}
/** Over a warm coast with a wide shelf: land to one side, reef to the other, looking along it. */
function overCoast(L, w, half = 0.1) {
  const B = L.G_BIOME, pts = L.T.fibonacci(4000);
  let best = null, top = -1;
  for (let k = 0; k < 4000; k += 1) {
    const c = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]];
    if (Math.abs(L.T.sample(w, ...c, 0.01, false) + 0.05) > 0.05) continue;
    const at = D.square(c, half, 11);
    let [reef, land, sea] = [0, 0, 0];
    for (let i = 0; i < 121; i += 1) { const [b, h] = D.kindAt(L, w, at(i % 11, (i / 11) | 0), 0.001); if (b === B.REEF) reef += 1; else if (h > 0) land += 1; else if (h < -0.16) sea += 1; }
    const v = Math.min(reef, 25) * 2 + Math.min(land, sea, 35);
    if (v > top && !D.stringsOf(L, w).flat().some((i) => Math.hypot(...i.at.map((o, m) => o - c[m])) < 0.25)) { top = v; best = c; }
  }
  const l = Math.hypot(best[0], best[2]);
  return { g: best, t: [best[2] / l, 0, -best[0] / l] };
}
module.exports = { overString, overCoast, go, toward };
if (require.main === module) (async () => {
  D.switchOn(true);
  if (has('read-off')) process.env.SWITCH_ON = 'GROWN.reefs';
  const sharp = require('sharp');
  const { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
  const { rgb } = require('../terrain-readable/film.cjs');
  const N = load(), id = arg('id', 's18p1'), { w } = worldOf(N, null, 0, id), S = Number(arg('scale', 2));
  const over = has('at') ? (() => { const g = D.unit(arg('at', '1,0,0').split(',').map(Number)); return { g, t: toward(g, [0.1, 1, 0.2]) }; })() : has('coast') ? overCoast(N, w) : overString(N, w, Number(arg('string', 0)), Number(arg('isle', 2)), Number(arg('back', 0)));
  let L = N;
  if (has('off')) { D.switchOn(false); L = load(); }
  if (L.Air?.EVENING !== undefined) L.Air.EVENING.on = false;
  const [W, H] = arg('size', '480x270').split('x').map(Number), views = arg('views', '2.2,1.4,1.12,1.03').split(',').map(Number), across = Number(arg('across', 2)), parts = [];
  for (const [k, away] of views.entries()) {
    let px;
    fly(L, { path: 'still', frames: 1, id, W, H, away, sunHigh: Number(arg('sun', 0.62)), clouds: has('clouds'), over }, (f) => { px = f.px.slice(); });
    parts.push({ input: rgb(px, W, H, S), raw: { width: W * S, height: H * S, channels: 3 }, left: (k % across) * (W * S + 6), top: Math.floor(k / across) * (H * S + 6) });
  }
  await sharp({ create: { width: across * (W * S + 6) - 6, height: Math.ceil(views.length / across) * (H * S + 6) - 6, channels: 3, background: '#fff' } }).composite(parts).png().toFile(process.argv[2]);
})();
