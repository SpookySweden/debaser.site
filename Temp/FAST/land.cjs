/*
 * PROOF 4, the land the helpers bake: planet.ts as it is, against the same with its octaves handed to `land.c`. Tiles are baked by the site's own `bakeTile` and compared to the last bit.
 *   node Temp/FAST/land.cjs [--times 5] [--plant]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const { load, worldOf } = require('../terrain-readable/lib.cjs'), times = Number(process.argv[process.argv.indexOf('--times') + 1] || 5), P = 'planet.ts';
const x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(__dirname, 'land.wasm')))).exports;
const at = new WeakMap(), table = (n) => { let p = at.get(n); if (p === undefined) { p = x.room(1024); const m = new Uint8Array(x.memory.buffer, p, 1024); m.set(n.perm, 0); m.set(n.grad, 512); at.set(n, p); globalThis.LAND.out = new Float64Array(x.memory.buffer, x.answers(), 128); } return p; };
globalThis.LAND = { x, table, out: new Float64Array(x.memory.buffer, x.answers(), 128) };
const HEAD = `
const LANDX = (globalThis as any).LAND;
/** One of the answers just given, as \`nz\` hands it on. */
function had(o: number, slope: boolean, slot: number): number {
  const B: Float64Array = LANDX.out, k = o * 4, n = B[k];
  if (slope) { GRAD[0] = B[k + 1]; GRAD[1] = B[k + 2]; GRAD[2] = B[k + 3]; }
  if (REUSE[0] === 1) { const q = slot * 4; KEPT[q] = n; KEPT[q + 1] = GRAD[0]; KEPT[q + 2] = GRAD[1]; KEPT[q + 3] = GRAD[2]; KEPT_AT[slot] = slope ? REUSE[1] : 0; }
  return n;
}
function nz(`;
const loop = (noise, p, o, f, step, most, slope, loopHead) => [P, loopHead, `  if (REUSE[0] !== 2) LANDX.x.octaves(LANDX.table(${noise}), ${p}, ${o}, ${f}, ${step}, FP, ${most}, ${slope});\n${loopHead}`];
const plants = [
  [P, '\nfunction nz(', HEAD],
  [P, 'const wx = nz(w.warpNoise, x * wf, y * wf, z * wf, slope, 0);', 'const batch = REUSE[0] !== 2;\n  if (batch) LANDX.x.warp(LANDX.table(w.warpNoise), x, y, z, slope);\n  const wx = batch ? had(0, slope, 0) : nz(w.warpNoise, x * wf, y * wf, z * wf, slope, 0);'],
  [P, 'const wy = nz(', 'const wy = batch ? had(1, slope, 1) : nz('], [P, 'const wz = nz(', 'const wz = batch ? had(2, slope, 2) : nz('],
  loop('w.contNoise', 'qx, qy, qz', '0, 0, 0', 'f', 2.03, 'CONT_OCTAVES', 'slope', '  for (let o = 0; o < CONT_OCTAVES; o += 1) {'), [P, 'const n = nz(w.contNoise, qx', 'const n = batch ? had(o, slope, 3 + o) : nz(w.contNoise, qx'],
  loop('w.ridgeNoise', 'qx, qy, qz', '0, 0, 0', 'fr', 2.1, 'RIDGE_OCTAVES', 'slope', '    for (let o = 0; o < RIDGE_OCTAVES; o += 1) {'), [P, 'const n = nz(w.ridgeNoise', 'const n = batch ? had(o, slope, 8 + o) : nz(w.ridgeNoise'],
  loop('w.hillNoise', 'x, y, z', process.argv.includes('--plant') ? '5.2000001, -1.3, 8.8' : '5.2, -1.3, 8.8', 'f', 2, 'HILL_OCTAVES', 'true', '  for (let o = 0; o < HILL_OCTAVES; o += 1) {'), [P, 'const n = nz(w.hillNoise', 'const n = batch ? had(o, true, 14 + o) : nz(w.hillNoise'],
  loop('w.contNoise', 'x, y, z', '7.7, -4.1, 2.9', 'f', 2.1, 'COAST_OCTAVES', 'withSlope', '    for (let o = 0; o < COAST_OCTAVES; o += 1) {'), [P, 'fade * nz(w.contNoise, x * f + 7.7', 'fade * (REUSE[0] !== 2 ? had(o, withSlope, 32 + o) : nz)(w.contNoise, x * f + 7.7'],
].map(([f, a, b]) => [f, a, b.replace(', FP, ', a.includes('COAST') ? ', footprint, ' : ', fp, ')]);
// (The coast's call can't be split by a prefix: written whole.)
plants[plants.length - 1] = [P, 'nz(w.contNoise, x * f + 7.7, y * f - 4.1, z * f + 2.9, withSlope, 32 + o)', '(REUSE[0] !== 2 ? had(o, withSlope, 32 + o) : nz(w.contNoise, x * f + 7.7, y * f - 4.1, z * f + 2.9, withSlope, 32 + o))'];
const sides = { old: load({}), new: load({ plants }) }, got = {}, marks = {};
for (let r = 0; r < times; r += 1) for (const [kind, nth] of [['temperate', 0], ['desert', 4], ['ice', 0]]) for (const s of r % 2 ? ['new', 'old'] : ['old', 'new']) {
  const L = sides[s], { w } = worldOf(L, kind, nth), h = crypto.createHash('sha1'); let ms = 0, many = 0;
  for (const level of [1, 4, 8, 12]) for (let k = 0; k < 3; k += 1) { const side = 1 << level, t = L.TL.makeTile(k % 6, level, Math.floor(side * 0.37) + (k % 2), Math.floor(side * 0.61), null, w.eight), a = performance.now(); L.TL.bakeTile(w, t, 0, null); ms += performance.now() - a; many += 1; for (const v of Object.values(t)) if (ArrayBuffer.isView(v)) h.update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)); }
  ((got[kind] ??= {})[s] ??= []).push(ms / many); (marks[kind] ??= {})[s] = h.digest('hex').slice(0, 12);
}
const mid = (a) => [...a].sort((p, q) => p - q)[a.length >> 1]; let same = true;
for (const k of Object.keys(got)) { const eq = marks[k].old === marks[k].new; same &&= eq; console.log(`${k}: a tile ${mid(got[k].old).toFixed(2)} -> ${mid(got[k].new).toFixed(2)} ms (${(mid(got[k].old) / mid(got[k].new)).toFixed(2)} times), ${eq ? 'the same to the last bit' : 'NOT THE SAME'} ${marks[k].old} ${marks[k].new}`); }
console.log(require('node:os').cpus()[0].model); process.exit(same ? 0 : 1);
