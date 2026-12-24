/*
 * THE WHOLE, a bench: works a cycle's fabric out and keeps it as maps (log2, 16 bits a square), for `paint.cjs` to colour.
 *   node Temp/WHOLE/make.cjs <out folder> [--n 456] [--dots 2048] [--hours 5,15,27,40,47] [--w 1200] [--more 1] [--from 40] [--windows name:cx:cy:span,...]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const B = require('./fabric.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], n = Number(opt('n', 456)), NX = Number(opt('dots', 2048)), w = Number(opt('w', 1200));
const hours = opt('hours', '5,15,27,40,47').split(',').map(Number), windows = opt('windows', '').split(',').filter(Boolean).map((s) => { const [name, cx, cy, span] = s.split(':'); return { name, cx: +cx, cy: +cy, span: +span }; });
fs.mkdirSync(out, { recursive: true });

/** A map as 16 bits a square: log2, from 2^-20 to 2^20. */
function keep(name, map) {
  const all = Buffer.alloc(8 + map.w * map.h * 8);
  all.writeUInt32LE(map.w, 0); all.writeUInt32LE(map.h, 4);
  ['mass', 'heat', 'light', 'left'].forEach((k, q) => { const a = map[k]; for (let i = 0; i < a.length; i += 1) all.writeUInt16LE(a[i] <= 0 ? 0 : Math.max(1, Math.min(65535, Math.round((Math.log2(a[i]) + 20) * 1638))), 8 + (q * a.length + i) * 2); });
  fs.writeFileSync(path.join(out, `${name}.map.gz`), zlib.gzipSync(all, { level: 5 }));
}
const t0 = Date.now(), say = (s) => console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${s}`);
const cycle = B.R.makeCycle(0, n);
say(`cycle ${n} made: ${cycle.goo.n} dark dots, ${cycle.matter.n} galaxies, ${cycle.holes.length} holes`);
const own = process.argv.includes('--own');
B.KNOT.on = !process.argv.includes('--flat'); B.KNOT.draw = Number(opt('draw', B.KNOT.draw)); B.KNOT.power = Number(opt('power', B.KNOT.power));
const fs_ = hours.map((m) => m / 60), gain = Number(opt('gain', 1)), early = Number(opt('early', 0)), when = fs_.map((f) => gain * (early + (1 - early) * B.C.growthAt(f)));
// How far the site's own places (each stops where it first folds) are from those that fall by their own weight, at each hour.
B.gather(cycle, { NX, when, hairs: { only: own, more: Number(opt('more', 1)), from: Number(opt('from', 40)) }, steps: Number(opt('steps', 60)), stick: Number(opt('stick', 0)), cool: Number(opt('cool', 0.5)) }, (k, fallen) => {
  // `--own`: the finest ripples alone have gathered it, and the map's own law puts it in its place.
  const dots = own ? B.onTheMap(cycle, fallen, process.argv.includes('--soft') ? when[k] : B.C.growthAt(fs_[k])) : fallen;
  const f = fs_[k], name = `n${n}-m${String(hours[k]).padStart(2, '0')}`, what = B.carried(cycle, f, dots.NX, dots.NY);
  if (own && opt('reach', '')) { const from = Date.now(); B.drawTogether(dots, { ...B.DRAW, grid: Number(opt('grid', 512)), reach: opt('reach', '').split('-').map(Number), gain: Number(opt('pull', 0.8)), keep: Number(opt('keep', 0.33)) }); say(`drawn together in ${Date.now() - from} ms`); }
  say(`minute ${hours[k]}: growth ${when[k].toFixed(3)}`);
  const s = B.R.stateAt(cycle, f), { goo } = cycle, rx = B.reader, off = [];
  for (let i = 0; i < goo.n; i += 7) { const c = Math.floor((goo.qx[i] / B.W) * dots.NX) % dots.NX, r = Math.floor((goo.qy[i] / B.H) * dots.NY) % dots.NY, j = r * dots.NX + c; off.push(Math.hypot(B.near(dots.x[j] - s.gooX[i], B.W), B.near(dots.y[j] - s.gooY[i], B.H))); }
  void rx; off.sort((a, b) => a - b);
  // And if the map's own law were given the same gentler growth: the same dots, by the site's sums, against the fabric's.
  { const even = { NX: dots.NX, NY: dots.NY, x: Float32Array.from(dots.x, (_, i) => ((i % dots.NX) + 0.5) / dots.NX), y: Float32Array.from(dots.y, (_, i) => (((i / dots.NX) | 0) + 0.5) / dots.NY * 0.5) }, near = [];
    for (const by of [0.6, 1, 1.5]) { const m = B.onTheMap(cycle, even, by * when[k]), a = []; for (let i = 0; i < dots.x.length; i += 13) a.push(Math.hypot(B.near(dots.x[i] - m.x[i], B.W), B.near(dots.y[i] - m.y[i], B.H))); a.sort((p, q) => p - q); near.push(`${by} of it: ${(100 * a[a.length >> 1]).toFixed(2)} (nine in ten ${(100 * a[(a.length * 0.9) | 0]).toFixed(2)})`); }
    say(`  against the map's own law at the fabric's gentler growth, half within, in hundredths of the width: ${near.join(' · ')}`); }
  say(`  against the map's own places: half within ${(100 * off[off.length >> 1]).toFixed(2)} hundredths of the width, nine in ten within ${(100 * off[(off.length * 0.9) | 0]).toFixed(2)}`);
  keep(name, B.lay(dots, what, w, w / 2));
  for (const v of windows) keep(`${name}-${v.name}`, B.lay(dots, what, w, Math.round((w * 9) / 16), v));
  say('  laid');
});
