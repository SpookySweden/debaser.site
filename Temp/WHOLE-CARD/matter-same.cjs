/* THE SAME MATTER, QUICKER: whole-matter.ts held against itself as it was (matter-was.ts), word for word: every dot at every moment, and the same pieces, whatever order they lie in. --plant 1: one dot's thickness moved by one, which has to be caught.
   node --max-old-space-size=8000 Temp/WHOLE-CARD/matter-same.cjs --file 674.whole */
'use strict';
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript'), SITE = path.join(__dirname, '..', '..', 'app/lib/backdrops/cyclical'), cache = new Map(), opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
function load(file) { if (cache.has(file)) return cache.get(file).exports; const mod = { exports: {} }; cache.set(file, mod); new Function('module', 'exports', 'require', ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText)(mod, mod.exports, (s) => load(path.resolve(path.dirname(file), s + '.ts'))); return mod.exports; }
const P = load(path.join(SITE, 'whole-points.ts')), raw = fs.readFileSync(opt('file')), table = P.readTable(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength));
const time = (what, run) => { const t = performance.now(), got = run(); console.log(what, ((performance.now() - t) / 1000).toFixed(2), 's,', got.pieces.length, 'pieces,', got.count, 'dots'); return got; };
const now = time('quick', () => load(path.join(SITE, 'whole-matter.ts')).matterOf(table)), was = time('as it was', () => load(path.join(__dirname, 'matter-was.ts')).matterOf(table));
if (opt('plant', '0') === '1') now.dots[2 * 4321 + 1] ^= 1 << 16;
let wrong = 0; for (const list of ['home', 'dots', 'which']) { let off = was[list].length === now[list].length ? 0 : 1; for (let i = 0; i < was[list].length; i++) if (was[list][i] !== now[list][i]) off++; if (off) console.log(list, off, 'words differ'); wrong += off; }
const [a, b] = [was.pieces.slice().sort(), now.pieces.slice().sort()]; let off = a.length === b.length ? 0 : 1; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) off++; if (off) console.log('pieces', off, 'differ'); wrong += off;
console.log(wrong ? 'FAIL: not the same matter' : 'ok: the same matter, word for word'); process.exit(wrong ? 1 : 0);
