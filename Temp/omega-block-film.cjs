/*
 * The block's clip (`BLOCK/draw.cjs`): at rest, turning, more let in, home. Needs ffmpeg on the path.
 *   node Temp/omega-block-film.cjs --mp4 Temp/shots/block.mp4 [--f 0.45] [--n 424]
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { BLOCK, blockLines, CH, CW, make, opt, put } = require('./BLOCK/draw.cjs');

const FPS = 30;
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

const file = opt('mp4', 'Temp/shots/block.mp4');
fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
film(file);
