/* What becomes of each sun's hard light: spent in the hollow, in the walls, or gone out of the cloud; and how strong the numbers are. */
const path = require('node:path'), { loader } = require('../NEBULAE/loader.cjs');
const L = loader(path.join(__dirname, '..', '..')), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), C = L.of('starfieldplus/nebula/march.ts');
const lamps = [{ x: 0.1, y: 0.2, z: 0, heat: 0.95, power: 1 }, { x: -0.35, y: -0.1, z: 0.2, heat: 0.85, power: 0.7 }, { x: 0.3, y: -0.2, z: -0.1, heat: 0.8, power: 0.5 }];
const q = (a, p) => { a.sort((x, y) => x - y); return a[Math.floor(p * (a.length - 1))]; };
const t = C.grainTable(); let m1 = 0, m2 = 0; for (const x of t) { const f = x / 255 - 0.5; m1 += Math.exp(14 * 0.6 * f); m2 += Math.exp(14 * 0.4 * f); } console.log('clumps make the glow', ((m1 / t.length) * (m2 / t.length)).toFixed(2), 'times as bright as even gas');
for (const seed of [8, 21, 3]) for (const age of [0.25, 0.5, 0.75]) {
  const v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.5, lamps, long: 1.5, thick: 0.5, side: 64 })); V.finish(V.lightVolume(v, age));
  // Along lines from the first sun, to the wall or the block's end.
  const gas = V.plainly(v, false), front = V.plainly(v, true); const sums = []; let out = 0;
  for (let n = 0; n < 400; n += 1) { const z = 1 - (2 * n + 1) / 400, a = n * 2.39996, s = Math.sqrt(1 - z * z), d = [s * Math.cos(a), s * Math.sin(a), z]; let sum = 0, hit = false; for (let r = 0.01; r < 1.2; r += 0.02) { const p = [lamps[0].x + d[0] * r, lamps[0].y + d[1] * r, lamps[0].z + d[2] * r]; if (V.sample(gas, 64, ...p) * V.coldOf(V.sample(front, 64, ...p), age) > 0.1) { hit = true; break; } const u = V.sample(v.torn, v.m, ...p); sum += u * u * r * r * 0.02; } sums.push(sum); if (!hit) out += 1; }
  const on = [], xs = [], fs_ = []; for (let n = 0; n < v.torn.length; n += 1) if (v.torn[n] > 0.02) { on.push(v.torn[n]); xs.push(v.hard[n * 3]); fs_.push(v.hard[n * 3 + 2]); }
  console.log(`cloud ${seed} age ${age}: thickness squared to the wall x1000 (10,50,90) ${[0.1, 0.5, 0.9].map((p) => (q(sums, p) * 1000).toFixed(1)).join(' ')}, no wall ${((100 * out) / 400).toFixed(0)}%; torn ${[0.1, 0.5, 0.9].map((p) => q(on, p).toFixed(2)).join(' ')}; kept stripped ${((100 * xs.filter((x) => x > 0.5).length) / xs.length).toFixed(0)}%; falls ${[0.1, 0.5, 0.9].map((p) => q(fs_, p).toFixed(2)).join(' ')}`);
}
