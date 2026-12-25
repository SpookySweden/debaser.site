// The drawer's own files as one script for a page, `ROUND` its name. (Forty lines, as the valley's page has them; no library.)
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'); const T = path.join(__dirname, '..', '..', 'app/lib/backdrops/starfieldplus/terrain');
function bundle(plants = []) {
  const ids = new Map(), out = []; const add = (file) => { if (ids.has(file)) return ids.get(file); const id = ids.size; ids.set(file, id); let text = fs.readFileSync(file, 'utf8'); for (const [f, a, b] of plants) if (file.endsWith(f)) { if (text.split(a).length !== 2) throw new Error(`not once in ${f}: ${a}`); text = text.replace(a, () => b); }
    let js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, removeComments: true } }).outputText; js = js.replace(/require\("([^"]+)"\)/g, (_, s) => `require(${add(path.join(path.dirname(file), `${s}.ts`))})`); out[id] = `function (module, exports, require) {\n${js}\n}`; return id; };
  const main = ['squares', 'bed', 'finer', 'words', 'round', 'near-words', 'near', 'hand', 'raise', 'lake', 'lakes', 'lake-words', 'pool', 'hand-store', 'hand-keys', 'water-helper'].map((n) => add(path.join(T, 'round', `${n}.ts`))); const code = `${require('./no-wait.cjs')}const ROUND = (() => { const M = {}, F = [${out.join(',\n')}]; const require = (id) => { if (!M[id]) { M[id] = { exports: {} }; F[id](M[id], M[id].exports, require); } return M[id].exports; }; return Object.assign({}, ${main.map((k) => `require(${k})`).join(', ')}); })();`; new Function(code); return code;
}
const lookText = (look) => JSON.stringify({ ...look, ink: [...look.ink], grown: [...look.grown], matters: [...look.matters] });
module.exports = { bundle, lookText };
