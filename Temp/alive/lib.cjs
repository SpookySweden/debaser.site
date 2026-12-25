// LIFE ON THE LAND's bench: the alive/ folder's own files, and a piece of land for them out of the ladder's real squares (kept in Temp/round-ground/out once grown).
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'); process.env.ROUND_WORLD ??= 'temperate:3';
const ROOT = path.join(__dirname, '..', '..'), T = path.join(ROOT, 'app/lib/backdrops/starfieldplus/terrain'), OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
/** The board's landing (origin/claude/land-board, views.cjs): never another. */
const LANDING = { at: [-0.5178650759145166, -0.4261627081493106, -0.7417554242005227], height: 677.7251330841625, yaw: -2.0031972255323915 };
/** `plants`: [file, from, to], each found once: faults for the check. */
function code(plants = []) {
  const had = new Map(), left = new Set(plants); const load = (file) => { if (had.has(file)) return had.get(file).exports; let text = fs.readFileSync(file, 'utf8'); for (const p of plants) if (file.endsWith(p[0])) { if (text.split(p[1]).length !== 2) throw new Error(`not once in ${p[0]}: ${p[1]}`); text = text.replace(p[1], () => p[2]); left.delete(p); }
    const m = { exports: {} }; had.set(file, m); const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText; new Function('module', 'exports', 'require', js)(m, m.exports, (s) => load(path.join(path.dirname(file), `${s}.ts`))); return m.exports; };
  const all = {}; for (const n of ['laws', 'whole', 'land', 'season', 'places', 'year', 'marks', 'animals', 'birds', 'ask']) if (fs.existsSync(path.join(T, 'alive', `${n}.ts`))) Object.assign(all, load(path.join(T, 'alive', `${n}.ts`))); if (left.size) throw new Error('a plant whose file nobody read'); if (all.ALIVE) all.ALIVE.on = true; return all;
}
const on = (C, at, l) => { let f = 0, t = -1; C.FACES.forEach((F, k) => { const d = C.dot(at, F.slice(0, 3)); if (d > t) { t = d; f = k; } }); const F = C.FACES[f], n = 4 ** l; return [f, ((C.dot(at, F.slice(3, 6)) / t + 1) / 2) * n, ((C.dot(at, F.slice(6, 9)) / t + 1) / 2) * n]; };
/** The piece of level 5 a place lies in: the sixteen squares read, the sky asked. */
async function land(A, { at = LANDING.at, name } = {}) {
  const W = require('../round-ground/world.cjs'), D = W.code(); let [f, i, j] = name ? name.split('/').map(Number).slice(1) : on(D, at, 5).map(Math.floor); const names = []; for (let b = 0; b < 4; b += 1) for (let a = 0; a < 4; a += 1) names.push(`6/${f}/${i * 4 + a}/${j * 4 + b}`); await W.many(names); W.rest();
  const sky = path.join(OUT, `sky-${process.env.ROUND_WORLD.replace(':', '-')}-${f}-${i}-${j}.json`); if (!fs.existsSync(sky)) { const r = W.raw(names[5]); W.start(); const X = require('../metre/lib.cjs'), L = X.open(), w = X.world(L, W.WORLD).w; fs.writeFileSync(sky, JSON.stringify({ heat: r.ch[180], rain: r.cw[180], lean: w.axis, seed: w.seed, kind: w.kind })); }
  const S = JSON.parse(fs.readFileSync(sky)), squares = Object.fromEntries(names.map((n) => [n, W.read(n)])); const P0 = A.pieceOf(f, i, j, S.seed, trial(S), (a, b) => squares[`6/${f}/${a}/${b}`], A.LAWS.mmAtOne); if (process.env.ALIVE_TRIAL) P0.lat = Math.round(1000 * Math.sin((trial(S).lat * Math.PI) / 180)); return { W, f, i, j, sky: S, squares, piece: P0 };
}
/** ALIVE_TRIAL=lean in degrees,warmth at the sea,latitude in degrees: the same land under another sky. Never this world: a trial of the law. */
function trial(S) { if (!process.env.ALIVE_TRIAL) return S; const [lean, heat, lat] = process.env.ALIVE_TRIAL.split(',').map(Number); return { ...S, lean: (lean * Math.PI) / 180, heat, lat }; }
module.exports = { code, land, on, LANDING, OUT, ROOT, T };
