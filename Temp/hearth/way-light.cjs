/*
 * HOW THE LIGHT GOES over from a way of seeing to what lies nearer, picture by picture (claim 4 of check-omega-hearth-ways.cjs, told in full): the greatest steps, how whole the galaxy is there, and what they are in light.
 *   node Temp/hearth/way-light.cjs [--root .] [--ways happening,gases]
 */
'use strict';
const path = require('node:path'), { see, met } = require('./ways-kit.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const me = met('spiral', undefined, { away: null }), g = me.g, H = me.L('starfieldplus/hearth-live.ts'), W = me.L('starfieldplus/whereabouts.ts'), unitOf = me.L('cyclical/hearth-map.ts').unitOf;
const wholeOf = () => (g.outer.p <= 0 ? 0 : H.outsideNow(g.portrait.field.kind, W.galaxyCameraOf(g), unitOf(g.portrait.field.kind, g.portrait.radius)));
const light = (px) => { let s = 0; for (const p of px) s += 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255); return (s / px.length / 255) * 100; };
for (const way of opt('ways', 'happening,gases,left').split(',')) {
  for (let k = 0; k < 40 && g.outer.p < 0.62; k += 1) { me.act('wheel-out'); for (let j = 0; j < 8; j += 1) me.step(); } see(me, way); for (let j = 0; j < 120; j += 1) { me.step(); me.draw(); }
  let was = light(me.draw()); const all = []; for (const [act, till] of [['wheel-in', () => g.outer.p > 0.12], ['wheel-out', () => g.outer.p < 0.62]]) for (let k = 0; k < 60 && till(); k += 1) { me.act(act); for (let j = 0; j < 9; j += 1) { me.step(); const l = light(me.draw()); all.push({ act, whole: wholeOf(), l, d: l - was }); was = l; } }
  const ls = all.map((a) => a.l), span = Math.max(...ls) - Math.min(...ls), from = all.filter((a) => a.whole > 0.1);
  console.log(`LIGHT ${path.basename(process.cwd())} ${way}: from ${Math.min(...ls).toFixed(3)} to ${Math.max(...ls).toFixed(3)}; greatest steps ${from.sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 5).map((a) => `${(100 * Math.abs(a.d) / span).toFixed(1)} (${a.act.slice(6)} at ${a.whole.toFixed(2)}, ${a.l.toFixed(3)})`).join(', ')}; before a tenth ${all.filter((a) => a.whole <= 0.1).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2).map((a) => `${(100 * Math.abs(a.d) / span).toFixed(1)} at ${a.whole.toFixed(2)}`).join(', ')}`);
}
