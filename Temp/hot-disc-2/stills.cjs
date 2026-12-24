/*
 * HOT DISC 2's stills, 480 x 270 cells of 4 pixels: SLABS (`main` before HOT DISC) · HOT DISC · THIS, the ten views of docs/lanes/hot-disc/, each on the brown page and on near-black (`--pages brown,black,light`). Into docs/lanes/hot-disc-2/.
 *   node Temp/hot-disc-2/stills.cjs [--only 03,05] [--deep] [--out folder] [--this]     --deep: three strengths of THIS instead (views 03, 05, 08)     --this: THIS alone, for looking
 */
const fs = require('node:fs');
const path = require('node:path');
const K = require('../hot-disc/kit.cjs');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const deep = process.argv.includes('--deep');
const OUT = arg('--out', path.join(K.ROOT, 'docs', 'lanes', 'hot-disc-2'));
const HOT = K.read(path.join(__dirname, '..', 'hot-disc', 'grand-hot.ts.txt'));
const [SMALL, MIDDLING, GIANT] = [12944, 17505, 11506];
const STILLS = [
  ['01-giant-brown-from-umtov-17', GIANT, 'brown', { star: 'UMTOV-17' }],
  ['02-giant-brown-arrived', GIANT, 'brown', { zoom: 1 }],
  ['03-giant-brown-its-disc', GIANT, 'brown', { zoom: 0.5 }],
  ['04-giant-brown-beside', GIANT, 'brown', { zoom: 0.6, turn: 1.6, pitch: -0.05 }],
  ['05-giant-brown-close', GIANT, 'brown', { zoom: 0.2 }],
  ['06-giant-black-its-disc', GIANT, 'black', { zoom: 0.5 }],
  ['07-middling-brown-its-disc', MIDDLING, 'brown', { zoom: 0.45, turn: 0.9, pitch: -0.3 }],
  ['08-middling-light-its-disc', MIDDLING, 'light', { zoom: 0.5 }],
  ['09-small-black-its-disc', SMALL, 'black', { zoom: 0.6, turn: 1, pitch: -0.2 }],
  ['10-small-light-from-afar', SMALL, 'light', { zoom: 1.6 }],
];
/** One view drawn by the code with `text` in place of `grand.ts`; `lanes` over its `LANES`. */
function still(text, [, dot, page, at], lanes, size = {}) {
  const p = K.into(K.load(text), { dot, page, ...size });
  if (p.grand.LANES) Object.assign(p.grand.LANES, lanes);
  if (at.star) {
    const k = p.sky.systems.findIndex((s) => s.name === at.star);
    if (k < 0) throw new Error('no star ' + at.star);
    p.SP.goTo(p.sky, k, p.gv());
    p.skip(700);
    const s = p.sky.systems[k], h = p.sky.holes.find((q) => q.giant);
    Object.assign(p.sky.visit, { yaw: Math.atan2(h.x - s.x, h.z - s.z), pitch: Math.atan2(h.y - s.y, Math.hypot(h.x - s.x, h.z - s.z)) });
    p.skip(3);
    p.draw();
  } else {
    K.toHeart(p);
    K.stand(p, at.zoom, p.sky.visit.yaw + (at.turn ?? 0), at.pitch);
  }
  // (Stood there a second: what a jump into the view leaves behind, the afterglow of where it came from, lay over the disc in blocks.)
  for (let k = 0; k < 60; k += 1) { p.skip(1); p.draw(); }
  return p;
}
module.exports = { STILLS, still, HOT };
if (require.main === module) (async () => {
  const only = arg('--only', deep ? '03,05,08' : '').split(',');
  fs.mkdirSync(OUT, { recursive: true });
  // (Each view on the brown page and on near-black; and on the light one, where the view was one of those.)
  const pages = arg('--pages', '').split(',').filter(Boolean);
  const every = STILLS.filter(([n]) => only.some((o) => n.startsWith(o))).flatMap(([n, dot, own, at]) => (deep || process.argv.includes('--this') ? [own] : pages.length ? pages : own === 'light' ? ['brown', 'black', 'light'] : ['brown', 'black']).map((page) => [n.replace(`-${own}`, '') + `-on-${page}`, dot, page, at]));
  for (const one of every) {
    const all = deep ? [0.6, 1, 1.5].map((d) => still(undefined, one, { deep: d })) : process.argv.includes('--this') ? [still(undefined, one)] : [K.BEFORE, HOT, undefined].map((t) => still(t, one));
    await K.save(path.join(OUT, one[0] + (deep ? '-three-strengths' : '') + '.png'), all.map((p) => p.shown()), all[0].w, all[0].h, 4);
    console.log(one[0]);
  }
})();
