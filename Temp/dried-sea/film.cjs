// THE DRIED SEA's film, 40 s: from orbit down over the old shores, low over the cracked floor from its small plates to its great ones, over the salt to the last pool; BEFORE beside NEW, the very same way.
//   node Temp/dried-sea/film.cjs out.mp4 [--id s138p0] [--turn 0] [--stills folder]     (one side: --side now|was, raw pictures to stdout)
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path');
const D = require('./lib.cjs');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const [W, H, S, SECONDS] = [480, 270, 2, 40];
const side = arg('side', null);
if (side !== null) {
  D.switchOn();
  const { load, fly, worldOf } = require('../terrain-readable/lib.cjs');
  const { rgb } = require('../terrain-readable/film.cjs');
  const { placeBy } = require('./look.cjs');
  const id = arg('id', 's138p0'), N = load(), w = worldOf(N, null, 0, id).w, B = N.G_BIOME;
  const pool = placeBy(N, w, 1e-6, 0).g;
  const l = Math.hypot(pool[0], pool[2]), e = [pool[2] / l, 0, -pool[0] / l], u = [pool[1] * e[2], pool[2] * e[0] - pool[0] * e[2], -pool[1] * e[0]];
  const at = (back, a) => { const o = e.map((v, m) => v * Math.cos(a) + u[m] * Math.sin(a)); return pool.map((v, m) => v * Math.cos(back) + o[m] * Math.sin(back)); };
  /** Where the water ends, this way out from the pool. */
  const shore = (a) => { let r = 0; for (let t = 0.005; t < 0.5; t += 0.005) if ([B.SHELF, B.SEA, B.DEEP].includes(D.kindAt(N, w, at(t, a), 0.004)[0])) r = t; else if (t - r > 0.03) break; return r; };
  /** ...and where the salt round it does; and how much mud lies past that. */
  const salt = (a) => { let r = 0; for (let t = 0.01; t < 0.6; t += 0.01) { const [b, h] = D.kindAt(N, w, at(t, a), 0.004); if (h >= 0) break; if (b !== B.MUD) r = t; } return r; };
  const mud = (a) => { let n = 0; for (let t = salt(a); t < 0.9 && D.kindAt(N, w, at(t + 0.01, a), 0.004)[1] < 0; t += 0.01) n += 0.01; return n; };
  // (In by a way with enough mud to fly over, and not too much salt after it; the camera stays on that one line.)
  let [from, top] = [0, 9];
  for (let a = 0; a < 6.28; a += 0.13) { const m = mud(a), v = Math.abs(m - 0.3) + Math.abs(salt(a) - shore(a) - 0.12); if (v < top) { top = v; from = a; } }
  const wide = salt(from) - shore(from), edge = wide + mud(from);
  const rims = Array.from({ length: 41 }, (_, k) => shore(from + (k / 40) * 1.2)), rim = (k) => { let s = 0, n = 0; for (let j = Math.max(0, k - 5); j <= Math.min(40, k + 5); j += 1) { s += rims[j]; n += 1; } return s / n; };
  // Seconds; how far out from the rim (radians), how far round it, the height (radii), which way it looks (0 at the pool): over the old shores, low over the mud from its small plates to its great ones, over the salt to the last water.
  const KEYS = [[0, edge + 0.4, 0, 2.35, 0], [4, edge + 0.32, 0, 1.75, 0], [9, edge + 0.16, 0, 1.16, 0], [13, edge + 0.04, 0, 1.045, 0], [17, edge - 0.04, 0, 1.02, 0], [29, wide + 0.015, 0, 1.009, 0], [35, 0.045, 0, 1.01, 0], [40, 0.008, 0, 1.016, 0]];
  const guide = (cam, n) => {
    const t = Math.min(SECONDS, n / 60);
    let k = 0;
    while (k < KEYS.length - 2 && t > KEYS[k + 1][0]) k += 1;
    // (A smooth curve through the keys: Catmull and Rom.)
    const f = (t - KEYS[k][0]) / (KEYS[k + 1][0] - KEYS[k][0]);
    const of = (m, by = (v) => v) => { const p1 = by(KEYS[k][m]), p2 = by(KEYS[k + 1][m]), dt = KEYS[k + 1][0] - KEYS[k][0], a = KEYS[Math.max(0, k - 1)], b = KEYS[Math.min(KEYS.length - 1, k + 2)]; const m1 = (p2 - by(a[m])) / (KEYS[k + 1][0] - a[0]) * dt, m2 = (by(b[m]) - p1) / (b[0] - KEYS[k][0]) * dt; return (2 * f ** 3 - 3 * f * f + 1) * p1 + (f ** 3 - 2 * f * f + f) * m1 + (3 * f * f - 2 * f ** 3) * p2 + (f ** 3 - f * f) * m2; };
    const round = Math.min(1, Math.max(0, of(2))), a = from + round * 1.2, r = rim(Math.floor(round * 40)) * (1 - (round * 40) % 1) + rim(Math.min(40, Math.floor(round * 40) + 1)) * ((round * 40) % 1);
    const g = at(r + of(1), a), ahead = at(r + of(1) - 0.001, a).map((v, m) => (v - g[m]) * 1000), along = at(r + of(1), a + 0.001).map((v, m) => (v - g[m]) * 1000), c = Math.hypot(...along), turn = (of(4) * Math.PI) / 2;
    const h = ahead.map((v, m) => v * Math.cos(turn) + (along[m] / c) * Math.sin(turn));
    for (let m = 0; m < 3; m += 1) { cam.gAim[m] = g[m]; cam.tAim[m] = h[m]; }
    cam.lhAim = of(3, (v) => Math.log(v - 1));
  };
  if (side === 'was') process.env.SWITCH_ON = 'NEW_KINDS.salt,READ.on';
  const L = side === 'was' ? load() : N, start = at(rim(0) + edge + 0.4, from), pics = [];
  const ahead = at(rim(0) + edge + 0.399, from).map((v, m) => v - start[m]);
  fly(L, { id, kind: 'salt', path: 'film', guide, frames: SECONDS * 60, every: 2, W, H, away: 2.35, sunHigh: 0.62, noon: true, over: { g: start, t: D.unit(ahead) } }, (f) => pics.push(f.px.slice()));
  (async () => { for (const px of pics) if (!process.stdout.write(rgb(px, W, H, S))) await new Promise((r) => process.stdout.once('drain', r)); })();
} else {
  const out = process.argv[2], pass = process.argv.slice(3), size = `${W * S}x${H * S}`, dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'dry-film-'));
  const one = (s) => new Promise((done, bad) => {
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', size, '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', path.join(dir, `${s}.mkv`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    const c = spawn(process.execPath, [__filename, 'x', '--side', s, ...pass], { stdio: ['ignore', 'pipe', 'inherit'] });
    c.stdout.pipe(ff.stdin);
    ff.on('close', (k) => (k === 0 ? done() : bad(new Error(s))));
  });
  Promise.all([one('was'), one('now')]).then(() => new Promise((done) => {
    const word = (s, x) => `drawtext=text='${s}':x=${x}:y=16:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=8`;
    spawn('ffmpeg', ['-y', '-v', 'error', '-i', path.join(dir, 'was.mkv'), '-i', path.join(dir, 'now.mkv'), '-filter_complex', `[0]${word('BEFORE', 16)}[a];[1]${word('NEW', 16)}[b];[a][b]hstack`, '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', done);
  })).then(() => fs.rmSync(dir, { recursive: true }));
}
