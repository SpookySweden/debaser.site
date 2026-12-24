/*
 * PROOF 7, the web in three directions: THE WHOLE's block (`solid.cjs`: its ripples, its views, all its own code), gathered by its own steps or by the hull.
 *   node Temp/FAST/block.cjs <out folder> --by steps|hull [--dots 256] [--keep 0.15] and solid.cjs' own options
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), file = path.join(__dirname, '../WHOLE/solid.cjs'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
let s = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); const a = s.indexOf('for (let s = 1; s <= steps; s += 1) {'), b = s.indexOf('thick = count();'); if (a < 0 || b < 0) throw new Error('solid.cjs has changed');
const HULL = `{
  let t = performance.now(); const mark = (k) => { console.log('HULL ' + k + ' ' + (performance.now() - t).toFixed(0) + ' ms'); t = performance.now(); };
  // The potential whose slope the push is (three transforms and one back: once a cycle).
  const T = new Float64Array(N), Ti = new Float64Array(N);
  for (let k = 0; k < 3; k += 1) { const re = Float64Array.from(V[k]), im = new Float64Array(N); BF.fft3(re, im, NX, NY, NZ, false); for (let z = 0, i = 0; z < NZ; z += 1) for (let y = 0; y < NY; y += 1) for (let x = 0; x < NX; x += 1, i += 1) { const k2 = KX[x] * KX[x] + KY[y] * KY[y] + KZ[z] * KZ[z]; if (k2 === 0) continue; const q = (k === 0 ? KX[x] : k === 1 ? KY[y] : KZ[z]) / k2; T[i] += q * im[i]; Ti[i] -= q * re[i]; } }
  BF.fft3(T, Ti, NX, NY, NZ, true); mark('potential, once a cycle'); const by = top * NX * NX; for (let i = 0; i < N; i += 1) T[i] *= by;
  const got = require(${JSON.stringify(path.join(__dirname, 'hull3.cjs'))}).gatherAtOnce3(T, [NX, NY, NZ], { R: ${Number(opt('reach', 32))}, keep: ${Number(opt('keep', 0.15))} }); mark('every place at one moment, ' + N + ' dots');
  const back = 1 / (NX * top); for (let z = 0, i = 0; z < NZ; z += 1) for (let y = 0; y < NY; y += 1) for (let x = 0; x < NX; x += 1, i += 1) { P[0][i] = (x + 0.5 + got.d[0][i]) / NX; P[1][i] = ((y + 0.5 + got.d[1][i]) / NY) * 0.5; P[2][i] = ((z + 0.5 + got.d[2][i]) / NZ - 0.5) * 0.5; hot[i] = got.hot[i] * back * back; }
}
`;
if (opt('by', 'hull') === 'hull') s = s.slice(0, a) + HULL + s.slice(b);
const m = new Module(file, module); m.filename = file; m.paths = module.paths; m._compile(s, file);
// Painted alike.
const { png } = require('../THE-VIEW/load.cjs'), Pt = require('../WHOLE/paint.cjs'), out = process.argv[2];
for (const f of fs.readdirSync(out)) if (f.endsWith('.map.gz')) { const q = Pt.read(path.join(out, f)); q.gas = Pt.skirts(q, true).gas; q.about = Pt.soft(q.mass, q.w, q.h, Math.max(1, Math.round(q.w * 0.0045)), true); const c = Pt.cellsOf(q, 384, Math.round((384 * q.h) / q.w)); png(path.join(out, f.replace('.map.gz', '.png')), Pt.paint(c, 'woven', Pt.GROUNDS.signal), c.w, c.h, 2); fs.rmSync(path.join(out, f)); }
