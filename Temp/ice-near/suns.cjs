/**
 * THE CLEAN ICE CLOSE BY, at every height of the sun: what a picture costs without it, and with it by the code of two folders; and how many cells the two draw otherwise.
 *   node Temp/ice-near/suns.cjs <folder before> <folder after> [away 1.004] [rounds 3]
 *   node Temp/ice-near/suns.cjs one <folder> <away> <on|off> <file for the pictures>
 */
const { spawnSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs'); const IDS = ['s69p3', 's297p3'], SUNS = [0.125, 0.3, 0.417, 0.55, 0.667, 0.9], PLACES = [[0.62, 0.34, 0.71], [-0.55, -0.2, 0.81], [0.3, 0.6, -0.74]];
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1], at = (l, q) => [...l].sort((a, b) => a - b)[Math.floor(l.length * q)];
if (process.argv[2] === 'one') {
  const [, , , root, away, on, file] = process.argv; const { open } = require(path.resolve(root, 'Temp/world-pasts/lib.cjs')), { fly } = require(path.resolve(root, 'Temp/terrain-readable/lib.cjs')); const L0 = open(); const F = L0.get('climate-first.ts').CLIMATE_FIRST; L0.P.PASTS.on = L0.P.PASTS.wet = L0.P.PASTS.dry = false; F.seas = F.on = F.winds = F.storm = F.ice = true; L0.G.PALE.ice = on === 'on';
  let took = 0; const T = { ...L0.T }, was = L0.T.terrainDraw; T.terrainDraw = (...a) => { const t = performance.now(), r = was(...a); took = performance.now() - t; return r; }; const L = { ...L0, T }; const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const out = [], pics = [];
  for (const id of IDS) for (const p of PLACES) for (const sunHigh of SUNS) { const g = unit(p), t = unit([g[2], 0, -g[0]]), ms = []; let last = null; fly(L, { id, path: 'still', away: +away, frames: 90, W: 600, H: 323, sunHigh, over: { g, t } }, (f) => { if (f.n >= 30) ms.push(took); last = f; }); out.push([mid(ms), at(ms, 0.95)]); pics.push(Buffer.from(last.px.buffer.slice(0))); }
  // The way down: the sun of the dearest, a picture's cost as new ground comes (all of it made as it is asked for).
  const down = []; for (const id of IDS) for (const p of PLACES.slice(0, 2)) { const g = unit(p), t = unit([g[2], 0, -g[0]]); fly(L, { id, path: 'down', away: +away, frames: 240, W: 600, H: 323, sunHigh: 0.667, over: { g, t } }, () => down.push(took)); }
  fs.writeFileSync(file, Buffer.concat(pics)); console.log('RESULT ' + JSON.stringify({ out, down: [mid(down), at(down, 0.95), Math.max(...down)] }));
} else {
  const [, , A, B, away = '1.004', rounds = '3'] = process.argv; const runs = [['without', B, 'off'], ['before', A, 'on'], ['after', B, 'on']]; const T = runs.map(() => []);
  for (let r = 0; r < +rounds; r += 1) for (const n of r % 2 ? [2, 1, 0] : [0, 1, 2]) { const q = spawnSync('node', [__filename, 'one', runs[n][1], away, runs[n][2], `/tmp/ice-${n}.bin`], { encoding: 'utf8', maxBuffer: 1e8 }); const line = q.stdout.split('\n').find((l) => l.startsWith('RESULT ')); if (!line) { console.log(runs[n][0], 'FAILED', q.stderr.slice(0, 900)); process.exit(1); } T[n].push(JSON.parse(line.slice(7))); }
  const [b, a] = [1, 2].map((n) => fs.readFileSync(`/tmp/ice-${n}.bin`)); const one = 600 * 323 * 4; console.log(`at ${away}, the middle of a picture's ms: without | before | after | cells drawn otherwise, in 1000`); let k = 0; const sum = [0, 0, 0], worst = [0, 0];
  for (const id of IDS) for (const p of PLACES.keys()) for (const s of SUNS) { const v = T.map((l) => mid(l.map((r) => r.out[k][0]))); let off = 0; for (let i = k * one; i < (k + 1) * one; i += 4) if (a.readUInt32LE(i) !== b.readUInt32LE(i)) off += 1; v.forEach((x, n) => { sum[n] += x; }); worst[0] = Math.max(worst[0], v[1] - v[0]); worst[1] = Math.max(worst[1], v[2] - v[0]); console.log(id, `place ${p}`, `sun ${s}`.padEnd(10), v.map((x) => x.toFixed(2)).join(' | '), '|', ((off * 1000) / (one / 4)).toFixed(1)); k += 1; }
  console.log('all together', sum.map((x) => (x / k).toFixed(2)).join(' | '), '| dearest over without: before', worst[0].toFixed(2), 'after', worst[1].toFixed(2)); runs.forEach(([name], n) => console.log('down', name.padEnd(8), ['middle', 'one in twenty', 'longest'].map((w, i) => `${w} ${mid(T[n].map((r) => r.down[i])).toFixed(2)}`).join(' · ')));
}
