/* What the helper pays for one line of sight, making and lighting. node Temp/NEBULAE/lines.cjs [prof] */
const path = require('node:path');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const L = loader(path.join(__dirname, '..', '..')), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), K = L.of('starfieldplus/nebula/kept.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const palette = Object.fromEntries(E.DYES.map((n, k) => [n, E.pixel(120 + ((k * 97) % 136), 60 + ((k * 57) % 196), 60 + ((k * 151) % 196))])), inks = { eye: Y.eyeOf('natural', palette), ground: 0, expose: 1 };
const ms = (f) => { const t = process.hrtime.bigint(); f(); return Number(process.hrtime.bigint() - t) / 1e6; };
const lamps = [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }, { x: -0.5, y: 0.1, z: 0.3, heat: 0.6, power: 0.3 }, { x: 0.4, y: -0.1, z: -0.5, heat: 0.4, power: 0.1 }];
let v = null;
for (const side of [32, 56, 96, 96]) { const a = ms(() => { v = V.finish(M.makeNebula({ kind: 'birth', seed: 3, along: 0.5, lamps, side })); }), b = ms(() => V.finish(V.lightVolume(v, 0.45))); console.log(`${side} a side: made in ${a.toFixed(0)} ms, lit in ${b.toFixed(0)} ms`); }
const on = [true, true, true];
for (const age of [0.25, 0.6]) {
  V.finish(V.lightVolume(v, age));
  for (const [name, e, frames] of [['beside', [0, 0.1, -1.7], [K.outside(0, 0.1, -1.7, 200)]], ['within', [0, 0.1, -0.2], K.within(() => 40)]]) {
    const lines = frames.reduce((n, f) => n + f.w * f.h, 0);
    const all = [0, 1, 2].map(() => ms(() => frames.forEach((f) => V.finish(K.paint([{ v, on, x: e[0], y: e[1], z: e[2] }], f, inks)))));
    console.log(`age ${age}, ${name}: ${((Math.min(...all) / lines) * 1000).toFixed(2)} millionths of a second a line (${lines} lines, ${Math.min(...all).toFixed(0)} ms)`);
  }
}
