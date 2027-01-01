/* One picture, timed: node time.cjs <kernel.wasm> <scene> ...   (one thread, plain node; the middle of nine) */
'use strict';
const fs = require('node:fs'); const [kernel, ...scenes] = process.argv.slice(2); const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log(require('node:os').cpus()[0].model);
(async () => { for (const file of scenes) {
  const { instance: { exports: X } } = await WebAssembly.instantiate(fs.readFileSync(kernel), {}); const d = fs.readFileSync(file); const [n, cw, ch, f, steps] = new Int32Array(d.buffer.slice(d.byteOffset, d.byteOffset + 24)); const w = cw * f, h = ch * f; let o = 24, dots = 0; const pieces = [];
  for (let i = 0; i < n; i += 1) { const ny = d.readInt32LE(o), nx = d.readInt32LE(o + 4), weight = d.readFloatLE(o + 8); o += 12; const at = X.room(ny * nx * 36), to = X.room(ny * nx * 32); new Uint8Array(X.memory.buffer, at, ny * nx * 36).set(d.subarray(o, o + ny * nx * 36)); o += ny * nx * 36; dots += ny * nx; pieces.push({ ny, nx, weight, at, to }); }
  const truth = new Float32Array(new Uint8Array(fs.readFileSync(file.replace('.scene', '.m'))).buffer);
  for (const [name, c2, fine] of [['as the film', 1, 1.3], ['cover by half the cells', 2, 1.3]]) {
    const gw = Math.ceil(cw / c2), gh = Math.ceil(ch / c2), N = gw * gh, G = X.room(N * steps * 4), T = X.room(N * steps * 4), t1 = X.room(N * 16), M = X.room(w * h * 32), mo = X.room(cw * ch * 4), ho = X.room(cw * ch * 4), tt = X.room(w * h * 32);
    const all = { places: [], thick: [], through: [], lay: [], cells: [], whole: [] }; let parts = 0;
    for (let k = 0; k < 9; k += 1) { const q = [performance.now()], tick = () => q.push(performance.now());
      for (const p of pieces) X.places(p.at, p.to, p.ny * p.nx, w, h, 0.8, 0.08, 1.09); tick();
      X.zero(G, N * steps); for (const p of pieces) X.thick(p.to, p.ny, p.nx, p.weight, f * c2, gw, gh, steps, G, fine); tick();
      X.through(G, T, steps, gh, gw, 2, 1, t1, c2 === 1 ? 3 : 1); tick();
      X.zero(M, w * h * 8); parts = 0; for (const p of pieces) parts += X.lay(p.to, p.at, p.ny, p.nx, p.weight, w, h, T, steps, f * c2, gw, gh, M); tick();
      X.cells(M, w, h, f, cw, ch, mo, ho, tt); tick(); ['places', 'thick', 'through', 'lay', 'cells'].forEach((s, i) => all[s].push(q[i + 1] - q[i])); all.whole.push(q[5] - q[0]); }
    const m = new Float32Array(X.memory.buffer, mo, cw * ch); let worst = 0, off = 0; for (let i = 0; i < m.length; i += 1) { const e = Math.abs(Math.log2(m[i] + 0.02) - Math.log2(truth[i] + 0.02)); worst = Math.max(worst, e); if (e > 0.3) off += 1; }
    console.log(`${file.split('/').pop()} ${name}: ${n} pieces, ${(dots / 1e6).toFixed(2)} M dots, ${(parts / 1e6).toFixed(1)} M parts; ms ${Object.entries(all).map(([s, a]) => `${s} ${mid(a).toFixed(1)}`).join(', ')}; beside the film: ${(100 * off / m.length).toFixed(2)} cells in 100 off by over 0.3 doublings of 13, worst ${worst.toFixed(2)}; memory ${(X.memory.buffer.byteLength / 1e6).toFixed(0)} MB`);
  } } })();
