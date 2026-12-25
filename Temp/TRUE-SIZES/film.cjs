/* TRUE SIZES, a film: BEFORE over NEW or beside it, the same rolls at the same moments, 20 s at 30 a second.   node Temp/TRUE-SIZES/film.cjs <1|2|3> <out.mp4> [black|brown] [seconds] */
const { spawn } = require('node:child_process');
const sharp = require('sharp');
process.env.TS_W ??= '480'; process.env.TS_H ??= '270';
const B = require('./bench.cjs');
const ROLES = require('./roles.cjs');
const CELL = 2, FPS = 30;
const fs = require('node:fs');
if (process.argv[2] === '--side') {
  // One side, in a process of its own: its cells, picture after picture.
  const [, , , which, n, page, total] = process.argv, role = ROLES[which];
  const p = B.start(B.ROOT, { on: n === '1' ? role.on : [], page }).open(24), it = role.go(p);
  B.settle(p, 60);
  for (let f = 0; f < Number(total); f += 1) {
    role.at(p, f / FPS, f, it, n === '1'); p.skip(2); p.draw();
    const px = B.shown(p), b = Buffer.from(px.buffer, px.byteOffset, px.byteLength);
    for (let at = 0; at < b.length;) { try { at += fs.writeSync(1, b, at); } catch (e) { if (e.code !== 'EAGAIN') throw e; } }
  }
  process.exit(0);
}
(async () => {
  const [which, out, page = 'black', secs = '20'] = process.argv.slice(2), role = ROLES[which], total = Number(secs) * FPS;
  const [w, h] = [B.W * CELL, B.H * CELL], bar = 90, W = w * 2 + 8, H = h + bar * 2;
  const size = B.W * B.H * 4;
  const sides = [0, 1].map((n) => {
    const c = spawn(process.execPath, [__filename, '--side', which, String(n), page, String(total)], { stdio: ['ignore', 'pipe', 'inherit'] });
    let [held, had] = [[], 0];
    const it = c.stdout[Symbol.asyncIterator]();
    return { next: async () => { while (had < size) { const { value, done } = await it.next(); if (done) throw new Error('a side stopped'); held.push(value); had += value.length; } const all = Buffer.concat(held); held = [all.subarray(size)]; had = held[0].length; const out = new Uint32Array(size / 4); Buffer.from(out.buffer).set(all.subarray(0, size)); return out; } };
  });
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const words = {};
  const label = async (text) => (words[text] ??= await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${bar}"><rect width="100%" height="100%" fill="#101010"/><text x="24" y="62" font-family="DejaVu Sans" font-weight="bold" font-size="46" fill="#ffffff">${text}</text></svg>`)).removeAlpha().raw().toBuffer());
  const top = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${bar}"><rect width="100%" height="100%" fill="#101010"/><text x="24" y="64" font-family="DejaVu Sans" font-weight="bold" font-size="52" fill="#ffffff">BEFORE</text><text x="${w + 32}" y="64" font-family="DejaVu Sans" font-weight="bold" font-size="52" fill="#ffd94a">NEW</text></svg>`)).removeAlpha().raw().toBuffer();
  for (let f = 0; f < total; f += 1) {
    const s = f / FPS, frame = Buffer.alloc(W * H * 3, 255);
    (await Promise.all(sides.map((side) => side.next()))).forEach((cells, n) => {
      const px = B.rgb(cells, CELL);
      for (let y = 0; y < h; y += 1) px.copy(frame, ((y + bar) * W + n * (w + 8)) * 3, y * w * 3, (y + 1) * w * 3);
    });
    top.copy(frame, 0);
    (await label(role.words(s))).copy(frame, (h + bar) * W * 3);
    if (!ff.stdin.write(frame)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log('film', out);
  process.exit(0);
})();
