/* DOTS AND GLOW, for the eye: galaxies out of the engine, two across, four at a time. node Temp/glow/look.cjs <out.png> --of 54@38,5979@38 [--up 38] [--glow 0.1,0.5: by hand] [--off] [--by 2] [--n 456] [--way left] [--window 384x216] */
'use strict';
const fs = require('node:fs'), { spawn } = require('node:child_process'), { at, lawOf, png, light, see } = require('./kit.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, [w, h] = opt('window', '384x216').split('x').map(Number), out = process.argv[2];
const jobs = opt('of').split(',').flatMap((o) => opt('glow', 'law').split(',').map((g) => [o, g]));
if (opt('one')) {
  const [o, g] = jobs[Number(opt('one'))], [patch, minute] = o.split('@').map(Number), m = Number(g), me = at(patch, minute, { w, h, n: Number(opt('n', 456)), up: Number(opt('up', 38)), glow: !process.argv.includes('--off'), mist: g === 'law' ? null : { gas: 0.1, dust: 0.3, glow: m }, away: opt('away') ? Number(opt('away')) : null });
  const D = me.L('starfieldplus/hearth-dots.ts').DOTS; for (const k of ['over', 'brightest', 'packed']) if (opt(k)) D[k] = Number(opt(k)); if (opt('room')) D.room = [0.06, Number(opt('room'))];
  if (opt('way')) { see(me, opt('way')); for (let k = 0; k < 50; k += 1) { me.step(); me.draw(); } }
  const px = me.draw(), l = lawOf(me); fs.writeFileSync(`${out}.${opt('one')}`, Buffer.from(px.buffer)); console.log(`${o} ${g}: ${me.kind}, law gas ${l.gas?.toFixed(3)} dust ${l.dust?.toFixed(3)} glow ${l.glow?.toFixed(3)}, light ${light(px, me.ground).toFixed(2)}, age ${(me.g.age ?? 0).toFixed(2)}`);
} else (async () => {
  const todo = jobs.map((_, n) => n); await Promise.all([0, 1, 2, 3].map(async () => { while (todo.length) { const n = todo.shift(); await new Promise((r) => spawn(process.execPath, [__filename, ...process.argv.slice(2), '--one', String(n)], { stdio: 'inherit' }).on('close', r)); } }));
  const rows = Math.ceil(jobs.length / 2), all = new Uint32Array(w * 2 * h * rows); jobs.forEach((_, n) => { const b = fs.readFileSync(`${out}.${n}`), px = new Uint32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); for (let y = 0; y < h; y += 1) all.set(px.subarray(y * w, (y + 1) * w), ((n >> 1) * h + y) * w * 2 + (n & 1) * w); fs.unlinkSync(`${out}.${n}`); }); png(out, all, w * 2, h * rows, Number(opt('by', 2)));
})();
