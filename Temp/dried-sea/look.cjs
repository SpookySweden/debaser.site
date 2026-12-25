// Stills of the dried sea by the site's own ground code.  node Temp/dried-sea/look.cjs out.png --id s203p0 [--views 2.2,1.12,1.02,1.006,1.002] [--off] [--back 0.05] [--sun 0.62] [--clouds] [--size 480x270] [--scale 2] [--turn 0..3]
const D = require('./lib.cjs');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
D.switchOn(!process.argv.includes('--off'));
if (process.argv.includes('--read-off')) process.env.SWITCH_ON = process.env.SWITCH_ON.replace('READ.on', '');
const sharp = require('sharp');
const { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
const { rgb } = require('../terrain-readable/film.cjs');
/** Where to stand: on the mud `back` radians from the pool, looking over the salt at it. */
function placeBy(L, w, back = 0.1, turn = 0) {
  const c = D.shoreOf(L, w), B = L.G_BIOME;
  let best = null, top = 1e9;
  const pts = L.T.fibonacci(20000);
  for (let k = 0; k < 20000; k += 1) { const p = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; const d = Math.hypot(...p.map((v, i) => v - c[i])); if (d < top && [B.DEEP, B.SEA].includes(D.kindAt(L, w, p, 0.01)[0])) { top = d; best = p; } }
  const pool = best ?? c;
  const l = Math.hypot(pool[0], pool[2]), e = [pool[2] / l, 0, -pool[0] / l], n = [pool[1] * e[2], pool[2] * e[0] - pool[0] * e[2], -pool[1] * e[0]];
  const a = turn * 1.2, u = e.map((v, m) => v * Math.cos(a) + n[m] * Math.sin(a));
  const g = D.unit(pool.map((v, m) => v * Math.cos(back) + u[m] * Math.sin(back)));
  const dot = g.reduce((s, v, m) => s + v * pool[m], 0);
  return { g, t: D.unit(pool.map((v, m) => v - dot * g[m])) };
}
module.exports = { placeBy };
if (require.main === module) (async () => {
  const L = load({ plants: JSON.parse(arg('plants', '[]')) }), id = arg('id', 's203p0'), { w } = worldOf(L, null, 0, id), S = Number(arg('scale', 2));
  const [W, H] = arg('size', '480x270').split('x').map(Number), parts = [], views = arg('views', '2.2,1.12,1.02,1.006,1.002').split(',').map(Number), across = Number(arg('across', 2));
  // (Off, the pans are the same but the place is found by the world as it is with it on.)
  let place;
  if (process.argv.includes('--off')) { const was = process.env.SWITCH_ON; process.env.SWITCH_ON = `${was},GROWN.dry`; const N = load(); place = placeBy(N, worldOf(N, null, 0, id).w, Number(arg('back', 0.1)), Number(arg('turn', 0))); process.env.SWITCH_ON = was; } else place = placeBy(L, w, Number(arg('back', 0.1)), Number(arg('turn', 0)));
  for (const [k, away] of views.entries()) {
    let px;
    fly(L, { path: 'still', frames: Number(arg('frames', 1)), id, kind: 'salt', W, H, away, sunHigh: Number(arg('sun', 0.62)), clouds: process.argv.includes('--clouds'), over: place }, (f) => { px = f.px.slice(); });
    parts.push({ input: rgb(px, W, H, S), raw: { width: W * S, height: H * S, channels: 3 }, left: (k % across) * (W * S + 6), top: Math.floor(k / across) * (H * S + 6) });
  }
  const crop = arg('crop', null);
  if (crop !== null) { const [left, top, width, height] = crop.split(',').map(Number); await sharp(parts[0].input, { raw: parts[0].raw }).extract({ left, top, width, height }).resize(width * 3, height * 3, { kernel: 'nearest' }).png().toFile(process.argv[2]); return; }
  await sharp({ create: { width: across * (W * S + 6), height: Math.ceil(views.length / across) * (H * S + 6), channels: 3, background: '#fff' } }).composite(parts).png().toFile(process.argv[2]);
})();
