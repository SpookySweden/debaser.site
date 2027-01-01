/* `same-sky.cjs`'s loader by itself: a timing sent to another machine may need nothing that starts a program. */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
/** Loads a tree's TypeScript with a clock and a dice of our own. */
function loader(root) {
  const lib = path.join(root, 'app', 'lib');
  const clock = require('./stopwatch.cjs').stopwatch(); // (A bench that TIMES sets globalThis.__timing first: see there.)
  const performance = { now: clock.now, mark() {}, measure() {} };
  const RealDate = Date;
  const NOW = RealDate.UTC(2026, 11, 22, 8);
  class FakeDate extends RealDate { constructor(...a) { if (a.length) super(...a); else super(NOW + clock.told()); } static now() { return NOW + clock.told(); } }
  let seed = 7;
  Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    const mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); for (const f of [base + '.ts', base + '.tsx', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return load(f); throw new Error(`cannot resolve ${spec} from ${file}`); };
    new Function('module', 'exports', 'require', 'performance', 'Date', `${js}\n//# sourceURL=${file.replace(/\\/g, '/')}`)(mod, mod.exports, req, performance, FakeDate);
    return mod.exports;
  };
  return { of: (rel) => load(path.join(lib, 'backdrops', ...rel.split('/'))), tick: clock.tick };
}
module.exports = { loader };
