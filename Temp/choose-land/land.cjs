// The land of this lane's bench: what lies packed in Temp/call-up/measure.html (eyes from 4 km down, turning forty degrees to either side near the ground and walking 22 m), and the drawer's own files as one script: as they are now, or as they were before this lane (old/).
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), { UNPACK } = require('../round-ground/pack.cjs'), PAGE = path.join(__dirname, '..', 'call-up', 'measure.html'), ROOT = path.join(__dirname, '..', '..'), ROUND = path.join(ROOT, 'app/lib/backdrops/starfieldplus/terrain/round');
/** HOW NEAR A PIECE COMES (squares.ts, COMES) is no matter of choosing either: the way before gets the same rule. */
const NEARER = (() => { const m = fs.readFileSync(path.join(ROUND, 'squares.ts'), 'utf8').match(/COMES = \{ at: ([\d.]+).*map: \{ wide: ([\d_]+)/); return ['round/squares.ts', 'number => wide / STEPS / (stepCells * cell);', `number => ((wide > ${m[2]} ? 1 : ${m[1]}) * wide) / STEPS / (stepCells * cell);`]; })();
/** THE COUNTRY tells far land taller, by how far off each place lies; the way before this lane knew one height for a picture, and the packed land was made for that. How pieces are CHOSEN is asked here, not how tall they stand (check-country.cjs has that): so both ways get the land as tall as it is. */
const LAW = ['round/squares.ts', 'export const STAND = { from: 3000,', 'export const STAND = { from: 1000000000,'], LAWFUL = fs.readFileSync(path.join(ROUND, 'squares.ts'), 'utf8').includes(LAW[1]);
/** `plants`: [file, from, to], each found once; `old`: squares.ts, round.ts and words.ts out of old/. */
function bundle(plants = [], old = false, name = 'ROUND') {
  if (LAWFUL && !old) plants = [...plants, LAW]; if (old) plants = [...plants, NEARER];
  const ids = new Map(), out = [], left = new Set(plants), add = (file) => { if (ids.has(file)) return ids.get(file); const id = ids.size, kept = path.join(__dirname, 'old', path.basename(file)); ids.set(file, id); let text = fs.readFileSync(old && fs.existsSync(kept) ? kept : file, 'utf8').replace(/\r\n/g, '\n');
    for (const p of plants) if (file.endsWith(p[0])) { if (text.split(p[1]).length !== 2) throw new Error(`not once in ${p[0]}: ${p[1]}`); text = text.replace(p[1], () => p[2]); left.delete(p); }
    const js = ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, removeComments: true } }).outputText.replace(/require\("([^"]+)"\)/g, (_, s) => `require(${add(path.join(path.dirname(file), `${s}.ts`))})`); out[id] = `function (module, exports, require) {\n${js}\n}`; return id; };
  const main = ['squares', 'bed', 'finer', 'words', 'round', 'near-words', 'near', ...(old ? [] : ['land-helper', 'choose'])].map((n) => add(path.join(ROUND, `${n}.ts`))); if (left.size) throw new Error(`not once in ${[...left][0][0]}: no such file read`);
  return `const ${name} = (() => { const M = {}, F = [${out.join(',\n')}]; const require = (id) => { if (!M[id]) { M[id] = { exports: {} }; F[id](M[id], M[id].exports, require); } return M[id].exports; }; return Object.assign({}, ${main.map((k) => `require(${k})`).join(', ')}); })();`;
}
const drawer = (plants = [], old = false) => new Function(`${bundle(plants, old)} return ROUND;`)();
/** The prepared land's page: here if its script has made it (Temp/call-up/measure.cjs), or as it stood in the land's line (33 MB: it stays on the branch, docs/lanes/README.md). Without either nothing can be judged, and that is said. */
function page() {
  if (fs.existsSync(PAGE)) return fs.readFileSync(PAGE, 'utf8');
  try { return require('node:child_process').execFileSync('git', ['show', 'f19615870:Temp/call-up/measure.html'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e9, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { console.log("NOT JUDGED: the prepared land isn't here: it stays on the land's branch (git fetch origin claude/round-ground, or make it: node Temp/call-up/measure.cjs)"); process.exit(3); }
}
function packed() { const t = page(), a = t.indexOf('id="land">') + 10, c = t.lastIndexOf('const PLACE ='); return { body: t.slice(a, t.indexOf('</script>', a)), data: t.slice(c, t.indexOf('\n', c)) }; }
/** The numbers beside the land: PLACE, VIEWS, LOOK, HEADS. */
const told = (data) => new Function(`${data}\nreturn { PLACE, VIEWS, LOOK, HEADS };`)();
/** `get(l, f, i, j)`: a square down to level 8, or null. */
async function land(R) { const { body, data } = packed(), D = told(data), un = new Function('ROUND', `${UNPACK} return unpack;`)(R), one = await un(D.HEADS, body), file = path.join(__dirname, 'more.json'), m = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null, two = m ? await un(m.heads, m.body) : () => null, packed_ = (l, f, i, j) => one(`${l}/${f}/${i}/${j}`); if (LAWFUL) D.LOOK.woods ??= WOODS; return { ...D, more: m, packed: packed_, get: (l, f, i, j) => packed_(l, f, i, j) ?? two(`${l}/${f}/${i}/${j}`) }; }
/** (The packed light is older than the country's inks: its two woods and its meadow, a sun like ours.) */
const WOODS = [0.05, 0.13, 0.05, 0.02, 0.08, 0.06, 0.25, 0.4, 0.08];
module.exports = { LAWFUL, WOODS, packed, told, land, drawer, bundle, UNPACK, ROOT };
