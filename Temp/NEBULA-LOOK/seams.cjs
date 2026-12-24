/*
 * THE 54 SQUARES OF SKY ROUND YOU MUST AGREE where they meet: the light at the edge of each beside its neighbour's, against how much it changes from dot to dot within them (1: no more than there).
 *   node Temp/NEBULA-LOOK/seams.cjs [side=56] [dots=51] [behind=18] [at=0.2,0.1,-0.5]
 */
const path = require('node:path'), { loader } = require('../NEBULAE/loader.cjs'), { dyes } = require('../NEBULAE/png.cjs');
const how = Object.fromEntries(process.argv.slice(2).map((p) => p.split('=')));
const L = loader(path.join(__dirname, '..', '..')), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), K = L.of('starfieldplus/nebula/kept.ts'), Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const D = dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))])), inks = { eye: Y.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
const lamps = [{ x: 0.1, y: 0.3, z: 0.2, heat: 1, power: 0.9 }, { x: -0.5, y: 0.05, z: -0.2, heat: 0.74, power: 0.5 }], [x, y, z] = (how.at ?? '0.2,0.1,-0.5').split(',').map(Number), dots = Number(how.dots ?? 51), behind = Number(how.behind ?? 18);
const lum = (o) => (0.3 * (o & 255) + 0.59 * ((o >>> 8) & 255) + 0.11 * ((o >>> 16) & 255)) / 255;
for (const side of (how.side ?? '32,56,96').split(',').map(Number)) for (const seed of [21, 8]) {
  const v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.4, long: 1.8, thick: 0.6, dusty: 1, lamps, side })); V.finish(V.lightVolume(v, 0.35));
  const raw = K.within((a, b, c) => (c > 0.2 ? dots : behind)).map((f) => V.finish(K.paint([{ v, on: [true, true], x, y, z }], f, inks, 1.4))), tiles = K.joined(raw);
  let [edge, inner, n, far, worst] = [0, 0, 0, 0, [0, '']];
  tiles.forEach((t, k) => { if (k % 3 === 2) return; const o = tiles[k + 1]; let [own, ins] = [0, 0]; for (let q = 0; q < 24; q += 1) { const [a, b] = [Math.floor(((q + 0.5) / 24) * t.h), Math.floor(((q + 0.5) / 24) * o.h)]; own += Math.abs(lum(t.over[a * t.w + t.w - 1]) - lum(o.over[b * o.w])) / 24; ins += (Math.abs(lum(t.over[a * t.w + t.w - 1]) - lum(t.over[a * t.w + t.w - 2])) + Math.abs(lum(o.over[b * o.w]) - lum(o.over[b * o.w + 1]))) / 48; const [p, r] = [t.near[Math.floor((q / 24) * t.kh) * t.kw + t.kw - 1], o.near[Math.floor((q / 24) * o.kh) * o.kw]]; far = Math.max(far, Math.abs(p - r) / Math.max(p, r)); } edge += own; inner += ins; n += 1; if (own > worst[0]) worst = [own, `square ${k} (${t.w} dots) beside ${k + 1} (${o.w})`]; });
  console.log(`side ${side} cloud ${seed}: at the seams ${(edge / n).toFixed(3)}, inside ${(inner / n).toFixed(3)}: ${(edge / inner).toFixed(2)} times; worst ${worst[0].toFixed(3)} ${worst[1]}; distances differ by at most ${(100 * far).toFixed(0)}%`);
}
