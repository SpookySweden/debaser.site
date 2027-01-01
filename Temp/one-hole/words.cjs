/* ONE HOLE's films: a frame of cells made into dots, the site's cell letters on it, and ffmpeg behind it. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const FACE = {};
for (const f of fs.readFileSync(path.join(__dirname, '../../docs/lanes/drawing-out/face-source.txt'), 'utf8').matchAll(/'?([A-Z0-9.-])'?: \[((?:'[01]{3}',? ?){5})\]/g)) FACE[f[1]] = f[2].match(/[01]{3}/g);
FACE[':'] = ['000', '010', '000', '010', '000'];
function sheet(W, H, back = 12) {
  const data = Buffer.alloc(W * H * 3, back);
  const dot = (x, y, r, g, b) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 3; data[i] = r; data[i + 1] = g; data[i + 2] = b; };
  return {
    data, W, H, clear: () => data.fill(back),
    words(text, x, y, size, ink = [255, 214, 90]) {
      for (const ch of text) { (FACE[ch] ?? []).forEach((row, r) => [...row].forEach((on, c) => { for (let k = 0; on === '1' && k < size * size; k += 1) dot(x + c * size + (k % size), y + r * size + Math.floor(k / size), ...ink); })); x += 4 * size; }
    },
    paste(px, w, h, x0, y0, by, ground) {
      for (let y = 0; y < h * by; y += 1) for (let x = 0; x < w * by; x += 1) { const p = px[Math.floor(y / by) * w + Math.floor(x / by)] || ground; dot(x0 + x, y0 + y, p & 255, (p >>> 8) & 255, (p >>> 16) & 255); }
    },
  };
}
function film(out, W, H, fps, crf = '24') {
  const child = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(fps), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', crf, '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  return {
    add: async (data) => { if (!child.stdin.write(Buffer.from(data))) await new Promise((done) => child.stdin.once('drain', done)); },
    end: () => new Promise((done) => { child.on('exit', done); child.stdin.end(); }),
  };
}
module.exports = { sheet, film };
