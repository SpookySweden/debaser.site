// The drawer's own files, read plainly, with things-made.ts among them. `plants`: [file, from, to], each found once.
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), { switched } = require('../terrain-bake2/loader.cjs'), ROOT = path.join(__dirname, '..', '..'), ROUND = path.join(ROOT, 'app/lib/backdrops/starfieldplus/terrain/round');
function code(plants = [], files = ['squares', 'finer', 'bed', 'things-made']) {
  const had = new Map(), left = new Set(plants), load = (file) => { if (had.has(file)) return had.get(file).exports; let text = switched(fs.readFileSync(file, 'utf8')).replace(/\r\n/g, '\n'); for (const p of plants) if (file.endsWith(p[0])) { if (text.split(p[1]).length !== 2) throw new Error(`not once in ${p[0]}: ${p[1]}`); text = text.replace(p[1], () => p[2]); left.delete(p); }
    const m = { exports: {} }; had.set(file, m); new Function('module', 'exports', 'require', ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(m, m.exports, (s) => load(path.join(path.dirname(file), `${s}.ts`))); return m.exports; };
  const out = Object.assign({}, ...files.map((n) => load(path.join(ROUND, `${n}.ts`)))); if (left.size) throw new Error(`no such file read: ${[...left][0][0]}`); return out;
}
module.exports = { code, ROOT, ROUND };
