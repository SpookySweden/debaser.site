// Loads a TypeScript file (and the relative .ts files it imports) in memory, with no files written: the cyclical
// checks run the very code the site does. `asIf` is where the file would live (a plant sits in a temp folder but its
// imports resolve from its real place).
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const cache = new Map();

function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}

function loadTs(file, asIf = file) {
  const key = `${file}|${asIf}`;
  if (cache.has(key)) return cache.get(key).exports;
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(key, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(asIf, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}

module.exports = { loadTs };
