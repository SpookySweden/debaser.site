// The film of a land growing: node Temp/living-ground/film.cjs [--size 512] [--frames 288] [--jobs 7] [--every 1] --out <folder>
// First the whole story is grown once, a state kept for every picture; then the pictures are drawn side by side. The same land as the tenth piece.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const v8 = require('node:v8');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const OUT = path.resolve(opt('out', 'Temp/living-ground/out/film'));
const N = Number(opt('size', 512));
const FRAMES = Number(opt('frames', 288));
const EVERY = Number(opt('every', 1));
const G = require('./grid.cjs');
const S = require('./scenes.cjs');
const D = require('./draw.cjs');
const { fbm, smooth, clamp } = G;
const TMP = path.join(require('node:os').tmpdir(), 'living-ground-film');
const { land } = S.scenes.provinces;
/** The chapters, as shares of the film: [from, title]. */
const CHAPTERS = [[0, 'BARE ROCK RISES FROM THE SEA'], [0.13, 'RAIN CUTS ITS VALLEYS'], [0.42, 'LIFE COMES UP FROM THE WATER'], [0.62, 'EACH KIND FINDS ITS PLACE'], [0.82, 'FROM HIGH UP: NOBODY DREW THESE BORDERS']];

function grow() {
  fs.mkdirSync(TMP, { recursive: true });
  const n2 = N * N;
  const keep = (f, h, cover, wet, share = 1) => fs.writeFileSync(path.join(TMP, `${f}.bin`), v8.serialize({ h: Float32Array.from(h), cover: Uint8Array.from(cover), wet: Uint8Array.from(wet), share }));
  const [, r1, r2] = CHAPTERS.map(([a]) => Math.round(a * FRAMES));
  let h = land.begin(N);
  const lift = land.lift(N);
  const bare = () => { const s = G.blur(S.slopeOf(h, N), N, 2, 1); return S.kinds(N, (x, y, i) => (s[i] / (1024 / N) > 0.0085 ? 9 : 0)); };
  const wetOf = () => G.tidy(S.kinds(N, (x, y, i) => (h[i] <= 0 ? 1 : 0)), N, 20);
  let round = 0;
  for (let f = 0; f < r2; f += 1) {
    if (f < r1) {
      // Rock comes up, and there is hardly any rain yet.
      const start = land.begin(N); const t = smooth(0, r1, f);
      for (let i = 0; i < n2; i += 1) h[i] = start[i] - 0.3 * (1 - t);
    } else {
      const goal = Math.round(((f - r1 + 1) / (r2 - r1)) ** 1.7 * 190);
      for (; round < goal; round += 1) land.rain(h, N, lift, 1, 5);
    }
    if (f % EVERY === 0) keep(f, h, bare(), wetOf(), f < r1 ? 0 : clamp((f - r1) / (0.2 * FRAMES) - 0.15, 0, 1));
  }
  h = G.blur(h, N, 1, 1);
  // How long life takes to reach a place: from the water's edge up, slower over dry and steep ground.
  const full = land.live(h, N);
  const way = new Float32Array(n2).fill(1e9);
  const slope = G.blur(S.slopeOf(h, N), N, 1, 1);
  const near = full.f; let edge = [];
  for (let i = 0; i < n2; i += 1) { const j = near.rec[i]; if (!full.wet[i] && ((j >= 0 && full.wet[j]) || near.area[i] > 900)) { way[i] = 0; edge.push(i); } }
  // (Buckets instead of a heap: a step costs 1 to 12.)
  const line = [edge];
  for (let c = 0; c < line.length; c += 1) { for (const i of line[c] ?? []) { if (way[i] < c) continue; const x = i % N, y = (i / N) | 0; for (let d = 0; d < 8; d += 1) { const a = x + G.DX[d], b = y + G.DY[d]; if (a < 0 || b < 0 || a >= N || b >= N) continue; const j = b * N + a; if (full.wet[j]) continue; const v = c + Math.round((1 + slope[j] * 160 + 3 * (1 - full.ground[j]) + G.hash(j, d, 7)) * G.DD[d]); if (v < way[j]) { way[j] = v; (line[v] ??= []).push(j); } } } }
  let far = 0; const seen = []; for (let i = 0; i < n2; i += 7) if (way[i] < 1e8) seen.push(way[i]); seen.sort((a, b) => a - b); far = seen[Math.floor(seen.length * 0.97)];
  const come = S.map(N, (x, y, i) => Math.min(1.1, way[i] / far) + 0.06 * fbm(x / 13, y / 13, 501, 3));
  fs.writeFileSync(path.join(TMP, 'land.bin'), v8.serialize({ h: Float32Array.from(h), come }));
}
/** The kinds come in turn: crust and moss at once, grass after them, woods last. */
const LATE = [0, 0.02, 0.1, 0.36, 0.5, 0.26];
let grown = null;
/** The land as life has it at a picture (after the rain it no longer changes; who has come so far does). */
function lived(f) {
  grown ??= v8.deserialize(fs.readFileSync(path.join(TMP, 'land.bin')));
  const { h, come } = grown;
  const [, , r2, , r4] = CHAPTERS.map(([a]) => Math.round(a * FRAMES));
  const done = clamp((f - r2) / (r4 - r2), 0, 1);
  if (done >= 1 && grown.last !== undefined) return grown.last;
  const t = done * 1.85;
  const life = land.live(h, N, { may: done >= 1 ? null : (k, i) => come[i] + LATE[k] * (0.7 + 0.6 * come[i]) < t, thirstRounds: Math.round(done * 62) + 2 });
  for (let i = 0; i < N * N; i += 1) if (life.cover[i] === 8 && come[i] + 0.12 >= t) life.cover[i] = 0;
  const out = { h, cover: life.cover, wet: life.wet, share: 1 };
  if (done >= 1) grown.last = out;
  return out;
}
function draw(from, to) {
  const tools = { ...G, ...S };
  const scene = S.scenes.provinces;
  const { L, worldOf, reel } = D.bench();
  const { w } = worldOf(L, scene.world.kind, scene.world.nth);
  const place = D.placeOf(L, w, scene.place);
  const frames = [];
  for (let f = from; f < FRAMES; f += to) if (f % EVERY === 0 && f >= Number(opt('from', 0)) && f < Number(opt('until', 1e9))) frames.push(f);
  if (frames.length === 0) return Promise.resolve();
  const mixV = (a, b, t) => ({ at: [a.at[0] + (b.at[0] - a.at[0]) * t, a.at[1] + (b.at[1] - a.at[1]) * t], up: a.up * (b.up / a.up) ** t, turn: a.turn + (b.turn - a.turn) * t, down: a.down + (b.down - a.down) * t });
  const A = { at: [-0.36, -0.86], up: 0.04, turn: 0.26, down: 0.62 }, B = scene.views.high;
  const jobs = [];
  const sharp = require('sharp');
  reel(frames.map((f) => () => {
    const s = f < Math.round(CHAPTERS[2][0] * FRAMES) ? v8.deserialize(fs.readFileSync(path.join(TMP, `${f}.bin`))) : lived(f);
    const flowing = G.flow(s.h, N, { sea: 0 });
    const made = land.made(s.h, N, { f: flowing, wet: s.wet, cover: s.cover });
    // (Before the rain there is no river; then they come in thin.)
    for (const l of made.lines) for (const g of l.fields) for (let i = 0; i < g.length; i += 1) g[i] = s.share <= 0 ? -G.REACH : g[i] - 3 * (1 - s.share);
    if (s.share <= 0) made.lines = [];
    const t = f / FRAMES;
    const view = mixV(A, B, smooth(0.78, 0.93, t));
    return { data: D.liveOf(made, N, place, tools), view };
  }), scene, place, (px, k) => { const f = frames[k]; jobs.push(sharp(D.rgb(px, 2), { raw: { width: D.W * 2, height: D.H * 2, channels: 3 } }).png().toFile(path.join(OUT, `f${String(f).padStart(4, '0')}.png`))); });
  return Promise.all(jobs);
}
module.exports = { CHAPTERS, FRAMES };
if (require.main === module) {
  fs.mkdirSync(OUT, { recursive: true });
  if (opt('part') !== undefined) draw(Number(opt('part')), Number(opt('jobs', 7))).catch((e) => { console.error(e); process.exit(1); });
  else {
    const t0 = Date.now();
    grow();
    console.log(`film: grown at ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    const jobs = Number(opt('jobs', 7));
    let bad = 0;
    Promise.all(Array.from({ length: jobs }, (_, k) => new Promise((done) => spawn(process.execPath, ['--max-old-space-size=3000', __filename, ...args, '--part', String(k)], { stdio: 'inherit' }).on('close', (c) => { if (c !== 0) bad += 1; done(); })))).then(() => { console.log(`film: drawn at ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(bad); });
  }
}
