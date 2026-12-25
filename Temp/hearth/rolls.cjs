/* HEARTH: main beside HEARTH on the same rolls out of a galaxy, for the eye. node Temp/hearth/rolls.cjs <out.png> [--kind spiral] [--nth 0] [--f 0.3] [--every 2] [--by 2] [--from 8] [--to 26] */
'use strict';
const { side, dotOf, into, png, ROOT } = require('./kit.cjs'); const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const w = 384, h = 216, [from, to, every] = ['from', 'to', 'every'].map((n, k) => Number(opt(n, [8, 24, 2][k])));
const sides = [false, true].map((hearth) => { const me = side(ROOT, { hearth, f: Number(opt('f', 0.3)) }), g = into(me, dotOf(me, opt('kind', 'spiral'), Number(opt('nth', 0)), opt('stages', 'young,burning').split(','))), shots = []; if (hearth) { const p = me.state.phase.place; console.log(`seed ${me.state.seed} stage ${p.stage} age ${p.age.toFixed(2)}`); }
  for (let k = 0; k < 60 && g.outer.p > 0; k += 1) { me.act('wheel-in'); for (let j = 0; j < 6; j += 1) me.step(); } for (let j = 0; j < 100; j += 1) me.step();
  for (let k = 0; k <= to; k += 1) { me.act('wheel-out'); for (let j = 0; j < 10; j += 1) me.step(); if (me.state.rung !== 'galaxy') break; if (k >= from && (k - from) % every === 0) { for (let j = 0; j < 10; j += 1) { me.step(); } me.draw(); shots.push(Uint32Array.from(me.px)); if (hearth) { const c = me.L('starfieldplus/whereabouts.ts').galaxyCameraOf(g), u = me.L('cyclical/hearth-map.ts').unitOf(opt('kind', 'spiral'), g.portrait.radius); console.log(k, 'p', g.outer.p.toFixed(2), 'by', me.L('starfieldplus/hearth-live.ts').outsideNow(opt('kind', 'spiral'), c, u).toFixed(2)); } } }
  return shots; });
const rows = Math.min(...sides.map((s) => s.length)), all = new Uint32Array(2 * w * h * rows); for (let n = 0; n < rows; n += 1) sides.forEach((s, k) => { for (let y = 0; y < h; y += 1) all.set(s[n].subarray(y * w, y * w + w), ((n * h + y) * 2 + k) * w); });
png(process.argv[2], all, 2 * w, h * rows, Number(opt('by', 2)));
