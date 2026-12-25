/* How wide a dead sun's cloud shows, by its age: the radius (its own sizes) inside which 90% of its light is, and where it falls under a fifth of its brightest ring. node Temp/NEBULA-LOOK/widths.cjs */
const path = require('node:path'), { loader } = require('../NEBULAE/loader.cjs'), { dyes } = require('../NEBULAE/png.cjs');
const L = loader(path.join(__dirname, '..', '..')), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), K = L.of('starfieldplus/nebula/kept.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts'), H = L.of('cyclical/nebula-hookup.ts');
const D = dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))])), inks = { eye: Y.eyeOf('natural', palette), ground: 0, expose: 1 }, seen = K.newSight();
for (const [kind, waist, steps, lasts] of [['planetary', 0, [6, 12, 20, 30, 36, 42, 54], 60], ['planetary', 1, [6, 12, 20, 30, 36, 42, 54], 60], ['planetary', 9, [12, 30, 42], 60], ['remnant', 0, [6, 9, 12, 16, 20, 25, 30, 36, 41], 42]]) for (const seed of [5, 7]) {
  const lamps = kind === 'planetary' ? [{ x: 0, y: 0, z: 0, heat: 1, power: 1 }] : [], v = V.finish(M.makeNebula({ kind, seed, waist, axis: [0.3, 1, 0.2].map((q) => q / Math.hypot(0.3, 1, 0.2)), lamps, side: 96 })), row = [];
  for (const step of steps) {
    const age = H.frontAt(step / lasts); V.finish(V.lightVolume(v, age)); const rings = [];
    for (let r = 0; r < 40; r += 1) { let sum = 0; for (let a = 0; a < 48; a += 1) { const [x, y, z] = [((r + 0.5) / 40) * Math.cos(a * 0.1309), ((r + 0.5) / 40) * Math.sin(a * 0.1309), 6], l = Math.hypot(x, y, z); K.sight([{ v, on: lamps.map(() => true), x: 0, y: 0, z: -6 }], x / l, y / l, z / l, 0.5, inks, 1, seen); sum += seen.most / 48; } rings.push(sum); }
    const all = rings.reduce((s, q, r) => s + q * (r + 0.5), 0), top = Math.max(...rings); let [got, ninety] = [0, 1]; for (let r = 0; r < 40; r += 1) { got += rings[r] * (r + 0.5); if (got >= all * 0.9) { ninety = (r + 1) / 40; break; } }
    let edge = 0; rings.forEach((q, r) => { if (q >= top * 0.2) edge = (r + 1) / 40; });
    row.push(`step ${step}: 90% in ${ninety.toFixed(2)}, edge ${edge.toFixed(2)}, bright ring ${((rings.indexOf(top) + 0.5) / 40).toFixed(2)} (${top.toFixed(2)})`);
  }
  console.log(`${kind} waist ${waist} cloud ${seed}: ${row.join(' | ')}`);
}
