// A file of the terrain's with a fault put in, in memory: the ladder's own loader reads a planted copy instead (each fault found exactly once). `plant`: 'from|||to'.
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
function load(L, file, plant) { const [from, to] = plant.split('|||'), text = fs.readFileSync(file, 'utf8'); if (text.split(from).length !== 2) throw new Error(`plant not found once: ${from}`); const js = ts.transpileModule(text.replace(from, () => to), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, m = { exports: {} }; new Function('module', 'exports', 'require', js)(m, m.exports, (s) => L.get(path.join(path.dirname(file), `${s}.ts`))); return m.exports; }
module.exports = { load };
