/*
 * THE WAY FROM THE MAP TO ONE GALAXY AS IT IS TODAY, one picture for each roll of the wheel, in and out: node Temp/WHOLE/seam-today.cjs <out folder> [--kind spiral] [--nth 0] [--f 0.3] [--stages young] [--from 6 (the map's zoom to begin at)] [--w 600 --h 323] [--end 145000 (light-years wide)]
 * The live engine itself, HEARTH's gas worked out here (`Temp/hearth/kit.cjs`). A line of figures for each: how wide the picture is, how much of it is lit, how large the galaxy stands.
 */
'use strict';
const { side, dotOf, png, ROOT } = require('../hearth/kit.cjs'), path = require('node:path'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const out = process.argv[2], w = Number(opt('w', 600)), h = Number(opt('h', 323)), kind = opt('kind', 'spiral'), f = Number(opt('f', 0.3)), end = Number(opt('end', 145000)), hour = opt('hour', '') === '' ? {} : { hour: Number(opt('hour')) };
const me = side(ROOT, { hearth: true, f, w, h, ...hour }), S = me.S, W = me.L('starfieldplus/whereabouts.ts'), LY = me.L('cyclical/layout.ts').LY_PER_UNIT, wide = me.L('cyclical/width-words.ts').widthLy, dot = dotOf(me, kind, Number(opt('nth', 0)), opt('stages', 'young,burning').split(','));
const place = me.O.dotPlace(me.state.cosmos, dot, me.v); console.log(`${kind} ${dot}, ${place.stage}, minute ${(f * 60).toFixed(0)}`);
me.env.pointer = { x: w / 2, y: h / 2 };
const cosmos = me.state.cosmos; S.centreOnDot(cosmos, dot, Number(opt('from', 6))); for (let k = 0; k < 40; k += 1) me.step();
const widthNow = () => { if (me.state.rung === 'galaxy') { const g = me.state.galaxy, c = W.galaxyCameraOf(g); return { ly: (w / c.focal) * Math.hypot(c.x, c.y, c.z) * LY, in: true, across: g.portrait.radius * 2 * LY }; } const { root } = me.state.cosmos; return { ly: (w / S.viewAt(w, h, root.cam, S.spreadOf(me.state.cosmos)).s) * wide(me.state.cosmos.rails.f), in: false, across: 0 }; };
let n = 0, was = 0; const shot = (way) => { const px = me.draw(), v = widthNow(); let lit = 0, all = 0; for (const p of px) { const g = 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255); if (g > 14) lit += 1; all += g; } const name = `${opt('name', kind)}-${way}-${String(n).padStart(2, '0')}`; png(path.join(out, `${name}.png`), px, w, h, 2); console.log(`${name}: ${v.in ? 'GALAXY' : 'map'} ${v.ly.toExponential(2)} light-years wide${was ? `, ${(was / v.ly).toFixed(2)} times nearer` : ''}, ${((100 * lit) / px.length).toFixed(1)} in 100 lit, light ${(all / px.length).toFixed(1)}${v.across ? `, the galaxy ${((w * v.across) / v.ly).toFixed(0)} cells` : ''}`); was = v.ly; n += 1; return v; };
const settle = () => { for (let k = 0; k < 50; k += 1) { me.step(); if (k % 10 === 0) me.draw(); } };
settle(); let v = shot('in'); for (let k = 0; k < 40 && !(v.in && v.ly < end); k += 1) { me.act('wheel-in'); settle(); if (me.state.rung !== 'galaxy' && v.ly / widthNow().ly < 1.02) for (let j = 0; j < 400 && me.state.rung !== 'galaxy'; j += 1) { me.step(); me.draw(); } settle(); v = shot('in'); }
for (let k = 0; k < 30 && (v.in || k < 3); k += 1) { me.act('wheel-out'); settle(); settle(); v = shot('out'); }
