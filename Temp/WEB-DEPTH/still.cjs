/* Stills and times of the web, in plain node. node Temp/WEB-DEPTH/still.cjs <out> [--minute 27] [--views shape,fill,room] [--turn 0] [--set gain=1.2] [--w 384] [--by 4] [--time 1] */
'use strict';
const { lib, png, engine, opt, centre, grains } = require('./kit.cjs');
const n = Number(opt('n', 456)), P = lib('cyclical/web-paint.ts'), minute = Number(opt('minute', 27)), w = Number(opt('w', 384)), h = Math.round(w * 9 / 16), by = Number(opt('by', 4)), out = process.argv[2];
for (const [k, v] of String(opt('set', '')).split(',').filter(Boolean).map((s) => s.split('='))) P.PAINT[k] = Number(v);
const { palette } = engine(), c = centre(n), g = grains(n, minute), shown = g.map((r, k) => ({ grains: r, level: k, falling: P.fallingOf(r, c.place, 1.3), late: false })), C = lib('cyclical/web-cast.ts'), ground = ((255 << 24) | (5 << 16) | (7 << 8) | 3) >>> 0;
const scale = { thick: Number(opt('thick', 5.5)), hot: Number(opt('hot', -5.5)) }, turn = Number(opt('turn', 20)) * Math.PI / 180, tip = Number(opt('tip', 12)) * Math.PI / 180;
const block = [0.5 + 4 * Math.round((c.place[0] - 0.5) / 4), 0.25 + 4 * Math.round((c.place[1] - 0.25) / 4), 4 * Math.round(c.place[2] / 4)];
const VIEWS = {
  shape: { to: c.place, away: Number(opt('away', 7)), look: { about: c.place, open: 0, near: 0.5, clear: 1, haze: 7, from: 6, cut: null } },
  fill: { to: block, away: 2.2, look: { about: block, open: 1, near: 0.6, clear: 1.7, haze: 1.5, from: 1.6, cut: null } },
  room: { to: block, away: 0.62, look: { about: block, open: 1, near: 0.1, clear: 0.34, haze: 0.6, from: 0.4, cut: null } },
};
const caster = opt('plain', '') ? C.plainCaster() : C.newCaster(); caster.hold(shown); if (!caster.kernel) console.log('(without the kernel)');
const px = new Uint32Array(w * h);
for (const v of opt('views', 'shape,fill,room').split(',')) {
  const V = VIEWS[v]; const one = (t) => { return caster.paint(px, w, h, 0, P.eyeAt(V.to, V.away, t, tip, 0.42), V.look, scale, palette, ground, minute); };
  if (opt('time', '')) { const ms = []; let d = 0; for (let k = 0; k < 90; k += 1) { const a = performance.now(); d = one(turn + k * 0.02); ms.push(performance.now() - a); } ms.splice(0, 30); ms.sort((a, b) => a - b); console.log(`${v}: ${d} grains, ${ms[30].toFixed(1)} ms middle, ${ms[57].toFixed(1)} one in twenty`); }
  one(turn); png(`${out}/${v}-${minute}.png`, px, w, h, by);
}
