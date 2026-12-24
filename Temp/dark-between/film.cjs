/*
 * THE DARK BETWEEN GALAXIES, the film: the same galaxy rolled to three ways side by side: today, 12 rolls more, all of them. 20 s in, 20 s out, one roll each beat for all three.
 *   node Temp/dark-between/film.cjs [--look brown|black] [--built] [--pick 4] [--out docs/lanes/dark-between/film]     (ffmpeg on the path)
 * From the engine, not from a page. Under each: how wide the view is, and which roll it is.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const K = require('./kit.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const theme = opt('look', 'brown');
const OUT = path.resolve(opt('out', path.join(K.ROOT, 'docs', 'lanes', 'dark-between', 'film')));
const [W, H, FPS, SECS] = [1920, 1080, 30, 20];
const [w, h, cell, top] = [212, 236, 3, 130];
const ROAD = 3; // rolls on into the galaxy
const beat = Number(opt('beat', 14)); // pictures a roll

(async () => {
  if (!process.argv.includes('--built')) K.build();
  fs.mkdirSync(OUT, { recursive: true });
  const kinds = [undefined, 12, Infinity];
  const lanes = kinds.map((rolls) => {
    const at = K.stage(K.open({ rolls }), { w, h, theme: K.LOOKS[theme] });
    const dot = K.dotsOf(at, 1, 9)[Number(opt('pick', 4))];
    K.over(at, dot, 2.6);
    at.step(30);
    return { at, rolls: 0, deep: 0, went: 0, done: false, name: '' };
  });
  const { wordCells, wordWidth } = lanes[0].at.M.at('cyclical/map-words.js');
  const buf = Buffer.alloc(W * H * 3);
  const words = (text, cx, y, size, [r, g, b]) => {
    const wide = Math.ceil(wordWidth(text)) + 2;
    for (const c of wordCells(text, 0, 1, wide, 12)) for (let dy = 0; dy < size; dy += 1) for (let dx = 0; dx < size; dx += 1) {
      const px = Math.round(cx - (wide * size) / 2) + (c % wide) * size + dx;
      const py = y + Math.floor(c / wide) * size + dy;
      if (px < 0 || px >= W || py < 0 || py >= H) continue;
      const o = (py * W + px) * 3;
      buf[o] = r; buf[o + 1] = g; buf[o + 2] = b;
    }
  };
  const file = path.join(OUT, `three-ways-${theme}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
  const all = SECS * FPS;
  const [white, quiet] = [[255, 255, 255], [214, 176, 120]];
  const stills = [];
  for (let k = 0; k < all * 2 + 1; k += 1) {
    const out = k >= all;
    if (k === all) for (const l of lanes) { l.done = false; l.went = l.rolls; }
    buf.fill(12);
    for (const [n, l] of lanes.entries()) {
      const { at } = l;
      const { state } = at;
      if (k % beat === 0 && k > 0 && !l.done) {
        if (!out) {
          if (state.rung === 'galaxy') l.deep += 1;
          if (l.deep >= ROAD) l.done = true;
          else { at.act('wheel-in'); l.rolls += 1; }
        } else if (l.rolls > 0) { at.act('wheel-out'); l.rolls -= 1; } else l.done = true;
      }
      at.step(2);
      at.draw();
      const x0 = n * 640 + 2;
      for (let y = 0; y < h * cell; y += 1) for (let x = 0; x < w * cell; x += 1) {
        const c = at.px[Math.floor(y / cell) * w + Math.floor(x / cell)];
        const o = ((y + top) * W + x + x0) * 3;
        buf[o] = c & 255; buf[o + 1] = (c >>> 8) & 255; buf[o + 2] = (c >>> 16) & 255;
      }
      words(['TODAY', '12 ROLLS MORE', 'ALL: 25 MORE'][n], n * 640 + 320, 28, 7, white);
      words(at.M.W.widthFigure(at.width()), n * 640 + 320, 872, 6, white);
      words('LIGHT-YEARS WIDE', n * 640 + 320, 944, 4, quiet);
      words(out ? `${l.rolls} ROLLS IN` : l.done ? `THERE IN ${l.rolls} ROLLS` : `ROLL ${l.rolls}`, n * 640 + 320, 1006, 5, quiet);
    }
    if (!ff.stdin.write(Buffer.from(buf))) await new Promise((r) => ff.stdin.once('drain', r));
    if ([3, 8, 13, 17].includes(k / FPS)) {
      const px = Uint32Array.from({ length: W * H }, (_, i) => (0xff000000 | (buf[i * 3 + 2] << 16) | (buf[i * 3 + 1] << 8) | buf[i * 3]) >>> 0);
      const still = path.join(OUT, `three-ways-${theme}-${String(k / FPS).padStart(2, '0')}s.png`);
      K.png(still, px, W, H, 1);
      stills.push(still);
    }
  }
  ff.stdin.end();
  await new Promise((done, bad) => ff.on('close', (code) => (code === 0 ? done() : bad(new Error('ffmpeg')))));
  console.log(`${file} ${(fs.statSync(file).size / 1e6).toFixed(1)} MB; rolls in: ${lanes.map((l) => l.went).join(', ')}`);
})();
