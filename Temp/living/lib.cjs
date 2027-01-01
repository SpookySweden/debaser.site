// ONE LIVING PLACE's bench: the living/ folder's own files on a real piece of land (Temp/alive/lib.cjs grows or reads it). ROUND_WORLD says which world.
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), ALIVE = require('../alive/lib.cjs'), { ROOT, T } = ALIVE, OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'app/lib/life/data/farming.json'), 'utf8')).sky;
/** `plants`: [file, from, to], each found once. */
function code(plants = []) { const had = new Map(), left = new Set(plants), load = (file) => { if (had.has(file)) return had.get(file).exports; let text = fs.readFileSync(file, 'utf8'); for (const p of plants) if (file.endsWith(p[0])) { if (text.split(p[1]).length !== 2) throw new Error(`not once in ${p[0]}: ${p[1]}`); text = text.replace(p[1], () => p[2]); left.delete(p); } const m = { exports: {} }; had.set(file, m); new Function('module', 'exports', 'require', ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(m, m.exports, (s) => load(path.join(path.dirname(file), `${s}.ts`))); return m.exports; };
  const all = {}; for (const n of ['laws', 'weather', 'flow', 'maps', 'water', 'green', 'fire', 'herds', 'day']) Object.assign(all, load(path.join(T, 'living', `${n}.ts`))); if (left.size) throw new Error('a plant whose file nobody read'); return all; }
/** The piece `5/f/i/j` and its squares. */
async function place(name) { const A = ALIVE.code(), l = await ALIVE.land(A, { name }), of = (i, j) => l.squares[`6/${l.f}/${i}/${j}`]; l.W.rest(); return { A, l, P: l.piece, of }; }
/** The maps' fingerprint: one number for all of them. */
function print(m) { let h = 7; for (const a of [m.earth, m.run, m.soil, m.table, m.snow, m.green, m.straw, m.wood, m.litter, m.rich, m.damp, m.floor, m.ash, m.burntBy, m.worn]) for (let i = 0; i < a.length; i += 1) h = Math.imul(h ^ a[i], 16777619); return h >>> 0; }
const sum = (a) => { let s = 0; for (const v of a) s += v; return s; };
/** Every drop: what lies in the maps and is on its way from beyond, less what came, and what went. 0. */
const water = (m) => sum(m.run) + sum(m.soil) + sum(m.table) + sum(m.snow) - m.tally.rain - m.tally.given + m.tally.drunk + m.tally.gone;
const earth = (m) => sum(m.earth) + m.tally.worn - m.tally.laid;
module.exports = { code, place, print, water, earth, sum, DATA, OUT, ROOT, T };
