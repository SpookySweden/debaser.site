/** What the new drawings cost a picture (the middle one of many): a swollen sun, a shell held still, a shell gone round. On the PC or the laptop, never SERVER. node Temp/SUNS-LIVES/speed.cjs */
const { load } = require('../SPARKLE/kit.cjs');
const K = load(undefined, 'now', null, [], ['engine', 'seeing/looking', 'starfieldplus/bloom', 'starfieldplus/giant', 'starfieldplus/shellnear']);
const G = K.at('starfieldplus/giant'), S = K.at('starfieldplus/shellnear');
const ways = (yaw, p = -0.4) => { const f = [Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)]; const r = [Math.cos(yaw), 0, -Math.sin(yaw)]; const u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]]; return { rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], fx: f[0], fy: f[1], fz: f[2] }; };
const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1].toFixed(2), worst = (a) => a[Math.floor(a.length * 0.95)].toFixed(2);
const inks = G.inksOf((h) => K.at('seeing/looking').sunInk('natural', K.palette, h), 0.02, 0.2, K.ground);
for (const [w, h, name] of [[480, 270, '1080p, DOT 4'], [320, 180, '1080p, DOT 6']]) {
  const pixels = new Uint32Array(w * h);
  const run = (draw, n = 150) => { const out = []; for (let k = 0; k < n + 60; k += 1) { pixels.fill(0); const t = process.hrtime.bigint(); draw(k); if (k >= 60) out.push(Number(process.hrtime.bigint() - t) / 1e6); } const m = mid(out); return `${m} (worst twentieth ${worst(out)})`; };
  const look = { seed: 3, cells: 34, uneven: 0.2, dust: 0, toward: 0, drawn: 0 }, ring = { seed: 7, kind: 'ring', axis: [0, 1, 0], waist: 0.3, uneven: 0.2 };
  console.log(name, '| swollen sun, a third of the height', run((k) => G.drawGiant(pixels, w, h, w / 2, h / 2, h / 3, 1, look, inks, k / 60, k / 5000, 1)), '| filling it', run((k) => G.drawGiant(pixels, w, h, w / 2, h / 2, w / 2, 1, look, inks, k / 60, k / 5000, 1)));
  console.log('   shell filling it, camera still', run((k) => S.drawShell(pixels, w, h, w / 2, h / 2, h / 2, 1, 0, ring, { lit: 0.5 + (k % 200) / 400, age: 0.2 }, 1, ways(0.3), K.ground)), '| camera going round', run((k) => S.drawShell(pixels, w, h, w / 2, h / 2, h / 2, 1, 0, ring, { lit: 0.5 + (k % 200) / 400, age: 0.2 }, 1, ways(0.3 + k * 0.004), K.ground)));
}
