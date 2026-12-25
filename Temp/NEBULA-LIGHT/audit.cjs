/*
 * NEBULA LIGHT, the audit: what in a cloud glows or darkens with no sun that could have done it. Asks the code itself, place by place.
 *   node Temp/NEBULA-LIGHT/pc.cjs --host gaming-pc -- ../NEBULA-LIGHT/audit.cjs
 */
const path = require('node:path');
const { loader } = require('../NEBULAE/loader.cjs'), { dyes } = require('../NEBULAE/png.cjs');
const L = loader(process.argv[2] ?? path.join(__dirname, '..', '..')), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), K = L.of('starfieldplus/nebula/kept.ts'), C = L.of('starfieldplus/nebula/march.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const D = dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))])), inks = { eye: Y.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
const lamps = [{ x: 0.1, y: 0.2, z: 0, heat: 0.95, power: 1 }, { x: -0.35, y: -0.1, z: 0.2, heat: 0.85, power: 0.7 }, { x: 0.3, y: -0.2, z: -0.1, heat: 0.8, power: 0.5 }];
const AGE = 0.5, sees = [[0, 0.2, -1.9], [1.9, 0.2, 0], [0, 0.2, 1.9], [-1.9, 0.2, 0], [0, 1.9, 0.01], [0, -1.9, 0.01]];
/** How much dust lies straight between two places. */
const between = (v, a, b) => { const d = b.map((q, i) => q - a[i]), l = Math.hypot(...d), n = Math.max(4, Math.ceil(l * 64)); let s = 0; const gas = v.plain ??= V.plainly(v, false), front = v.fronts ??= V.plainly(v, true); for (let k = 0; k < n; k += 1) { const t = (k + 0.5) / n, p = a.map((q, i) => q + d[i] * t); s += (V.sample(gas, v.n, ...p) * V.coldOf(V.sample(front, v.n, ...p), v.age) * l) / n; } return s * v.dust; };
const paint = (v, on, eye, dots = 120, layer = 'natural') => V.finish(K.paint([{ v, on, x: eye[0], y: eye[1], z: eye[2] }], K.outside(...eye, dots), { ...inks, eye: Y.eyeOf(layer, palette) }));
const lum = (c) => (Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255)) / 255;
/** A dot's light: of its two inks, by the share of each. */
const lightOf = (t) => Array.from(t.over, (o, n) => { const s = (t.under[n] >>> 24) / 255; const a = lum(t.under[n] & 0xffffff), b = lum(o & 0xffffff); return o === 0 && t.under[n] === 0 ? 0 : a * (1 - s) + b * s; });
const pct = (a, b) => `${((100 * a) / Math.max(1e-9, b)).toFixed(1)}%`;
for (const seed of [8, 21, 3]) {
  const v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.5, lamps, long: 1.5, thick: 0.5, side: 96 }));
  const light = (on) => V.finish(V.lightVolume(v, AGE, (k) => on[k]));
  console.log(`\nCLOUD ${seed}`);
  // 1. Every sun off.
  const none = [false, false, false]; light(none);
  let dark = 0; for (const e of sees) dark += lightOf(paint(v, none, e)).filter((q) => q > 0).length;
  console.log(`1. every sun off: ${dark} dots still lit, over six sides`);
  // 2. Torn gas that glows where no sun can be seen from.
  const on = [true, true, true]; light(on);
  let [all, hidden, deep] = [0, 0, 0];
  let s = 5; const random = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let n = 0; n < 40000; n += 1) {
    const p = [0, 0, 0].map(() => random() * 1.9 - 0.95); if (Math.hypot(...p) > 0.95) continue;
    const torn = V.sample(v.torn, v.m, ...p); if (torn < V.LEAST_TORN) continue;
    const near = lamps.reduce((q, l) => q + (l.power / ((p[0] - l.x) ** 2 + (p[1] - l.y) ** 2 + (p[2] - l.z) ** 2 + 0.05)), 0);
    const glow = torn * torn * Math.min(1.5, near * 0.33); all += glow;
    const least = Math.min(...lamps.map((l) => between(v, [l.x, l.y, l.z], p)));
    if (least > 1.5) hidden += glow; if (least > 4) deep += glow;
  }
  console.log(`2. of the glow of the hollows, from gas no sun is in sight of (e^-1.5 or less comes through): ${pct(hidden, all)}; in the black shade of a wall (e^-4): ${pct(deep, all)}`);
  // 3. One sun off: does only what it lit go?
  const eye = sees[0], whole = lightOf(paint(v, on, eye));
  for (let k = 0; k < 3; k += 1) { const o = on.map((_, n) => n !== k); light(o); const less = lightOf(paint(v, o, eye)); let [up, down] = [0, 0]; whole.forEach((q, n) => { if (less[n] > q + 0.05) up += 1; if (less[n] < q - 0.05) down += 1; }); console.log(`3. sun ${k} off: ${down} dots darker, ${up} BRIGHTER of ${whole.filter((q) => q > 0).length}`); }
  light(on);
  // 4. The veil of dust all round: how bright it is shown against how much light is on it.
  const told = C.newTold(); const rows = [];
  for (const e of sees) { const f = K.outside(...e, 80); for (let j = 0; j < 80; j += 1) for (let i = 0; i < 80; i += 1) { const a = f.left + ((i + 0.5) / 80) * f.wide, b = f.low + ((j + 0.5) / 80) * f.high, u = 1 / Math.sqrt(1 + a * a + b * b); C.look(v, on, ...e, (f.nx + f.rx * a + f.ux * b) * u, (f.ny + f.ry * a + f.uy * b) * u, (f.nz + f.rz * a + f.uz * b) * u, 0.5, told); let dust = 0, lit = 0, glow = 0; for (let q = 0; q < told.n; q += 1) { dust += told.slab[q].dust; lit += told.slab[q].dust * told.slab[q].lit; glow += told.slab[q].glow; } if (dust > 0.3 && glow < 0.01) rows.push(lit / dust); } }
  rows.sort((a, b) => a - b); const seen = Y.newSeen(), set = { ...inks.eye, back: 3.4 }; const shown = (lit) => { const r = Y.see({ shine: 0, kelvin: 0, lit, by: 12000, dust: 3, glow: 0, hard: 0, weight: 0, hot: 0 }, set, seen); const most = Math.max(r.r, r.g, r.b); return Math.max(0, (Math.log(1 + K.INK.stretch * most) / Math.log(1 + K.INK.stretch * K.INK.full) - K.INK.black) / (1 - K.INK.black)); };
  const at = (q) => rows[Math.floor(q * (rows.length - 1))];
  console.log(`4. dust with no glow on its line, light on it (10th, half, 90th in 100): ${[0.1, 0.5, 0.9].map((q) => at(q).toFixed(2)).join(', ')}: ${(at(0.9) / Math.max(1e-9, at(0.1))).toFixed(0)} times apart; shown at ${[0.1, 0.5, 0.9].map((q) => pct(shown(at(q)), 1)).join(', ')} of a full ink`);
  // 5. How much of the range from black to white is used, on the cells the cloud covers.
  const t = paint(v, on, eye, 200), lit = lightOf(t); const covered = lit.filter((q, n) => t.over[n] !== 0); covered.sort((a, b) => a - b); const c = (q) => covered[Math.floor(q * (covered.length - 1))];
  console.log(`5. brightness of the cloud's own dots (5, 25, 50, 75, 95, 99 in 100): ${[0.05, 0.25, 0.5, 0.75, 0.95, 0.99].map((q) => c(q).toFixed(2)).join(' ')}`);
  // 6. The skin: with the only sun behind it, or shut off by gas.
  let [skin, blind] = [0, 0]; const front = V.plainly(v, true);
  for (let n = 0; n < v.n ** 3; n += 7) { if (Math.abs(front[n] - AGE) > 0.01 || v.cells[n * 2] * V.GAS_BY < 0.1) continue; if (v.straight[n] / 255 < 0.6) continue; const p = [n % 96, Math.floor(n / 96) % 96, Math.floor(n / 9216)].map((q) => ((q + 0.5) / 96) * 2 - 1); skin += 1; if (Math.min(...lamps.map((l) => between(v, [l.x, l.y, l.z], p))) > 1.5) blind += 1; }
  console.log(`6. of the skin that may glow, out of every sun's sight: ${pct(blind, skin)}`);
}
// 7. A sheet from a blast has no sun: how bright young and old?
const r = V.finish(M.makeNebula({ kind: 'remnant', seed: 8, along: 0, lamps: [], side: 96 }));
for (const age of [0.05, 0.12, 0.25]) { V.finish(V.lightVolume(r, age)); const t = lightOf(paint(r, [], sees[0])); console.log(`7. a blast's sheet at ${age}: mean ${(t.reduce((a, b) => a + b) / Math.max(1, t.filter((q) => q > 0).length)).toFixed(3)} of its lit dots`); }
