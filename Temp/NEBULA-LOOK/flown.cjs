/*
 * Flown into, straight on: how much one look takes in at each place on the way, and where it changes the most.   node Temp/NEBULA-LOOK/flown.cjs [cloud=3] [step=0.05]
 */
const path = require('node:path'), { loader } = require('../NEBULAE/loader.cjs');
const how = Object.fromEntries(process.argv.slice(2).map((p) => p.split('=')));
const L = loader(path.join(__dirname, '..', '..')), V = L.of('starfieldplus/nebula/volume.ts'), M = L.of('starfieldplus/nebula/makers.ts'), KP = L.of('starfieldplus/nebula/kept.ts'), LY = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const palette = Object.fromEntries(E.DYES.map((name) => [name, 0xffffffff])), seen = KP.newSight(), lamp = (x, y, z, heat, power = 1) => ({ x, y, z, heat, power });
const step = Number(how.step ?? 0.05);
for (const [seed, age] of [[3, 0.12], [8, 0.4], [21, 0.7]]) {
  if (how.cloud !== undefined && Number(how.cloud) !== seed) continue;
  const v = V.finish(M.makeNebula({ kind: 'birth', seed, along: 0.5, lamps: [lamp(0.12, 0.2, 0, 0.95), lamp(-0.4, 0, 0.3, 0.8)], side: 64 }));
  V.finish(V.lightVolume(v, age));
  for (const layer of ['natural', 'gases', 'heat']) {
    const inks = { eye: LY.eyeOf(layer, palette), ground: 0, expose: 1 }, light = [], hides = [];
    for (let off = 3.5; off > -0.001; off -= step) { let [a, b] = [0, 0]; for (let j = -12; j <= 12; j += 1) for (let i = -20; i <= 20; i += 1) { const l = Math.hypot(i / 30, j / 30, 1); KP.sight([{ v, on: [true, true], x: 0, y: 0, z: -off }], i / 30 / l, j / 30 / l, 1 / l, 0.5, inks, 1, seen); a += seen.most / 1025; b += seen.hides / 1025; } light.push(a); hides.push(b); }
    const best = Math.max(...light), by = light.map((q, n) => (n === 0 ? 0 : (q - light[n - 1]) / best)), most = by.reduce((m, q, n) => (Math.abs(q) > Math.abs(by[m]) ? n : m), 0);
    console.log(`cloud ${seed} ${layer}: most ${(100 * by[most]).toFixed(1)}% at ${(3.5 - most * step).toFixed(2)}`);
    if (layer === 'gases') console.log(`   light ${light.slice(-24).map((q) => (100 * q / best).toFixed(0)).join(' ')}\n   hides ${hides.slice(-24).map((q) => (100 * q).toFixed(0)).join(' ')}`);
  }
}
