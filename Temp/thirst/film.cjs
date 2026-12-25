// THIRST's film, on the readable ground: down from orbit onto a dry belt with hills, then low across it. BEFORE (who lives where, without this) | NEW.
//   node Temp/thirst/film.cjs still <out.png> [--world temperate:2] [--at 0] [--turn 0] [--pictures 500,900,1700]     a row a picture
//   node Temp/thirst/film.cjs film <out.mp4>  (each half its own process)
const { spawn } = require('node:child_process'); const fs = require('node:fs');
const { load, fly, worldOf } = require('../terrain-readable/lib.cjs'); const { rgb } = require('../terrain-readable/film.cjs'); const { belts } = require('./map.cjs');
const args = process.argv.slice(2); const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; };
const [W, H, SCALE] = [480, 540, 2]; const FRAMES = 1800, FALL = 780; const TOP = 2.35, LOW = Number(opt('low', '1.02'));
const [kind, nth] = opt('world', 'temperate:2').split(':');
/** The place and the way ahead: `--place x,y,z/x,y,z` (scout.cjs prints them), or east turned by `--turn` degrees. */
function where(L) {
  const { w } = worldOf(L, kind, Number(nth)); const set = opt('place', null)?.split('/').map((v) => v.split(',').map(Number)); const p = set?.[0] ?? belts(L, w, { many: Number(opt('at', '0')) + 1 }).at(-1);
  let e = [p[2], 0, -p[0]]; const l = Math.hypot(...e); e = e.map((v) => v / l); const n = [p[1] * e[2], p[2] * e[0] - p[0] * e[2], -p[1] * e[0]]; const a = (Number(opt('turn', '0')) * Math.PI) / 180; const t = set?.[1] ?? e.map((v, i) => v * Math.cos(a) + n[i] * Math.sin(a));
  const back = Number(opt('back', '0.03')); const g = p.map((v, i) => v - t[i] * back), r = Math.hypot(...g); const u = g.map((v) => v / r), d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2], q = t.map((v, i) => v - u[i] * d), m = Math.hypot(...q); return { g: u, t: q.map((v) => v / m) };
}
const ease = (f) => f * f * (3 - 2 * f);
const steer = (cam, n, T) => { if (n < FALL) cam.lhAim = Math.log(TOP - 1) + (Math.log(LOW - 1) - Math.log(TOP - 1)) * ease(n / FALL); else T.cameraPan(cam, 0, Number(opt('pace', '0.004')) * ease(Math.min(1, (n - FALL) / 120))); };
function half(on, each, only = null) {
  const L = load({ plants: opt('long', null) ? [['grown/thirst.ts', 'LONG = 0.0028;', `LONG = ${opt('long')};`]] : opt('sample', null) ? [['grown/thirst.ts', 'SAMPLE = LONG / 5;', `SAMPLE = LONG / ${opt('sample')};`]] : [] }); L.FIN.READ.on = true; L.LIFE.GROWN.on = true; L.LIFE.GROWN.thirst.on = false; const over = where(L); L.LIFE.GROWN.thirst.on = on;
  const upto = only === null ? FRAMES : Math.max(...only) + 1; fly(L, { kind, nth: Number(nth), path: 'down', frames: FRAMES, W, H, away: LOW, over, steer, upto, every: only === null ? 2 : only.reduce(function gcd(a, b) { return b ? gcd(b, a % b) : a; }), noon: true }, (f) => { if (only === null || only.includes(f.n)) each(f); });
}
if (require.main === module) (async () => {
  const [what, out] = args; const me = (on, extra) => spawn(process.execPath, [__filename, 'half', on, ...args.slice(2), ...extra], { stdio: ['ignore', 'pipe', 'inherit'] });
  if (what === 'half') { const only = opt('pictures', null); const b = []; half(out === 'on', (f) => { fs.writeSync(1, rgb(f.px, W, H, SCALE)); }, only === null ? null : only.split(',').map(Number)); void b; return; }
  if (what === 'still') {
    const pics = opt('pictures', '780,1200,1700'); const size = W * H * SCALE * SCALE * 3; const got = await Promise.all(['off', 'on'].map((on) => new Promise((done) => { const c = me(on, args.includes('--pictures') ? [] : ['--pictures', pics]); const l = []; c.stdout.on('data', (d) => l.push(d)); c.on('close', () => done(Buffer.concat(l))); })));
    const sharp = require('sharp'); const n = got[0].length / size; const parts = []; for (let k = 0; k < n; k += 1) for (let s = 0; s < 2; s += 1) parts.push({ input: got[s].subarray(k * size, (k + 1) * size), raw: { width: W * SCALE, height: H * SCALE, channels: 3 }, left: s * (W * SCALE + 8), top: k * (H * SCALE + 8) });
    await sharp({ create: { width: 2 * W * SCALE + 8, height: n * (H * SCALE + 8), channels: 3, background: '#111' } }).composite(parts).png().toFile(out); return;
  }
  // (Each half goes to a file first: two pipes read in step stall each other.)
  const enc = (on) => new Promise((done, no) => { const c = me(on, []); const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W * SCALE}x${H * SCALE}`, '-r', '30', '-i', '-', '-c:v', 'libx264', '-qp', '0', '-preset', 'ultrafast', `${out}.${on}.mkv`], { stdio: ['pipe', 'inherit', 'inherit'] }); c.stdout.pipe(f.stdin); f.on('close', (code) => (code === 0 ? done() : no(new Error(`ffmpeg ${code}`)))); });
  await Promise.all([enc('off'), enc('on')]);
  await new Promise((done) => spawn('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${out}.off.mkv`, '-i', `${out}.on.mkv`, '-filter_complex', '[0][1]hstack,format=yuv420p', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', done));
  for (const on of ['off', 'on']) fs.rmSync(`${out}.${on}.mkv`);
})();
