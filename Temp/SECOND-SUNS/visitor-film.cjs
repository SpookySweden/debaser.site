/*
 * SECOND SUNS: the evening as VISITORS would have it (READ off), the new sky's switch off beside on, in plain node through OMEGA's own drawing. From the engine, not from the page.
 *   node Temp/SECOND-SUNS/visitor-film.cjs [--out Temp/shots]          (ffmpeg on the path; compiles the engine first unless --built)
 * One ordinary evening (one sun, deep air: laptop.cjs's third place, its hours sped up, the air and the sea at their own pace) and one ordinary noon on the same world.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const T = require('./stage.cjs');
const { open, stand, PLACES } = require('./laptop.cjs');
const opt = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
const OUT = path.resolve(opt('out', path.join('Temp', 'shots')));
const [W, H, CELL, FPS] = [480, 270, 2, 30];
const REELS = [
  { name: 'evening', place: PLACES[2], from: -0.9, to: 1.3, secs: 20 },
  { name: 'noon', place: { ...PLACES[2], up: 60 }, from: 0, to: 0.1, secs: 10, same: true }, // (Since SECOND SUNS 7 a high sun has no glow in the open sky: noon is the picture there was, to the dot.)
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (!process.argv.includes('--built')) T.build();
  for (const reel of REELS) {
    const codes = [false, true].map((on) => {
      const M = open(T.OUT);
      const { EVENING } = M.at0('terrain/sunair');
      EVENING.on = on;
      const s = stand(M, reel.place, W, H, false, true);
      if (M.FIN.READ.on || EVENING.on !== on) throw new Error('the switches are not as asked');
      return { on, s };
    });
    const file = path.join(OUT, `${reel.name}.mp4`);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W * CELL * 2}x${H * CELL}`, '-r', String(FPS), '-i', '-',
      '-vf', "drawtext=fontsize=34:fontcolor=white:box=1:boxcolor=black@0.8:boxborderw=10:x=w/4-tw/2:y=18:text='BEFORE',drawtext=fontsize=34:fontcolor=white:box=1:boxcolor=black@0.8:boxborderw=10:x=3*w/4-tw/2:y=18:text='NEW'",
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file], { stdio: ['pipe', 'inherit', 'inherit'] });
    const all = reel.secs * FPS;
    const both = new Uint32Array(W * 2 * H);
    let other = 0;
    for (let k = 0; k < all; k += 1) {
      const sec = reel.from + ((reel.to - reel.from) * k) / all;
      for (const [i, { s }] of codes.entries()) {
        // (The first picture some more times: its land made ready at that hour.)
        for (let n = k === 0 ? 60 : 1; n > 0; n -= 1) s.frame(0, false, sec, k * 2);
        for (let y = 0; y < H; y += 1) both.set(s.pixels.subarray(y * W, (y + 1) * W), y * W * 2 + i * W);
      }
      const buf = T.rgb(both, W * 2, H, CELL);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      const [a, b] = codes.map((c) => c.s.pixels);
      let off = 0;
      for (let n = 0; n < a.length; n += 1) if (a[n] !== b[n]) off += 1;
      other = Math.max(other, off / a.length);
      if (k % (FPS * 2) === 0) {
        const still = path.join(OUT, `${reel.name}-${String(k / FPS).padStart(2, '0')}s.png`);
        T.png(still, buf, W * CELL * 2, H * CELL);
        console.log(`${reel.name} ${k / FPS} s: ${codes[1].s.name}, its sun ${codes[1].s.words()}; ${((100 * off) / a.length).toFixed(1)}% of cells other than before`);
      }
    }
    ff.stdin.end();
    await new Promise((done, bad) => ff.on('close', (code) => (code === 0 ? done() : bad(new Error('ffmpeg')))));
    if ((other === 0) !== (reel.same === true)) throw new Error(`${reel.name}: before and new are ${other === 0 ? 'the same picture all the way through' : `not the same picture (${(100 * other).toFixed(2)}% of the cells at the most)`}`);
    console.log(`FILM ${file} ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
  }
})();
