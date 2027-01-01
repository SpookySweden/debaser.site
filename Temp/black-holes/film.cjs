/*
 * THE LOOK: one ride on the live map, by the site's own engine, every step taken and every picture drawn at real pace: today's holes above, the new ones below, each in a process of its own.
 * From the whole map it rolls in to a pair of holes, and stays while the lesser goes into the greater.
 *   node Temp/black-holes/film.cjs <out.mp4> <universe> <minute of the meeting> [--from -12 --to 9] (seconds from the meeting) [--roll -9 --near -5] (the wheel) [--zoom 5] [--fps 30] [--stills 12] [--crf 20]
 */
'use strict';
const { spawn } = require('node:child_process');
const { mkdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { page, pairAt, png, w, h } = require('./kit.cjs');
const args = process.argv.slice(2);
const opt = (name, or) => (args.includes(`--${name}`) ? Number(args[args.indexOf(`--${name}`) + 1]) : or);
const [OUT, N, AT] = [args[0], Number(args[1]), Number(args[2])];
const [FROM, TO, ROLL, NEAR, ZOOM, FPS, STILLS, CRF] = [['from', -12], ['to', 9], ['roll', -9], ['near', -5], ['zoom', 5], ['fps', 30], ['stills', 12], ['crf', 20]].map(([n, or]) => opt(n, or));
const total = Math.round((TO - FROM) * FPS);
const soft = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };

if (process.env.SIDE !== undefined) {
  const p = page(process.env.SIDE === 'new', N, AT + (FROM - 1) / 10);
  const { cycle } = p.state.cosmos;
  const u = p.map.bodiesOf(cycle).unions.reduce((a, b) => (Math.abs(a.at - AT / 60) < Math.abs(b.at - AT / 60) ? a : b));
  (async () => {
    for (let k = -30; k < total; k += 1) {
      const s = FROM + k / FPS;
      const f = u.at + s / 600;
      const at = pairAt(p.map, cycle, u, f);
      const way = soft((s - ROLL) / (NEAR - ROLL));
      // (The wheel: even on the zoom's own scale; the middle goes over to the pair in the first half of it.)
      const z = (1 / 3) * (ZOOM * 3) ** way;
      const by = soft(way * 2.2);
      const near = (d, span) => d - span * Math.round(d / span);
      const px = p.go(f * 60, { x: 0.5 + near(at.x - 0.5, 1) * by, y: 0.25 + near(at.y - 0.25, 0.5) * by, z });
      if (k < 0) continue;
      const out = Buffer.alloc(w * h * 4);
      const cells = new Uint32Array(out.buffer, out.byteOffset, w * h);
      for (let i = 0; i < w * h; i += 1) cells[i] = px[i] || p.ground;
      if (!process.stdout.write(out)) await new Promise((done) => process.stdout.once('drain', done));
    }
  })();
  return;
}

const [BY, HEAD] = [2, 34];
const [wide, tall] = [w * BY, (h * BY + HEAD) * 2];
const FACE = {};
for (const f of readFileSync(path.join(__dirname, '../../docs/lanes/drawing-out/face-source.txt'), 'utf8').matchAll(/'?([A-Z0-9.-])'?: \[((?:'[01]{3}',? ?){5})\]/g)) FACE[f[1]] = f[2].match(/[01]{3}/g);
const frame = new Uint32Array(wide * tall);
const words = (text, x, y, size) => {
  for (const ch of text) {
    (FACE[ch] ?? []).forEach((row, r) => [...row].forEach((on, c) => {
      for (let k = 0; on === '1' && k < size * size; k += 1) frame[(y + r * size + Math.floor(k / size)) * wide + x + c * size + (k % size)] = 0xff5ad6ff;
    }));
    x += 4 * size;
  }
};
const sides = ['today', 'new'].map((side) => {
  const child = spawn(process.execPath, [__filename, ...args], { env: { ...process.env, SIDE: side }, stdio: ['ignore', 'pipe', 'inherit'] });
  const it = child.stdout[Symbol.asyncIterator]();
  let left = Buffer.alloc(0);
  return async () => {
    const parts = [left];
    let n = left.length;
    while (n < w * h * 4) {
      const { value, done } = await it.next();
      if (done) throw new Error(`${side}: the pictures ended early`);
      parts.push(value);
      n += value.length;
    }
    const all = Buffer.concat(parts);
    left = all.subarray(w * h * 4);
    return new Uint32Array(all.buffer.slice(all.byteOffset, all.byteOffset + w * h * 4));
  };
});
mkdirSync(path.dirname(OUT), { recursive: true });
const film = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${wide}x${tall}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', String(CRF), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
film.on('exit', (code) => process.exit(code));
(async () => {
  const stills = new Set(Array.from({ length: STILLS }, (_, q) => Math.round(((q + 0.5) * total) / STILLS)));
  for (let k = 0; k < total; k += 1) {
    const both = await Promise.all(sides.map((next) => next()));
    frame.fill(0xff0c0c0c);
    both.forEach((px, n) => {
      const y0 = n * (h * BY + HEAD) + HEAD;
      words(n === 0 ? 'TODAY' : 'NEW', 10, y0 - 27, 4);
      for (let y = 0; y < h * BY; y += 1) for (let x = 0; x < wide; x += 1) frame[(y0 + y) * wide + x] = px[(y >> 1) * w + (x >> 1)];
    });
    if (stills.has(k)) png(`${OUT.replace(/\.mp4$/, '')}-${(FROM + k / FPS).toFixed(1)}s.png`, frame, wide, tall, 1);
    if (!film.stdin.write(Buffer.from(frame.slice().buffer))) await new Promise((done) => film.stdin.once('drain', done));
  }
  film.stdin.end();
})().catch((e) => { console.error(e); process.exit(1); });
