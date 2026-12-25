/*
 * THE GALAXY'S MAP, the film: one galaxy, straight out of the engine, near black, 1,920 wide, 30 pictures a second (every second one the engine makes), 12 s: rolled in to, rest, its map, a roll, gone.
 *   node Temp/galaxy-map/film.cjs <out folder> [--nth 3]        some 40 s. The wheel's rolls are marked at the film's foot only.
 */
'use strict';
const fs = require('node:fs'), { spawn } = require('node:child_process'), { open } = require('./kit.cjs'), { words } = require('./map.cjs'), sharp = require('sharp');
const out = process.argv[2], opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, w = 384, h = 216, BY = 5, W = w * BY, H = h * BY, FPS = 30, SECONDS = 12;
/** When the wheel is rolled in (seconds). */
const IN = [0.6, 1.0, 1.4, 1.8, 2.2, 9.2, 9.7, 10.2];
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const me = open({ nth: Number(opt('nth', 3)), w, h, far: null }), M = me.L('cyclical/post-map.ts'), near = me.far(); for (let k = 0; k < 5; k += 1) me.roll(-1, 40); for (let k = 0; k < 60; k += 1) { me.step(); me.draw(); }
  const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}/galaxy-map-film.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  const big = Buffer.alloc(W * H * 3), log = [], rolled = []; let layer = { of: '' };
  const rgba = (says, much) => sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: words(me, says, w, h, BY, much) }]).raw().toBuffer();
  const over = (l, share) => { if (share <= 0) return; for (let i = 0; i < W * H; i += 1) { const a = (l[i * 4 + 3] * share) / 255; if (a > 0) for (let c = 0; c < 3; c += 1) big[i * 3 + c] += (l[i * 4 + c] - big[i * 3 + c]) * a; } };
  for (let f = 0; f < SECONDS * FPS; f += 1) {
    if (IN.some((at) => Math.round(at * FPS) === f)) { me.act('wheel-in'); rolled.push(f); }
    me.step(); me.step(); me.draw(); const m = M.mapNow(me.g), px = me.px;
    for (let y = 0; y < h; y += 1) { let o = y * BY * W * 3; for (let x = 0; x < w; x += 1) { const p = px[y * w + x] || me.ground; for (let k = 0; k < BY; k += 1) { big[o++] = p & 255; big[o++] = (p >>> 8) & 255; big[o++] = (p >>> 16) & 255; } } for (let k = 1; k < BY; k += 1) big.copy(big, (y * BY + k) * W * 3, y * BY * W * 3, (y * BY + 1) * W * 3); }
    if (m.says !== null && m.suns > 0) { const of = m.says.names.map((n) => `${n.id}${n.x.toFixed(0)}`).join(); if (layer.of !== of) layer = { of, suns: await rgba(m.says, { suns: 1, rest: 0 }), rest: await rgba(m.says, { suns: 0, rest: 1 }) }; over(layer.suns, m.suns); over(layer.rest, m.rest); }
    log.push({ t: f / FPS, far: me.far(), suns: m.suns, rest: m.rest });
    rolled.forEach((r, n) => { const lit = Math.max(0.25, 1 - (f - r) / 12), X = W / 2 - 100 + n * 26; for (let y = H - 14; y < H - 8; y += 1) for (let x = X; x < X + 14; x += 1) for (let k = 0; k < 3; k += 1) big[(y * W + x) * 3 + k] = Math.max(big[(y * W + x) * 3 + k], [250, 226, 160][k] * lit); });
    if ([5.4, 8].some((t) => Math.round(t * FPS) === f)) await sharp(big, { raw: { width: W, height: H, channels: 3 } }).png().toFile(`${out}/film-${f}.png`);
    if (!enc.stdin.write(Buffer.from(big))) await new Promise((r) => enc.stdin.once('drain', r));
  }
  enc.stdin.end(); await new Promise((r) => enc.on('close', r));
  const first = log.find((l) => l.suns > 0), whole = log.find((l) => l.rest >= 1), last = log.filter((l) => l.suns > 0).at(-1); console.log(`nearest ${near.toFixed(2)}; it stands ${log[200].far.toFixed(2)} radii off; the last roll of the way in at 2.2 s, the map begins at ${first?.t.toFixed(2)} s, whole at ${whole?.t.toFixed(2)}; the roll at 9.2 s, gone after ${last?.t.toFixed(2)} s; ${(fs.statSync(`${out}/galaxy-map-film.mp4`).size / 1e6).toFixed(1)} MB`);
})();
