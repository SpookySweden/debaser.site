// LIVING GROUND: runs a scene's causes over a piece of a real world, then draws it with the site's own sky and the bench's rays, near and from high up.
//   node Temp/living-ground/draw.cjs [--scenes rain,delta] [--views near,high] [--out folder] [--most 6] [--size 1024] [--scale 2] [--keep]
// One process a scene. Pictures: <out>/<scene>-<view>.png. `--keep`: the grown piece is kept in the system's temp folder and used again.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const v8 = require('node:v8');
const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const has = (n) => args.includes('--' + n);
const OUT = path.resolve(opt('out', 'Temp/living-ground/out'));
const [W, H] = [480, 270];
const HALF = 0.12;
const LOOK = 14;
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Where on its world a scene lies: the place (and the way it is turned) that fits its wishes best, by the world's own heights. */
function placeOf(L, w, want) {
  const T = Math.tan(HALF);
  const pts = L.T.fibonacci(1400);
  let best = null, top = -Infinity;
  for (let k = 0; k < 1400; k += 1) {
    const c = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]];
    if (Math.abs(c[1]) > (want.lat ?? 0.62)) continue;
    const e0 = unit(cross([0, 1, 0], c)), n0 = cross(c, e0);
    const g = [];
    for (let j = -4; j <= 4; j += 1) for (let i = -4; i <= 4; i += 1) { const u = (i / 4) * T, v = (j / 4) * T; const q = unit(c.map((x, m) => x + e0[m] * u + n0[m] * v)); g.push([u, v, L.T.sample(w, ...q, 0.02, false)]); }
    const mean = g.reduce((s, p) => s + p[2], 0) / 81;
    const land = g.filter((p) => p[2] > 0).length / 81;
    const rough = Math.sqrt(g.reduce((s, p) => s + (p[2] - mean) ** 2, 0) / 81);
    let mark = -Math.abs(land - want.land) * 6;
    if (mean < want.mean[0]) mark -= (want.mean[0] - mean) * 4;
    if (mean > want.mean[1]) mark -= (mean - want.mean[1]) * 4;
    if (want.rough !== undefined) mark -= Math.abs(rough - want.rough * 0.4) * 2;
    let turn = 0;
    if (want.split) {
      // Land on one side, sea on the other.
      let ax = 0, ay = 0;
      for (const [u, v, h] of g) { const s = h > 0 ? 1 : -1; ax += u * s; ay += v * s; }
      mark += (Math.hypot(ax, ay) / 81 / T) * 5;
      turn = Math.atan2(-ay, -ax) - Math.PI / 2;
    }
    if (mark > top) { top = mark; best = { c, turn, e0, n0, mean, land, rough }; }
  }
  const { c, turn, e0, n0 } = best;
  const e = e0.map((x, m) => x * Math.cos(turn) + n0[m] * Math.sin(turn));
  const n = n0.map((x, m) => x * Math.cos(turn) - e0[m] * Math.sin(turn));
  return { c, e, n, mean: best.mean, land: best.land, rough: best.rough };
}

const mips = (g, N) => { const out = [{ N, g }]; while (N > 32) { const M = N / 2; const to = new Float32Array(M * M); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const k = 2 * y * N + 2 * x; to[y * M + x] = (g[k] + g[k + 1] + g[k + N] + g[k + N + 1]) / 4; } out.push({ N: M, g: to }); g = to; N = M; } return out; };

/** What the causes made, as the look reads it. */
function liveOf(made, N, place, tools) {
  const { blur } = tools;
  const near = made.h;
  const step = blur(near, N, 2, 1);
  const slope = new Float32Array(N * N);
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N; x += 1) slope[y * N + x] = Math.hypot(step[y * N + Math.min(N - 1, x + 1)] - step[y * N + Math.max(0, x - 1)], step[Math.min(N - 1, y + 1) * N + x] - step[Math.max(0, y - 1) * N + x]) / 2;
  const deep = made.deep ?? made.h.map((h) => Math.max(0, -h));
  const h = made.h.map((v, i) => (made.wet[i] > 0.5 && made.deep !== undefined ? v + made.deep[i] : v));
  return {
    N, half: Math.tan(HALF), c: place.c, e: place.e, n: place.n, h: mips(blur(h, N, 1, 1), N), slope: mips(blur(slope, N, 3, 2), N),
    wet: mips(blur(made.wet, N, 1, 2), N), deep: mips(blur(deep, N, 2, 1), N),
    inks: made.inks.map((ink, k) => ({ ...ink, m: k === 0 ? null : mips(blur(Float32Array.from(made.cover, (v) => (v === k ? 1 : 0)), N, 1, 2), N) })),
    lines: made.lines, water: made.water ?? tools.WATER, sheet: made.sheet, high: made.high, rake: made.rake, apart: made.apart, beds: made.beds, rim: made.rim ?? 1, sand: made.sand, crag: made.crag,
  };
}

/** The world's own heights under a piece, on a coarse net, made fine. */
function baseOf(L, w, place, N, tools) {
  const M = 129, T = Math.tan(HALF);
  const g = new Float32Array(M * M);
  for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const u = ((x / (M - 1)) * 2 - 1) * T, v = ((y / (M - 1)) * 2 - 1) * T; g[y * M + x] = L.T.sample(w, ...unit(place.c.map((c, m) => c + place.e[m] * u + place.n[m] * v)), 0.006, false); }
  return tools.blur(tools.resize(g, M, N), N, Math.round(N / 200), 2);
}

/** A camera over the piece: at [right, ahead] (-1 to 1), so high, turned and bent down (radians). */
function cameraOf(place, v) {
  const T = Math.tan(HALF);
  const g = unit(place.c.map((c, m) => c + place.e[m] * v.at[0] * T + place.n[m] * v.at[1] * T));
  const ahead0 = place.n.map((x, m) => x * Math.cos(v.turn) + place.e[m] * Math.sin(v.turn));
  const k = ahead0[0] * g[0] + ahead0[1] * g[1] + ahead0[2] * g[2];
  const t = unit(ahead0.map((x, m) => x - k * g[m]));
  const r = cross(t, g);
  const f = t.map((x, m) => x * Math.cos(v.down) - g[m] * Math.sin(v.down));
  const d = t.map((x, m) => -x * Math.sin(v.down) - g[m] * Math.cos(v.down));
  const p = g.map((x) => x * (1 + v.up));
  return { basis: { px: p[0], py: p[1], pz: p[2], rx: r[0], ry: r[1], rz: r[2], dx: d[0], dy: d[1], dz: d[2], fx: f[0], fy: f[1], fz: f[2] }, g, t };
}
/** The causes' own code, as a short key: a kept piece is only used again while nothing that grew it has changed. */
const sourceKey = () => { const h = require('node:crypto').createHash('sha1'); for (const f of ['grid', 'causes', 'scenes', 'life', 'provinces']) h.update(fs.readFileSync(path.join(__dirname, `${f}.cjs`))); return h.digest('hex').slice(0, 10); };
const rgb = (px, s) => { const out = Buffer.alloc(W * s * H * s * 3); for (let y = 0; y < H * s; y += 1) for (let x = 0; x < W * s; x += 1) { const p = px[((y / s) | 0) * W + ((x / s) | 0)]; const o = (y * W * s + x) * 3; out[o] = p & 255; out[o + 1] = (p >>> 8) & 255; out[o + 2] = (p >>> 16) & 255; } return out; };

/** The bench, loaded once: hands back `picture(live, scene, view)`. */
function bench() {
  const { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
  const L = load({ plants: [['tiles.ts', 'const MOST_TILES = 900;', 'const MOST_TILES = 9000;']] });
  const live = L.looks[LOOK - 1].live;
  const picture = (data, scene, view, place, clouds = true) => {
    const { basis, g, t } = cameraOf(place, view);
    const s = scene.sun;
    const sun = unit(place.c.map((c, m) => c * s[2] + place.e[m] * s[0] * Math.sqrt(1 - s[2] ** 2) + place.n[m] * s[1] * Math.sqrt(1 - s[2] ** 2)));
    let got = null;
    const draw = L.T.terrainDraw;
    const T = { ...L.T, terrainDraw: (ts, w, px, pw, ph, v) => {
      const mine = { ...v, camera: basis, lx: sun[0], ly: sun[1], lz: sun[2] };
      const stats = draw(ts, w, px, pw, ph, mine);
      if (Math.round((v.clock - 1030) * 60) !== 1) return stats;
      live.now = data;
      L.style.STYLE.n = LOOK;
      got = new Uint32Array(px.length);
      draw(ts, w, got, pw, ph, mine);
      L.style.STYLE.n = 0;
      live.now = null;
      return stats;
    } };
    fly({ ...L, T }, { ...scene.world, path: 'still', frames: 1, W, H, away: 1 + view.up, clouds, over: { g, t } }, () => {});
    return got;
  };
  /** Many pictures of one place in one go (the sky and the world outside the piece are baked once). `each[k]()` gives { data, view }. */
  const reel = (each, scene, place, show) => {
    const sunOf = scene.sun;
    const sun = unit(place.c.map((c, m) => c * sunOf[2] + place.e[m] * sunOf[0] * Math.sqrt(1 - sunOf[2] ** 2) + place.n[m] * sunOf[1] * Math.sqrt(1 - sunOf[2] ** 2)));
    const draw = L.T.terrainDraw;
    const first = each[0]();
    const start = cameraOf(place, first.view);
    const T = { ...L.T, terrainDraw: (ts, w, px, pw, ph, v) => {
      const nth = Math.round((v.clock - 1030) * 60) - 1;
      const now = nth >= 0 && nth < each.length ? (nth === 0 ? first : each[nth]()) : null;
      const mine = { ...v, camera: now === null ? start.basis : cameraOf(place, now.view).basis, lx: sun[0], ly: sun[1], lz: sun[2] };
      if (now === null) return draw(ts, w, px, pw, ph, mine);
      live.now = now.data;
      L.style.STYLE.n = LOOK;
      px.fill(0);
      const stats = draw(ts, w, px, pw, ph, mine);
      L.style.STYLE.n = 0;
      live.now = null;
      show(px.slice(), nth);
      return stats;
    } };
    fly({ ...L, T }, { ...scene.world, path: 'still', frames: each.length, W, H, away: 1 + first.view.up, clouds: false, over: { g: start.g, t: start.t } }, () => {});
  };
  return { L, worldOf, picture, reel };
}

async function one(name) {
  const sharp = require('sharp');
  const tools = { ...require('./grid.cjs'), ...require('./scenes.cjs') };
  const scene = tools.scenes[name];
  const N = Number(opt('size', 1024));
  const t0 = Date.now();
  const say = (what) => console.log(`${name}: ${what} at ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const { L, worldOf, picture } = bench();
  const { w } = worldOf(L, scene.world.kind, scene.world.nth);
  const place = scene.at ? scene.at(w) : placeOf(L, w, scene.place);
  say(`placed (mean ${place.mean.toFixed(2)}, land ${place.land.toFixed(2)}, rough ${place.rough.toFixed(2)})`);
  const file = path.join(require('node:os').tmpdir(), `living-ground-${name}-${N}-${sourceKey()}.bin`);
  let made;
  if (has('keep') && fs.existsSync(file)) made = v8.deserialize(fs.readFileSync(file));
  else {
    made = scene.grow(baseOf(L, w, place, N, tools), N, {});
    if (has('keep')) fs.writeFileSync(file, v8.serialize(made));
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of made.h) { if (v < lo) lo = v; if (v > hi) hi = v; }
  say(`grown (heights ${lo.toFixed(2)} to ${hi.toFixed(2)})`);
  const data = liveOf(made, N, place, tools);
  fs.mkdirSync(OUT, { recursive: true });
  const S = Number(opt('scale', 2));
  // (The maps behind it, side by side: what each cause left, dark little and light much.)
  if (made.maps !== undefined) {
    const M = 480, keys = Object.keys(made.maps), out = Buffer.alloc(M * keys.length * M * 3);
    keys.forEach((key, k) => { const g = made.maps[key]; for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) { const i = Math.floor(((M - 1 - y) * N) / M) * N + Math.floor((x * N) / M); const v = Math.floor(Math.max(0, Math.min(0.999, g[i])) * 8) / 7; const o = (y * M * keys.length + k * M + x) * 3; const sea = made.wet[i] > 0.5; out[o] = sea ? 24 : 40 + 205 * v; out[o + 1] = sea ? 34 : 34 + 196 * v; out[o + 2] = sea ? 70 : 60 + 110 * v; } });
    await sharp(out, { raw: { width: M * keys.length, height: M, channels: 3 } }).png().toFile(path.join(OUT, `${name}-maps.png`));
  }
  // (`--before`: the same spots as they are today, the world's own land in paper sheets.)
  if (has('before')) for (const v of ['near', 'high']) {
    await sharp(rgb(picture(null, scene, scene.views[v], place, v !== 'high'), S), { raw: { width: W * S, height: H * S, channels: 3 } }).png().toFile(path.join(OUT, `${name}-before-${v}.png`));
  }
  for (const v of opt('views', 'near,high').split(',')) {
    const px = picture({ ...data, ...(scene.views[v].live ?? {}) }, scene, scene.views[v], place, v !== 'high');
    await sharp(rgb(px, S), { raw: { width: W * S, height: H * S, channels: 3 } }).png().toFile(path.join(OUT, `${name}-${v}.png`));
    say(`drawn ${v}`);
  }
}
module.exports = { bench, placeOf, baseOf, liveOf, cameraOf, rgb, W, H };
if (require.main === module) {
  if (opt('one')) one(opt('one')).catch((e) => { console.error(e); process.exit(1); });
  else {
    const all = opt('scenes', Object.keys(require('./scenes.cjs').scenes).join(',')).split(',');
    let next = 0, bad = 0;
    const run = () => new Promise((done) => {
      if (next >= all.length) return done();
      const p = spawn(process.execPath, ['--max-old-space-size=4096', __filename, ...args, '--one', all[next++]], { stdio: 'inherit' });
      p.on('close', (code) => { if (code !== 0) bad += 1; run().then(done); });
    });
    Promise.all(Array.from({ length: Number(opt('most', 6)) }, run)).then(() => process.exit(bad));
  }
}
