/*
 * GALAXIES THAT LIVE, the small run of a young one's gas and the whole one that goes on from it: are they the same clouds, how long does each take, and is the gas without the address the very same as a commit's?
 * Run: node Temp/galaxies-alive/alike.cjs [--seed 7] [--base <commit>] [--out <folder>: pictures of both]
 */
'use strict';
const path = require('node:path'), { createHash } = require('node:crypto'), { loader } = require('../no-hitch/kit.cjs'), { png } = require('../hearth/kit.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const L = loader(ROOT), G = L('cyclical/hearth-gas.ts'), H = L('starfieldplus/hearth.ts'), M = L('cyclical/hearth-map.ts'), seed = Number(opt('--seed', 7)), base = opt('--base', null), out = opt('--out', null);
const whole = (it) => { const t = performance.now(); let s, most = 0, n = 0; do { const a = performance.now(); s = it.next(); most = Math.max(most, performance.now() - a); n += 1; } while (!s.done); return { value: s.value, ms: performance.now() - t, most, n }; };
/** One map by 64 places a side. */
const coarse = (map, k) => { const n = M.sideOf(map), by = n / 64, o = new Float64Array(64 * 64); for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) o[Math.floor(y / by) * 64 + Math.floor(x / by)] += Math.min(8, map[(y * n + x) * H.MAPS + k]); return o; };
const like = (a, b) => { const m = (v) => v.reduce((s, x) => s + x, 0) / v.length, [p, q] = [m(a), m(b)]; let [s, t, u] = [0, 0, 0]; for (let i = 0; i < a.length; i += 1) { s += (a[i] - p) * (b[i] - q); t += (a[i] - p) ** 2; u += (b[i] - q) ** 2; } return s / Math.sqrt(t * u); };
let bad = 0;
const ages = [0, 1, 2, 'grown'], made = ages.map((age) => { const run = (quick) => (age === 'grown' ? whole(G.gasSteps(seed, quick ? 'small' : 'whole')) : whole(G.youngSteps(seed, age, quick))), [a, b] = [run(true), run(false)], of = (r) => r.value.map ?? r.value; return { age, a, b, small: of(a), fine: of(b) }; });
for (const { age, a, b, small, fine } of made) { const [g, y] = [like(coarse(small, 4), coarse(fine, 4)), like(coarse(small, 2), coarse(fine, 2))]; if (!(g > 0.7 && y > 0.6)) bad += 1; console.log(`age ${age}: small ${a.ms.toFixed(0)} ms (longest piece ${a.most.toFixed(0)}), whole ${b.ms.toFixed(0)} ms more (longest piece ${b.most.toFixed(0)}, ${b.n} pieces); alike by 64 places a side: gas ${g.toFixed(2)}, young light ${y.toFixed(2)}`); }
const other = [0, 1].map((k) => like(coarse(made[0].small, k === 0 ? 4 : 2), coarse(whole(G.youngSteps(seed + 1, 0, true)).value.map, k === 0 ? 4 : 2))); console.log(`(another galaxy's against it: gas ${other[0].toFixed(2)}, young light ${other[1].toFixed(2)})`);
if (base !== null) { const hash = (m) => createHash('sha1').update(new Uint8Array(m.buffer)).digest('hex').slice(0, 12), [now, was] = [hash(whole(G.gasSteps(seed)).value), hash(whole(loader(base)('cyclical/hearth-gas.ts').gasSteps(seed)).value)]; if (now !== was) bad += 1; console.log(`without the address: ${now} ${now === was ? 'the same as' : 'NOT as'} ${base}`); }
if (out !== null) { const E = L('engine.ts'), css = require('node:fs').readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dye = (n) => E.pixelFromHex(new RegExp(`--dye-${n}:\\s*(#[0-9a-fA-F]{6})`).exec(css)[1]), inks = H.inksAt(dye, 0.2); for (const { age, small, fine } of made) for (const [name, map] of [['small', small], ['whole', fine]]) { const d = H.dress(map, 512, 1, inks, { gas: 0.9, young: 0.9, dust: 0.8, glow: 0.95 }), px = Uint32Array.from(d.cells, (c) => c | 0xff000000); png(path.join(out, `alike-${age}-${name}.png`), px, 512, 512, 1); } }
process.exit(bad === 0 ? 0 : 1);
