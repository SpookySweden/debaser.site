/* How long is each piece of a cloud's making and looking, stage by stage, on a fresh page; and which of the long ones was the machine tidying its memory? node Temp/NEBULA-LOOK/pieces.cjs [side=32] [dots=45] */
const path = require('node:path'), { PerformanceObserver } = require('node:perf_hooks'), real = performance;
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const L = loader(path.join(__dirname, '..', '..')), of = (f) => L.of(f), M = of('starfieldplus/nebula/makers.ts'), V = of('starfieldplus/nebula/volume.ts'), R = of('starfieldplus/nebula/march.ts'), K = of('starfieldplus/nebula/kept.ts'), E = of('engine.ts'), LY = of('seeing/layers.ts');
const gc = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) gc.push([e.startTime, e.duration, e.detail?.kind]); }).observe({ entryTypes: ['gc'] });
const stages = [];
const run = (name, work) => { const t = []; for (;;) { const a = real.now(), s = work.next(); t.push([a, real.now() - a]); if (s.done === true) { stages.push([name, t]); return s.value; } } };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel(120 + ((n * 97) % 136), 60 + ((n * 57) % 196), 60 + ((n * 151) % 196))]));
run('folds', R.grainBySlices());
const v = run('making', M.makeNebula({ kind: 'birth', seed: 3, along: 0.5, long: 1.5, thick: 0.5, lamps: [{ x: 0.1, y: 0.25, z: 0, heat: 0.95, power: 1 }], side: Number(opt.side ?? 32) }));
run('light', V.lightVolume(v, 0.4, () => true));
run('look', K.paint([{ v, on: [true], x: 0, y: 0.13, z: -1.73, size: 1 }], K.outside(0, 0.13, -1.73, Number(opt.dots ?? 45)), { eye: LY.eyeOf('natural', palette), ground: E.pixel(3, 7, 5), expose: 1 }, 1));
setTimeout(() => {
  for (const [name, t] of stages) { const long = t.map(([a, d], n) => [d, n, a]).sort((p, q) => q[0] - p[0]).slice(0, 4); console.log(`${name}: ${t.length} pieces, ${t.reduce((s, [, d]) => s + d, 0).toFixed(0)} ms; longest ${long.map(([d, n, a]) => { const tidy = gc.filter(([s, l]) => s < a + d && s + l > a).reduce((s, [, l]) => s + l, 0); return `${d.toFixed(1)} (the ${n + 1}th${tidy > 0.05 ? `, ${tidy.toFixed(1)} of it tidying memory` : ''})`; }).join(', ')}`); }
}, 300);
