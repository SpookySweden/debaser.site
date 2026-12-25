/* THE SHAPE AND THE FILLED SCREEN at growth 1 beside 2 (`+`: and drawn together). node --max-old-space-size=6000 Temp/ONE-MORE-ROLL/one-law.cjs <out> [--n 480] [--minute 27] [--grow 1,2] [--w 600] */
'use strict'; { const r = process.argv.indexOf('--reach'); if (r > 0) process.reach = process.argv[r + 1].split(':').map(Number); }
const K = require('../WEB-DEPTH/kit.cjs'), { lib, png, opt } = K, out = process.argv[2], n = Number(opt('n', 480)), minute = Number(opt('minute', 27)), w = Number(opt('w', 600)), h = Math.round(w * 323 / 600);
const { palette } = K.engine(), C = lib('cyclical/web-cloth.ts'), P = lib('cyclical/web-paint.ts'), E = lib('cyclical/web-eye.ts'), F = lib('cyclical/web-points-fast.ts'), M = lib('cyclical/web-moment.ts'), r = K.ripples(n), c = K.centre(n), px = new Uint32Array(w * h), ground = 0xff050703;
/** `2+`: growth 2, drawn together, as the page's own is. */
const grown = (r, g) => ({ ...r, amp: (r.amp * g) / K.lib('cyclical/web-cloth.ts').GROW }), steps = (on) => { const { reach } = K.lib('cyclical/web-gather.ts').TOGETHER; reach.splice(0, 9, ...(on ? process.reach ?? [3, 2] : [])); };
const clothOf = (g) => { steps(g.endsWith('+')); return C.clothAt(grown(r, parseFloat(g)), minute, c); };
const Q = lib('cyclical/web-points.ts'); for (const [k, v] of opt('set', '').split(',').filter(Boolean).map((x) => x.split('='))) [Q.FOLD, P.PAINT].find((o) => k in o)[k] = Number(v); const bright = Number(opt('light', 1)), tag = opt('tag', '');
for (const g of opt('grow', '1+,2+').split(',')) {
  const cloth = clothOf(g),  grains = F.pointsAll(cloth), caster = lib('cyclical/web-cast.ts').newCaster(); caster.hold(grains.map((x, level) => ({ grains: x, level, falling: P.fallingOf(x, c.middle, 1.3), late: false })));
  const shape = E.atShape(c.middle, 0.35, 0.21), fill = { at: [0.5, 0.25, -0.5 / E.lensFor(w, h) - 0.001], turn: 0, tip: 0, size: 0.5 / E.lensFor(w, h) };
  for (const [name, s] of [['shape', shape], ['fill', fill]]) { const go = () => caster.paint(px, w, h, 0, E.eyeOf(s, w, h), { ...E.lookOf(s, null, c.middle), ...(opt('budget', '') ? { budget: Number(opt('budget', 0)) } : {}) }, { light: M.scaleOf(r.amp).light * bright }, palette, ground, minute); go(); const ms = []; for (let k = 0; k < 40; k += 1) { const t = performance.now(); go(); ms.push(performance.now() - t); } ms.sort((a, b) => a - b); const d = `${go()} points, ${ms[20].toFixed(1)} ms`; png(`${out}/${name}-${g}${tag}.png`, px, w, h, 2); console.log(g, name, d, `size ${s.size.toFixed(2)}`); }
}
