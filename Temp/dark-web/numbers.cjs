const { sky, load, palette, ground, W, H, D } = require('./kit.cjs');
const L = load('cyclical/darkweb.js');
const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
const g0 = luma(ground);
const part = process.argv[2];
if (part !== "cost") {
// 1. The far light bent against not bent, on an empty sky, at several moments and places.
const ratios = [];
for (const f of [0.35, 0.45, 0.55]) {
  const s = sky({ f }); s.draw();
  for (const [x, y, z] of [[0.5, 0.25, 0.36], [0.2, 0.1, 1], [0.7, 0.4, 1], [0.314, 0.256, 3], [0.55, 0.12, 6]]) {
    const view = { s: (W / 1) * z * 2.8 * (323 / 300), z, cx: x, cy: y, k: 2.8 };
    const sum = (b) => { const p = new Uint32Array(W * H); L.drawBent(p, W, H, view, s.state.cycle, s.state.rails, palette, ground, 1, b); let t = 0; for (const v of p) if (v !== 0) t += luma(v) - g0; return t; };
    ratios.push(sum(1) / sum(0));
  }
}
console.log('light bent / unbent:', ratios.map((r) => r.toFixed(2)).join(' '), 'mean', (ratios.reduce((a, b) => a + b) / ratios.length).toFixed(3));
}
if (part === "light") process.exit(0);
// 2. Knots far from any hole at f 0.42.
const s = sky({ f: 0.42 }); s.draw();
const { now } = L.layerOf(s.state.cycle, s.state.rails);
const order = [...now.thick.keys()].sort((a, b) => now.thick[b] - now.thick[a]).slice(0, 700);
const knots = [];
for (const i of order) { const x = (i % 256 + 0.5) / 256, y = ((i >> 8) + 0.5) / 256; if (knots.some((k) => Math.hypot(k.x - x, k.y - y) < 0.04)) continue; let near = 9; s.state.cycle.holes.forEach((h, k) => { if (s.state.rails.holeMass[k] > 0) near = Math.min(near, Math.hypot(((s.state.rails.holeX[k] - x + 1.5) % 1) - 0.5, ((s.state.rails.holeY[k] - y + 0.75) % 0.5) - 0.25)); }); knots.push({ x: +x.toFixed(3), y: +y.toFixed(3), thick: +now.thick[i].toFixed(1), hole: +near.toFixed(3) }); }
console.log(knots.sort((a, b) => b.hole * b.thick - a.hole * a.thick).slice(0, 8));
// 3. A frame, old look against new, in turns (this machine is shared: the quick fifth is told).
const { spreadAt } = load('cyclical/cosmology.js');
for (const [f, z] of [[0.45, 0], [0.45, 1], [0.13, 0], [0.7, 0]]) {
  const t = { unseen: [], layer: [] };
  const cam = { x: 0.5, y: 0.25, z: z || 1 / spreadAt(f) };
  const skies = {};
  for (const look of ['unseen', 'layer']) { D.DARK.look = look; skies[look] = sky({ f, cam }); for (let i = 0; i < 3; i += 1) skies[look].draw(); }
  for (let i = 0; i < 40; i += 1) for (const look of ['unseen', 'layer']) { D.DARK.look = look; const k = skies[look]; k.move(33); k.look({ ...cam, x: cam.x + i / 720 / cam.z }); const a = process.hrtime.bigint(); k.draw(); t[look].push(Number(process.hrtime.bigint() - a) / 1e6); }
  const q = (a, p) => a.sort((x, y) => x - y)[Math.floor(a.length * p)].toFixed(1);
  console.log(`f ${f} z ${cam.z.toFixed(2)} dragged: old ${q(t.unseen, 0.2)} new ${q(t.layer, 0.2)} ms; the worst: old ${q(t.unseen, 0.98)} new ${q(t.layer, 0.98)}`);
}
