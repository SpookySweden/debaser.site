/* HOT DISC's film, BEFORE beside NEW on the brown page: from the galaxy in to the giant hole, round it, and off again, 25 s (dots of 8 on a 1920 screen: smaller ones make a film over 20 MB). `node Temp/hot-disc/film.cjs [out.mp4]` */
const path = require('node:path');
const { spawn } = require('node:child_process');
const K = require('./kit.cjs');
const out = process.argv[2] ?? path.join(K.ROOT, 'docs', 'lanes', 'hot-disc', 'before-beside-new.mp4');
const [w, h, SIZE, FPS, LONG] = [240, 128, 4, 10, 25];
const two = [K.BEFORE, undefined].map((text) => { const p = K.into(K.load(text), { dot: 11506, w, h }); p.grand.CARE.on = false; K.toHeart(p); return p; });
const yaw = two[0].sky.visit.yaw, pitch = two[0].sky.visit.pitch;
const ease = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const wide = (w * 2 * SIZE) + 8, high = h * SIZE;
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${wide}x${high}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'slower', '-crf', '16', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
(async () => {
  for (let n = 0; n < FPS * LONG; n += 1) {
    const t = n / FPS;
    // In (0 to 11 s), close before it and round (11 to 19), off again (19 to 25).
    const zoom = Math.exp(Math.log(3) + (Math.log(0.22) - Math.log(3)) * ease(0, 12, t) + (Math.log(1.1) - Math.log(0.22)) * ease(15, 25, t));
    const frame = Buffer.alloc(wide * high * 3, 255);
    two.forEach((p, side) => {
      Object.assign(p.sky.visit, { zoom, shown: zoom, yaw: yaw + 2.4 * ease(9, 23, t), pitch: pitch + 0.35 * ease(9, 16, t) - 0.5 * ease(17, 25, t) });
      p.skip(6);
      Object.assign(p.sky.visit, { zoom, shown: zoom });
      p.draw();
      const px = p.px, left = side * (w * SIZE + 8);
      for (let y = 0; y < high; y += 1) for (let x = 0; x < w * SIZE; x += 1) { const c = px[((y / SIZE) | 0) * w + ((x / SIZE) | 0)] || p.env.ground; const i = (y * wide + left + x) * 3; frame[i] = c & 255; frame[i + 1] = (c >>> 8) & 255; frame[i + 2] = (c >>> 16) & 255; }
    });
    if (!ff.stdin.write(frame)) await new Promise((go) => ff.stdin.once('drain', go));
  }
  ff.stdin.end();
  ff.on('close', (code) => { console.log(out, code); process.exitCode = code; });
})();
