// DUNES (docs/lanes/dunes/): the bench. The ground's own code with GROWN.dunes on or off, places on sand worlds and eye worlds, and the picture tools of Temp/terrain-readable.
const path = require('node:path');
const sharp = require('sharp');
const R = require('../terrain-readable/lib.cjs');
const { makeLoader, TERRAIN } = require('../terrain-bake2/loader.cjs');
const TAU = Math.PI * 2;
const fine = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The code, with `on` for GROWN.dunes and plants [[file, from, to]]. */
function load({ on = true, plants = [], rev } = {}) {
  let get;
  const L = R.load({ rev, plants, more: (g) => { get = g; } });
  L.LIFE.GROWN.dunes = on;
  if (get !== undefined) { L.D = get(path.join(TERRAIN, 'dunes.ts')); if (rev === undefined) L.N = get(path.join(TERRAIN, 'grown', 'dunes.ts')); L.BI = get(path.join(TERRAIN, 'biome.ts')); L.HUE = get(path.join(TERRAIN, 'hue.ts')); }
  return L;
}
/** The first `most` worlds of a kind (not moons), made anew with the switch as it is. */
function worldsOf(L, kind, most) {
  const out = [];
  let nth = 0;
  for (const one of L.Bo.makeBodies(L.systems)) for (const b of one.bodies) {
    if (out.length >= most) return out;
    if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
    const w = L.T.makeWorld(b, one.suns[0]);
    if (w.kind === kind) out.push(Object.assign(w, { nth: nth++ }));
  }
  return out;
}
/** The share of sand at a place, as a tile has it (`sandOf` over the ground at BIOME_FOOTPRINT). */
function sandAt(L, w, q) {
  const h = L.T.sample(w, ...q, 0.004, true);
  const slope = L.BI.slopeOfOut() * (w.eight ? 3 : 1);
  L.T.climateAt(w, ...q, h);
  return L.D.sandOf(w, h, slope);
}
/** Places evenly over a world, in an order that jumps about. */
function* spread(L, n) { const p = L.T.fibonacci(n); for (let j = 0; j < n; j += 1) { const k = (j * 1597) % n; yield [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]]; } }
/** The way the wind blows at a place, along the ground; and across it. */
function windWay(L, w, q) { L.N.windAt(w, ...q); const W = L.N.WIND; const flat = (g) => { const out = g[0] * q[0] + g[1] * q[1] + g[2] * q[2]; return fine(g.map((v, i) => v - out * q[i])); }; return { dir: W[2], along: flat([W[6], W[7], W[8]].map((v) => v * (W[2] < 0 ? -1 : 1))), across: flat([W[9], W[10], W[11]]) }; }
const step = (q, e, d) => fine(q.map((v, i) => v + e[i] * d));
const png = (px, W, H, S, out) => { const { rgb } = require('../terrain-readable/film.cjs'); return sharp(rgb(px, W, H, S), { raw: { width: W * S, height: H * S, channels: 3 } }).png().toFile(out); };
module.exports = { ...R, load, worldsOf, sandAt, spread, windWay, step, fine, cross, png, TAU, makeLoader };
