/*
 * The whole film on one computer: its parts side by side, the site's own last stretch, large words under it, one mp4. (Needs ffmpeg: `sudo apt-get install -y ffmpeg fonts-dejavu-core`.)
 *   node Temp/WHOLE/film-all.cjs <out folder> [--parts 4] [--join (only put together what is there)] [--ffmpeg <program>] [--preset veryfast] [--threads 2]
 */
'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { FILM, spanAt, lightsAt, together } = require('./film.cjs'), { spanOut } = require('./film-out.cjs');
const opt = (name, or) => { const at = process.argv.indexOf(`--${name}`); return at === -1 ? or : process.argv[at + 1]; };
const out = process.argv[2], parts = Number(opt('parts', 4)), frames = path.join(out, 'frames'), LAST = FILM.last;
fs.mkdirSync(frames, { recursive: true });
const run = (args) => new Promise((done, fail) => { const p = spawn(process.execPath, ['--max-old-space-size=3800', ...args], { stdio: ['ignore', 'inherit', 'inherit'] }); p.on('close', (c) => (c === 0 ? done() : fail(new Error(`${args.join(' ')}: ${c}`)))); });
const STOPS = [[93e9, 'ALL THAT CAN BE SEEN'], [12e9, 'INTO IT: THE GRAIN OPENS'], [2.2e9, 'THE GRAIN IS A WEB'], [6e8, 'YOUR MAP, WITH GENTLER GATHERING'], [1.8e8, 'THE WEAVE COMES UP BENEATH IT'], [3e7, 'ALONG ONE THREAD'], [6e6, 'EACH DOT IS ONE GALAXY'], [0, 'ONE GALAXY, DRAWN LARGE']];
const words = (ly) => { const [by, unit] = ly >= 1e9 ? [1e9, ' BILLION'] : ly >= 1e6 ? [1e6, ' MILLION'] : [1, ''], v = ly / by, n = by === 1 ? Math.round(v / 10 ** (Math.floor(Math.log10(v)) - 1)) * 10 ** (Math.floor(Math.log10(v)) - 1) : v >= 10 ? Math.round(v) : Math.round(v * 10) / 10; return `${n.toLocaleString('en-GB')}${unit} LIGHT-YEARS WIDE`; };
(async () => {
  if (!process.argv.includes('--join')) await Promise.all([...Array.from({ length: parts }, (_, k) => run([path.join(__dirname, 'film.cjs'), frames, '--part', String(k), '--parts', String(parts)])), ]).then(() => Promise.all([run([path.join(__dirname, 'film-map.cjs'), frames]), run([path.join(__dirname, 'film-out.cjs'), frames, '--part', '0', '--parts', '2']), run([path.join(__dirname, 'film-out.cjs'), frames, '--part', '1', '--parts', '2'])]));
  const sharp = require(require.resolve('sharp', { paths: [__dirname, process.cwd()] })), { w, h } = FILM, by = 4, W = w * by, H = h * by, foot = 156, T = H + foot;
  const raw = async (name) => sharp(path.join(frames, name)).removeAlpha().raw().toBuffer();
  const ff = spawn(opt('ffmpeg', 'ffmpeg'), ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${T}`, '-r', String(FILM.fps), '-i', '-', '-c:v', 'libx264', '-preset', opt('preset', 'slow'), '-threads', opt('threads', '0'), '-crf', opt('crf', '17'), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, 'the-fall.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] });
  const ended = new Promise((done) => ff.on('close', done)), strips = new Map();
  for (let k = 0; k < LAST; k += 1) {
    const n = String(k).padStart(4, '0'); let a;
    { const f = Math.min(FILM.fall - 1, Math.max(k, FILM.still)), mapped = path.join(frames, `m-${n}.png`); a = together(await raw(k < FILM.map ? `o-${n}.png` : `f-${String(f).padStart(4, '0')}.png`), fs.existsSync(mapped) ? await raw(`m-${n}.png`) : null, lightsAt(k)); }
    const held = Math.floor(k / 6) * 6, ly = held < FILM.near ? spanOut(held) * FILM.ly : spanAt(held) * FILM.ly, chart = k < FILM.sight - 24, stop = k < FILM.whole ? 'THE WHOLE UNIVERSE' : chart ? 'ONLY SO MUCH OF IT CAN BE SEEN' : STOPS.find(([least]) => ly >= least)[1], says = chart ? 'A MAP, NOT A VIEW. WEB LARGER THAN LIFE' : words(k < FILM.out + 6 ? 93e9 : ly), key = `${stop}|${says}`;
    if (!strips.has(key)) { strips.clear(); strips.set(key, await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${foot}"><rect width="100%" height="100%" fill="#0b0a10"/><text x="28" y="66" font-family="DejaVu Sans, Arial" font-weight="700" font-size="54" fill="#ffd27a">${stop}</text><text x="28" y="130" font-family="DejaVu Sans, Arial" font-weight="700" font-size="46" fill="#ffffff">${says}</text></svg>`)).removeAlpha().raw().toBuffer()); }
    const page = Buffer.alloc(W * T * 3);
    for (let y = 0; y < h; y += 1) { const line = Buffer.alloc(W * 3); for (let x = 0; x < w; x += 1) for (let q = 0; q < by; q += 1) a.copy(line, (x * by + q) * 3, (y * w + x) * 3, (y * w + x) * 3 + 3); for (let q = 0; q < by; q += 1) line.copy(page, (y * by + q) * W * 3); }
    strips.get(key).copy(page, H * W * 3);
    if (!ff.stdin.write(page)) await new Promise((go) => ff.stdin.once('drain', go));
    if (k % 60 === 0) await sharp(page, { raw: { width: W, height: T, channels: 3 } }).resize(W / 2).png().toFile(path.join(out, `look-${n}.png`));
  }
  ff.stdin.end(); const code = await ended; if (!process.argv.includes('--join')) fs.rmSync(frames, { recursive: true, force: true });
  console.log(`the film: ${(fs.statSync(path.join(out, 'the-fall.mp4')).size / 1e6).toFixed(1)} MB, ffmpeg ${code}`); process.exitCode = code;
})();
