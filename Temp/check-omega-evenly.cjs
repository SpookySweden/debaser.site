/**
 * CLOUDS LAID EVENLY, BY A KERNEL (`starfieldplus/nebula/evenly.ts`; docs/lanes/the-sky/FEEDBACK.md, 26 December, 00:04Z).
 *   1 the kernel's cells are the page's own, bit for bit: at every share, on windows of any size, with clouds at every edge; and what it tells of how much is hidden
 *   2 with nothing to lay no cell is touched; and as the arms are all but gone each cell is the dots' own (`putSheet`), to one of 255 and a half in a hundred
 *   3 it costs at most 1 ms more than the dots with a cloud over six tenths of a picture of 600 x 323, and at most 2 while the arms go (the middle of many, in one of three tries)
 * Run: node Temp/check-omega-evenly.cjs [--say]        --plants: each planted fault must be caught
 */
const assert = require('node:assert/strict'), path = require('node:path'), { spawnSync } = require('node:child_process'), { loader } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), EV = 'starfieldplus/nebula/evenly.ts', opt = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const PLANTS = {
  rounds: [EV, '* 7282 + 32768) >> 16)', '* 7282 + 32000) >> 16)', '1'],
  edge: [EV, "y0 = Math.max(0, (rows & 0xffff) - WIDE)", "y0 = Math.max(0, (rows & 0xffff) - 0)", '1'],
  told: [EV, 'if (gone !== null) r.gone.fill(0);', '', '1'],
  slow: [EV, 'EVEN = { kernel: true }', 'EVEN = { kernel: false }', '3'],
};
PLANTS.halfway = [EV, 'part = Math.round(much * 256), page', 'part = 128 + (much * 128) | 0, page', '2'];
if (process.argv.includes('--plants')) { let bad = 0; for (const [name, p] of Object.entries(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), ok = r.stderr.includes(`ERR_ASSERTION]: ${p[3]} `); bad += ok ? 0 : 1; console.log(`${ok ? 'caught' : 'MISSED'} ${name}: ${(/ERR_ASSERTION\]: (.*)/.exec(r.stderr)?.[1] ?? r.stdout + r.stderr.slice(0, 200)).slice(0, 140)}`); } process.exit(bad); }
const L = loader(ROOT, opt('--plant') === null ? [] : [PLANTS[opt('--plant')].slice(0, 3)]), K = L('starfieldplus/nebula/kept.ts'), E = L(EV), PAGE = 0x050703;
let r = 7; const rnd = () => ((r = (Math.imul(r, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const back = (n) => Uint32Array.from({ length: n }, () => (rnd() < 0.3 ? 0 : rnd() < 0.02 ? 0xff000000 : (0xff000000 | (rnd() * 0xffffff)) >>> 0));
/** A sheet with a cloud over a box of it. */
function sheetOf(w, h, [x0, x1, y0, y1]) { const s = new Int32Array(w * h); for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) if (rnd() < 0.85) s[y * w + x] = (rnd() < 0.4 ? K.VEIL : 0) | (rnd() < 0.4 ? K.REDS : 0) | (rnd() < 0.6 ? (rnd() * 0xffffff) | 0 : 0); return s; }
const kernel = E.EVEN.kernel, plain = (f) => { E.EVEN.kernel = false; f(); E.EVEN.kernel = kernel; };
let cells = 0, hidden = 0;
for (const [w, h] of [[61, 37], [64, 40], [7, 9], [3, 2], [100, 5], [203, 61]]) for (const much of [1, 0.7, 0.5, 0.1, 1 / 256]) for (const box of [[0, w, 0, h], [0, w >> 2, h >> 1, h], [w >> 1, w, 0, h >> 1], [w >> 1, (w >> 1) + 1, h >> 1, (h >> 1) + 1], [w - 1, w, h - 1, h]]) {
  const sheet = sheetOf(w, h, box), from = back(w * h), size = (Math.ceil(w / 4) + 1) * (Math.ceil(h / 4) + 1), [a, b, ga, gb] = [from.slice(), from.slice(), new Uint8Array(size).fill(9), new Uint8Array(size).fill(9)];
  E.putEvenly(a, sheet, w, much, PAGE, ga); plain(() => E.putEvenly(b, sheet, w, much, PAGE, gb));
  for (let i = 0; i < a.length; i += 1) assert.equal(a[i], b[i], `1 cell ${i % w}, ${(i / w) | 0} of ${w} x ${h} at ${much}: ${a[i].toString(16)}, the page's own ${b[i].toString(16)}`);
  assert.deepEqual(ga, gb, `1 what is hidden is told otherwise, ${w} x ${h}`); cells += a.length; hidden += gb.reduce((s, v) => s + v, 0);
}
assert.ok(hidden > 1000);
{ const from = back(203 * 61), a = from.slice(); E.putEvenly(a, new Int32Array(203 * 61), 203, 1, PAGE); assert.deepEqual(a, from, '2 with nothing to lay a cell is touched');
  const sheet = sheetOf(203, 61, [40, 160, 10, 50]), [e, d] = [from.slice(), from.slice()]; E.putEvenly(e, sheet, 203, 1 / 256, PAGE); K.putSheet(d, sheet); let most = 0;
  for (let i = 0; i < e.length; i += 1) for (const s of [0, 8, 16]) { const of = (v) => Math.max(((v || PAGE) >>> s) & 255, (PAGE >>> s) & 255); most = Math.max(most, Math.abs(of(e[i]) - of(d[i]))); }
  assert.ok(most <= 2, `2 all but gone, a cell is ${most} of 255 other than the dots'`); }
const w = 600, h = 323, time = (f) => { const t = []; for (let k = 0; k < 120; k += 1) { const p = PIC.slice(), a = performance.now(); f(p); t.push(performance.now() - a); } return t.slice(40).sort((x, y) => x - y)[40]; }, PIC = back(w * h), big = sheetOf(w, h, [0, 465, 0, 250]), small = sheetOf(w, h, [100, 190, 50, 90]);
let said = '', ok = false;
for (let k = 0; k < 3 && !ok; k += 1) { const [d, e, m, ds, es] = [time((p) => K.putSheet(p, big)), time((p) => E.putEvenly(p, big, w, 1, PAGE)), time((p) => E.putEvenly(p, big, w, 0.5, PAGE)), time((p) => K.putSheet(p, small)), time((p) => E.putEvenly(p, small, w, 1, PAGE))]; said = `a great cloud: dots ${d.toFixed(2)} ms, evenly ${e.toFixed(2)}, on the way between ${m.toFixed(2)}; a small one ${ds.toFixed(2)} and ${es.toFixed(2)}`; ok = e <= d + 1 && m <= d + 2; }
assert.ok(ok, `3 ${said}`);
console.log(`ok   ${cells} cells the same by the kernel and by the page; ${said}`);
