/*
 * THE CLAIM: in a cloud, light has a sun. A block built by hand (thin torn gas, a wall across it, one sun on its left) and a real cloud are asked, by what `look` and `paint` do.
 *   node Temp/NEBULA-LIGHT/pc.cjs --host gaming-pc --old <commit> -- ../NEBULA-LIGHT/claim.cjs [OLD]
 */
const path = require('node:path'), { loader } = require('../NEBULAE/loader.cjs'), { dyes } = require('../NEBULAE/png.cjs');
const L = loader(process.argv[2] ?? path.join(__dirname, '..', '..')), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), C = L.of('starfieldplus/nebula/march.ts'), K = L.of('starfieldplus/nebula/kept.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
let red = 0; const say = (ok, what) => { console.log(`${ok ? 'ok ' : 'RED'} ${what}`); if (!ok) red += 1; };
const N = 64, AGE = 0.5, told = C.newTold();
/** `gasAt(x)`: how much gas; `wall(x)`: whether it is still cold. */
const block = (lamps, gasAt, wall) => { const v = V.finish(V.makeVolume('birth', 1, (x, y, z) => (x * x + y * y + z * z < 0.9 ? gasAt(x) : 0), lamps, lamps, 11, N)); for (let n = 0; n < N ** 3; n += 1) { const x = (((n % N) + 0.5) / N) * 2 - 1; v.cells[n * 2 + 1] = Math.round((wall(x) ? 2 : 0.01) / V.FRONT_BY); v.straight[n] = 255; } V.finish(V.lightVolume(v, AGE)); return v; };
/** What a line up and down through x shows: its glow, and how hard (mean of nine lines). */
const at = (v, x, on = [true]) => { let glow = 0, hard = 0, most = 0; for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) { C.look(v, on, x + a * 0.03, 0.05 * b, -3, 0, 0, 1, 0.5, told); for (let n = 0; n < told.n; n += 1) { glow += told.slab[n].glow / 9; hard += (told.slab[n].glow * told.slab[n].hard) / 9; most = Math.max(most, told.slab[n].lit); } } return { glow, hard: glow > 0 ? hard / glow : 0, most }; };
const sun = (heat, power = 1) => [{ x: -0.6, y: 0, z: 0, heat, power }];
const thin = 0.25, wallAt = (x) => x > 0.05 && x < 0.3;
const open = block(sun(0.9), () => thin, () => false), shut = block(sun(0.9), (x) => (wallAt(x) ? 5 : thin), wallAt);
const [a, b, c] = [at(shut, -0.3).glow, at(open, 0.6).glow, at(shut, 0.6).glow];
say(c < 0.02 * a, `behind a wall it is dark: ${c.toFixed(4)} (before it ${a.toFixed(3)}; no wall ${b.toFixed(3)})`);
const thick = block(sun(0.9), (x) => (x > -0.25 && x < 0.1 ? 1.1 : thin), () => false), far = at(thick, 0.6).glow;
say(far < 0.5 * b, `light is spent once: with thick gas before it a place glows ${((100 * far) / b).toFixed(0)}% of what it did`);
const [warm, hot] = [at(block(sun(0.8, 2), () => thin, () => false), -0.35), at(block(sun(0.98), () => thin, () => false), -0.35)], hotFar = at(block(sun(0.98), () => 0.35, () => false), 0.3);
say(hot.hard > warm.hard + 0.25, `the hottest sun's heart is pale, a warm one's red: hard ${hot.hard.toFixed(2)} against ${warm.hard.toFixed(2)} (far from it in thicker gas: ${hotFar.hard.toFixed(2)})`);
/* a real cloud */
// (Every dot looked at: one that lies between two others takes after them, and may be brighter than its own sight wherever they are.)
K.ALIKE.light = 0;
const lamps = [{ x: 0.1, y: 0.2, z: 0, heat: 0.95, power: 1 }, { x: -0.35, y: -0.1, z: 0.2, heat: 0.85, power: 0.7 }, { x: 0.3, y: -0.2, z: -0.1, heat: 0.8, power: 0.5 }];
const D = dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))]));
// (Its light, and not its brightest colour: a dot that only turns warmer or bluer as a sun goes out has no more of it.)
const lum = (q) => (0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255)) / 255;
const paint = (v, on, layer, dots = 39) => { return [[0, 0.2, -1.9], [1.9, 0.2, 0], [0, 0.2, 1.9], [-1.9, 0.2, 0], [0, 1.9, 0.01], [0, -1.9, 0.01]].flatMap(([x, y, z]) => { const t = V.finish(K.paint([{ v, on, x, y, z }], K.outside(x, y, z, dots), { eye: Y.eyeOf(layer, palette), ground: E.pixel(3, 7, 5), expose: 1 })); return Array.from(t.over, (o, n) => { const s = (t.under[n] >>> 24) / 255; return o === 0 && t.under[n] === 0 ? 0 : lum(t.under[n] & 0xffffff) * (1 - s) + lum(o & 0xffffff) * s; }); }); };
for (const seed of [21, 8]) {
  const v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.5, lamps, long: 1.5, thick: 0.5, side: N }));
  const lit = (on) => { V.finish(V.lightVolume(v, AGE, (k) => on[k])); return paint(v, on, 'natural'); };
  const all = [true, true, true], whole = lit(all), arrives = Math.max(...Array.from({ length: v.lit.length / 2 }, (_, n) => v.lit[n * 2])) * C.LOOK.light;
  let above = 0; for (let j = -20; j <= 20; j += 1) for (let i = -20; i <= 20; i += 1) { C.look(v, all, i / 24, j / 24, -3, 0, 0, 1, 0.5, told); for (let n = 0; n < told.n; n += 1) above = Math.max(above, told.slab[n].lit / arrives); }
  say(above <= 1.001, `cloud ${seed}: no dust is brighter than the most light that arrives (${above.toFixed(2)} of it)`);
  for (const k of [0, 1, 2]) { const o = all.map((_, n) => n !== k), less = lit(o); let up = 0; whole.forEach((q, n) => { if (less[n] > q + 0.05) up += 1; }); say(up <= whole.filter((q) => q > 0).length * 0.002, `cloud ${seed}: sun ${k} out, ${up} dots brighter of ${whole.filter((q) => q > 0).length}`); }
  const none = [false, false, false]; lit(none); say(['natural', 'gases', 'heat'].every((l) => paint(v, none, l).every((q) => q === 0)), `cloud ${seed}: every sun out, black in NATURAL, GASES and HEAT`);
}
console.log(red === 0 ? 'ALL GREEN' : `${red} RED`); process.exit(red === 0 ? 0 : 1);
