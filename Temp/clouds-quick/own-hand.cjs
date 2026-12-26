/* eslint-disable */
/* The page's own hand (where no helper answers), from nothing, in slices of 2 ms, with the kernel and without, by turns, each in a process of its own: node Temp/clouds-quick/own-hand.cjs [rounds]. What a slice takes: nineteen in twenty, the longest. */
const { spawnSync } = require('node:child_process');
if (process.argv[2] === 'one') {
  const { loader, ROOT } = require('../nebula-body/world.cjs'), L = loader(ROOT), real = require('node:perf_hooks').performance, H = L.of('starfieldplus/nebula/helper.ts'), K = L.of('starfieldplus/nebula/kept.ts'), E = L.of('engine.ts'), dyes = require('../NEBULAE/png.cjs').dyes(), t = []; let tiles = null;
  L.of('starfieldplus/nebula/looking.ts').LOOKS.today = process.argv[3] === 'kernel';
  const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dyes(n).map((q) => Math.round(q * 255)))])), making = { kind: 'birth', seed: 2360775729, along: 0, long: 2.8, thick: 0.754, dusty: 0.375, lamps: [{ x: 0.185, y: 0.0383, z: -0.0497, heat: 1, power: 1.94 }], sky: [-0.0263, 0.0147, 0.2339, 8322, 0.92] };
  const mine = H.makeHelper((m) => { if (m.type === 'seen') tiles = m.tiles; }, () => real.now(), true);
  mine.take({ type: 'look', id: 1, parts: [{ block: { name: 'a', side: 32, making }, age: 0.4, on: [true], x: 0, y: 0.13, z: -1.73, size: 1 }], frames: [K.outside(0, 0.13, -1.73, 45)], inks: { eye: L.of('seeing/layers.ts').eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 }, long: 1 });
  while (mine.more()) { const a = real.now(); mine.goOn(2); t.push(real.now() - a); }
  const s = [...t].sort((a, b) => a - b); console.log(JSON.stringify([t.length, s[Math.floor(s.length * 0.95)], s.at(-1), t.reduce((a, b) => a + b, 0), tiles !== null])); process.exit(0);
}
const got = { plain: [], kernel: [] }; for (let n = 0; n < Number(process.argv[2] ?? 6); n += 1) for (const w of n % 2 ? ['kernel', 'plain'] : ['plain', 'kernel']) got[w].push(JSON.parse(spawnSync(process.execPath, [__filename, 'one', w], { encoding: 'utf8' }).stdout));
const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1]; for (const [w, l] of Object.entries(got)) console.log(`${w}: ${mid(l.map((q) => q[0]))} slices, nineteen in twenty within ${mid(l.map((q) => q[1])).toFixed(1)} ms, the longest ${mid(l.map((q) => q[2])).toFixed(1)} (each run's: ${l.map((q) => q[2].toFixed(1)).join(' ')}), all of it ${mid(l.map((q) => q[3])).toFixed(0)} ms`);
