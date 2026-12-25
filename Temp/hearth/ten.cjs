/* HEARTH: many galaxies of a kind as OMEGA shows them, whole, for the eye. node Temp/hearth/ten.cjs <out.png> --kind spiral --nths 0,1,2 [--p 0.56] [--f 0.3] [--stages young,burning] [--by 3] */
'use strict';
const { side, dotOf, into, png, ROOT } = require('./kit.cjs'); const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const w = 384, h = 216, nths = opt('nths', '0').split(',').map(Number), all = new Uint32Array(w * h * nths.length), kind = opt('kind', 'spiral');
nths.forEach((nth, n) => { const me = side(ROOT, { hearth: true, f: Number(opt('f', 0.3)) }), g = into(me, dotOf(me, kind, nth, opt('stages', 'young,burning').split(','))), H = me.L('starfieldplus/hearth-live.ts'), W = me.L('starfieldplus/whereabouts.ts'), unit = me.L('cyclical/hearth-map.ts').unitOf(kind, g.portrait.radius); let k = 0;
  // In, till it begins to be handed over, and one roll out again.
  for (; k < 60 && H.outsideNow(kind, W.galaxyCameraOf(g), unit) >= 1; k += 1) { me.act('wheel-in'); for (let j = 0; j < 14; j += 1) me.step(); } for (let q = 0; q < Number(opt('out', 1)); q += 1) { me.act('wheel-out'); for (let j = 0; j < 14; j += 1) me.step(); } for (let j = 0; j < 160; j += 1) { me.step(); if (j % 10 === 0) me.draw(); } me.draw();
  const c = W.galaxyCameraOf(g); console.log(nth, me.state.seed, me.state.phase.place.stage, me.state.phase.place.age.toFixed(2), 'arms', JSON.stringify(me.L('cyclical/layout.ts').armsOf(kind, me.state.seed)).slice(0, 40), 'down', (Math.asin(c.y / Math.hypot(c.x, c.y, c.z)) * 57.3).toFixed(0), 'p', g.outer.p.toFixed(2)); all.set(me.px, n * w * h); });
png(process.argv[2], all, w, h * nths.length, Number(opt('by', 2)));
