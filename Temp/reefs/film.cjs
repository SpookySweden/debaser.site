// REEFS AND RINGS' film, 40 s: a sea world from orbit, down to a string, along it from the green peak to the empty ring at one height, low over a lagoon; then a warm coast.
//   node Temp/reefs/film.cjs out.mp4 [--id s210p0] [--coast s256p0]     (one part: --part 0..3, raw pictures to stdout; --stills folder: a still every 4 s)
const { spawn } = require('node:child_process');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
const [W, H, S] = [480, 270, 2], LONG = 32, COAST = 8, part = arg('part', null);
if (part !== null) {
  const D = require('./lib.cjs'), { overCoast, go, toward } = require('./look.cjs');
  D.switchOn(true);
  const { load, fly, worldOf } = require('../terrain-readable/lib.cjs'), { rgb } = require('../terrain-readable/film.cjs');
  const L = load(), pics = [];
  // (The evening sky waits for Luke: as the site has it today.)
  if (L.Air?.EVENING !== undefined) L.Air.EVENING.on = false;
  // (Drawn in four parts side by side; each comes to its own beginning by the same way, undrawn.)
  const [from, to] = [[0, 11], [11, 22], [22, LONG], [0, COAST]][Number(part)];
  let id, guide, over;
  if (part === '3') {
    id = arg('coast', 's256p0');
    const { w } = worldOf(L, null, 0, id), { g } = overCoast(L, w), t0 = { best: null, top: -1 };
    // (The way along which the reef is met most.)
    for (let a = 0; a < 6.28; a += 0.1) { const l = Math.hypot(g[0], g[2]), e = [g[2] / l, 0, -g[0] / l], u = [g[1] * e[2], g[2] * e[0] - g[0] * e[2], -g[1] * e[0]], t = e.map((v, m) => v * Math.cos(a) + u[m] * Math.sin(a)); let n = 0; for (let s = -0.04; s < 0.16; s += 0.004) for (const side of [-0.012, 0, 0.012]) { const p = go(go(g, t, s), t.map((_, m) => [g[1] * t[2] - g[2] * t[1], g[2] * t[0] - g[0] * t[2], g[0] * t[1] - g[1] * t[0]][m]), side); if (D.kindAt(L, w, p, 0.001)[0] === L.G_BIOME.REEF) n += 1; } if (n > t0.top) { t0.top = n; t0.best = t; } }
    const t = t0.best, at = (s) => go(g, t, s);
    over = { g: at(-0.07), t: toward(at(-0.07), at(0.2)) };
    guide = (cam, sec) => { const s = -0.07 + 0.11 * (sec / COAST), p = at(s), h = toward(p, at(s + 0.2)); for (let m = 0; m < 3; m += 1) { cam.gAim[m] = p[m]; cam.tAim[m] = h[m]; } cam.lhAim = Math.log(0.042 - 0.02 * (sec / COAST)); };
  } else {
    id = arg('id', 's210p0');
    const { w } = worldOf(L, null, 0, id), string = D.stringsOf(L, w).sort((a, b) => D.warmth(b) * b.length - D.warmth(a) * a.length)[0].map((i) => i.at), last = string.length - 1;
    /** A place along the string, by how many islands on it is (under 0: before the first; over the last: past it), smoothly. */
    const at = (v) => {
      const near = (k) => (k < 0 ? go(string[0], toward(string[0], string[1]), 0.09 * k) : k > last ? go(string[last], toward(string[last - 1], string[last]), 0.09 * (k - last)) : string[k]);
      const k = Math.floor(v), f = v - k, [a, b, c, d] = [k - 1, k, k + 1, k + 2].map(near);
      return D.unit(b.map((_, m) => 0.5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f * f)));
    };
    // Seconds, how far along the string, the height (radii).
    const KEYS = [[0, 2, 1.35], [4, 1.2, 0.8], [9, -0.7, 0.12], [11, -0.7, 0.1], [25, last - 1.6, 0.1], [LONG, last - 0.55, 0.014]];
    const of = (sec, m, by = (v) => v) => { let k = 0; while (k < KEYS.length - 2 && sec > KEYS[k + 1][0]) k += 1; const [a, b] = [KEYS[k], KEYS[k + 1]], t = Math.min(1, Math.max(0, (sec - a[0]) / (b[0] - a[0]))), e = k === 3 ? t : t * t * (3 - 2 * t); return by(a[m]) + (by(b[m]) - by(a[m])) * e; };
    over = { g: at(2), t: toward(at(2), at(3)) };
    guide = (cam, sec) => { const v = of(sec, 1), p = at(v), h = toward(p, at(Math.min(last + 0.9, v + 1.4))); for (let m = 0; m < 3; m += 1) { cam.gAim[m] = p[m]; cam.tAim[m] = h[m]; } cam.lhAim = of(sec, 2, Math.log); };
  }
  fly(L, { id, path: 'film', guide: (cam, n) => guide(cam, n / 60), frames: (to - from) * 60, skip: from * 60, every: 2, W, H, away: part === '3' ? 1.09 : 2.35, sunHigh: 0.62, noon: true, over, clouds: false }, (f) => pics.push(f.px.slice()));
  (async () => { for (const px of pics) if (!process.stdout.write(rgb(px, W, H, S))) await new Promise((r) => process.stdout.once('drain', r)); })();
} else {
  const out = process.argv[2], pass = process.argv.slice(3), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reefs-film-'));
  const one = (p) => new Promise((done, bad) => {
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W * S}x${H * S}`, '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '0', path.join(dir, `${p}.mkv`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    spawn(process.execPath, [__filename, 'x', '--part', String(p), ...pass], { stdio: ['ignore', 'pipe', 'inherit'] }).stdout.pipe(ff.stdin);
    ff.on('close', (k) => (k === 0 ? done() : bad(new Error(`part ${p}`))));
  });
  Promise.all([0, 1, 2, 3].map(one)).then(() => new Promise((done) => { fs.writeFileSync(path.join(dir, 'all.txt'), [0, 1, 2, 3].map((p) => `file '${p}.mkv'`).join('\n')); spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'all.txt'), '-c:v', 'libx264', '-preset', 'fast', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', done); })).then(() => fs.rmSync(dir, { recursive: true }));
}
