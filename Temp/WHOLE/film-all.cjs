/*
 * The whole film on one computer: its parts side by side, the site's own last stretch, large words under it, one mp4. (Needs ffmpeg: `sudo apt-get install -y ffmpeg fonts-dejavu-core`.)
 *   node Temp/WHOLE/film-all.cjs <out folder> [--parts 4] [--join (only put together what is there)]
 */
'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { FILM, spanAt, ease, lightsAt, together } = require('./film.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], parts = Number(opt('parts', 4)), frames = path.join(out, 'frames'), LAST = 960;
fs.mkdirSync(frames, { recursive: true });
const run = (args) => new Promise((done, fail) => { const p = spawn(process.execPath, ['--max-old-space-size=3800', ...args], { stdio: ['ignore', 'inherit', 'inherit'] }); p.on('close', (c) => (c === 0 ? done() : fail(new Error(`${args.join(' ')}: ${c}`)))); });
const STOPS = [[21e9, 'THE MAP, AS IT IS TODAY'], [6e9, 'THE WEAVE COMES UP BENEATH IT'], [2e9, 'THE DOTS THIN, THE WEB STAYS'], [6e8, 'NOW A DOT IS A GALAXY'], [6e7, 'INSIDE A SUPERCLUSTER'], [6e6, 'A CLUSTER OF GALAXIES'], [6e5, 'ONE GALAXY, ALONE'], [0, 'THAT GALAXY']];
const words = (ly) => { const [by, unit] = ly >= 1e9 ? [1e9, ' BILLION'] : ly >= 1e6 ? [1e6, ' MILLION'] : [1, ''], v = ly / by, n = by === 1 ? Math.round(v / 10 ** (Math.floor(Math.log10(v)) - 1)) * 10 ** (Math.floor(Math.log10(v)) - 1) : v >= 10 ? Math.round(v) : Math.round(v * 10) / 10; return `${n.toLocaleString('en-GB')}${unit} LIGHT-YEARS WIDE`; };
(async () => {
  if (!process.argv.includes('--join')) await Promise.all([...Array.from({ length: parts }, (_, k) => run([path.join(__dirname, 'film.cjs'), frames, '--part', String(k), '--parts', String(parts)])), run([path.join(__dirname, 'film-inside.cjs'), frames])]).then(() => run([path.join(__dirname, 'film-map.cjs'), frames]));
  const sharp = require(require.resolve('sharp', { paths: [__dirname, process.cwd()] })), { w, h } = FILM, by = 4, W = w * by, H = h * by, foot = 156, T = H + foot;
  const raw = async (name) => sharp(path.join(frames, name)).removeAlpha().raw().toBuffer(), roll = Math.log(1.25) / (Math.log(FILM.from / FILM.to) / (FILM.fall - 1 - FILM.still));
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${T}`, '-r', String(FILM.fps), '-i', '-', '-c:v', 'libx264', '-preset', 'slow', '-crf', opt('crf', '17'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, 'the-fall.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const ended = new Promise((done) => ff.on('close', done)), strips = new Map();
  for (let k = 0; k < LAST; k += 1) {
    const n = String(k).padStart(4, '0'), t = (k - (FILM.fall - 12)) / 12; let a;
    if (k >= FILM.fall) a = await raw(`g-${n}.png`);
    else { const f = Math.max(k, FILM.still), mapped = path.join(frames, `m-${n}.png`); a = together(await raw(`f-${String(f).padStart(4, '0')}.png`), fs.existsSync(mapped) ? await raw(`m-${n}.png`) : null, lightsAt(k)); if (t >= 0) { const g = await raw(`g-${n}.png`), p = ease((t + 1 / 13)); for (let i = 0; i < a.length; i += 1) a[i] = Math.round(a[i] * (1 - p) + g[i] * p); } }
    const held = Math.floor(k / 6) * 6, ly = held < FILM.fall ? spanAt(held) * FILM.ly : (FILM.to * FILM.ly) / 1.25 ** (Math.min(LAST - 48 - FILM.fall, held - FILM.fall) / roll), stop = k < FILM.out ? 'EVERYTHING' : k < FILM.map ? 'THE DOTS COME OUT OF IT' : STOPS.find(([least]) => ly >= least)[1], key = `${stop}|${words(ly)}`;
    if (!strips.has(key)) { strips.clear(); strips.set(key, await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${foot}"><rect width="100%" height="100%" fill="#0b0a10"/><text x="28" y="66" font-family="DejaVu Sans, Arial" font-weight="700" font-size="54" fill="#ffd27a">${stop}</text><text x="28" y="130" font-family="DejaVu Sans, Arial" font-weight="700" font-size="46" fill="#ffffff">${words(ly)}</text></svg>`)).removeAlpha().raw().toBuffer()); }
    const page = Buffer.alloc(W * T * 3);
    for (let y = 0; y < h; y += 1) { const line = Buffer.alloc(W * 3); for (let x = 0; x < w; x += 1) for (let q = 0; q < by; q += 1) a.copy(line, (x * by + q) * 3, (y * w + x) * 3, (y * w + x) * 3 + 3); for (let q = 0; q < by; q += 1) line.copy(page, (y * by + q) * W * 3); }
    strips.get(key).copy(page, H * W * 3);
    if (!ff.stdin.write(page)) await new Promise((go) => ff.stdin.once('drain', go));
    if (k % 60 === 0) await sharp(page, { raw: { width: W, height: T, channels: 3 } }).resize(W / 2).png().toFile(path.join(out, `look-${n}.png`));
  }
  ff.stdin.end(); const code = await ended; fs.rmSync(frames, { recursive: true, force: true });
  console.log(`the film: ${(fs.statSync(path.join(out, 'the-fall.mp4')).size / 1e6).toFixed(1)} MB, ffmpeg ${code}`); process.exitCode = code;
})();
