// A WORLD FROM AFAR's bench: the small ball (round/afar.ts) and the card's own, looked at by the same eye. An eye here looks straight at the world's middle from so far that the ball is `r` cells wide to one side.
const fs = require('node:fs'), path = require('node:path'), W = require('../round-ground/world.cjs'), { hour } = require('../round-ground/hour.cjs'), ts = require('typescript'), zlib = require('node:zlib');
const OUT = path.join(__dirname, 'out'); fs.mkdirSync(OUT, { recursive: true });
const C = W.code(), dot = C.dot, unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** afar.ts as the page has it, read plainly. `plants`: [from, to], each found once. */
const TELLS = ['pixels[y * w + x] = cell >>> 0;', 'pixels[y * w + x] = (0xff000000 + (light + 1) * 256 + ink + 1) >>> 0;'];
function afar(plants = [], tells = true) {
  const had = new Map(), load = (file) => { if (had.has(file)) return had.get(file).exports; let text = fs.readFileSync(file, 'utf8'); if (file.endsWith('afar.ts')) for (const [a, b] of plants) { if (text.split(a).length !== 2) throw new Error(`not once in afar.ts: ${a}`); text = text.replace(a, () => b); }
    const m = { exports: {} }; had.set(file, m); new Function('module', 'exports', 'require', ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(m, m.exports, (s) => load(path.join(path.dirname(file), `${s}.ts`))); return m.exports; };
  const its = load(path.join(W.T, 'round', 'afar.ts')); return tells ? { ...its, tell: afar([...plants, TELLS], false).drawAfar } : its;
}
/** Level 0 as the bench has it: a face's shares and heights. */
const faces = () => { void W.RECORD.S; return [0, 1, 2, 3, 4, 5].map((f) => ({ shares: W.RECORD.seen(`0/${f}/0/0`), h: W.read(`0/${f}/0/0`).h })); };
/** Level 0 out of the site's own files alone (ball.bin's heights, shares.bin's level 1 by sixteens): what a page or a helper has. */
const HALF = 74 * Math.PI / 360;
/** `side`: degrees round the world from the landing, `tip`: degrees up toward the pole. */
function placeAt(side = 0, tip = 0) { const [x, y, z] = W.river().at, a = side * Math.PI / 180, p = unit([x * Math.cos(a) + z * Math.sin(a), y, z * Math.cos(a) - x * Math.sin(a)]); if (!tip) return p; const lat = Math.asin(p[1]) + tip * Math.PI / 180, l = Math.hypot(p[0], p[2]), m = Math.min(1.5, Math.max(-1.5, lat)); return [p[0] / l * Math.cos(m), Math.sin(m), p[2] / l * Math.cos(m)]; }
/** The eye over a place, `r` cells of ball in a picture of w x h, with the page's usual lens told by `cell`. */
const CELL = 2 * Math.tan(HALF) / 600; function eyeOver(p, r, w, h, cell = CELL) { const e = unit([p[2], 0, -p[0]]), n = cross(p, e), k = r * cell, away = Math.sqrt(1 + 1 / (k * k)); return { away, eye: { at: p.map((v) => v * away * C.RADIUS), right: e, down: n.map((v) => -v), ahead: p.map((v) => -v), cell, w, h, tall: C.tallAt((away - 1) * C.RADIUS), up: (away - 1) * C.RADIUS } }; }
/** The small ball's disc for that eye. */
const discOf = ({ away, eye }, r, sun) => ({ at: eye.at.map((v) => v / C.RADIUS), right: eye.right, down: eye.down, ahead: eye.ahead, cell: eye.cell, cx: eye.w / 2, cy: eye.h / 2, sun });
const rgb = (cells) => { const o = new Uint8Array(cells.length * 3); for (let k = 0; k < cells.length; k += 1) { o[k * 3] = cells[k] & 255; o[k * 3 + 1] = (cells[k] >>> 8) & 255; o[k * 3 + 2] = (cells[k] >>> 16) & 255; } return o; };
/** Pictures (RGB) beside each other, each made `k` times larger, cell for cell. rows: [[{px, w, h, k}]] */
function sheet(rows, file, gap = 12, ground = [10, 10, 14]) {
  const { png } = require('../world-ladder/lib.cjs'), wide = Math.max(...rows.map((r) => r.reduce((s, p) => s + p.w * p.k + gap, gap))), highs = rows.map((r) => Math.max(...r.map((p) => p.h * p.k))), high = highs.reduce((s, v) => s + v + gap, gap), out = new Uint8Array(wide * high * 3); for (let k = 0; k < out.length; k += 1) out[k] = ground[k % 3];
  let y0 = gap; rows.forEach((r, n) => { let x0 = gap; for (const p of r) { for (let y = 0; y < p.h * p.k; y += 1) for (let x = 0; x < p.w * p.k; x += 1) { const a = (((y / p.k) | 0) * p.w + ((x / p.k) | 0)) * 3, b = ((y0 + y) * wide + x0 + x) * 3; out[b] = p.px[a]; out[b + 1] = p.px[a + 1]; out[b + 2] = p.px[a + 2]; } x0 += p.w * p.k + gap; } y0 += highs[n] + gap; });
  png(file, out, wide, high); return [wide, high];
}
module.exports = { W, C, OUT, CELL, afar, faces, placeAt, eyeOver, discOf, hour, rgb, sheet, dot, unit, cross, zlib };
