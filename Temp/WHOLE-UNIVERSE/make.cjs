/* THE WHOLE, its maker: one gravity run over a box two map widths each way that goes round, the map's own block of ripples in its middle, free ripples of the same law about it
   (`web-ripples.ts`), by the very steps and the very kernel the true map's table is made with (`Temp/TRUE-WEB/make.cjs`). Nothing here is dealt by hand.
   node --max-old-space-size=12000 Temp/WHOLE-UNIVERSE/make.cjs --n 674 --side 256 --out dir */
'use strict';
const fs = require('node:fs'), path = require('node:path'), K = require('../TRUE-WEB/kit.cjs'), { site, web, opt, at, say } = K;
// (The kernel's runner, for a box of any size: its one line that says how wide the whole is.)
const WEB = path.join(__dirname, '..', 'TRUE-WEB', 'web'), BOXED = path.join(WEB, 'box-zoom.ts'), SIDE = 2;
const from = fs.readFileSync(path.join(WEB, 'web-zoom.ts'), 'utf8'), line = 'above === null ? W / dim[0]';
if (from.split(line).length !== 2) throw Error('web-zoom.ts has another line for its width');
// (And the lines that go round it: left at the map's block they laid 32 places of a finer piece over one another.)
let boxed = from.replace(line, `above === null ? ${SIDE} / dim[0]`); for (const [was, now] of [['const BLOCK = [W, H, D];', `const BLOCK = [${SIDE}, ${SIDE}, ${SIDE}];`], ['Math.round(a / W)', `Math.round(a / ${SIDE})`], ['Math.round(b / H)', `Math.round(b / ${SIDE})`], ['Math.round(c / D)', `Math.round(c / ${SIDE})`], ['a -= ka * W;', `a -= ka * ${SIDE};`], ['b -= kb * H;', `b -= kb * ${SIDE};`], ['c -= kc * D;', `c -= kc * ${SIDE};`]]) { if (boxed.split(was).length !== 2) throw Error(`web-zoom.ts has no one line: ${was}`); boxed = boxed.replace(was, now); }
fs.writeFileSync(BOXED, boxed);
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
  // (Of what `B` has and the coarse waves have not, only what is fine: in the long waves the two were bent to the block each in its own way, and the coarse one's are the box's.)
  const res = new Float32Array(all); let level = 0, lot = 0;
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const o = own(x, y, z); if (o && o[0] >= 1) { level += rip.at[1][o[1]] - wr[i]; lot++; } } level /= lot;
  const br = new Float64Array(all), bi = new Float64Array(all);
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const o = own(x, y, z); if (o && o[0] > 0) br[i] = (rip.at[1][o[1]] - wr[i] - level) * o[0]; }
  fft3(br, bi, N, N, N, false); for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const g = 1 - Math.exp(-(w[x] ** 2 + w[y] ** 2 + w[z] ** 2) * (1.5 * A.cell) ** 2); br[i] *= g; bi[i] *= g; } fft3(br, bi, N, N, N, true);
  // ALIKE EVERYWHERE: the rest has as much of every length of wave as the map's own block has. (The block's are set to one spread for the map's sake, universe by universe; by the written law the rest had in 674 a quarter less of the fine ones, in 678 a quarter more.) Held against each
  // other through the same window, one about the block, one half a box away from it, shell by shell of wave lengths; what the free waves lack or have too much is put right in them.
  if (opt('alike', '1') === '1') {
    const M = Math.round(0.9 * N), shells = (field, dy) => { const a = new Float64Array(all), b = new Float64Array(all), sum = new Float64Array(M); for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) { const o = own(0, (y + dy) % N, (z + dy) % N), p = o ? o[0] : 0; for (let x = 0; x < N; x++, i++) a[i] = p === 0 ? 0 : field(i) * p; } fft3(a, b, N, N, N, false); for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const k = Math.round(Math.sqrt(w[x] ** 2 + w[y] ** 2 + w[z] ** 2) * SIDE / TAU); if (k < M) sum[k] += a[i] ** 2 + b[i] ** 2; } return sum; };
    const block = shells((i) => wr[i] + br[i], 0), rest = shells((i) => wr[i] + fr[i], N / 2), free = shells((i) => fr[i], N / 2), times = new Float64Array(M).fill(1);
    // (Over five shells together, only where a shell has waves enough to tell chance from law, and never more than twice or less than half.)
    for (let k = 16; k < M; k++) { let [a, b, c] = [0, 0, 0]; for (let j = Math.max(1, k - 2); j <= Math.min(M - 1, k + 2); j++) { a += block[j]; b += rest[j]; c += free[j]; } times[k] = c > 0.02 * b ? Math.max(0.5, Math.min(2, Math.sqrt(Math.max(0, 1 + (a - b) / c)))) : 1; }
    say('waves to the box, the rest against the block, and what the free ones are made larger by:', [4, 8, 16, 24, 32, 48, 64, 90, 120].map((k) => `${k}: ${(rest[k] / block[k]).toFixed(2)}, ${times[k].toFixed(2)}`).join(' · '));
    fi.fill(0); fft3(fr, fi, N, N, N, false); for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const k = Math.min(M - 1, Math.round(Math.sqrt(w[x] ** 2 + w[y] ** 2 + w[z] ** 2) * SIDE / TAU)); fr[i] *= times[k]; fi[i] *= times[k]; } fft3(fr, fi, N, N, N, true);
    const after = shells((i) => wr[i] + fr[i], N / 2); say('after it:', [4, 8, 16, 24, 32, 48, 64, 90, 120].map((k) => `${k}: ${(after[k] / block[k]).toFixed(2)}`).join(' · '));
  }
  for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const o = own(x, y, z), p = o ? o[0] : 0; far += fr[i] ** 2; if (p === 1) { mine += br[i] ** 2; count++; } res[i] = wr[i] + Math.sqrt(1 - p * p) * fr[i] + br[i]; }
  say('finer waves, free and about the block, middle size', Math.sqrt(far / all).toExponential(2), Math.sqrt(mine / count).toExponential(2));
  return res;
}

const rip = RI.makeRipples(R.makeCycle(0, n)); say('ripples of', n);
const room = Z.newRoom(4096), ripples = ripplesOf(rip); if (opt('ripples', '0') === '1') process.exit(0);
const tile = { at: ripples, dim: [N, N, N], cell: SIDE / N }, law = { amp: rip.amp, tiles: [{ tile, slope: Z.slopeOf(room, tile) }], kernel: room, seed: (k) => R.hash(R.CYCLICAL_SEED, 53, 0, n, k) }; web('web-zoom-law').TILE.cell = (k) => SIDE / N / (1 << k); say('slopes');
const p = N / 2, q = new Int32Array(p ** 3 * 3); for (let z = 0, i = 0; z < p; z++) for (let y = 0; y < p; y++) for (let x = 0; x < p; x++, i += 3) { q[i] = x; q[i + 1] = y; q[i + 2] = z; }
const d = SIDE / N, grow = MINUTES.map(C.movesAt), gs = [0.06 * grow[0]], ends = [];
for (const g of grow) { const a = gs[gs.length - 1], parts = Math.max(1, Math.ceil(Math.log(g / a) / 0.09)); for (let i = 1; i <= parts; i++) gs.push(i === parts ? g : a * (g / a) ** (i / parts)); ends.push(gs.length); }
fs.mkdirSync(out, { recursive: true });
/** The steps to the trial's minute (--minute, else 24): those to 24, then on by the same small steps. */
function trialSteps() { const list = gs.slice(0, ends[5]), to = C.movesAt(+opt('minute', 24)), a = list[list.length - 1]; if (to <= a) return list; const parts = Math.max(1, Math.ceil(Math.log(to / a) / 0.09)); for (let i = 1; i <= parts; i++) list.push(i === parts ? to : a * (to / a) ** (i / parts)); return list; }
// (A trial by somebody else, who needs the ripples and the law: a file that is handed all of it.)
if (opt('trial', '')) { require(path.resolve(opt('trial')))({ Z, law, q, d, N, n, gs: trialSteps(), opt, say, site, out }); process.exit(0); }
/* ONE PIECE OF FINER CLOTH, kept as a file: --piece 4 [--ball 0.1] [--at x,y,z from the map's middle; none: the heaviest knot near it]. Minute 24, falling with the whole's own pull and finer ripples of its own. <n>-x4.piece (4 times as fine as the page's own file): a line of JSON (n, minute, d: from dot to dot in map widths,
   r: dots each way in a parcel, parcels, sure: the first so many are wholly inside, middle: from the map's middle), filled to 1,024 bytes; then for each parcel its place in the whole's lattice (3 x Int32); then for each its r*r*r dots, x fastest, as x, y, z from `middle` (Float32, map widths). */
if (+opt('piece', 0) > 1) { const O = require('./room.cjs'), finer = +opt('piece'), r = finer / 2, list = gs.slice(0, ends[5]), whole = Z.fall(law, { q, d, r: 2, middle: [1, 1, 1], dim: [N, N, N], sure: 0 }, null, list, true), place = opt('at', '') ? opt('at').split(',').map((v) => +v + 1) : O.knot(O.thickness(whole)); say('the whole at minute 24; the piece about', place.map((v) => (v - 1).toFixed(3)).join(', '));
  const { q: mine, sure } = Z.endsIn(whole, place, +opt('ball', 0.1)), piece = Z.fall(law, { q: mine, d: whole.d / (finer / 2), r, middle: place, dim: [N, N, N], sure }, whole, list, false), many = mine.length / 3, file = path.join(out, `${n}-x${finer}.piece`), head = Buffer.alloc(1024, 32); head.write(JSON.stringify({ n, minute: 24, d: whole.d / (finer / 2), r, parcels: many, sure, middle: place.map((v) => v - 1), dots: piece.count }) + '\n');
  const at = new Float32Array(piece.count * 3); for (let i = 0; i < piece.count; i++) for (let c = 0; c < 3; c++) at[i * 3 + c] = piece.dots[i * 4 + c]; /* (Once it gathered its parents by the map's small block and laid 32 places over one another: so its own dots are looked at.) */ let inside = 0; for (let i = 0; i < sure * r ** 3; i++) inside += Math.hypot(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]) < 1.5 * +opt('ball', 0.1) ? 1 : 0; if (inside < 0.9 * sure * r ** 3) throw Error(`only ${inside} of ${sure * r ** 3} dots lie where the piece is`); const to = fs.openSync(file, 'w'); for (const part of [head, Buffer.from(Int32Array.from(mine).buffer), Buffer.from(at.buffer)]) fs.writeSync(to, part); fs.closeSync(to); say(file, piece.count, 'dots in', many, 'parcels,', Math.round(fs.statSync(file).size / 1e6), 'MB'); process.exit(0); }
// A TEST (room.cjs): the room at minute 24, and pieces of finer cloth about one knot, each falling with the whole's own pull and finer ripples of its own.
if (opt('room', '0') === '1') { const O = require('./room.cjs'), list = gs.slice(0, ends[5]), whole = Z.fall(law, { q, d, r: 2, middle: [1, 1, 1], dim: [N, N, N], sure: 0 }, null, list, true); say('the whole at minute 24,', list.length - 1, 'steps'); const thick = O.thickness(whole), place = O.knot(thick); say('the knot, from the map\'s middle:', place.map((v) => (v - 1).toFixed(3)).join(', '));
  const eighth = new Float32Array(q.length / 3 * 4); for (let i = 0; i < q.length / 3; i++) eighth.set(whole.dots.subarray(i * 32, i * 32 + 4), i * 4); const beside = Z.besideOf(q), pieces = [['file', { d: d * 2, r: 1, q, beside, dots: eighth, middle: [1, 1, 1] }], ['x2', { ...whole, beside }]], look = (name, piece, wide, galaxies = true) => { const t = performance.now(), v = O.view(piece, thick, place, wide, galaxies); O.png(path.join(out, `room-1-${Math.round(1 / wide)}-${name}.png`), v.px); say('room', `1/${Math.round(1 / wide)}`, name, v.laid, 'points of cloth,', v.shown, 'galaxies as dots,', ((performance.now() - t) / 1000).toFixed(1), 's'); };
  for (const wide of [0.5, 0.25, 0.125]) for (const [name, piece] of pieces) look(name, piece, wide); look('x2-no-galaxies', pieces[1][1], 0.25, false);
  for (const [name, ball, finer, wides] of [['x4', 0.17, 2, [0.25, 0.125]], ['x8', 0.085, 4, [0.125, 0.0625]]]) { const { q: mine, sure } = Z.endsIn(whole, place, ball); say(name, 'parents', mine.length / 3, 'of them inside', sure); const piece = Z.fall(law, { q: mine, d: whole.d / finer, r: finer, middle: place, dim: [N, N, N], sure }, whole, list, false); say(name, piece.count, 'dots, made in', (piece.ms / 1000).toFixed(0), 's'); piece.beside = Z.besideOf(mine); for (const wide of wides) look(name, piece, wide); }
  look('x2', pieces[1][1], 0.0625); process.exit(0); }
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

// Does the map's own sheet lie where the map's table has it? (`pack.cjs` mends what is left.)
require('./beside.cjs').beside(out, n, say);
