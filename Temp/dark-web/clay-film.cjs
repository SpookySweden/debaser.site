// node clay-film.cjs <out.mp4> <from> <to> <times as fast as CYCLE 10> [x,y,z]: today on the left, the clay on the right, 30 pictures a second (no x,y,z: all the way out, as space spreads). Needs ffmpeg. DRAG=1: the hand drags it slowly.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { sky, load, sharp } = require('./kit.cjs');
const { SIGNS } = load('cyclical/darkweb.js');
const { spreadAt } = load('cyclical/cosmology.js');
const [out, from, to, fast, at] = process.argv.slice(2);
const [w, h, k, bar] = [600, 336, 2, 32];
const [wide, tall] = [w * k * 2 + 8, h * k + bar];
const count = Math.round(((Number(to) - Number(from)) * 600 * 30) / Number(fast));
const pace = Number(fast) === 1 ? 'at the pace of CYCLE 10' : `${fast} times as fast as CYCLE 10`;
const clock = (f) => `${Math.floor(f * 60)}:${String(Math.floor((f * 3600) % 60)).padStart(2, '0')}`;
(async () => {
  fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${wide}x${tall}`, '-r', '30', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const skies = [false, true].map(() => sky({ f: Number(from), w, h, cam: { x: 0.5, y: 0.25, z: 1 } }));
  let strip = null;
  let said = '';
  for (let i = 0; i < count; i += 1) {
    const f = Number(from) + ((Number(to) - Number(from)) * i) / count;
    const [x, y, z] = at ? at.split(',').map(Number) : [0.5, 0.25, 1 / spreadAt(f)];
    const frame = Buffer.alloc(wide * tall * 3);
    skies.forEach((s, n) => {
      SIGNS.clay = n === 1;
      s.look({ x: x + (process.env.DRAG ? (0.12 * Math.sin((i / count) * Math.PI * 2)) / z : 0), y, z });
      s.at(f);
      const px = s.draw();
      for (let Y = 0; Y < h * k; Y += 1) for (let X = 0; X < w * k; X += 1) {
        const p = px[Math.floor(Y / k) * w + Math.floor(X / k)];
        const o = ((Y + bar) * wide + X + n * (w * k + 8)) * 3;
        frame[o] = p & 255; frame[o + 1] = (p >>> 8) & 255; frame[o + 2] = (p >>> 16) & 255;
      }
    });
    if (clock(f) !== said) {
      said = clock(f);
      strip = await sharp(Buffer.from(`<svg width="${wide}" height="${bar}"><rect width="100%" height="100%" fill="#0b0910"/><text x="8" y="22" font-family="monospace" font-size="18" fill="#fff">TODAY   ${said} of the hour   (${pace})</text><text x="${w * k + 16}" y="22" font-family="monospace" font-size="18" fill="#fff">NEW</text></svg>`)).removeAlpha().raw().toBuffer();
    }
    strip.copy(frame, 0);
    if (!ff.stdin.write(frame)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  ff.on('close', (code) => { console.log(`${out}: ${count} pictures`); process.exit(code); });
})();
