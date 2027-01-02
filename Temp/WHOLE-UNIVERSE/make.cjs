/* THE WHOLE, its maker: one gravity run over a box two map widths each way that goes round, the map's own block of ripples in its middle, free ripples of the same law about it
   (`web-ripples.ts`), by the very steps and the very kernel the true map's table is made with (`Temp/TRUE-WEB/make.cjs`). Nothing here is dealt by hand.
   node --max-old-space-size=12000 Temp/WHOLE-UNIVERSE/make.cjs --n 674 --side 256 --out dir */
'use strict';
const fs = require('node:fs'), path = require('node:path'), K = require('../TRUE-WEB/kit.cjs'), { site, web, opt, at, say } = K;
// (The kernel's runner, for a box of any size: its one line that says how wide the whole is.)
const WEB = path.join(__dirname, '..', 'TRUE-WEB', 'web'), BOXED = path.join(WEB, 'box-zoom.ts'), SIDE = 2;
const from = fs.readFileSync(path.join(WEB, 'web-zoom.ts'), 'utf8'), line = 'above === null ? W / dim[0]';
if (from.split(line).length !== 2) throw Error('web-zoom.ts has another line for its width');
fs.writeFileSync(BOXED, from.replace(line, `above === null ? ${SIDE} / dim[0]`));
web('web-same').installSame(Math);
const R = site('rails'), RI = web('web-ripples'), Z = web('box-zoom'), C = web('web-cloth'), { fft3 } = site('block-fields');
Z.FALL.tame = 0;
const N = +opt('side', 256), n = +opt('n', 674), out = opt('out', path.join(__dirname, 'out')), MINUTES = [2, 5, 8, 12, 17, 24, 36, 58];
const near = (d, s) => d - s * Math.round(d / s), ease = RI.ease;

/** The box's ripples on N squares each way: the coarse lattice's read finer, and the finer waves that are about the block's (`B`), going over into free ones. */
function ripplesOf(rip) {
  const [A, B] = RI.LATTICES, a = A.dim[0], up = N / a, all = N ** 3, cell = SIDE / N;
  let re = Float64Array.from(rip.at[0]), im = new Float64Array(a ** 3);
  fft3(re, im, a, a, a, false);
  const widen = (sr, si) => { const or = new Float64Array(all), oi = new Float64Array(all), f = up ** 3, own = (m, c) => (m < 0 ? m + c : m);
    for (let z = 1 - a / 2; z < a / 2; z++) for (let y = 1 - a / 2; y < a / 2; y++) for (let x = 1 - a / 2; x < a / 2; x++) { const s = (own(z, a) * a + own(y, a)) * a + own(x, a), t = (own(z, N) * N + own(y, N)) * N + own(x, N); or[t] = sr[s] * f; oi[t] = si[s] * f; } return [or, oi]; };
  const [wr, wi] = widen(re, im); re = im = null; fft3(wr, wi, N, N, N, true); say('coarse waves read finer');
  if (up < 2) return Float32Array.from(wr);
  // Free finer waves over the whole box: what its squares hold and the coarse ones do not, by the law of the block's own finest.
  const law = web('web-zoom-law'), held = (k2, c) => (k2 >= (Math.PI / c) ** 2 ? 0 : Math.exp(-0.25 * k2 * c * c)), fr = new Float64Array(all), fi = new Float64Array(all), TAU = 2 * Math.PI, w = Float64Array.from({ length: N }, (_, i) => (TAU * (i < N / 2 ? i : i - N)) / SIDE);
  let s = R.hash(R.CYCLICAL_SEED, 59, 0, n, 1) | 0; const random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const a1 = random(), b = random(), k2 = w[x] ** 2 + w[y] ** 2 + w[z] ** 2; if (k2 === 0 || x === N / 2 || y === N / 2 || z === N / 2) continue; const share = Math.max(0, held(k2, cell) - held(k2, A.cell)); if (share <= 0) continue;
    const g = (all * Math.sqrt((-2 * Math.log(Math.max(1e-12, a1)) * law.strengthOf(Math.sqrt(k2)) * share) / SIDE ** 3)) / k2; fr[i] = g * Math.cos(TAU * b); fi[i] = g * Math.sin(TAU * b); }
  fft3(fr, fi, N, N, N, true); say('free finer waves');
  // About the block: the site's own (`B`), which agree with it; they go over into the free ones well outside it.
  const by = N / 128, [bx, byy, bz] = B.dim, bCell = B.cell; let far = 0, mine = 0, count = 0;
  const own = (x, y, z) => { const X = x * cell, Y = y * cell - 0.5, V = z * cell - 0.5; if (Y < 0 || V < 0 || Y >= 1 || V >= 1) return null; const off = Math.max(Math.abs(Y - 0.5), Math.abs(V - 0.5)); return [1 - ease((off - 0.32) / 0.14), ((Math.round(V / bCell) % bz) * byy + (Math.round(Y / bCell) % byy)) * bx + (Math.round(X / bCell) % bx)]; };
  if (cell !== bCell) throw Error('the box is as fine as B, no other'); void by;
  const res = new Float32Array(all); let level = 0, lot = 0;
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const o = own(x, y, z); if (o && o[0] > 0) { level += rip.at[1][o[1]] - wr[i]; lot++; } } level /= lot;
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const o = own(x, y, z), p = o ? o[0] : 0; let v = Math.sqrt(1 - p) * fr[i]; far += fr[i] ** 2; if (p > 0) { const b = rip.at[1][o[1]] - wr[i] - level; v += Math.sqrt(p) * b; if (p === 1) { mine += b * b; count++; } } res[i] = wr[i] + v; }
  say('finer waves, free and about the block, middle size', Math.sqrt(far / all).toExponential(2), Math.sqrt(mine / count).toExponential(2));
  // How the finer waves sit, by region: in the block, about it, far off; and B against A on the squares they share, with nothing read between.
  const box = [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], put = (k, v) => { box[k][0] += v * v; box[k][1]++; }; let whole = 0, mean = 0; for (const v of wr) mean += v / all; for (const v of wr) whole += (v - mean) ** 2 / all;
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const o = own(x, y, z); if (!o || o[0] < 1) continue; const X = x * cell - 1, Y = y * cell - 1, V = z * cell - 1, inside = Math.abs(X) < 0.45 && Math.abs(Y) < 0.2 && Math.abs(V) < 0.2, off = rip.at[1][o[1]] - level - wr[i]; put(inside ? 0 : Math.abs(X) > 0.6 || Math.abs(Y) > 0.33 || Math.abs(V) > 0.33 ? 2 : 1, off); if (!((x | y | z) & 1)) put(inside ? 3 : 4, rip.at[1][o[1]] - level - rip.at[0][((z / 2) * a + y / 2) * a + x / 2]); }
  say('coarse, middle size', Math.sqrt(whole).toExponential(2), 'B less A: block', ...box.map((b) => Math.sqrt(b[0] / b[1]).toExponential(2)), '(block, seam, outside, shared squares in the block, shared outside)');
  return res;
}

const rip = RI.makeRipples(R.makeCycle(0, n)); say('ripples of', n);
const room = Z.newRoom(4096), ripples = ripplesOf(rip); if (opt('ripples', '0') === '1') process.exit(0);
const tile = { at: ripples, dim: [N, N, N], cell: SIDE / N }, law = { amp: rip.amp, tiles: [{ tile, slope: Z.slopeOf(room, tile) }], kernel: room, seed: () => 0 }; say('slopes');
const p = N / 2, q = new Int32Array(p ** 3 * 3); for (let z = 0, i = 0; z < p; z++) for (let y = 0; y < p; y++) for (let x = 0; x < p; x++, i += 3) { q[i] = x; q[i + 1] = y; q[i + 2] = z; }
const d = SIDE / N, grow = MINUTES.map(C.movesAt), gs = [0.06 * grow[0]], ends = [];
for (const g of grow) { const a = gs[gs.length - 1], parts = Math.max(1, Math.ceil(Math.log(g / a) / 0.09)); for (let i = 1; i <= parts; i++) gs.push(i === parts ? g : a * (g / a) ** (i / parts)); ends.push(gs.length); }
fs.mkdirSync(out, { recursive: true });
/** One dot of every eight: how far it has gone (65,536 to a map width), and how hot it is. */
let run = null; const P = p ** 3, heats = [];
ends.forEach((e, k) => {
  const list = gs.slice(0, e);
  run = run === null ? Z.fall(law, { q, d, r: 2, middle: [1, 1, 1], dim: [N, N, N], sure: 0 }, null, list, false) : Z.further(law, run, null, list, false);
  run.low.length = 0;
  const sheet = new Int16Array(P * 3), hot = new Float32Array(P); let most = 0;
  for (let i = 0; i < P; i++) { const o = i * 32; for (let c = 0; c < 3; c++) { const v = near(run.on[o + c] + 1 - (q[i * 3 + c] * 2 + 0.5) * d, SIDE); most = Math.max(most, Math.abs(v)); sheet[i * 3 + c] = Math.round(v * 65536); } hot[i] = run.on[o + 3]; }
  fs.writeFileSync(path.join(out, `${n}-${k}.sheet`), sheet); fs.writeFileSync(path.join(out, `${n}-${k}.hot`), hot); heats.push([0.5, 0.9, 0.99, 0.999].map((v) => +at(hot, v).toPrecision(3)));
  if (k === 5 && opt('full', '0') === '1') { const all = new Int16Array(run.count * 3); for (let i = 0; i < run.count; i++) for (let c = 0; c < 3; c++) all[i * 3 + c] = Math.round(near(run.on[i * 4 + c], SIDE) * 32767); fs.writeFileSync(path.join(out, `${n}-full.dots`), all); }
  say('moment', MINUTES[k], 'farthest', most.toFixed(3), 'heat', heats[k].join(' '));
});
fs.writeFileSync(path.join(out, `${n}.json`), JSON.stringify({ n, N, p, side: SIDE, minutes: MINUTES, grow, heats }));

// Does the map's own sheet lie where the map's table has it?
const T = site('true-map'), M = require('../TRUE-WEB/make.cjs'), file = path.join(K.REPO, 'public/truemap', `${n}.tmap`);
if (fs.existsSync(file)) { const t = T.readTable(M.open(fs.readFileSync(file))), off = [[], [], []]; const sheet = new Int16Array(fs.readFileSync(path.join(out, `${n}-5.sheet`)).buffer.slice(0)); const k = 5;
  for (let y = 0; y < p; y++) for (let x = 0; x < p; x++) { const X = (x * 2 + 0.5) * d - 0.5, Y = (y * 2 + 0.5) * d - 0.75; if (X < 0 || X >= 1 || Y < 0 || Y >= 0.5) continue; const i = ((p / 2) * p + y) * p + x, w = T.waysOf(t, [X], [Y], 1); const dx = sheet[i * 3] - w[k * 2], dy = sheet[i * 3 + 1] - w[k * 2 + 1]; off[0].push((Math.hypot(dx, dy) / 65536) * 480); if (Math.min(X, 1 - X) > 0.15 && Math.min(Y, 0.5 - Y) > 0.1) off[1].push((Math.hypot(dx, dy) / 65536) * 480); off[2].push((Math.hypot(w[k * 2], w[k * 2 + 1]) / 65536) * 480); }
  say('the map in the whole against its own table, cells of 480 (middle, nine in ten): all', at(off[0], 0.5).toFixed(1), at(off[0], 0.9).toFixed(1), '· well inside', at(off[1], 0.5).toFixed(1), at(off[1], 0.9).toFixed(1), '· how far they have gone', at(off[2], 0.5).toFixed(1), at(off[2], 0.9).toFixed(1)); }
