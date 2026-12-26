/*
 * ONE HOLE, filmed by the site's own engine, as it runs (every step taken, every picture drawn), without it on the left and with it on the
 * right, at a cycle's real pace. In parts side by side, then joined.
<<<<<<< HEAD
 *   node Temp/one-hole/film.cjs out.mp4 [--live: today's ending on both sides] [--today: today's ending, without the new holes, on the left, the new one on the right] [--n 456] [--from 34 --to 52] [--minutes 10] [--fps 15] [--parts 4] [--view whole|rest|<zoom> --x 0.5 --y 0.25] [--only: this one alone, large] [--plain: no clock, and TODAY and NEW the only words] (--parts 1: in one run; the parts' joints show as small steps, for a map goes by what was drawn before)
=======
 *   node Temp/one-hole/film.cjs out.mp4 [--live: the map before the turn, today's ending off] [--n 456] [--from 34 --to 52] [--minutes 10] [--fps 15] [--parts 4] [--view whole|rest|<zoom> --x 0.5 --y 0.25] [--only: this one alone, large] [--plain: no clock, and TODAY and NEW the only words] (--parts 1: in one run; the parts' joints show as small steps, for a map goes by what was drawn before)
>>>>>>> origin/main
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');
const opt = (name, or) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : or);
const OUT = process.argv[2];
const [N, FROM, TO, MIN, FPS, PARTS] = [['n', 456], ['from', 34], ['to', 52], ['minutes', 10], ['fps', 15], ['parts', 4]].map(([name, or]) => Number(opt(name, or)));
const ONLY = process.argv.includes('--only');
const [CW, CH, BY] = [480, 270, 2];
const [HEAD, GAP] = [44, ONLY ? 0 : 8];
const [WIDE, TALL] = [CW * BY * (ONLY ? 1 : 2) + GAP, CH * BY + HEAD];
const total = Math.round(((TO - FROM) / 60) * MIN * 60 * FPS);

if (process.env.FILM_PART === undefined) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'one-hole-'));
  const parts = Array.from({ length: PARTS }, (_, k) => new Promise((done, fail) => {
    const child = spawn(process.execPath, [__filename, ...process.argv.slice(2)], { env: { ...process.env, FILM_PART: String(k), FILM_DIR: dir }, stdio: 'inherit' });
    child.on('exit', (code) => (code === 0 ? done() : fail(new Error(`part ${k} failed`))));
  }));
  Promise.all(parts).then(() => {
    fs.writeFileSync(path.join(dir, 'list.txt'), parts.map((_, k) => `file '${path.join(dir, `${k}.mp4`)}'`).join('\n'));
    const { status } = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt'), '-c', 'copy', '-movflags', '+faststart', OUT], { stdio: 'inherit' });
    fs.rmSync(dir, { recursive: true, force: true });
    console.log(`${OUT}: ${(fs.statSync(OUT).size / 1e6).toFixed(1)} MB, ${(total / FPS).toFixed(0)} seconds`);
    process.exit(status);
  });
  return;
}

const { engine, random } = require('../THE-VIEW/load.cjs');
const part = Number(process.env.FILM_PART);
const [first, last] = [Math.round((total * part) / PARTS), Math.round((total * (part + 1)) / PARTS)];
const FACE = {};
for (const f of fs.readFileSync(path.join(__dirname, '../../docs/lanes/drawing-out/face-source.txt'), 'utf8').matchAll(/'?([A-Z0-9.-])'?: \[((?:'[01]{3}',? ?){5})\]/g)) FACE[f[1]] = f[2].match(/[01]{3}/g);
FACE[':'] = ['000', '010', '000', '010', '000'];
const frame = Buffer.alloc(WIDE * TALL * 3);
const dot = (x, y, r, g, b) => {
  const i = (y * WIDE + x) * 3;
  [frame[i], frame[i + 1], frame[i + 2]] = [r, g, b];
};
const words = (text, x, y, size) => {
  for (const ch of text) {
    (FACE[ch] ?? []).forEach((row, r) => [...row].forEach((on, c) => {
      for (let k = 0; on === '1' && k < size * size; k += 1) dot(x + c * size + (k % size), y + r * size + Math.floor(k / size), 255, 214, 90);
    }));
    x += 4 * size;
  }
};
const sides = (ONLY ? [true] : [false, true]).map((on) => {
  const e = engine();
  const law = e.lib('cyclical/drawing-in.ts');
  law.DRAWN.from = 0;
<<<<<<< HEAD
  law.MASS.on = !process.argv.includes('--live') && (on || !process.argv.includes('--today'));
=======
  law.MASS.on = !process.argv.includes('--live');
>>>>>>> origin/main
  e.lib('cyclical/one-hole.ts').ONE_HOLE.on = on;
  const GROUND = e.lib('theme.ts').themeGround('signal', true);
  const env = { w: CW, h: CH, pointer: null, solids: [], random: random(7), ground: GROUND };
  const values = e.values({ minutes: MIN });
  const at = (k) => e.moment(N, FROM / 60, MIN) + (k * 1000) / FPS;
  e.clock.now = at(first - 30);
  const state = e.V.surveyEngine.init(env, values);
  if (opt('view', 'whole') === 'whole') e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  else if (opt('view', 'whole') !== 'rest') {
    const { root } = state.cosmos;
    root.cam = { x: Number(opt('x', 0.5)), y: Number(opt('y', 0.25)), z: Number(opt('view')), lift: 0 };
    root.camTo = { ...root.cam };
    root.roamed = true;
  }
  const px = new Uint32Array(CW * CH);
  const go = (k) => {
    e.clock.now = at(k);
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
  };
  for (let k = first - 30; k < first; k += 1) go(k);
  return { go, px, GROUND };
});
const child = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${WIDE}x${TALL}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', opt('crf', '27'), '-threads', '1', '-pix_fmt', 'yuv420p', path.join(process.env.FILM_DIR, `${part}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
(async () => {
  for (let k = first; k < last; k += 1) {
    frame.fill(12);
    const m = FROM + ((k / FPS) * 60) / (MIN * 60);
    const s = Math.floor(m * 60);
    const plain = process.argv.includes('--plain');
    if (!plain) words(`${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, 12, 10, 5);
    if (!ONLY) words(plain ? 'TODAY' : process.argv.includes('--live') ? 'AS IT IS TODAY' : 'WITHOUT', plain ? 12 : 160, 12, 4);
    words(plain ? 'NEW' : 'ONE HOLE', (ONLY ? 0 : CW * BY + GAP) + (plain ? 12 : 160), 12, 4);
    sides.forEach(({ go, px, GROUND }, n) => {
      go(k);
      const x0 = n * (CW * BY + GAP);
      for (let y = 0; y < CH * BY; y += 1) for (let x = 0; x < CW * BY; x += 1) {
        const p = px[(y >> 1) * CW + (x >> 1)] || GROUND;
        dot(x0 + x, HEAD + y, p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
      }
    });
    if (!child.stdin.write(Buffer.from(frame))) await new Promise((done) => child.stdin.once('drain', done));
  }
  child.stdin.end();
  child.on('exit', (code) => process.exit(code));
})();
