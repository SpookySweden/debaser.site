/*
 * Writes down the clouds `straight.cjs` asks (`clouds.json`): of the first sixteen ordinary spirals, all that stand at seven moments, then the first 90 star-birth, 60 dark, 30 blue, 30 shells and 30 blasts.
 * Written down once, so a change to a galaxy does not change what is asked. node Temp/NEBULAE/deal.cjs (a minute or two)
 */
const fs = require('node:fs'), path = require('node:path'), { loader } = require('./loader.cjs'), { home, clouds, ROOT } = require('./fly.cjs');
const left = { birth: 90, dark: 60, reflection: 30, planetary: 30, remnant: 30 }, out = [], r = (x) => Number(x.toFixed(4));
for (let which = 0; which < 16; which += 1) {
  const L = loader(ROOT), p = home(L, { w: 228, h: 128, minute: 24, cycle: 60, which }), at = clouds(p), { lampOf } = L.of('cyclical/nebula-hookup.ts'), known = new Set();
  for (const minute of [18, 22, 26, 30, 34, 38, 42]) for (const n of at(minute / 60)) {
    if (known.has(`${n.kind} ${n.seed}`) || left[n.kind] === 0) continue;
    known.add(`${n.kind} ${n.seed}`);
    left[n.kind] -= 1;
    out.push({ kind: n.kind, seed: n.seed, along: r(n.along), long: r(n.long), thick: r(n.thick), dusty: Math.round(n.dusty * 8) / 8, waist: r(n.waist), axis: n.axis.map(r), suns: n.suns.map((k) => { const s = lampOf(p.sky().systems[k], n); return [s.x, s.y, s.z, s.heat, s.power].map(r); }) });
  }
}
fs.writeFileSync(path.join(__dirname, 'clouds.json'), `[\n${out.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`);
console.log(`${out.length} clouds`);
process.exit(0);
