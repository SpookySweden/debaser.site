/*
 * ONE SHARED PULSE of the new black holes, by the site's own engine, every step taken and every picture drawn: the whole map above, near one hole below, the same seconds.
 *   node Temp/black-holes/pulse-film.cjs <out.mp4> <universe> <minute after which the next pulse is taken> [--from -2.5 --to 8] (seconds from the pulse's beginning) [--zoom 5] [--fps 60] [--slow 1] (2: half as fast)
 */
'use strict';
const { spawn } = require('node:child_process');
const { mkdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { page, png, w, h } = require('./kit.cjs');
const args = process.argv.slice(2);
const opt = (name, or) => (args.includes(`--${name}`) ? Number(args[args.indexOf(`--${name}`) + 1]) : or);
const [OUT, N, AT] = [args[0], Number(args[1]), Number(args[2])];
const [FROM, TO, ZOOM, FPS, SLOW, CRF] = [['from', -2.5], ['to', 8], ['zoom', 5], ['fps', 60], ['slow', 1], ['crf', 20]].map(([n, or]) => opt(n, or));
const total = Math.round((TO - FROM) * FPS * SLOW);
/** The stills: before it, at its brightest, and as its light goes out. */
const STILLS = [-0.5, 0.17, 0.6, 1.2, 2.5, 6.5];

if (process.env.SIDE !== undefined) {
  const p = page(true, N, AT);
  const { S, C } = p.own;
  const from = p.own.moment(N, AT / 60, 10) - C.CYCLE_EPOCH;
  let begins = 0;
  for (let slot = Math.floor(from / S.REALM.slot); begins < from + 15_000; slot += 1) begins = S.realmStart(slot);
  // (Minutes of the universe's hour at so many seconds from the pulse's beginning: ten real seconds are one.)
  const minute = (s) => ((begins + s * 1000) / 600_000 - N) * 60;
  // (Near which hole: of the twelve largest the one with most lit round it, well before the pulse.)
  const { rails } = p.state.cosmos;
  const at = (k, z) => ({ x: rails.holeX[k], y: rails.holeY[k], z });
  let [best, most] = [-1, -1];
  const masses = Array.from(rails.holeMass);
  p.go(minute(FROM - 2), null);
  for (const k of masses.map((_, n) => n).filter((n) => masses[n] > 0).sort((x, y) => masses[y] - masses[x]).slice(0, 12)) {
    const px = p.go(minute(FROM - 2), at(k, ZOOM));
    let lit = 0;
    for (let y = -90; y <= 90; y += 1) for (let x = -90; x <= 90; x += 1) { const c = px[((h >> 1) + y) * w + (w >> 1) + x]; if ((c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255) > 240) lit += 1; }
    if (lit > most) [best, most] = [k, lit];
  }
  if (process.env.SIDE === 'near') console.error(`universe ${N}: the pulse begins at minute ${minute(0).toFixed(2)}; near hole ${best}, ${most} lit cells round it`);
  (async () => {
    const lead = Math.round(0.6 * FPS);
    for (let k = -lead; k < total; k += 1) {
      const px = p.go(minute(FROM + k / (FPS * SLOW)), process.env.SIDE === 'near' ? at(best, ZOOM) : { x: 0.5, y: 0.25, z: 1 / 3 });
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
const sides = ['map', 'near'].map((side) => {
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
  const stills = new Map(STILLS.map((s) => [Math.round((s - FROM) * FPS * SLOW), s]));
  for (let k = 0; k < total; k += 1) {
    const both = await Promise.all(sides.map((next) => next()));
    frame.fill(0xff0c0c0c);
    both.forEach((px, n) => {
      const y0 = n * (h * BY + HEAD) + HEAD;
      words(n === 0 ? 'WHOLE MAP' : 'NEAR', 10, y0 - 27, 4);
      for (let y = 0; y < h * BY; y += 1) for (let x = 0; x < wide; x += 1) frame[(y0 + y) * wide + x] = px[(y >> 1) * w + (x >> 1)];
    });
    if (stills.has(k)) png(`${OUT.replace(/\.mp4$/, '')}-${stills.get(k)}s.png`, frame, wide, tall, 1);
    if (!film.stdin.write(Buffer.from(frame.slice().buffer))) await new Promise((done) => film.stdin.once('drain', done));
  }
  film.stdin.end();
})().catch((e) => { console.error(e); process.exit(1); });
