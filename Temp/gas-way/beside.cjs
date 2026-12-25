// BEFORE AND AFTER: a view of a world, 600 x 323, as another copy of the repo draws it (left) and as this one does (right).
//   node Temp/gas-way/beside.cjs <out.png> <the other copy's folder> "name;seed turn kind lat lon height ring(0/1) [sun x,y,z]" ...      (the copy: git archive <commit> app/lib Temp package.json tsconfig.json, with node_modules linked)
const path = require('node:path'), { execFile } = require('node:child_process');
const [out, other, ...views] = process.argv.slice(2);
if (other === '--one') {
  // (One picture, by the copy this file is told to use.)
  const [root, spec] = views, K = require(path.join(root, 'Temp/gas-way/kit.cjs')), [seed, turn, kind, lat, lon, height, ring, sun] = spec.split(' ');
  const s = K.still(600, 323, { seed: +seed, turn: +turn, kind, lat: +lat, at: K.atLon(+lat, +lon), ...(sun ? { light: sun.split(',').map(Number) } : {}), ...(ring === '1' ? { view: { ring: [1.45, 2.3] } } : {}) }, +height);
  void K.png(s.px, 600, 323, out).then(() => console.log(spec, s.ms().toFixed(1), 'ms'));
} else (async () => {
  setTimeout(() => process.exit(3), 170_000).unref();
  const K = require('./kit.cjs'), here = path.join(__dirname, '../..'), parts = [], jobs = [];
  for (const [n, v] of views.entries()) for (const [c, root] of [other, here].entries()) {
    const [name, spec] = v.split(';'), f = `${out}.${n}${c}.png`;
    jobs.push(() => new Promise((done) => execFile(process.execPath, [__filename, f, '--one', root, spec], (e, said, bad) => { console.log(c ? 'after ' : 'before', (said + bad).trim()); done(); })));
    parts.push({ input: Buffer.from(`<svg width="600" height="20"><text x="2" y="14" font-family="DejaVu Sans Mono, monospace" font-size="13" fill="#bbb">${c ? 'after' : 'before'}: ${name}</text></svg>`), left: c * 612, top: n * 351 + 4 }, { input: f, left: c * 612, top: n * 351 + 24 });
  }
  const one = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); };
  await Promise.all([one(), one(), one()]);
  await K.sharp({ create: { width: 1212, height: views.length * 351, channels: 3, background: '#08080a' } }).composite(parts).png({ palette: true }).toFile(out);
  for (const p of parts) if (typeof p.input === 'string') require('node:fs').unlinkSync(p.input);
})();
