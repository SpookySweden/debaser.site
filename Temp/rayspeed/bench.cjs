// timing of one raycast.ts in its own process: node Temp/rayspeed/bench.cjs <old|new> <cheap|sines|busy>
const fs = require('node:fs'); const path = require('node:path'); const ts = require('typescript');
const which = process.argv[2]; const kind = process.argv[3];
const SRC = which.startsWith('file:') ? path.resolve(which.slice(5)) : which === 'old' ? path.join(__dirname, 'raycast-old.ts') : path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain', 'raycast.ts');
const js = ts.transpileModule(fs.readFileSync(SRC, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} }; new Function('module', 'exports', js)(mod, mod.exports); const R = mod.exports;
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const comb = (...p) => [0, 1, 2].map((i) => p.reduce((s, [w, v]) => s + w * v[i], 0));
function camera(alt, lat, lon, heading, tilt) { const d = Math.PI / 180; const g = [Math.cos(lat * d) * Math.cos(lon * d), Math.sin(lat * d), Math.cos(lat * d) * Math.sin(lon * d)]; const east = norm(cross([0, 1, 0], g)); const north = cross(g, east); const t = comb([Math.cos(heading * d), north], [Math.sin(heading * d), east]); const f = comb([-Math.cos(tilt * d), g], [Math.sin(tilt * d), t]); const up = comb([Math.sin(tilt * d), g], [Math.cos(tilt * d), t]); const down = up.map((x) => -x); const right = cross(down, f); return [...g.map((x) => x * alt), ...right, ...down, ...f]; }
const cols = 154, rows = 87, K = Math.tan(0.9);
const us = Float64Array.from({ length: cols }, (_, c) => (c - (cols - 1) / 2) / (rows / 2));
const vs = Float64Array.from({ length: rows }, (_, r) => (r - (rows - 1) / 2) / (rows / 2));
const peak = 0.004; let sink = 0;
const sines = (x, y, z) => { const s = Math.sin(23 * x + 4 * y) * Math.sin(31 * y + 7 * z) + 0.7 * Math.sin(47 * z + 11 * x) * Math.cos(29 * x - 13 * y) + 0.4 * Math.sin(61 * (x + y + z)); return peak * (0.5 + 0.5 * Math.max(-1, Math.min(1, s / 1.6))); };
const h = kind === 'cheap' ? (x, y) => peak * (0.5 + 0.5 * x * y) : kind === 'sines' ? sines : (x, y, z, fp) => { let s = x; for (let i = 0; i < 40; i++) s = s * 1.0000001 + y * 1e-9 - z * 1e-9 + fp; sink += s * 1e-300; return sines(x, y, z); };
const out = R.makeRayGrid();
for (const [alt, tilt] of [[1.01, 86], [1.005, 84], [1.002, 80]]) {
  const cam = Float64Array.from(camera(alt, -50, 250, 90, tilt));
  for (let i = 0; i < 300; i++) R.raycastGrid(cam, K, us, vs, h, out, peak + 1e-4, 3);
  const t = []; for (let i = 0; i < 300; i++) { const t0 = process.hrtime.bigint(); R.raycastGrid(cam, K, us, vs, h, out, peak + 1e-4, 3); t.push(Number(process.hrtime.bigint() - t0) / 1e6); }
  t.sort((a, b) => a - b); console.log(`${which} ${kind} ${alt}: median ${t[150].toFixed(3)} ms, ${out.calls} calls`);
}
