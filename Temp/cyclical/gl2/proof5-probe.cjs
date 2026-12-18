// Proof 5 probe: the busiest minute for all lit meetings BEGUN (A and B), summed over cycles 7, 54, 101, at WIDEST 3 and 1.
const fs = require('node:fs'); const path = require('node:path'); const ts = require('typescript');
const DIR = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
const cache = new Map();
function load(file, dir) {
  if (cache.has(file)) return cache.get(file).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} }; cache.set(file, mod);
  const req = (id) => { if (!id.startsWith('.')) return require(id); const t = path.resolve(dir, id) + '.ts'; return load(t, path.dirname(t)); };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req); return mod.exports;
}
const G = load(path.join(DIR, 'great.ts'), DIR); const rails = load(path.join(DIR, 'rails.ts'), DIR); const cosmo = load(path.join(DIR, 'cosmology.ts'), DIR);
for (const widest of [3, 1]) {
  cosmo.WIDTH.widest = widest;
  const bins = new Array(61).fill(0);
  for (const n of [7, 54, 101]) for (const m of G.meetingsOf(rails.makeCycle(0, n, { detail: 'high' }))) if (m.tally !== 'C') bins[Math.floor(m.start * 60)] += 1;
  let best = 0; for (let i = 0; i < 61; i += 1) if (bins[i] > bins[best]) best = i;
  console.log(`WIDEST ${widest}: busiest minute ${best} (${bins[best]}); by minute ${bins.join(' ')}`);
}
