/*
 * THE DRAWING IN's second film (docs/lanes/drawing-in-law/FEEDBACK.md, part 2). NEVER SHIPPED. OMEGA's own engine run in plain node, twice:
 * on the left the first film's right-hand side (its own files, a checkout of a96e5be8), on the right this branch's.
 *   git worktree add --detach ../film1 a96e5be8        (and packages for it: a link to node_modules)
 *   node Temp/drawing-in-film/film.cjs <1|2|3|4> --was ../film1 [--mp4 out.mp4] [--stills folder [--at 40,42.5]] [--only] [--cycle 420] [--share 1 --lead 0.06 --name 'A SECOND TRY']
 *   node Temp/drawing-in-film/film.cjs find [--from 420]       universes whose heaviest hole is on the screen at rest
 *   node Temp/drawing-in-film/film.cjs sheet --stills folder --rows 1-4200,4-4300 --out sheet.jpg
 * --at: minutes of an hour's cycle kept as stills; with --only just those are drawn (each after a run-up), no film.
 * (The first film's own tool was never committed: this one was written again.)
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
const REPO = path.join(__dirname, '..', '..');
const WAS = path.resolve(opt('was') ?? path.join(REPO, '..', 'film1'));
const FPS = 15;
const [CW, CH, BAR, GAP] = [600, 323, 74, 4];
const [FW, FH] = [CW * 4 + GAP, CH * 2 + BAR];
const FOUND = Number(opt('cycle') ?? 0);
/** `from`: the share of the cycle it opens on; `minutes`: how long a cycle is; `speed`: how many times faster than that it is shown. */
const CLIPS = {
  1: { title: 'WHOLE', whole: true, n: 420, from: 5 + 40 / 60, minutes: 10, seconds: 272, speed: 1 },
  2: { title: 'RESTING', whole: false, n: 420, from: 5 + 40 / 60, minutes: 10, seconds: 272, speed: 1 },
  3: { title: 'WHOLE X4', whole: true, n: 420, from: 40, minutes: 60, seconds: 165, speed: 4 },
  4: { title: 'RESTING', whole: false, n: FOUND || 436, from: 5 + 40 / 60, minutes: 10, seconds: 272, speed: 1 },
};
const STEPS = 4;

function side(root, clip) {
  const L = require(path.join(root, 'Temp', 'THE-VIEW', 'load.cjs'));
  const e = L.engine();
  e.lib('cyclical/map-marks.ts').MAP_MARKS.on = false;
  if (root === REPO) {
    if (opt('share') !== null) e.lib('cyclical/drawing-in.ts').REACH_OUT.share = Number(opt('share'));
    if (opt('lead') !== null) e.lib('cyclical/rails.ts').FADE.lead = Number(opt('lead'));
  }
  const ground = e.lib('theme.ts').themeGround('signal', true);
  const values = e.values({ minutes: clip.minutes });
  const env = { w: CW, h: CH, pointer: null, solids: [], random: L.random(7), ground };
  const pixels = new Uint32Array(CW * CH);
  const start = e.moment(clip.n, clip.from / clip.minutes, clip.minutes);
  let state = null;
  const draw = () => {
    pixels.fill(0);
    e.V.surveyEngine.render(state, values, pixels, e.palette, env);
    for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0) pixels[i] = ground;
    return pixels;
  };
  /** Begun `lead` seconds before second `t` of the film, so WHOLE has opened and everything that settles has. */
  const begin = (t, lead = 4) => {
    const ticks = Math.round(lead * 60);
    e.clock.now = start + t * 1000 * clip.speed - (ticks * 1000 * clip.speed) / 60;
    env.random = L.random(7);
    state = e.V.surveyEngine.init(env, values);
    if (clip.whole) e.V.surveyEngine.action(state, 'survey', values, env);
    for (let k = 0; k < ticks; k += 1) {
      e.clock.now += (1000 * clip.speed) / 60;
      e.V.surveyEngine.step(state, values, env);
      if (k > ticks - 60) draw();
    }
  };
  const next = () => {
    for (let k = 0; k < STEPS; k += 1) {
      e.clock.now += (1000 * clip.speed) / FPS / STEPS;
      e.V.surveyEngine.step(state, values, env);
    }
    return draw();
  };
  return { e, L, begin, next, draw, state: () => state };
}

const { wordCells, wordWidth } = require(path.join(REPO, 'Temp', 'THE-VIEW', 'load.cjs')).lib('cyclical/map-words.ts');
const rgb = (r, g, b) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
function words(frame, w, text, x, y, by, ink) {
  const [tw, th] = [wordWidth(text) + 4, 9];
  const cells = wordCells(text, 2, 2, tw, th);
  for (const c of cells) for (let dy = 0; dy < by; dy += 1) for (let dx = 0; dx < by; dx += 1) frame[(y + Math.floor(c / tw) * by + dy) * w + x + (c % tw) * by + dx] = ink;
}
const wide = (text, by) => (wordWidth(text) + 4) * by;
function put(frame, w, pixels, x, y) {
  for (let py = 0; py < CH * 2; py += 1) for (let px = 0; px < CW * 2; px += 1) frame[(y + py) * w + x + px] = pixels[(py >> 1) * CW + (px >> 1)];
}
const YELLOW = rgb(255, 240, 0);
const WHITE = rgb(255, 255, 255);
const minuteOf = (clip, t) => ((clip.from / clip.minutes + (t * clip.speed) / 60 / clip.minutes) * 60) % 60;
const clockWords = (m) => `${String(Math.floor(m + 1e-6)).padStart(2, '0')} ${String(Math.floor(((m + 1e-6) % 1) * 60)).padStart(2, '0')}`;
function compose(frame, clip, a, b, t) {
  frame.fill(rgb(0, 0, 0));
  put(frame, FW, a, 0, BAR);
  put(frame, FW, b, CW * 2 + GAP, BAR);
  for (let y = 0; y < FH; y += 1) for (let x = 0; x < GAP; x += 1) frame[y * FW + CW * 2 + x] = rgb(150, 150, 150);
  words(frame, FW, 'THE FIRST FILM', 24, 10, 6, WHITE);
  words(frame, FW, opt('name') ?? 'THE SECOND', CW * 2 + GAP + 24, 10, 6, WHITE);
  const said = clockWords(minuteOf(clip, t));
  for (const right of [CW * 2, FW]) words(frame, FW, said, right - wide(said, 6) - 24, 10, 6, YELLOW);
}

async function main() {
  const what = process.argv[2];
  if (what === 'find') return find();
  if (what === 'sheet') return sheet();
  const clip = CLIPS[what];
  const [was, now] = [side(WAS, clip), side(REPO, clip)];
  const total = Math.round(clip.seconds * FPS);
  const frame = new Uint32Array(FW * FH);
  const at = (opt('at') ?? '').split(',').filter(Boolean).map(Number);
  const frameAt = (m) => Math.round((((m - (clip.from / clip.minutes) * 60 + 60) % 60) * 60 * clip.minutes) / 60 / clip.speed * FPS);
  const save = (k, m) => now.L.png(path.join(opt('stills'), `${what}-${clockWords(m).replace(' ', '')}.png`), frame, FW, FH);
  if (process.argv.includes('--only')) {
    for (const m of at) {
      const k = frameAt(m);
      for (const each of [was, now]) each.begin(k / FPS);
      compose(frame, clip, was.draw(), now.draw(), k / FPS);
      save(k, m);
    }
    return;
  }
  const file = opt('mp4');
  const raw = `${file}.raw.mkv`;
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${FW}x${FH}`, '-r', String(FPS), '-i', '-', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '8', raw], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise((go) => ff.on('close', go));
  for (const each of [was, now]) each.begin(0);
  for (let k = 0; k < total; k += 1) {
    const [a, b] = k === 0 ? [was.draw(), now.draw()] : [was.next(), now.next()];
    compose(frame, clip, a, b, k / FPS);
    for (const m of at) if (frameAt(m) === k) save(k, m);
    if (!ff.stdin.write(Buffer.from(new Uint8Array(frame.buffer.slice(0))))) await new Promise((go) => ff.stdin.once('drain', go));
    if (k % 300 === 0) console.log(`${what}: ${k} of ${total}`);
  }
  ff.stdin.end();
  await closed;
  // Two passes to just under 14 MB.
  const rate = String(Math.floor((13.6e6 * 8) / clip.seconds));
  for (const pass of ['1', '2']) {
    const out = pass === '1' ? ['-f', 'null', '/dev/null'] : ['-movflags', '+faststart', file];
    const { status } = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw, '-c:v', 'libx264', '-preset', 'medium', '-b:v', rate, '-pass', pass, '-passlogfile', `${file}.log`, '-pix_fmt', 'yuv420p', ...out], { stdio: 'inherit' });
    if (status !== 0) process.exit(1);
  }
  fs.unlinkSync(raw);
  for (const f of fs.readdirSync(path.dirname(file))) if (f.startsWith(`${path.basename(file)}.log`)) fs.unlinkSync(path.join(path.dirname(file), f));
  console.log(`${file}: ${total} pictures, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}

/** Universes with their heaviest hole on the resting screen: how far from its middle, in cells, at the turn and as the edge spreads. */
function find() {
  const e = require(path.join(REPO, 'Temp', 'THE-VIEW', 'load.cjs')).engine();
  const [R, D] = [e.lib('cyclical/rails.ts'), e.lib('cyclical/drawing-in.ts')];
  const from = Number(opt('from') ?? 420);
  for (let n = from; n < from + 20; n += 1) {
    const cycle = R.makeCycle(0, n, { detail: 'low' });
    const { heaviest, coast } = D.drawnIn(cycle);
    const said = [36, 42, 44, 46].map((m) => {
      const k = e.spreadAt(m / 60);
      const s = Math.max(CW / R.W, CH / R.H) * k;
      const dx = coast.x[heaviest] - R.W / 2;
      const dy = coast.y[heaviest] - R.H / 2;
      return `${m}: ${Math.round(dx * s)},${Math.round(dy * s)}${Math.abs(dx * s) < CW / 2 && Math.abs(dy * s) < CH / 2 ? ' ON' : ''}`;
    });
    console.log(n, said.join('  '), 'edge at 43:', (D.edgeAt(43 / 60) * Math.max(CW, CH * 2) * e.spreadAt(43 / 60)).toFixed(0));
  }
}
/** One sheet: each still's two pictures under a tall bar of large words (`--rows 1-4200,4-4300,...`). */
function sheet() {
  const rows = opt('rows').split(',');
  const LABEL = 120;
  const h = CH * 2 + LABEL;
  const out = new Uint32Array(FW * h * rows.length).fill(rgb(0, 0, 0));
  rows.forEach((row, k) => {
    const { stdout } = spawnSync('ffmpeg', ['-loglevel', 'error', '-i', path.join(opt('stills'), `${row}.png`), '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 1e9 });
    const from = new Uint32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length));
    const top = k * h * FW;
    out.set(from.subarray(BAR * FW), top + LABEL * FW);
    const picture = out.subarray(top, top + h * FW);
    const [clip, at] = [CLIPS[row[0]], `${row.slice(2, 4)} ${row.slice(4, 6)}`];
    words(picture, FW, `${clip.title}  FIRST`, 24, 15, 10, WHITE);
    words(picture, FW, row.endsWith('t') ? 'SECOND TRY' : 'SECOND', CW * 2 + GAP + 24, 15, 10, WHITE);
    for (const right of [CW * 2, FW]) words(picture, FW, at, right - wide(at, 10) - 24, 15, 10, YELLOW);
  });
  const file = opt('out');
  const png = `${file}.png`;
  require(path.join(REPO, 'Temp', 'THE-VIEW', 'load.cjs')).png(png, out, FW, h * rows.length);
  spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-q:v', '4', file], { stdio: 'inherit' });
  fs.unlinkSync(png);
}
if (require.main === module) main();
