// LAND GROWN BY RAIN: what its check, its pictures and its stopwatches share: the site's own terrain code loaded in Node, its worlds, and reading the grown land.
const path = require('node:path');
const fs = require('node:fs');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', '..');
const SF = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const TERRAIN = path.join(SF, 'terrain');
const GROWN = path.join(TERRAIN, 'grown');

/** A loader of the site's TypeScript. `plants`: [file under terrain/, find, put] each found exactly once: a fault planted in memory. `math`: another machine's Math. */
function load({ plants = [], math = Math } = {}) {
  const cache = new Map();
  const left = plants.map(([file, find, put]) => ({ file: path.join(TERRAIN, file), find, put }));
  const of = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    for (const p of left) if (p.file === file) { if (text.split(p.find).length !== 2) throw new Error(`plant: found ${text.split(p.find).length - 1} times in ${path.basename(file)}: ${p.find}`); text = text.replace(p.find, () => p.put); p.done = true; }
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const need = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); for (const f of [`${base}.ts`, path.join(base, 'index.ts')]) if (fs.existsSync(f)) return of(f); throw new Error(`no ${spec} from ${file}`); };
    new Function('module', 'exports', 'require', 'Math', `${js}\n//# sourceURL=${file}`)(mod, mod.exports, need, math);
    return mod.exports;
  };
  const L = { of, T: { ...of(path.join(TERRAIN, 'planet.ts')), ...of(path.join(TERRAIN, 'tiles.ts')), ...of(path.join(TERRAIN, 'biome.ts')) } };
  for (const n of ['switch', 'ball', 'grid', 'way', 'rain', 'rough', 'coarse', 'beds', 'doors', 'lines', 'pieces', 'ask', 'helper', 'live']) { const f = path.join(GROWN, `${n}.ts`); if (fs.existsSync(f)) L[n] = of(f); }
  for (const p of left) of(p.file);
  for (const p of left) if (!p.done) throw new Error(`plant: ${p.file} was never loaded`);
  return L;
}

module.exports = { load };
