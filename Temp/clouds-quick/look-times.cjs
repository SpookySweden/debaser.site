/* eslint-disable */
/* How long the helper is at a picture, with the kernel and without, by turns: node Temp/clouds-quick/look-times.cjs [rounds]. Real stopwatch, one process, nothing beside it. */
globalThis.__timing = true;
const { loader, ROOT } = require('../nebula-body/world.cjs'), L = loader(ROOT), of = (n) => L.of(`starfieldplus/nebula/${n}.ts`), [V, K, Q, MK] = ['volume', 'kept', 'looking', 'makers'].map(of), rounds = Number(process.argv[2] ?? 5);
const E = L.of('engine.ts'), dyes = require('../NEBULAE/png.cjs').dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dyes(n).map((q) => Math.round(q * 255)))])), inks = { eye: L.of('seeing/layers.ts').eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
const making = { kind: 'birth', seed: 2360775729, along: 0, long: 2.8, thick: 0.754, dusty: 0.375, lamps: [{ x: 0.185, y: 0.0383, z: -0.0497, heat: 1, power: 1.94 }], sky: [-0.0263, 0.0147, 0.2339, 8322, 0.92] }, more = [{ x: -0.42, y: 0.12, z: 0.3, heat: 0.95, power: 1.1 }, { x: 0.1, y: -0.3, z: 0.4, heat: 0.6, power: 1.5 }];
const lit = (m, age) => { const v = V.finish(MK.makeNebula({ ...m, side: 96 })); V.finish(V.lightVolume(v, age, () => true)); return v; }, blocks = { birth: lit(making, 0.447), 'three suns': lit({ ...making, lamps: [...making.lamps, ...more] }, 0.35), dark: lit({ ...making, kind: 'dark' }, 0.3), veil: lit({ ...making, kind: 'reflection' }, 0.3) };
const way = [1.9, 0.5, 1.4].map((q) => q / Math.hypot(1.9, 0.5, 1.4)), now = () => Number(process.hrtime.bigint()) / 1e6;
const jobs = Object.entries(blocks).flatMap(([name, v]) => { const on = v.lamps.map(() => true), at = (off) => ({ v, on, x: way[0] * off, y: way[1] * off, z: way[2] * off }); return [[`${name} from outside, 240 x 240`, () => V.finish(K.paint([at(1.7)], K.outside(...way.map((q) => q * 1.7), 240), inks))], ...(name === 'veil' ? [] : [[`${name}, the sky within, ${K.within(() => 28).length} tiles`, () => K.within(() => 28).map((f) => V.finish(K.paint([at(0.3)], f, inks)))]])]; });
for (const [name, make] of jobs) {
  const took = { kernel: [], plain: [] };
  for (let r = 0; r <= rounds; r += 1) for (const way_ of r % 2 ? ['kernel', 'plain'] : ['plain', 'kernel']) { Q.LOOKS.today = way_ === 'kernel'; const from = now(); make(); if (r > 0) took[way_].push(now() - from); }
  const mid = (a) => a.sort((p, q) => p - q)[a.length >> 1], [k, p] = [mid(took.kernel), mid(took.plain)];
  console.log(`${name}: ${k.toFixed(0)} / ${p.toFixed(0)} ms, ${(p / k).toFixed(1)} times as quick`);
}
