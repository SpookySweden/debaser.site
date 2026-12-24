// THE NEW GROUND, piece E: the film for Luke. 40 seconds, 30 pictures a second, on a near-black surround: (1) 28 s, one green world from orbit to a river's bank, dusk coming on, night, the moon up; (2) 12 s, a world under a red sun, down to its lake as its evening comes.
//   node Temp/new-ground/film-hour.cjs out.mp4            all of it, four stretches at once
//   node Temp/new-ground/film-hour.cjs outdir --at 3,12,20      stills at those seconds
// The moon's disc and the stars are put behind the sky as the site does (plain cells; the sky covers what is fainter than it). The hours go by some hundreds of times faster than on the site.
const { Worker, isMainThread, workerData } = require('node:worker_threads'), { spawn, execFileSync } = require('node:child_process'), fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const W = 432, H = 243, opt = (n) => { const i = process.argv.indexOf('--' + n); return i < 0 ? undefined : process.argv[i + 1]; };
const long = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, mix = (a, b, k) => a + (b - a) * k, ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const along = (keys, s) => { let n = 1; while (n < keys.length - 1 && s > keys[n][0]) n += 1; const [a, x] = keys[n - 1], [b, y] = keys[n]; return mix(x, y, ease((s - a) / (b - a))); };
const RIVER = { g: [0.69562, 0.02244, 0.71806], t: [-0.46097, 0.81412, 0.35315] };
const REELS = [
  { from: 0, secs: 28, kind: 'temperate', nth: 0, heat: 0.4, over: RIVER, away: 1.0065, sun: [[0, 40], [9, 30], [15, 9], [19, 1], [23, -9], [28, -16]], side: 38, moon: [[0, -30], [16, -8], [20, -1.5], [28, 7]], moonSide: -20 },
  { from: 28, secs: 12, kind: 'temperate', nth: 0, heat: 0.03, over: null, away: 1.011, sun: [[0, 38], [6, 26], [12, 4]], side: 34 },
];
function draw(reel, wanted, each) {
  const { open, wayTo, inkOf } = require('./hour.cjs'), { fly } = require('../terrain-readable/lib.cjs'), L = open('new', true), px3 = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  const stars = Array.from({ length: 900 }, (_, n) => { const y = 1 - (2 * (n + 0.5)) / 900, r = Math.sqrt(1 - y * y), a = n * 2.399963 + Math.sin(n * 12.9) * 0.4; return { d: [Math.cos(a) * r, y, Math.sin(a) * r], v: 70 + ((n * 7919) % 150) }; });
  let place = null; if (reel.over) { const g = long(reel.over.g), up = g.reduce((a, v, i) => a + v * reel.over.t[i], 0); place = { g, t: long(reel.over.t.map((v, i) => v - up * g[i])) }; }
  fly(L, { kind: reel.kind, nth: reel.nth, over: place, path: 'trip', away: reel.away, frames: Math.round((reel.secs * 60) / 0.6), upto: Math.max(...wanted) * 2 + 1, every: 2, W, H, clouds: false, pace: 1.1, turn: [0, { sunHeat: reel.heat }], sunInk: inkOf(L, reel.heat), suns: (k, p) => {
    const s = Math.max(0, k) / 60, first = wayTo(p, along(reel.sun, s), reel.side), b = p.basis, f = W * 0.55, out = { first, nights: [] };
    const at = (d) => { const z = d[0] * b.fx + d[1] * b.fy + d[2] * b.fz; return z < 0.05 ? null : [W / 2 + ((d[0] * b.rx + d[1] * b.ry + d[2] * b.rz) / z) * f, H / 2 + ((d[0] * b.dx + d[1] * b.dy + d[2] * b.dz) / z) * f]; };
    if (k >= 0) for (const { d, v } of stars) { const q = at(d); if (q && q[0] >= 0 && q[1] >= 0 && q[0] < W && q[1] < H) p.px[(q[1] | 0) * W + (q[0] | 0)] = px3(v, v, Math.min(255, v + 20)); }
    const disc = (d, r, ink) => { const q = at(d); if (q && k >= 0) for (let y = -r; y <= r; y += 1) for (let x = -r; x <= r; x += 1) { const X = Math.round(q[0] + x), Y = Math.round(q[1] + y); if (x * x + y * y <= r * r + r * 0.6 && X >= 0 && Y >= 0 && X < W && Y < H) p.px[Y * W + X] = ink; } };
    if (reel.moon) { const m = wayTo(p, along(reel.moon, s), reel.moonSide); out.nights = [{ x: m[0], y: m[1], z: m[2], ink: px3(168, 192, 240), strength: 1 }]; disc(m, 5, px3(226, 232, 246)); }
    return out;
  } }, (f) => { if (wanted.includes(f.n / 2)) { const px = f.px.slice(); for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = 0xff000000; each(px, f.n / 2); } });
}
const PAD = `scale=${W * 4}:${H * 4}:flags=neighbor,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=0x0a0a0d`, input = ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`];
if (isMainThread) {
  const out = process.argv[2];
  if (opt('at')) { fs.mkdirSync(out, { recursive: true }); const at = opt('at').split(',').map(Number); for (const n of [0, 1]) { const mine = at.filter((s) => (s >= REELS[1].from ? 1 : 0) === n); if (mine.length) new Worker(__filename, { workerData: { reel: n, at: mine, out } }); } }
  else {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hour-')), parts = [[0, 0, 11], [0, 11, 20], [0, 20, 28], [1, 0, 12]];
    Promise.all(parts.map(([reel, a, b], n) => new Promise((ok, bad) => new Worker(__filename, { workerData: { reel, a, b, file: path.join(dir, `${n}.mp4`) }, resourceLimits: { maxOldGenerationSizeMb: 3000 } }).on('exit', ok).on('error', bad)))).then(() => {
      fs.writeFileSync(path.join(dir, 'l.txt'), parts.map((_, n) => `file '${path.join(dir, `${n}.mp4`)}'`).join('\n'));
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'l.txt'), '-c', 'copy', '-movflags', '+faststart', out]);
      fs.rmSync(dir, { recursive: true, force: true }); console.log(out, (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
    });
  }
} else {
  const { reel, at, out, a, b, file } = workerData, R = REELS[reel];
  if (at) draw(R, at.map((s) => Math.round((s - R.from) * 30)), (px, n) => execFileSync('ffmpeg', ['-y', '-v', 'error', ...input, '-i', '-', '-vf', PAD, '-frames:v', '1', path.join(out, `${String(R.from + n / 30).padStart(4, '0')}.png`)], { input: Buffer.from(px.buffer) }));
  else { const ff = spawn('ffmpeg', ['-y', '-v', 'error', ...input, '-r', '30', '-i', '-', '-vf', PAD, '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', file], { stdio: ['pipe', 'inherit', 'inherit'] }); draw(R, Array.from({ length: (b - a) * 30 }, (_, n) => a * 30 + n), (px) => ff.stdin.write(Buffer.from(px.buffer))); ff.stdin.end(); }
}
