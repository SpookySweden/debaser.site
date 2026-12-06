// TERRAIN T1 scratch: the SLOPE land share (hills off) green and with the land bend's chain rule broken (mutant 7).
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, '..', 'starfield-terrain-out');
const bad = path.join(__dirname, 'm7-out');
fs.rmSync(bad, { recursive: true, force: true });
fs.cpSync(src, bad, { recursive: true });
const pf = path.join(bad, 'backdrops', 'starfieldplus', 'terrain', 'planet.js');
fs.writeFileSync(pf, fs.readFileSync(pf, 'utf8').replace('const gx = S[0] * bend;', 'const gx = S[0] * scale;'));
const share = (root) => {
  const T = require(path.join(root, 'backdrops/starfieldplus/terrain/index.js'));
  const B = require(path.join(root, 'backdrops/starfieldplus/bodies.js'));
  const U = require(path.join(root, 'backdrops/starfieldplus/universe.js'));
  const all = B.makeBodies(U.makeUniverse());
  const wet = [];
  for (const e of all) for (const b of e.bodies) { if (b.kind === 'gas' || b.kind === 'anomaly' || wet.length >= 2) continue; const w = T.makeWorld(b, e.suns[0]); if (w.kind === 'temperate' || w.kind === 'ocean') wet.push({ ...w, hillAmp: 0 }); }
  const pts = T.fibonacci(3000);
  const rs = [];
  for (const w of wet) for (let n = 0; n < 300; n += 1) {
    const [x, y, z] = [pts[(n * 9 + 1) * 3], pts[(n * 9 + 1) * 3 + 1], pts[(n * 9 + 1) * 3 + 2]];
    const h = T.sample(w, x, y, z, 0.004, true);
    if (h <= 0.02) continue;
    const g = [T.OUT[1], T.OUT[2], T.OUT[3]];
    const e1 = Math.abs(y) < 0.9 ? [-z, 0, x] : [0, z, -y];
    const l1 = Math.hypot(...e1); const u = e1.map((c) => c / l1);
    const v = [y * u[2] - z * u[1], z * u[0] - x * u[2], x * u[1] - y * u[0]];
    const along = (d) => { const s = 2e-5; const p = [x + d[0] * s, y + d[1] * s, z + d[2] * s]; const m = [x - d[0] * s, y - d[1] * s, z - d[2] * s]; const lp = Math.hypot(...p), lm = Math.hypot(...m); return (T.sample(w, p[0] / lp, p[1] / lp, p[2] / lp, 0.004, false) - T.sample(w, m[0] / lm, m[1] / lm, m[2] / lm, 0.004, false)) / (2 * s); };
    const fd = [along(u), along(v)];
    const an = [g[0] * u[0] + g[1] * u[1] + g[2] * u[2], g[0] * v[0] + g[1] * v[1] + g[2] * v[2]];
    const fl = Math.hypot(...fd); if (fl < 1e-3) continue;
    rs.push(Math.hypot(...an) / fl);
  }
  const close = (lo, hi) => (rs.filter((r) => r > lo && r < hi).length / rs.length * 100).toFixed(1);
  return `${rs.length} land points: within 10% ${close(0.9, 1.1)}%, within 25% ${close(0.8, 1.25)}%`;
};
console.log('green  ', share(src));
console.log('mutant7', share(bad));
