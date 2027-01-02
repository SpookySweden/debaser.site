/*
 * GALAXIES THAT LIVE, its slow pictures: every picture of a roll out of a galaxy that took long, and what of the galaxy's own work was in it (each part with all it calls).
 * Run: node Temp/galaxies-alive/slow.cjs [--f 0.31 --nth 5 --rolls 12 --over 16] [--off]
 */
'use strict';
const path = require('node:path'), { side, into } = require('../hearth/kit.cjs'), { dotBy } = require('./stills.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const me = side(ROOT, { f: Number(opt('--f', 0.31)), hour: 900, w: 600, h: 323, hearth: true }), over = Number(opt('--over', 16)), spent = new Map();
me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = !argv.includes('--off');
for (const file of ['starfieldplus/hearth-live.ts', 'starfieldplus/hearth-suns.ts', 'starfieldplus/hearth-dots.ts', 'starfieldplus/hearth.ts', 'cyclical/form-map.ts', 'cyclical/form-field.ts', 'cyclical/hearth-map.ts', 'starfieldplus/body.ts', 'starfieldplus/draw-systems.ts', 'starfieldplus/draw-gas.ts', 'starfieldplus/draw-last.ts']) {
  const M = me.L(file); for (const [name, own] of Object.entries(M)) if (typeof own === 'function' && !/Steps$|^ready/.test(name)) try { M[name] = (...a) => { const t = performance.now(); try { return own(...a); } finally { spent.set(name, (spent.get(name) ?? 0) + performance.now() - t); } }; } catch { /* (One that can't be wrapped is left out.) */ }
}
for (let k = 0; k < 4; k += 1) { me.step(); me.draw(); }
into(me, dotBy(me, 'spiral', Number(opt('--nth', 5))));
let [all, slow] = [0, 0];
for (let roll = 1; roll <= Number(opt('--rolls', 12)); roll += 1) { me.act('wheel-in'); for (let j = 0; j < 50; j += 1) {
  me.step(); spent.clear(); const t = performance.now(); me.draw(); const took = performance.now() - t; all += 1;
  if (took > over) { slow += 1; console.log(`a picture: roll ${roll} picture ${j}: ${took.toFixed(0)} ms: ${[...spent].filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([n, v]) => `${n} ${v.toFixed(0)}`).join(', ')}`); }
} }
console.log(`a picture over ${over} ms: ${slow} of ${all}`);
