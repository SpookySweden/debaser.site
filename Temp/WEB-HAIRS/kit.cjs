/* What the benches of THE WEB'S STRANDS AND HAIRS share: runs, a place on a rope, a picture. */
'use strict';
const { lib, png, opt, ripples } = require('../WEB-DEPTH/kit.cjs');
const Z = lib('cyclical/web-zoom.ts'), L = lib('cyclical/web-zoom-law.ts'), C = lib('cyclical/web-cloth.ts'), R = lib('cyclical/rails.ts'), P = lib('cyclical/web-paint.ts');
const { hex } = require('./inks.cjs');
const lawFor = (n, room) => { const r = ripples(n); return Z.lawOf(r.at.at(-1), r.amp, (k) => R.hash(R.CYCLICAL_SEED, 53, 0, n, k), room); };
const wrapped = (run, place, i) => [0, 1, 2].map((c) => { const s = [1, 0.5, 0.5][c]; let v = run.dots[i * 4 + c] + run.middle[c] - place[c]; if (run.above === null) v -= s * Math.round(v / s); return v; });
/** The thick of a run within `ball` of a place: matter on squares of `cell`; the heaviest square (`rank`: the so-manyth), its own middle. `mild`: not the knots, a thread's own thickness (a share of the heaviest). */
function thickest(run, place, ball, cell, mild = 1) {
  const n = 2 * Math.ceil(ball / cell) + 1, h = (n - 1) / 2, a = new Float32Array(n ** 3 * 4);
  for (let i = 0; i < run.count; i += 1) { const v = wrapped(run, place, i); if (Math.hypot(...v) > ball) continue; const k = v.map((x) => Math.round(x / cell) + h), o = ((k[2] * n + k[1]) * n + k[0]) * 4; a[o] += 1; for (let c = 0; c < 3; c += 1) a[o + 1 + c] += v[c]; }
  const all = []; for (let o = 0; o < a.length; o += 4) if (a[o] > 0) all.push(o); all.sort((p, q) => a[q] - a[p]);
  const want = a[all[0]] * mild, o = mild === 1 ? all[0] : all.filter((q) => a[q] >= want).sort((p, q) => { const d = (k) => Math.hypot(a[k + 1], a[k + 2], a[k + 3]) / a[k]; return d(p) - d(q); })[0];
  return [0, 1, 2].map((c) => place[c] + a[o + 1 + c] / a[o]);
}
/** A place on a rope, no knot: where what lies about it is long and thin and even along its way. `ball`: how far from `place` to look; `cell`: the squares it is looked at in. */
function rope(run, place, ball, cell, which = 0, light = 0) {
  const reach = 4, n = 2 * (Math.ceil(ball / cell) + reach) + 1, h = (n - 1) / 2, a = new Float32Array(n ** 3), far = (h + 0.4) * cell;
  for (let i = 0; i < run.count; i += 1) { const v = wrapped(run, place, i); if (Math.max(Math.abs(v[0]), Math.abs(v[1]), Math.abs(v[2])) > far) continue; const k = v.map((x) => Math.round(x / cell) + h); a[(k[2] * n + k[1]) * n + k[0]] += 1; }
  const list = []; for (let i = 0; i < a.length; i += 1) { const x = i % n - h, y = (((i / n) | 0) % n) - h, z = ((i / n / n) | 0) - h; if (Math.hypot(x, y, z) * cell <= ball && a[i] > 0) list.push([a[i], x, y, z]); } list.sort((p, q) => q[0] - p[0]);
  // (`light`: past the squares that hold so much of all: a strand beside the thick of it.)
  if (light > 0) { let sum = 0, i = 0; const all = list.reduce((s, c) => s + c[0], 0); while (i < list.length && sum < light * all) sum += list[i++][0]; list.splice(0, i); }
  const found = [];
  for (const [m, x, y, z] of list.slice(0, Math.min(1500, list.length))) {
    let all = 0; const c = [0, 0, 0], t = [0, 0, 0, 0, 0, 0], cells = [];
    for (let k = -reach; k <= reach; k += 1) for (let j = -reach; j <= reach; j += 1) for (let i = -reach; i <= reach; i += 1) { if (i * i + j * j + k * k > reach * reach + 1) continue; const v = a[((z + k + h) * n + y + j + h) * n + x + i + h]; if (v > 0) { cells.push([v, i, j, k]); all += v; c[0] += v * i; c[1] += v * j; c[2] += v * k; } }
    for (let q = 0; q < 3; q += 1) c[q] /= all; let low = 0; for (const [v, i, j, k] of cells) { const [p, q, r] = [i - c[0], j - c[1], k - c[2]]; t[0] += v * p * p; t[1] += v * q * q; t[2] += v * r * r; t[3] += v * p * q; t[4] += v * p * r; t[5] += v * q * r; low = Math.max(low, v); }
    // (The longest way and how much of the spread is along it.)
    let w = [1, 0.7, 0.4]; for (let s = 0; s < 30; s += 1) { const u = [t[0] * w[0] + t[3] * w[1] + t[4] * w[2], t[3] * w[0] + t[1] * w[1] + t[5] * w[2], t[4] * w[0] + t[5] * w[1] + t[2] * w[2]], l = Math.hypot(...u); w = u.map((v) => v / l); }
    const along = (w[0] ** 2 * t[0] + w[1] ** 2 * t[1] + w[2] ** 2 * t[2] + 2 * (w[0] * w[1] * t[3] + w[0] * w[2] * t[4] + w[1] * w[2] * t[5])) / (t[0] + t[1] + t[2]), off = Math.hypot(...c) / reach;
    found.push({ at: [x, y, z], m, all, along, w, score: (along - 0.33) * (1 - Math.min(1, 1.6 * off)) * Math.min(1, (all / m) / 7) * Math.log2(1 + all / 60) * Math.min(1, (3 * m) / low) * (1 - 0.5 * Math.abs(w[2])) });
  }
  found.sort((p, q) => q.score - p.score); const kept = []; for (const f of found) if (kept.every((k) => Math.hypot(...k.at.map((v, c) => v - f.at[c])) > 5)) { kept.push(f); if (kept.length > which) break; }
  const f = kept[Math.min(which, kept.length - 1)]; return { place: [0, 1, 2].map((c) => place[c] + f.at[c] * cell), way: f.w, along: f.along, all: f.all, m: f.m };
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16), mix = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t), clamp = (v) => Math.max(0, Math.min(1, v));
const [DEEP, VIOLET, ROSE, GOLD, AMBER, PALE] = ['royal-blue', 'orchid', 'light-red', 'daffodil', 'tangerine', 'vellum'].map(hex), BLACK = [3, 7, 5];
const INKS = [mix(DEEP, VIOLET, 0.42), mix(DEEP, VIOLET, 0.78), mix(VIOLET, ROSE, 0.5), mix(ROSE, AMBER, 0.2), mix(ROSE, AMBER, 0.75), mix(AMBER, GOLD, 0.75), mix(GOLD, PALE, 0.6), PALE];
const soft = (a, w, h, r) => { let from = a; for (let p = 0; p < 2; p += 1) for (const [n, step, rows, wide] of [[w, 1, h, w], [h, w, w, 1]]) { const to = new Float32Array(w * h); for (let o = 0; o < rows; o += 1) for (let i = 0; i < n; i += 1) { let s = 0; for (let k = -r; k <= r; k += 1) s += from[o * wide + Math.max(0, Math.min(n - 1, i + k)) * step]; to[o * wide + i * step] = s / (2 * r + 1); } from = to; } return from; };
/** What a run weighs in a picture is laid into `sum`; `finer`: the run that takes over from it, `there`: how far it has (0 to 1). The runs lie in the kernel's memory for good (`held`). */
const held = new WeakMap();
function lay(room, run, lit, { wide, place, turn, tip, w, h, ball, many, bright, deep, finer = null, there = 0, much = 1 }) {
  const F = () => new Float32Array(room.memory.buffer);
  if (!held.has(run)) { run.beside ??= Z.besideOf(run.q); const at = room.take(run.count * 16), b = room.take(run.beside.length * 4); F().set(run.dots, at / 4); new Int32Array(room.memory.buffer).set(run.beside, b / 4); held.set(run, { at, b, e: room.take(112), fade: room.take(1024) }); }
  const { at, b, e, fade } = held.get(run), lens = 0.42, dist = wide / 2 / lens, eye = P.eyeAt([0, 1, 2].map((c) => place[c] - run.middle[c]), dist, turn, tip, lens), focal = w / 2 / lens;
  // (A finer run is a ball of its own: past its end there is nothing of it.)
  const own = run.above === null ? ball * wide : Math.min(run.ball, 1e9), round = run.above === null ? [0, 1, 2].map((c) => place[c] - run.middle[c]) : [0, 0, 0];
  F().set([...eye.at, ...eye.right, ...eye.down, ...eye.ahead, focal, dist * 0.25, dist - ball * wide, 255 / (2 * ball * wide), own, ...round, ...(finer ? [0, 1, 2].map((c) => finer.middle[c] - run.middle[c]) : [0, 0, 0]), finer ? finer.ball : 1, there, much], e / 4);
  // (What stands before and behind is dimmer.)
  F().set(Float32Array.from({ length: 256 }, (_, i) => { const t = (i / 255 - 0.5) * 2 / deep; return Math.exp(-(t > 0 ? 1.6 : 2.2) * t * t); }), fade / 4);
  let drawn = 0;
  // (The whole block goes round: it is laid again beside itself wherever one looks past its end.)
  const again = run.above === null ? [-1, 0, 1] : [0];
  for (const X of again) for (const Y of again) for (const Q of again) { const s = [X, Y / 2, Q / 2]; if (run.above === null && [0, 1, 2].some((c) => Math.abs(place[c] - run.middle[c] - s[c]) > [0.5, 0.25, 0.25][c] + 0.12 + ball * wide)) continue; F().set([0, 1, 2].map((c) => eye.at[c] - s[c]), e / 4); if (run.above === null) F().set([0, 1, 2].map((c) => place[c] - run.middle[c] - s[c]), e / 4 + 17); if (finer) F().set([0, 1, 2].map((c) => finer.middle[c] - run.middle[c] - s[c]), e / 4 + 20); drawn += room.run.cast(at, b, run.q.length / 3, run.r, many, (run.d ** 3) / wide, e, w, h, lit, fade, bright, 1); }
  return drawn;
}
const canvas = new WeakMap();
/** Runs about a place, seen from `turn`, `tip` with `wide` of it across the picture. `runs`: one, or two while a finer one comes: [{ run, much, finer, there, bright }]. */
function paint(room, runs, file, { wide, place, turn = 0, tip = 0, w = 384, by = 4, ball = 0.62, many = 2, low = 0.3, full = 400, bright = 0, deep = 1, stand = 0.6, warm = 1.5 } = {}) {
  const list = Array.isArray(runs) ? runs : [{ run: runs }], h = Math.round(w * 9 / 16); if (canvas.get(room)?.w !== w) canvas.set(room, { w, at: room.take(w * h * 12) }); const lit = canvas.get(room).at;
  new Float32Array(room.memory.buffer).fill(0, lit / 4, lit / 4 + w * h * 3); let drawn = 0;
  for (const { run, ...its } of list) drawn += lay(room, run, lit, { wide, place: place ?? run.middle, turn, tip, w, h, ball, many, bright, deep, ...its });
  const a = new Float32Array(room.memory.buffer).slice(lit / 4, lit / 4 + w * h * 3), px = new Uint32Array(w * h);
  // (Matter in a cell, against what an even web of a picture's own width would have there: 1.)
  const mass = Float32Array.from({ length: w * h }, (_, i) => a[i * 3]), mean = soft(mass, w, h, 3), lo = Math.log2(low), hi = Math.log2(full); let on = 0; const sorted = Float32Array.from({ length: w * h }, (_, i) => a[i * 3]).sort();
  // (Its light by how much lies there and how far that stands out from what is about it; gold only where most lies. A galaxy is one cell: pale in a thread, bluer alone.)
  for (let i = 0; i < px.length; i += 1) {
    const own = Math.log2(mass[i] + 1e-6), t0 = clamp((own - lo) / (hi - lo)), hair = clamp((own - Math.log2(mean[i] + 1e-6) + 0.25) / 1.4), t = clamp(t0 * (1 - stand * (1 - hair) * (1 - t0 ** 1.5)) + 0.1 * hair * (t0 > 0.02 ? 1 : 0) * (1 - t0));
    const x = t ** warm * (INKS.length - 1), k = Math.min(INKS.length - 2, Math.floor(x)); let ink = mix(INKS[k], INKS[k + 1], x - k), part = t < 0.07 ? 0 : Math.floor(Math.min(1, 1.12 * t ** 1.05) * 20 + BAYER[(((i / w) | 0) & 3) * 4 + (i % w & 3)]) / 20;
    const plain = [ink, part]; if (a[i * 3 + 2] > 0) { ink = t0 > 0.12 ? PALE : mix(hex('light-blue'), PALE, 0.35); part = t0 > 0.12 ? 0.5 + 0.5 * Math.min(1, t0 * 1.5 + 0.12 * a[i * 3 + 2]) : 0.45; const some = Math.min(1, a[i * 3 + 2] * 1.4); if (some < 0.95) { const [i1, p1] = plain; ink = mix(i1, ink, some); part = p1 + (part - p1) * some; } }
    const v = mix(BLACK, ink, clamp(part)); if (part > 0) on += 1; px[i] = ((255 << 24) | (Math.round(v[2]) << 16) | (Math.round(v[1]) << 8) | Math.round(v[0])) >>> 0;
  }
  if (file) png(file, px, w, h, by);
  return { drawn, lit: on / px.length, half: sorted[(w * h) >> 1], top: sorted[Math.floor(w * h * 0.995)], px, a };
}
module.exports = { lib, png, opt, Z, L, C, R, P, lawFor, thickest, rope, wrapped, paint };
/** The whole block's run, kept beside (`Temp/WEB-DEPTH/kept`, never committed). */
module.exports.keptWhole = (law, top, many, n) => { const fs = require('node:fs'), v8 = require('node:v8'), path = require('node:path'), h = require('node:crypto').createHash('sha1'); for (const f of ['web-zoom.ts', 'web-zoom-law.ts', 'web-zoom-kernel.ts', 'web-ripples.ts']) h.update(fs.readFileSync(path.join(__dirname, '../../app/lib/backdrops/cyclical', f))); h.update(JSON.stringify([Z.FALL, L.TILE, top, many, n])); const f = path.join(__dirname, '../WEB-DEPTH/kept', `whole-${h.digest('hex').slice(0, 12)}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const r = Z.wholeRun(law, top, many), one = `${f}.${process.pid}`; fs.writeFileSync(one, v8.serialize(r)); fs.renameSync(one, f); return r; };
/** A run and all that led to it, kept beside by a name of its own settings. */
module.exports.keep = (key, make) => { const fs = require('node:fs'), v8 = require('node:v8'), path = require('node:path'), h = require('node:crypto').createHash('sha1'); for (const f of ['web-zoom.ts', 'web-zoom-law.ts', 'web-zoom-kernel.ts', 'web-ripples.ts']) h.update(fs.readFileSync(path.join(__dirname, '../../app/lib/backdrops/cyclical', f))); h.update(JSON.stringify([Z.FALL, L.TILE, key])); const f = path.join(__dirname, '../WEB-DEPTH/kept', `run-${h.digest('hex').slice(0, 12)}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const r = make(), one = `${f}.${process.pid}`; fs.writeFileSync(one, v8.serialize(r)); fs.renameSync(one, f); return r; };
