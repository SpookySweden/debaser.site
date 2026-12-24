/*
 * PROOF 10, a galaxy's body beside its great hole: the site's own `drawBody` against the same with its grains' places worked out by `body.c`; the inking is its own, line for line.
 *   node Temp/FAST/bodybench.cjs <out folder> [--frames 200] [--plant]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { REPO, borrow, lib, engine, png } = require('../THE-VIEW/load.cjs'), opt = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i === -1 ? or : process.argv[i + 1]; }, SF = 'starfieldplus/', text = (f) => fs.readFileSync(path.join(REPO, 'app/lib/backdrops', SF, f), 'utf8').replace(/\r\n/g, '\n');
const calls = { twin: null, arc: null }, x = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(__dirname, 'body.wasm'))), { js: { twin: (n) => calls.twin(n), arc: (a, b, c, d, e) => calls.arc(a, b, c, d >>> 0, e) } }).exports, out = process.argv[2], w = 384, h = 216; fs.mkdirSync(out, { recursive: true });
const kept = new WeakMap(); globalThis.BODYK = (now, bentC, bentS, wheelC, wheelS, SOFT, words, more) => {
  let g = kept.get(now.x); if (!g) { const n = (now.x.length + 35) & ~31, put = (a, T, size) => { const p = x.room(n * size); new T(x.memory.buffer, p, a.length).set(a); return p; }; g = { x: put(now.x, Float32Array, 4), y: put(now.y, Float32Array, 4), z: put(now.z, Float32Array, 4), rank: put(now.rank, Uint8Array, 1), inkOf: put(now.inkOf, Uint16Array, 2), table: x.room(13000 * 4), px: x.room(w * h * 4), struck: x.room(w * h), best: x.room(w * h), maps: x.room(6 * 4096 * 4), light: put(now.light, Uint8Array, 1), seen: x.room(n), id: x.room(n * 4), out: x.room(n * 20), n }; kept.set(now.x, g); }
  const F = new Float32Array(x.memory.buffer, x.table(0), 40); ['cx', 'cy', 'cz', 'bend', 'ex', 'ey', 'ez', 'holeAt', 'fx', 'fy', 'fz', 'rx', 'ry', 'rz', 'ux', 'uy', 'uz', 'focal', 'inView', 'twins'].forEach((k, i) => { F[i] = now[k]; }); F[20] = now.outward ? 1 : 0; F[21] = now.halfW; F[22] = now.halfH; F[23] = now.near2; F[24] = now.wheeling; F[25] = SOFT + (process.argv.includes('--plant') ? 0.5 : 0);
  [[1, bentC], [2, bentS], [3, wheelC], [4, wheelS]].forEach(([k, a]) => new Float32Array(x.memory.buffer, x.table(k), Math.min(a.length, k < 3 ? 1026 : 256)).set(k < 3 ? a : a.subarray ? a.subarray(0, 256) : a.slice(0, 256)));
  new Uint32Array(x.memory.buffer, g.seen, words).set(now.seen.subarray(0, words)); if (more) {
    const B = x.memory.buffer, T = more.tiles, all = [more.many, more.red, more.green, more.blue, more.shut, more.shutAt], maps = all.map((a, k) => new Float32Array(B, g.maps + k * 4096 * 4, T)), px = new Uint32Array(B, g.px, w * h), I = x.inks(); maps.forEach((m, k) => (k < 4 ? m.fill(0) : m.set(all[k].subarray(0, T)))); px.set(more.pixels); new Uint32Array(B, g.table, more.table.length).set(more.table); new Uint16Array(B, g.inkOf, now.inkOf.length).set(now.inkOf);
    new Int32Array(B, I, 9).set([now.w, now.h, now.tw, now.th, now.hw, now.dusty ? 1 : 0, now.hazy ? 1 : 0, now.hazeOf, now.tones.length]); new Uint32Array(B, I + 36, 14).set([now.ground, now.white, g.px, g.struck, g.best, ...[0, 1, 2, 3, 4, 5].map((k) => g.maps + k * 4096 * 4), g.table, g.inkOf, g.light]); const S = new Float64Array(B, (I + 36 + 56 + 7) & ~7, 18); S.fill(0); now.shows.forEach((v, k) => { S[k] = v; }); now.whites.forEach((v, k) => { S[8 + k] = v; }); S[16] = now.near; S[17] = now.whole;
    calls.twin = (n) => more.twin(px, n); calls.arc = (a, b, c, d, e) => more.arc(px, a, b, c, d, e); const drawn = x.draw(g.x, g.y, g.z, g.rank, g.seen, words); more.pixels.set(px); for (let k = 0; k < 4; k += 1) for (let t = 0; t < T; t += 1) all[k][t] += maps[k][t]; /* (added: the twins laid theirs on this side) */ return drawn;
  }
  const many = x.where(g.x, g.y, g.z, g.rank, g.light, g.seen, words, g.id, g.out); return { many, id: new Int32Array(x.memory.buffer, g.id, many), at: new Float32Array(x.memory.buffer, g.out, many * 5) };
};
function faster(s) {
  const a = s.indexOf('function someGrains('), b = s.indexOf('\n}\n', a) + 3, f = s.slice(a, b), i = f.indexOf('  for (let word = from;'), j = f.indexOf('    if (dusty) {'); if (a < 0 || i < 0 || j < 0) throw new Error('body.ts has changed');
  const placed = f.slice(0, i).replace('function someGrains(pixels: Uint32Array, now: Pass, from: number, to: number)', 'function placed(pixels: Uint32Array, now: Pass, words: number)') + `  const got = (globalThis as any).BODYK(now, bentC, bentS, wheelC, wheelS, SOFT, words), id: Int32Array = got.id, at: Float32Array = got.at;
  for (let q = 0, o = 0; q < got.many; q += 1, o += 5) {
    const n = id[q] & 0xfffffff;
    if ((id[q] & 0x20000000) !== 0) {
      let dx = x[n] - cx, dz = z[n] - cz; const dy = y[n] - cy;
      if (rank[n] < wheeling) { const c = wheelC[rank[n]], s = wheelS[rank[n]]; dx = x[n] * c - z[n] * s - cx; dz = x[n] * s + z[n] * c - cz; }
      const toward = dx * ex + dy * ey + dz * ez, inv = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      twinArc(pixels, w, h, camera, dx * inv, dy * inv, dz * inv, (bend * (toward - holeAt)) / toward, table[inkOf[n]], ground, shows[light[n]] / 256, tw, hw, TWIN_SOFT * between(n));
      if ((id[q] & 0x40000000) !== 0) continue;
    }
    const atX = at[o], atY = at[o + 1], depth = at[o + 2], d2 = at[o + 3], drawnTo = at[o + 4], sx = atX | 0, sy = atY | 0;
` + f.slice(j);
  const loop = '  for (let word = 0, words = (count + 31) >> 5; word < words; word += WORDS) drawn += someGrains(pixels, now, word, Math.min(words, word + WORDS));'; if (!s.includes(loop)) throw new Error('the loop');
  return s.slice(0, b) + placed + s.slice(b).replace(loop, `  if (far === undefined && outside === 0) drawn += (globalThis as any).BODYK(now, bentC, bentS, wheelC, wheelS, SOFT, (count + 31) >> 5, { pixels, table, many, red, green, blue, shut, shutAt, tiles: tw * th,
    twin: (px: Uint32Array, n: number) => { let dx = x[n] - cx, dz = z[n] - cz; const dy = y[n] - cy; if (rank[n] < wheeling) { const c = wheelC[rank[n]], s = wheelS[rank[n]]; dx = x[n] * c - z[n] * s - cx; dz = x[n] * s + z[n] * c - cz; } const toward = dx * ex + dy * ey + dz * ez, inv = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz); twinArc(px, w, h, camera, dx * inv, dy * inv, dz * inv, (bend * (toward - holeAt)) / toward, table[inkOf[n]], view.ground, shows[light[n]] / 256, tw, hw, TWIN_SOFT * between(n)); },
    arc: (px: Uint32Array, a: number, b: number, to: number, ink: number, show: number) => arc(px, w, h, a, b, Math.min(ARC_MOST, to), mix(view.ground, ink, ARC_LIGHT * drawnOut(show, to)), view.ground) }); else {\n${loop}\n  }`);
}
const load = (fast) => { borrow(`${SF}body.ts`, fast ? faster(text('body.ts')) : text('body.ts')); engine(); return { G: lib(`${SF}grand.ts`), Y: lib(`${SF}body.ts`) }; }, L = { old: load(false), new: load(true) };
const g = require('../GALAXY/who.cjs').who(456, 5974).built(), portrait = g.portrait, frames = Number(opt('frames', 200)), ink = (r, q, b) => (0xff000000 | (b << 16) | (q << 8) | r) >>> 0, inks = Uint32Array.from({ length: 256 }, (_, k) => ink(255 - (k >> 1), 150 + (k >> 2), 60 + ((k * 3) >> 2))), suns = Array.from({ length: g.systems.length }, (_, k) => inks[(k * 37) & 255]);
const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], took = { old: [], new: [] }, off = [], shots = {}; let drawnAll = 0;
for (let round = 0; round < 3; round += 1) for (let n = 0; n < frames; n += 1) {
  const p = n / (frames - 1), far = 1500 * (60 / 1500) ** p, a = 0.6 + p * 0.7, from = [Math.cos(a) * far, 0.18 * far, Math.sin(a) * far], f = norm([-from[0] + 0.1 * far, -from[1], -from[2]]), r = norm(cross([0, 1, 0], f)), u = cross(f, r), camera = { x: from[0], y: from[1], z: from[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: w * 0.55 }, px = {};
  for (const s of opt('only', '') ? ['old', 'new'].map(() => opt('only', '')) : (n + round) % 2 ? ['old', 'new'] : ['new', 'old']) { const { G, Y } = L[s], b = (px[s] = new Uint32Array(w * h).fill(ink(6, 8, 7))); G.setGrand(camera, 0, 0, 0, 2.598 * 4, w, h); const t = performance.now(), d = Y.drawBody(b, w, h, camera, portrait, { count: portrait.grains.n, stands: 1, sun: { x: 0, y: 0, z: 0 }, light: 1, small: 0, ground: ink(6, 8, 7), white: ink(255, 250, 235), inks, suns, bend: 1, heart: 4, clock: 900 + n / 60, outside: 0, haze: 1, care: 1 }); if (round > 0) { took[s].push(performance.now() - t); if (s === 'old') drawnAll += d; } }
  if (opt('only', '')) continue; let d = 0; for (let i = 0; i < w * h; i += 1) if (px.old[i] !== px.new[i]) d += 1; if (round > 0) off.push((100 * d) / (w * h)); if (round === 2 && (n === frames >> 1 || n === frames - 5)) shots[n] = px;
}
if (opt('only', '')) process.exit(0);
const at = (a, q) => [...a].sort((i, j) => i - j)[Math.min(a.length - 1, Math.floor(a.length * q))], say = (s) => `${at(took[s], 0.5).toFixed(2)} / ${at(took[s], 0.95).toFixed(2)}`;
console.log(`BODY ${require('node:os').cpus()[0].model.trim()}, ${portrait.grains.n} grains, ${Math.round(drawnAll / (2 * frames))} drawn a picture, middle / one in twenty: ${say('old')} -> ${say('new')} ms (${(at(took.old, 0.5) / at(took.new, 0.5)).toFixed(2)} and ${(at(took.old, 0.95) / at(took.new, 0.95)).toFixed(2)} times); cells that differ ${(off.reduce((a, b) => a + b) / off.length).toFixed(3)} in 100, the most in one picture ${Math.max(...off).toFixed(2)}`);
for (const [n, p] of Object.entries(shots)) for (const s of ['old', 'new']) png(`${out}/body-${n}-${s}.png`, p[s], w, h, 3);
