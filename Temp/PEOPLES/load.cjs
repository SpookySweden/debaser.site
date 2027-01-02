/** The site's own TypeScript, read as it stands (no compiled copy that could be old): `load('app/lib/life/galaxy/history')`. `swap`: [file, from, to] put in on the way (planted faults). */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const ROOT = path.join(__dirname, '..', '..');
function loader(swaps = []) {
  const cache = new Map();
  const used = new Set();
  const load = (base) => {
    const file = [base, `${base}.ts`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f) && fs.statSync(f).isFile());
    if (file === undefined) throw new Error(`no file for ${base}`);
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} };
    cache.set(file, mod);
    if (file.endsWith('.json')) return (mod.exports = JSON.parse(fs.readFileSync(file, 'utf8')));
    let text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    for (const [name, from, to] of swaps) {
      if (!file.replace(/\\/g, '/').endsWith(name)) continue;
      if (!text.includes(from)) throw new Error(`NO PLANT TEXT in ${name}: ${from}`);
      text = text.replace(from, to);
      used.add(name);
    }
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText;
    new Function('module', 'exports', 'require', js)(mod, mod.exports, (name) => (name.startsWith('.') ? load(path.resolve(path.dirname(file), name)) : require(name)));
    return mod.exports;
  };
  return (name) => load(path.join(ROOT, name));
}
module.exports = { load: loader(), loader, ROOT };
