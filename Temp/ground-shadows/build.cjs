// The drawer's own files as one script for a page. `bundle({ name, from, plants })`: `from` null, the files as they stand; or a commit, the files as they stood there (BASE: before this lane touched them, for what is held beside it).
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), { execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'), T = 'app/lib/backdrops/starfieldplus/terrain', BASE = fs.readFileSync(path.join(__dirname, 'base.txt'), 'utf8').trim();
const kept = new Map(), textOf = (file, from) => { if (from === null) return fs.readFileSync(path.join(ROOT, file), 'utf8'); const k = `${from}:${file}`; if (!kept.has(k)) kept.set(k, execFileSync('git', ['show', k], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] })); return kept.get(k); };
const there = (file, from) => { try { textOf(file, from); return true; } catch { return false; } };
function bundle({ name = 'ROUND', from = null, plants = [] } = {}) {
  const ids = new Map(), out = [], used = new Set(), add = (file) => {
    if (ids.has(file)) return ids.get(file); const id = ids.size; ids.set(file, id); let text = textOf(file, from);
    plants.forEach(([f, a, b], k) => { if (!file.endsWith(f)) return; if (text.split(a).length !== 2) throw new Error(`not once in ${f}: ${a}`); text = text.replace(a, () => b); used.add(k); });
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, removeComments: true } }).outputText.replace(/require\("([^"]+)"\)/g, (_, s) => `require(${add(path.posix.join(path.posix.dirname(file), `${s}.ts`))})`);
    out[id] = `function (module, exports, require) {\n${js}\n}`; return id; };
  const main = ['squares', 'bed', 'finer', 'words', 'round', 'near-words', 'near', 'call-up', 'far', 'shade-words', 'shade', 'air-lit', 'great-switch'].map((n) => `${T}/round/${n}.ts`).filter((f) => there(f, from)).map(add);
  if (used.size !== plants.length) throw new Error('a plant found no file');
  const code = `${require('../round-ground/no-wait.cjs')}const ${name} = (() => { const M = {}, F = [${out.join(',\n')}]; const require = (id) => { if (!M[id]) { M[id] = { exports: {} }; F[id](M[id], M[id].exports, require); } return M[id].exports; }; return Object.assign({}, ${main.map((k) => `require(${k})`).join(', ')}); })();`; new Function(code); return code;
}
module.exports = { bundle, BASE, ROOT, T };
