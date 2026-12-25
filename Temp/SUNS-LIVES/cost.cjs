/** What suns' lives cost a whole picture of a busy young galaxy, against the switch off, in turns so a busy machine weighs on both alike. On the laptop or the PC, never SERVER. node Temp/SUNS-LIVES/cost.cjs */
const { load } = require('../SPARKLE/kit.cjs');
const { galaxy, enter } = require('../SPARKLE/sky.cjs');
const K = load(undefined, 'now'), N = K.at('starfieldplus/sun-now'), E = K.at('starfieldplus/draw-ends');
const of = galaxy(K);
const mid = (a) => a.slice().sort((p, q) => p - q)[a.length >> 1], high = (a) => a.slice().sort((p, q) => p - q)[Math.floor(a.length * 0.95)];
for (const [name, view, zoom, at] of [['the galaxy whole, minute 20.5', 'whole', 0.57, 20.5], ['among its suns, minute 21', 'within', 0.3, 21], ['by one sun, minute 21', 'within', 0.02, 21], ['among its suns, minute 23', 'within', 0.15, 23]]) {
  const sides = [false, true].map((on) => { N.SUNS_LIVE.on = on; return { on, ms: [], shells: 0, v: enter(K, { dot: of.dot, at, w: 320, h: 180, view, zoom, warm: 10 }) }; });
  for (let turn = 0; turn < 6; turn += 1) for (const s of sides) { N.SUNS_LIVE.on = s.on; for (let k = 0; k < 14; k += 1) { const t = process.hrtime.bigint(); s.v.frame(); if (k >= 4) s.ms.push(Number(process.hrtime.bigint() - t) / 1e6); s.shells = Math.max(s.shells, E.endsDrawn.shells); } }
  const [off, on] = sides;
  console.log(`${name}: off ${mid(off.ms).toFixed(1)} ms (worst twentieth ${high(off.ms).toFixed(1)}), on ${mid(on.ms).toFixed(1)} (${high(on.ms).toFixed(1)}); shells at once ${on.shells}  [step x2 and picture, DOT 6 at 1080p]`);
}
