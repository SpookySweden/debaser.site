/*
 * DECEMBER'S ARMS CLAIM 3, roll by roll: the same ride, and where the eye stands at each roll, how much of the picture the march has, and what the flat disc alone and the march alone give there.
 * `--bare`: no extra pictures for the two comparisons, which give slow work time to finish: the claim draws no such.
 * Run: node Temp/galaxies-alive/claim3.cjs [--nth 0] [--f 0.3] [--rolls 28]
 */
'use strict';
const path = require('node:path'), { side, dotOf, into } = require('../hearth/kit.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const HL = 'starfieldplus/hearth-live.ts';
const no = (why) => `return (globalThis.__why = '${why}', NO_WAY);`;
const BARE = argv.includes('--bare');
const plants = [
  [HL, 'if (map === null) return NO_WAY;', `if (map === null) ${no('sheet not made')}`],
  [HL, 'whole > 0 && deep > 0 && look.last > 0)) return NO_WAY;\n  if (ARMS.on && !cloudsReady', `whole > 0 && deep > 0 && look.last > 0)) ${no('march not ready')}\n  if (ARMS.on && !cloudsReady`],
  [HL, 'whole > 0 && deep > 0 && look.last > 0)) return NO_WAY;\n  if (ARMS.on && !(whole', `whole > 0 && deep > 0 && look.last > 0)) ${no('clouds not dealt')}\n  if (ARMS.on && !(whole`],
  [HL, '      const real = SUNS_REAL.on && way.there > 0', "      globalThis.__seen = { there: way.there, deep: globalThis.__deep ?? deep, marchDeep: way.deep, away: way.away, share, high: seen.y / own, far: Math.hypot(seen.x, seen.y, seen.z) / own, slant: Math.asin(Math.abs(seen.y) / Math.max(1e-9, Math.hypot(seen.x, seen.y, seen.z))) * 180 / Math.PI, size: own / unit };\n      const real = SUNS_REAL.on && way.there > 0"], [HL, 'const deep = way.there * (', 'const deep = globalThis.__deep ?? way.there * (']];
const me = side(ROOT, { hearth: true, w: 384, h: 216, f: Number(opt('--f', 0.3)), plants });
me.L('starfieldplus/posts.ts').POSTS.on = true; me.L('starfieldplus/arms.ts').ARMS.on = true;
const g = into(me, dotOf(me, 'spiral', Number(opt('--nth', 0)), ['young', 'burning'])), W = me.L('starfieldplus/whereabouts.ts'), N = me.L('starfieldplus/sun-now.ts'), R = g.portrait.radius, env = me.env;
const cam = () => W.galaxyCameraOf(g), far = () => { const c = cam(); return Math.hypot(c.x, c.y, c.z) / R; };
const roll = (way) => { me.act(way); for (let j = 0; j < 26; j += 1) { me.step(); if (j % 4 === 3) me.draw(); } me.draw(); };
env.pointer = { x: env.w / 2, y: env.h / 2, down: false };
for (let k = 0; k < 12 && far() < 2.5; k += 1) roll('wheel-out');
for (let k = 0; k < 120; k += 1) { me.step(); if (k % 4 === 0) me.draw(); }
let sun;
const aim = () => {
  const at = (s) => { const c = cam(), d = [s.x - c.x, s.y - c.y, s.z - c.z], q = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz; return q <= 0 ? null : [env.w / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) * c.focal) / q, env.h / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) * c.focal) / q]; };
  if (sun === undefined) { const l = g.systems.map((s, k) => [k, s]).filter(([k, s]) => { const r = Math.hypot(s.x, s.z) / R, q = N.sunHere(g, k); return r > 0.35 && r < 0.6 && Math.abs(s.y) / R < 0.01 && s.planets.length > 1 && (!q || (q.state === 'shining' && q.light > 0.5)) && at(s); }); sun = l[Math.floor(l.length * 0.7)]?.[0] ?? 0; }
  const p = at(g.systems[sun]); if (p) env.pointer = { x: p[0], y: p[1], down: false };
};
const light = () => { let s = 0; for (const q of me.px) { const p = q || me.ground; s += 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255) - 5; } return s / me.px.length; };
let was = null;
for (let n = 1; n <= Number(opt('--rolls', 28)); n += 1) {
  aim(); roll('wheel-in');
  const l = light(), s = { ...globalThis.__seen }, v = g.visit, goes = v ? v.heart ?? v.spot ?? g.systems[v.system] : null, c = cam();
  const what = !v ? 'nothing' : v.heart ? 'the heart' : v.spot ? 'an empty place' : `sun ${v.system}`;
  const alone = [];
  for (const deep of BARE ? [] : [0, 1]) { globalThis.__deep = deep; for (let j = 0; j < 6; j += 1) me.draw(); alone.push(light()); }
  delete globalThis.__deep; for (let j = 0; j < (BARE ? 0 : 6); j += 1) me.draw();
  const off = goes ? Math.hypot(goes.x - c.x, goes.y - c.y, goes.z - c.z) / R : NaN;
  console.log(`roll ${String(n).padStart(2)}: ${what}, ${off.toFixed(3)} off; size ${s.size?.toFixed(2)}; eye ${s.high?.toFixed(3)} over the disc, ${s.far?.toFixed(2)} out, slant ${s.slant?.toFixed(1)}; share ${s.share?.toFixed(2)}, march ${s.deep?.toFixed(2)} (its own ${s.marchDeep?.toFixed(2)}) | light ${l.toFixed(1)}${was > 4 && l < 0.8 * was ? ` FALLS to ${(l / was).toFixed(2)}` : ''} | there ${s.there?.toFixed(2)}${globalThis.__why ? `, turned down: ${globalThis.__why}` : ''}${BARE ? '' : ` | disc alone ${alone[0].toFixed(1)}, march alone ${alone[1].toFixed(1)}`}`);
  globalThis.__why = '';
  was = l;
}
