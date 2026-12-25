// The valley's own maker (Temp/valley/make.cjs, as it stands) given its land and its river from above instead of making them up: six lines are changed as it is read, each found exactly once.
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), { noise } = require('../valley/num.cjs'), T = { floorOf: (water, x, y) => Math.sqrt(water) * 0.0165 * (1 + 0.4 * noise(x / 2300, y / 2300, 23)) }; /* (half the floor a river has worn: ladder.cjs' own sum) */ const FILE = path.join(__dirname, '..', 'valley', 'make.cjs');
const PUT = [
  ['function make(seed = 1, say = () => {}, W = HOME) {', 'function make(seed = 1, say = () => {}, W = HOME, given = null) {'],
  ['if (fs.existsSync(stamp)) {', 'if (given) h = given.h.slice(); else if (fs.existsSync(stamp)) {'],
  ["F.run(h, (k) => k < n); gather(F, n, cell, area);\n  tick('rock", "F.run(h, given ? given.open : (k) => k < n); gather(F, n, cell, area, given ? given.into : undefined);\n  tick('rock"],
  ['if (a < 1.4e7 || a > 4e7) continue;', 'if (given ? k !== given.k : a < 1.4e7 || a > 4e7) continue;'],
  ['for (let t = 0; t < 2; t += 1) { F.run(h, (k) => k < n);', 'for (let t = 0; t < 2; t += 1) { F.run(h, given ? given.open : (k) => k < n);'],
  ['const wideAt = (p) => {', 'const wideAt = given ? given.wide : (p) => {'],
  ['* 0.00088, 1.5, 9)', '* 0.00088, 1.5, given ? 60 : 9)'],
  ['wide.snow[k] = Math.round(', 'wide.snow[k] = given ? 0 : Math.round('],
];
let text = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n'); for (const [a, b] of PUT) { if (text.split(a).length !== 2) throw new Error(`not once in the valley's maker: ${a}`); text = text.replace(a, () => b); }
const m = new Module(FILE, module); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE)); m._compile(text, FILE);
/** `X`: the 12 m level (1024 a side); `at` the river's cell there. Heights are told from the river's own (the maker's snow and stone go by that). */
module.exports = (X, k, enter, seed, say) => { const n = X.n, down = X.Z[k] - 60, h = Float32Array.from(X.Z, (v) => v - down); const L = m.exports.make(seed, say, undefined, { h, k, wide: (p) => T.floorOf(p[2], p[0] + X.x0 + (k % n) * X.cell, p[1] + X.y0 + ((k / n) | 0) * X.cell), open: (q) => { const i = q % n, j = (q / n) | 0; return i === 0 || j === 0 || i === n - 1 || j === n - 1 || X.Z[q] <= 0; }, into: (a) => { for (const [q, v] of enter) a[q] += v; } }); return { L, down, x: X.x0 + (k % n) * X.cell, y: X.y0 + ((k / n) | 0) * X.cell }; };
