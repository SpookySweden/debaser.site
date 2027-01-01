/* The same pictures laid as a card lays them, timed and held against the film's: node time2.cjs <kernel.wasm> <near> <scene> ...  (the truth: the film's own thickness, from its own .75 scene) */
'use strict';
const fs = require('node:fs'); const [kernel, out, ...scenes] = process.argv.slice(2); const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
console.log(require('node:os').cpus()[0].model);
(async () => { for (const file of scenes) {
  const { instance: { exports: X } } = await WebAssembly.instantiate(fs.readFileSync(kernel), {}); const d = fs.readFileSync(file); const [n, cw, ch, f, steps] = new Int32Array(d.buffer.slice(d.byteOffset, d.byteOffset + 24)); const w = cw * f, h = ch * f; let o = 24, dots = 0; const pieces = [];
  for (let i = 0; i < n; i += 1) { const ny = d.readInt32LE(o), nx = d.readInt32LE(o + 4), weight = d.readFloatLE(o + 8); o += 12; const at = X.room(ny * nx * 36), to = X.room(ny * nx * 32); new Uint8Array(X.memory.buffer, at, ny * nx * 36).set(d.subarray(o, o + ny * nx * 36)); o += ny * nx * 36; dots += ny * nx; pieces.push({ ny, nx, weight, at, to }); }
  const truth = new Float32Array(new Uint8Array(fs.readFileSync(file.replace(/-[\d.]+\.scene$/, '-0.75.m'))).buffer);
  const c2 = 2, gw = Math.ceil(cw / c2), gh = Math.ceil(ch / c2), N = gw * gh, G = X.room(N * steps * 4), T = X.room(N * steps * 4), t1 = X.room(N * 16), M = X.room(w * h * 32), B = X.room(cw * ch * 32), mo = X.room(cw * ch * 4), ho = X.room(cw * ch * 4), tt = X.room(w * h * 32), tally = X.room(64);
  for (const [name, big, hid] of [['triangles, all fine', 1e9, 0], ['broad ones by cells', 9, 0], ['broad by cells, hidden left out', 9, 2e-5]]) {
    const all = { places: [], thick: [], through: [], lay: [], rest: [], whole: [] }; let parts;
    for (let k = 0; k < (+process.env.TIMES || 7); k += 1) { const q = [performance.now()], tick = () => q.push(performance.now()); new Int32Array(X.memory.buffer, tally, 8).fill(0);
      for (const p of pieces) X.places(p.at, p.to, p.ny * p.nx, w, h, 0.8, 0.08, 1.09); tick();
      X.zero(G, N * steps); for (const p of pieces) X.thick(p.to, p.ny, p.nx, p.weight, f * c2, gw, gh, steps, G, 1); tick();
      X.through(G, T, steps, gh, gw, 2, 1, t1, 1); tick();
      X.zero(M, w * h * 8); X.zero(B, cw * ch * 8); for (const p of pieces) X.lay2(p.to, p.at, p.ny, p.nx, p.weight, w, h, T, steps, f * c2, gw, gh, M, B, cw, ch, big, hid, tally); tick();
      X.join(M, B, w, h, f, cw, ch); X.cells(M, w, h, f, cw, ch, mo, ho, tt); tick(); ['places', 'thick', 'through', 'lay', 'rest'].forEach((s, i) => all[s].push(q[i + 1] - q[i])); all.whole.push(q[5] - q[0]); }
    parts = [...new Int32Array(X.memory.buffer, tally, 8)].map((v) => (v / 1e6).toFixed(2)); const m = new Float32Array(X.memory.buffer, mo, cw * ch); let worst = 0, off = 0, far = 0, a = 0, b = 0; for (let i = 0; i < m.length; i += 1) { const e = Math.abs(Math.log2(m[i] + 0.02) - Math.log2(truth[i] + 0.02)); worst = Math.max(worst, e); if (e > 0.3) off += 1; if (e > 1) far += 1; a += m[i]; b += truth[i]; }
    if (out !== '-') { fs.writeFileSync(out + '/' + file.split('/').pop().replace('.scene', '') + '-' + big + '-' + hid.toFixed(5).replace(/^0\.00000$/, '0') + '.mh', Buffer.concat([Buffer.from(new Float32Array(X.memory.buffer, mo, cw * ch).slice().buffer), Buffer.from(new Float32Array(X.memory.buffer, ho, cw * ch).slice().buffer)])); }
    console.log('TIMED ' + file.split('/').pop() + ' ' + name + ': ' + (dots / 1e6).toFixed(2) + ' M dots; pieces ' + parts[0] + ' points ' + parts[1] + ' lines ' + parts[2] + ' fine ' + parts[3] + ' broad ' + parts[4] + ' squares fine ' + parts[5] + ' broad ' + parts[6] + ' hidden ' + parts[7] + ' M; ms ' + Object.entries(all).map(([s, a2]) => s + ' ' + mid(a2).toFixed(1)).join(', ') + '; beside the film: over 0.3 of 13 doublings ' + (100 * off / m.length).toFixed(2) + ' in 100, over 1: ' + (100 * far / m.length).toFixed(2) + ', worst ' + worst.toFixed(2) + ', matter ' + (a / b).toFixed(3));
  } } })();
