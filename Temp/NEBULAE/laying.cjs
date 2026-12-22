/* What the page pays to look kept pictures up, alone: each kind of view, one picture and two (`kept.ts` lay). node Temp/NEBULAE/laying.cjs [384x216] */
const path = require('node:path');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const L = loader(path.join(__dirname, '..', '..')), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), K = L.of('starfieldplus/nebula/kept.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const [w, h] = (process.argv[2] ?? '384x216').split('x').map(Number), focal = 0.55 * w;
const palette = Object.fromEntries(E.DYES.map((n, k) => [n, E.pixel(120 + ((k * 97) % 136), 60 + ((k * 57) % 196), 60 + ((k * 151) % 196))])), inks = { eye: Y.eyeOf('natural', palette), ground: 0, expose: 1 };
const lamp = { x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }, v = V.finish(M.makeNebula({ kind: 'birth', seed: 3, along: 0.5, lamps: [lamp], side: 48 }));
V.finish(V.lightVolume(v, 0.4));
const cam = (x, y, z) => ({ x, y, z, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, focal });
const px = new Uint32Array(w * h), sheet = new Int32Array(w * h), back = Uint32Array.from(px, (_, n) => (n % 7 === 0 ? 0xff404040 : 0));
for (const [name, e, frames] of [['beside', [0, 0.1, -1.7], K.outside(0, 0.1, -1.7, Math.round(focal * 1.4))], ['within', [0, 0.1, -0.2], null]]) {
  const list = (frames === null ? K.within(() => Math.round(focal * 0.36)) : [frames]).map((f) => V.finish(K.paint([{ v, on: [true], x: e[0], y: e[1], z: e[2] }], f, inks)));
  for (const [how, args] of [['one', [0, 256]], ['a third of the rows', [0, 256, 3]], ['two apart', null]]) {
    const took = [];
    let n = 0;
    for (let k = 0; k < 400; k += 1) { px.set(back); const c = cam(...e), row = k % 3; const t = process.hrtime.bigint(); if (args === null || args[2] !== 3) sheet.fill(0); else for (let j = row; j < h; j += 3) sheet.fill(0, j * w, j * w + w); n = args === null ? K.lay(sheet, w, h, c, list, ...e, 0, 100) + K.lay(sheet, w, h, c, list, ...e, 100, 256) : args[2] === 3 ? K.lay(sheet, w, h, c, list, ...e, 0, 256, row, 3) : K.lay(sheet, w, h, c, list, ...e, ...args); K.putSheet(px, sheet); took.push(Number(process.hrtime.bigint() - t) / 1e6); }
    took.sort((a, b) => a - b);
    console.log(`${name}, ${how}: ${took[200].toFixed(2)} ms the middle, ${took[380].toFixed(2)} slow, ${n} cells, `);
  }
}
