/* Depth by itself, as the engine does it: what it settles on, how it goes there, what a turn does; stills of none, its own measure, too much; and what turning costs.
 *   node Temp/BLOCK/depth.cjs [--n 463] [--size 600x323] [--stills] [--film folder] [--time] */
'use strict';
const os = require('node:os');
if (os.hostname().toUpperCase() === 'SERVER') { console.log('NOT RUN: not on SERVER'); process.exit(2); }
const fs = require('node:fs');
const { block, png, sky } = require('./run.cjs');
const has = (k) => process.argv.includes(`--${k}`), opt = (k, o) => (has(k) ? process.argv[process.argv.indexOf(`--${k}`) + 1] : o);
const [w, h] = opt('size', '600x323').split('x').map(Number), n = Number(opt('n', 463)), ground = 0xff080606;
const e = block(), { B, BLOCK } = e, ms = () => Number(process.hrtime.bigint()) / 1e6;
const at = (minute) => { const run = sky(e, { f: minute / 60, n, w, h, ground, solids: [{ x0: 0, y0: h - 23, x1: w, y1: h }] }); run.step(2); run.act(BLOCK.on); run.step(110); const b = B.blockOf(run.state); return { run, b }; };
const turns = (b) => (b.bears === null ? '-' : [b.bears.rest, b.bears.turn].map((t) => (1 + t / e.L.HALF_CUT).toFixed(2)).join(' at rest, ') + ' turning');
for (const minute of opt('minutes', '8,15,27,36,44').split(',').map(Number)) {
  const { run, b } = at(minute), way = [];
  for (let k = 0; k < 720; k += 1) { run.step(1); run.draw(); if (k % 60 === 0) way.push(b.cuts.toFixed(2)); }
  console.log(`minute ${minute}, cycle ${n}, ${w} by ${h}: the picture bears ${turns(b)}; a second apart: ${way.join(' ')}`);
  if (has('stills')) { const kept = b.cuts; for (const [name, cuts] of [['none', 1], ['measure', kept], ['much', 12]]) { b.cuts = cuts; const bears = b.bears; b.bears = null; png(`Temp/shots/depth-${n}-${minute}-${name}.png`, run.draw(), w, h, 2, ground); b.bears = bears; } b.cuts = kept; }
  const turned = []; run.act(BLOCK.turn);
  for (let k = 0; k < 240; k += 1) { run.step(1); run.draw(); if (k % 40 === 0) turned.push(b.cuts.toFixed(2)); }
  run.act(BLOCK.turnStop); const after = [];
  for (let k = 0; k < 720; k += 1) { run.step(1); run.draw(); if (k % 90 === 0) after.push(b.cuts.toFixed(2)); }
  console.log(`  turned four seconds to ${b.angle.toFixed(0)}: ${turned.join(' ')}; let go, every second and a half: ${after.join(' ')}; then it bears ${turns(b)}`);
}
if (has('pays')) for (const [m, k] of [[8, 463], [15, 463], [27, 463], [36, 463], [44, 463], [50, 463], [27, 470], [44, 470]]) for (const turn of [0, 1]) {
  const run = sky(e, { f: m / 60, n: k, w, h, ground, solids: [{ x0: 0, y0: h - 23, x1: w, y1: h }] }), M = e.lib('cyclical/block-room.ts'); run.step(2); run.act(BLOCK.on); run.step(110); const b = B.blockOf(run.state);
  const go = (many) => { for (let i = 0; i < many; i += 1) { run.step(1); run.draw(); } };
  go(300); if (turn) { run.act(BLOCK.turn); go(turn * 200); run.act(BLOCK.turnStop); go(400); }
  const out = [], kept = M.MEASURE.pays; for (const pays of [0.005, 0.01, 0.02, 0.03, 0.04]) { M.MEASURE.pays = pays; b.unread = true; run.draw(); out.push([b.bears.rest, b.bears.turn].map((x) => (1 + x / e.L.HALF_CUT).toFixed(2)).join('/')); } M.MEASURE.pays = kept;
  console.log(`minute ${m} cycle ${k} at ${b.angle.toFixed(0)}: rest/turning when another cut must bring 0.5, 1, 2, 3, 4 in 100: ${out.join('  ')}`);
}
if (has('sizes')) {
  // What it bears in windows of other shapes, at other angles, and how full the map is there.
  for (const [sw, sh] of [[600, 323], [384, 216], [230, 223], [160, 120]]) for (const m of [15, 27, 36]) {
    const run = sky(e, { f: m / 60, n, w: sw, h: sh, ground, solids: [{ x0: 0, y0: sh - 23, x1: sw, y1: sh }] }); run.step(2); run.act(BLOCK.on); run.step(110); const b = B.blockOf(run.state), out = [];
    const full = run.draw().reduce((s, v) => s + (v !== 0 ? 1 : 0), 0) / sw / sh;
    const go = (many) => { for (let i = 0; i < many; i += 1) { run.step(1); run.draw(); } };
    go(60);
    for (let k = 0; k < 4; k += 1) { out.push(`${b.angle.toFixed(0)}: ${[b.bears.rest, b.bears.turn].map((t) => (1 + t / e.L.HALF_CUT).toFixed(2)).join('/')}`); run.act(BLOCK.turn); go(110); run.act(BLOCK.turnStop); go(260); }
    console.log(`minute ${m}, ${sw} by ${sh}, the map ${(100 * full).toFixed(0)} in 100 full: ${out.join('  ')}`);
  }
}
if (has('same')) {
  // The quick sweep against the careful one, cell for cell.
  const M = e.lib('cyclical/block-room.ts'); let [most, all] = [0, 0];
  for (const m of [15, 36]) { const { run, b } = at(m); for (const [angle, cuts] of [[12, 1], [49, 4], [90, 6.3], [200, 2.2], [300, 12]]) { Object.assign(b, { angle, cuts, off: 1, spin: 0, way: null }); const p = run.draw(); M.PUT.all = true; b.room.of = ''; Object.assign(b, { angle, cuts, off: 1 }); const q = run.draw(); M.PUT.all = false; b.room.of = ''; let d = 0; for (let i = 0; i < p.length; i += 1) if (p[i] !== q[i]) d += 1; most = Math.max(most, d); all += p.reduce((s, v) => s + (v !== 0 ? 1 : 0), 0); } }
  console.log(`minute same: quick and careful sweep differ in at most ${most} cells (${all} lit in all)`);
}
if (has('film')) {
  // Ten seconds: a second and a half at rest, six turning, two and a half at rest again. Raw, for ffmpeg.
  const out = opt('film'), slow = has('slow'), { run, b } = at(27); for (let k = 0; k < 600; k += 1) { run.step(1); run.draw(); }
  fs.mkdirSync(out, { recursive: true }); const fd = fs.openSync(`${out}/film.raw`, 'w'); const buf = Buffer.alloc(w * h * 4); let worst = 0;
  for (let k = 0; k < 300; k += 1) { if (slow) { /* (By itself: from the third second on it turns, quicker and quicker to nine degrees a second, and goes on.) */ b.auto = Math.min(9, Math.max(0, (k - 50) * 0.12)); for (let q = 0; q < 2; q += 1) { if (b.auto > 0) { b.turn = b.auto / 18; } run.step(1); } } else { if (k === 45) run.act(BLOCK.turn); if (k === 225) run.act(BLOCK.turnStop); run.step(2); } const px = run.draw(); for (let i = 0; i < px.length; i += 1) buf.writeUInt32LE((px[i] === 0 ? ground : px[i]) >>> 0, i * 4); fs.writeSync(fd, buf); worst = Math.max(worst, b.cuts); }
  fs.closeSync(fd); console.log(`film: 300 pictures, ${w} by ${h}, at most ${worst.toFixed(1)} cuts, turned to ${b.angle.toFixed(0)}`);
}
if (has('time')) {
  const { run, b } = at(27), mid = (l, s = 0.5) => [...l].sort((x, y) => x - y)[Math.floor(l.length * s)].toFixed(1);
  const time = (name, go) => { const took = []; for (let k = 0; k < 400; k += 1) { go(k); const t = ms(); run.step(1); run.draw(); if (k >= 120) took.push(ms() - t); } console.log(`| ${name} | ${mid(took)} | ${mid(took, 0.95)} | ${mid(took, 0.999)} |`); };
  for (let k = 0; k < 600; k += 1) { run.step(1); run.draw(); }
  e.made.quiet = true;
  console.log(`${w} by ${h}\n| | middle ms | 1 in 20 | the worst |\n|---|---|---|---|`);
  time(`at rest, at its measure (${b.cuts.toFixed(1)} cuts)`, () => undefined);
  run.act(BLOCK.turn); time('turning, at its measure', () => undefined); console.log(`(${b.cuts.toFixed(1)} cuts)`);
  time('turning, one cut only', () => { b.bears = null; b.cuts = 1; });
}
