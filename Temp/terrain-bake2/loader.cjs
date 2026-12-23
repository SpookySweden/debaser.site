// BAKE2's TypeScript loader for Node (in memory, as the other terrain checks do). `overrides` maps a real .ts path to the
// path of a planted copy to read instead (the mutate runner's plants); the planted file still resolves its imports from the
// real folder. Used by Temp/check-terrain-bake2.cjs and by the helper thread (helper-thread.cjs).
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..', '..');
const TERRAIN = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'terrain');

/** The overrides the environment names (BAKE_SRC, TILES_SRC): the same in the page's thread and in a helper thread. */
function envOverrides() {
  const o = {};
  if (process.env.BAKE_SRC) o[path.join(TERRAIN, 'bake-thread.ts')] = process.env.BAKE_SRC;
  if (process.env.TILES_SRC) o[path.join(TERRAIN, 'tiles.ts')] = process.env.TILES_SRC;
  if (process.env.SRC_OVERRIDES) for (const [from, to] of Object.entries(JSON.parse(process.env.SRC_OVERRIDES))) o[path.join(TERRAIN, from)] = to;
  return o;
}

function makeLoader(overrides = envOverrides()) {
  const cache = new Map();
  function load(file) {
    if (cache.has(file)) return cache.get(file).exports;
    const text = fs.readFileSync(overrides[file] ?? file, 'utf8');
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const dir = path.dirname(file);
    const req = (spec) => {
      if (!spec.startsWith('.')) return require(spec);
      const base = path.resolve(dir, spec);
      for (const candidate of [base + '.ts', path.join(base, 'index.ts')]) if (overrides[candidate] !== undefined || fs.existsSync(candidate)) return load(candidate);
      throw new Error(`cannot find ${spec} from ${file}`);
    };
    new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
    return mod.exports;
  }
  return load;
}

module.exports = { makeLoader, envOverrides, ROOT, TERRAIN };
