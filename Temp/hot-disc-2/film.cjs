/* HOT DISC 2's film, SLABS · HOT DISC · THIS on the brown page: coming in to the giant hole (0 to 11 s), then standing before it while its matter goes round (to 20 s; dots of 4: smaller ones make a film of 70 MB). `node Temp/hot-disc-2/film.cjs [out.mp4]` */
const path = require('node:path');
const { spawn } = require('node:child_process');
const K = require('../hot-disc/kit.cjs');
const { HOT } = require('./stills.cjs');
const out = process.argv[2] ?? path.join(K.ROOT, 'docs', 'lanes', 'hot-disc-2', 'three-side-by-side.mp4');
const [w, h, SIZE, FPS, LONG, GAP] = [160, 132, 4, 10, 20, 8];
const three = [K.BEFORE, HOT, undefined].map((text) => { const p = K.into(K.load(text), { dot: 11506, w, h }); p.grand.CARE.on = false; K.toHeart(p); return p; });
const ease = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const wide = 3 * w * SIZE + 2 * GAP, high = h * SIZE;
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${wide}x${high}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
(async () => {
  for (let n = 0; n < FPS * LONG; n += 1) {
    const zoom = Math.exp(Math.log(2.6) + (Math.log(0.5) - Math.log(2.6)) * ease(n / FPS / 11));
    const frame = Buffer.alloc(wide * high * 3, 255);
    three.forEach((p, side) => {
      Object.assign(p.sky.visit, { zoom, shown: zoom });
      p.skip(6);
      Object.assign(p.sky.visit, { zoom, shown: zoom });
      p.draw();
      const left = side * (w * SIZE + GAP);
      for (let y = 0; y < high; y += 1) for (let x = 0; x < w * SIZE; x += 1) { const c = p.px[((y / SIZE) | 0) * w + ((x / SIZE) | 0)] || p.env.ground; const i = (y * wide + left + x) * 3; frame[i] = c & 255; frame[i + 1] = (c >>> 8) & 255; frame[i + 2] = (c >>> 16) & 255; }
    });
    if (!ff.stdin.write(frame)) await new Promise((go) => ff.stdin.once('drain', go));
  }
  ff.stdin.end();
  ff.on('close', (code) => { console.log(out, code); process.exitCode = code; });
})();
