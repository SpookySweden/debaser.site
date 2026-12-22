/*
 * The block (`cyclical/block.ts`) as a clip and as a sheet of stills, drawn by the engine the page runs: 600 by 323 cells of 4 (a
 * 2400 by 1292 window), the strip along the foot standing in for the page's own.
 *   node Temp/omega-block-film.cjs [--sheet out.png] [--mp4 out.mp4] [--f 0.45] [--n 424]      (--mp4 needs ffmpeg on the path)
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { block, png, sky } = require('./BLOCK/run.cjs');

const opt = (name, fallback) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : fallback);
const FPS = 30;
const [CW, CH, FOOT] = [600, 323, 23];
const e = block();
const { B, BLOCK, blockLines, palette } = e;
const { mix, pixel } = e.lib('engine.ts');
const { wordCells, wordWidth } = e.lib('cyclical/map-words.ts');
const GROUND = e.lib('theme.ts').themeGround('signal', true);
const BLACK = pixel(0, 0, 0);
const [WHITE, GOLD] = [palette.white, palette.daffodil];

function make(f = Number(opt('f', 0.45)), n = Number(opt('n', 424))) {
  const run = sky(e, { f, n, w: CW, h: CH, ground: GROUND, solids: [{ x0: 0, y0: CH - FOOT, x1: CW, y1: CH }] });
  run.step(2);
  run.act(BLOCK.on);
  run.step(110);
  run.b = B.blockOf(run.state);
  run.last = run.says();
  /** The picture with its ground, a cell a number. */
  run.shown = () => {
    const out = run.draw();
    for (let i = 0; i < out.length; i += 1) if (out[i] === 0) out[i] = GROUND;
    return out;
  };
  return run;
}

/** Words in the site's cell letters, each cell `by` dots, their middle at `x`. */
function words(frame, w, text, x, y, by, ink) {
  const [tw, th] = [wordWidth(text) + 4, 9];
  const cells = wordCells(text, 2, 2, tw, th);
  const from = Math.round(x - (tw * by) / 2);
  for (const cell of cells) {
    const [cx, cy] = [cell % tw, Math.floor(cell / tw)];
    for (let dy = 0; dy < by; dy += 1) for (let dx = 0; dx < by; dx += 1) frame[(y + cy * by + dy) * w + from + cx * by + dx] = ink;
  }
}
const plain = (line) => line.replace('°', ' DEGREES').replace(/\./g, ' POINT ');
/** A picture and its strip into a frame, each cell `by` dots, at (x, y). */
function put(frame, w, pixels, x, y, by, lines, held) {
  for (let py = 0; py < CH * by; py += 1) {
    const cy = Math.floor(py / by);
    const row = (y + py) * w + x;
    for (let px = 0; px < CW * by; px += 1) frame[row + px] = cy >= CH - FOOT ? BLACK : pixels[cy * CW + Math.floor(px / by)];
  }
  const top = y + (CH - FOOT) * by;
  words(frame, w, plain(lines.filter(Boolean).join('   ')), x + (CW * by) / 2, top + by, Math.round(by * 1.25), WHITE);
  const keys = [['T TURN', 't'], ['M LET MORE IN', 'm'], ['B YOUR MAP', 'b']];
  keys.forEach(([text, key], n) => words(frame, w, text, x + CW * by * (0.25 + 0.25 * n), top + by * 13, Math.max(1, Math.round(by * 0.75)), key === held ? GOLD : mix(BLACK, WHITE, 0.6)));
}

function sheet(file) {
  const run = make();
  const set = (angle, cuts, more = {}) => {
    const first = angle === 0 && cuts === 1;
    Object.assign(run.b, { angle, cuts, off: first ? 0 : 1, rings: true, spin: 0 }, more);
    return [run.shown(), first ? ['YOUR MAP', 'NOT TURNED'] : blockLines({ ...run.last, view: 'cut', angle, cuts })];
  };
  const stills = [
    set(0, 1),
    set(0.01, 1),
    set(15, 1),
    set(45, 1),
    set(45, 1, { rings: false }),
    set(90, 1),
    set(45, 2),
    set(45, 4),
    set(45, 8),
    set(45, 12),
  ];
  stills[1][1] = ['YOUR MAP', 'AS PLAIN POINTS'];
  stills[4][1] = ['TURNED 45°', 'HOLES NEAR IT HIDDEN'];
  const by = 2;
  const gap = 12;
  const [w, h] = [(CW * by + gap) * 2 - gap, (CH * by + gap) * Math.ceil(stills.length / 2) - gap];
  const frame = new Uint32Array(w * h).fill(mix(BLACK, WHITE, 0.25));
  stills.forEach(([pixels, lines], n) => put(frame, w, pixels, (n % 2) * (CW * by + gap), Math.floor(n / 2) * (CH * by + gap), by, lines, null));
  png(file, frame, w, h);
  console.log(`${file}: ${stills.length} stills, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
}

/** The clip: at rest, turned, more let in, home. Each at its second, and what it presses. */
const PRESSES = [
  [2.4, BLOCK.turn, 't'],
  [7.4, BLOCK.turnStop, null],
  [9.2, BLOCK.more, 'm'],
  [15.4, BLOCK.moreStop, null],
  [17.2, BLOCK.map, 'b'],
  [17.9, null, null],
];
const SECONDS = 24;
async function film(file) {
  const run = make();
  const by = 2;
  const [w, h] = [CW * by, CH * by];
  const frame = new Uint32Array(w * h);
  const args = ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', String(FPS), '-i', '-', '-vf', 'scale=iw*2:ih*2:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-maxrate', '7500k', '-bufsize', '15000k', '-movflags', '+faststart', file];
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'inherit', 'inherit'] });
  const ended = new Promise((done) => ff.on('close', done));
  let [next, held] = [0, null];
  for (let k = 0; k < SECONDS * FPS; k += 1) {
    while (next < PRESSES.length && k / FPS >= PRESSES[next][0]) {
      if (PRESSES[next][1] !== null) run.act(PRESSES[next][1]);
      held = PRESSES[next][2];
      next += 1;
    }
    run.step(2);
    run.last = run.says() ?? run.last;
    put(frame, w, run.shown(), 0, 0, by, blockLines(run.last), held);
    if (!ff.stdin.write(Buffer.from(new Uint8Array(frame.buffer.slice(0))))) await new Promise((go) => ff.stdin.once('drain', go));
  }
  ff.stdin.end();
  const code = await ended;
  console.log(`${file}: ${SECONDS} seconds, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB; at the end ${run.last.view}`);
  if (code !== 0 || run.last.view !== 'map') process.exitCode = 1;
}

(async () => {
  for (const name of ['sheet', 'mp4']) if (opt(name, null) !== null) fs.mkdirSync(path.dirname(path.resolve(opt(name))), { recursive: true });
  if (opt('sheet', null) !== null) sheet(opt('sheet'));
  if (opt('mp4', null) !== null) await film(opt('mp4'));
})();
