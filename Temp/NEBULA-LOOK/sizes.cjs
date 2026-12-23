/*
 * ONE OUTLINE AT EVERY SIZE: the same cloud from the same place, made from 16, 32 and 56 samples a side, laid over the one made from 96: how much of the two outlines is common, and how far apart their edges lie
 * (dots of 100 across the cloud). And its gas alone: how much of what is still cold is cold in both.   node Temp/NEBULA-LOOK/sizes.cjs [seeds=21,8,5] [age=0.35]
 */
const path = require('node:path'), { loader } = require('../NEBULAE/loader.cjs'), { dyes } = require('../NEBULAE/png.cjs');
const how = Object.fromEntries(process.argv.slice(2).map((p) => p.split('=')));
const L = loader(path.join(__dirname, '..', '..')), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), K = L.of('starfieldplus/nebula/kept.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const D = dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))])), inks = { eye: Y.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
const lamps = [{ x: 0.1, y: 0.3, z: 0.2, heat: 1, power: 0.9 }, { x: -0.5, y: 0.05, z: -0.2, heat: 0.74, power: 0.5 }], N = 100, age = Number(how.age ?? 0.35), sums = {};
K.ALIKE.light = 0;
for (const seed of (how.seeds ?? '21,8,5,3').split(',').map(Number)) {
  const made = [96, 56, 32, 16].map((side) => { const v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.4, long: 1.8, thick: 0.6, dusty: 1, lamps, side })); V.finish(V.lightVolume(v, age)); return v; });
  const seen = made.map((v) => [[0, 0.3, -2.4], [2.2, 0.4, 0.8]].map(([x, y, z]) => { const t = V.finish(K.paint([{ v, on: [true, true], x, y, z }], K.outside(x, y, z, N), inks)); return Array.from(t.over, (o) => Number((o & 0xffffff) !== 0 || (o >>> 24) > 60)); }));
  const cold = made.map((v) => { const [g, f] = [V.plainly(v, false), V.plainly(v, true)], out = []; for (let k = 0; k < 24; k += 1) for (let j = 0; j < 24; j += 1) for (let i = 0; i < 24; i += 1) { const [x, y, z] = [i, j, k].map((q) => ((q + 0.5) / 24) * 1.7 - 0.85); out.push(Number(V.sample(g, v.n, x, y, z) > 0.05 && V.sample(f, v.n, x, y, z) > age)); } return out; });
  const common = (a, b) => { let [both, any] = [0, 0]; a.forEach((q, n) => { both += q & b[n]; any += q | b[n]; }); return both / Math.max(1, any); };
  /** How far, on the whole, a dot at one's edge is from the other's outline. */
  const apart = (a, b) => { const edge = (m) => m.flatMap((q, n) => { const [x, y] = [n % N, Math.floor(n / N)]; return q === 1 && x > 0 && y > 0 && x < N - 1 && y < N - 1 && (m[n - 1] === 0 || m[n + 1] === 0 || m[n - N] === 0 || m[n + N] === 0) ? [[x, y]] : []; }); const [p, q] = [edge(a), edge(b)]; if (p.length === 0 || q.length === 0) return N; return p.reduce((s, [x, y]) => s + Math.sqrt(q.reduce((m, [u, w]) => Math.min(m, (u - x) ** 2 + (w - y) ** 2), Infinity)), 0) / p.length; };
  [56, 32, 16].forEach((side, n) => { const a = seen[n + 1], b = seen[0], one = [(common(a[0], b[0]) + common(a[1], b[1])) / 2, (apart(a[0], b[0]) + apart(a[1], b[1])) / 2, common(cold[n + 1], cold[0])]; (sums[side] ??= []).push(one); console.log(`cloud ${seed}, ${side} a side: outline ${(100 * one[0]).toFixed(0)}% common, edges ${one[1].toFixed(1)} dots apart; cold gas ${(100 * one[2]).toFixed(0)}% common`); });
}
for (const [side, all] of Object.entries(sums)) console.log(`ALL ${side}: outline ${(100 * all.reduce((s, q) => s + q[0], 0) / all.length).toFixed(0)}%, edges ${(all.reduce((s, q) => s + q[1], 0) / all.length).toFixed(2)}, cold ${(100 * all.reduce((s, q) => s + q[2], 0) / all.length).toFixed(0)}%`);
