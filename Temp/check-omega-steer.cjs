/**
 * SOMETHING TO STEER BY (docs/lanes/the-sky/FEEDBACK.md, 26 December, 00:49Z): on the last way to a sun in a galaxy's disc the galaxy's own suns lay evenly over the window, like snow. They lie along its disc (`light-stays.ts` STAYS.flat).
 *   1 near a sun, seen level, the suns within 10 degrees of the disc's plane give at least 1.5 times as much light a cell, beside those over 25 degrees off it, as they would without the law
 *   2 ...and all of them together as much light as without it, from 0.75 to 1.35 times
 *   3 far off (`level` 0) nothing is other than without it, to the dot
 *   4 the kernel and the page's own way lay the same suns: of 1,000 lit cells at most 5 other
 * Run: node Temp/check-omega-steer.cjs [--say]        --plants: each planted fault must be caught
 */
const assert = require('node:assert/strict'), path = require('node:path'), { spawnSync } = require('node:child_process'), { side, dotOf, into, ROOT } = require('./hearth/kit.cjs'), LS = 'starfieldplus/light-stays.ts', LIVE = 'starfieldplus/hearth-live.ts', opt = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const PLANTS = {
  even: [LS, 'beside: 0.35, along: 2.2', 'beside: 1, along: 1', '1'],
  weak: [LS, 'beside: 0.35, along: 2.2', 'beside: 0.1, along: 0.8', '2'],
  untold: [LS, 'v.say.set([level, STAYS.flat.beside', 'v.say.set([0.6, STAYS.flat.beside', '3'],
  other: [LS, '(along - beside) * inPlane * inPlane)', '(along - beside) * inPlane)', '4'],
};
if (process.argv.includes('--plants')) { let bad = 0; for (const [name, p] of Object.entries(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), ok = r.stderr.includes(`ERR_ASSERTION]: ${p[3]} `); bad += ok ? 0 : 1; console.log(`${ok ? 'caught' : 'MISSED'} ${name}: ${(/ERR_ASSERTION\]: (.*)/.exec(r.stderr)?.[1] ?? r.stdout + r.stderr.slice(0, 300)).slice(0, 150)}`); } process.exit(bad); }
const w = 384, h = 216, me = side(ROOT, { hearth: true, w, h, f: 0.42, plants: opt('--plant') === null ? [] : [PLANTS[opt('--plant')].slice(0, 3)] }), M = me.L(LS);
me.act(me.L('starfieldplus/arms.ts').ARMS_ON); while (!me.L('starfieldplus/posts-haze.ts').foldsAhead());
// What the page asks of it, taken as it comes, some way into the galaxy.
let asked = null; const own = M.drawStays; M.drawStays = (...a) => { asked = a; own(...a); };
const g = into(me, dotOf(me, 'spiral', 1, ['burning', 'young'])); me.env.pointer = { x: w / 2, y: h / 2, down: false };
for (let k = 0; k < 16 && asked === null; k += 1) { me.act('wheel-in'); for (let j = 0; j < 40; j += 1) { me.step(); if (j % 4 === 3) me.draw(); } }
assert.ok(asked, '0 the suns were never asked for');
const [, , , camera, unit, crowds, inks, cools, ownHeat, , ground] = asked, light = (p) => (p === 0 ? 0 : (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255));
/** Level, from beside a sun in the disc half way out, all suns alone on black. */
function lay(level, turn, kernel = true) {
  const at = { x: 0.45 * unit, y: 0.002 * unit, z: 0.1 * unit, fx: Math.sin(turn), fy: 0, fz: Math.cos(turn), rx: Math.cos(turn), ry: 0, rz: -Math.sin(turn), ux: 0, uy: 1, uz: 0, focal: w * 0.5 }, px = new Uint32Array(w * h);
  M.staysByPage.on = !kernel;
  own(px, w, h, { ...camera, ...at }, unit, crowds, inks, cools, ownHeat, 1.6, ground, level); own(px.fill(0), w, h, { ...camera, ...at }, unit, crowds, inks, cools, ownHeat, 1.6, ground, level);
  return px;
}
const by = (px) => { const s = { in: 0, nIn: 0, off: 0, nOff: 0, all: 0 }; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const up = Math.abs(Math.atan2(h / 2 - y, Math.hypot(w * 0.5, x - w / 2))) * 57.3, l = light(px[y * w + x]); s.all += l; if (up < 10) { s.in += l; s.nIn += 1; } else if (up > 25) { s.off += l; s.nOff += 1; } } return { ...s, times: s.in / s.nIn / Math.max(1e-6, s.off / s.nOff) }; };
let [with_, without] = [{ in: 0, off: 0, all: 0 }, { in: 0, off: 0, all: 0 }], [other, lit] = [0, 0];
for (const turn of [0, 1.3, 2.6, 3.9, 5.2]) {
  const [a, b, p] = [lay(1, turn), lay(0, turn), lay(1, turn, false)], [x, y] = [by(a), by(b)];
  for (const [to, from] of [[with_, x], [without, y]]) { to.in += from.in / from.nIn; to.off += from.off / from.nOff; to.all += from.all; }
  for (let i = 0; i < a.length; i += 1) { if (a[i] !== 0 || p[i] !== 0) lit += 1; if (a[i] !== p[i]) other += 1; }
  M.STAYS.flat.beside = 1; const was = { ...M.STAYS.flat }; M.STAYS.flat.along = 1; const bare = lay(1, turn); Object.assign(M.STAYS.flat, was, { beside: opt('--plant') === 'even' ? 1 : opt('--plant') === 'weak' ? 0.1 : 0.35 }); void was;
  let far = 0; for (let i = 0; i < b.length; i += 1) if (b[i] !== bare[i]) far += 1; assert.ok(lit > 200, `0 (${lit} cells lit)`); assert.equal(far, 0, `3 far off ${far} cells are other than without the law`);
}
const gain = (with_.in / with_.off) / (without.in / without.off), all = with_.all / without.all;
if (process.argv.includes('--say')) console.log({ gain, all, before: without.in / without.off, now: with_.in / with_.off, other, lit });
assert.ok(gain >= 1.5, `1 along the disc only ${gain.toFixed(2)} times as thick, beside what is off it, as without the law`);
assert.ok(all > 0.75 && all < 1.35, `2 all the suns together give ${all.toFixed(2)} of the light they gave`);
assert.ok(other <= lit * 0.005, `4 ${other} of ${lit} lit cells are other by the page's own way`);
console.log(`ok   along the disc ${(with_.in / with_.off).toFixed(2)} times as bright a cell as off it, ${(without.in / without.off).toFixed(2)} without the law; all together ${all.toFixed(2)} of the light; ${other} of ${lit} lit cells other by the page's own way`);
