/*
 * THE POSTS, the film: one galaxy, straight out of the engine, near black, 1,920 wide, 30 pictures a second (every second one the engine makes): come to rest at it, its map; nine rolls down through its disc; rest; and all the way back out.
 *   node Temp/posts/film.cjs <out folder> [--nth 3 --at 0.45,0.62] [--raw] [--off]        about a minute. `--raw`: the pictures too (film.cells, for Temp/posts/pops.cjs)
 * The four stills of GOAL.png are taken from it. The wheel's rolls are marked at the film's foot only.
 */
'use strict';
const fs = require('node:fs'), { spawn } = require('node:child_process'), { open } = require('./kit.cjs'), { words } = require('./map.cjs'), sharp = require('sharp');
const out = process.argv[2], opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, w = 384, h = 216, BY = 5, W = w * BY, H = h * BY, FPS = 30, SECONDS = 30;
/** When the wheel is rolled (seconds): in, out. */
const IN = [0.3, 0.6, 0.95, 1.35, ...Array.from({ length: 9 }, (_, n) => 8 + n * 1.08)], OUT = Array.from({ length: 9 }, (_, n) => 20 + n * 0.52), STILLS = { 1: 7.6, 2: 11.0, 3: 15.8, 4: 19.6 };
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const me = open({ on: !process.argv.includes('--off'), nth: Number(opt('nth', 3)), w, h, post: 4 }), M = me.L('cyclical/post-map.ts'), [ax, ay] = opt('at', '0.45,0.62').split(',').map(Number); for (let n = 0; n < 60; n += 1) me.step(); for (let k = 0; k < 9 && me.far() < 3.6; k += 1) me.roll(-1, 40); me.point(w / 2, h / 2); for (let k = 0; k < 240; k += 1) { me.step(); if (k % 4 === 0) me.draw(); }
  const enc = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${out}/posts-film.mp4`], { stdio: ['pipe', 'inherit', 'inherit'] });
  const raw = process.argv.includes('--raw') ? fs.openSync(`${out}/film.cells`, 'w') : null, log = [], big = Buffer.alloc(W * H * 3), foot = [0, 1, 2].map(() => null); void foot;
  let layer = { suns: null, rest: null, of: '' }, rolled = [];
  const rgba = async (says, much) => (await sharp({ create: { width: W, height: H, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input: words(me, says, w, h, BY, much) }]).raw().toBuffer());
  const over = (l, share) => { if (l === null || share <= 0) return; for (let i = 0; i < W * H; i += 1) { const a = (l[i * 4 + 3] * share) / 255; if (a > 0) for (let c = 0; c < 3; c += 1) big[i * 3 + c] += (l[i * 4 + c] - big[i * 3 + c]) * a; } };
  for (let f = 0; f < SECONDS * FPS; f += 1) {
    const t = f / FPS, go = Math.max(0, Math.min(1, (t - 6) / 0.8)); me.point(w * (0.5 + (ax - 0.5) * go), h * (0.5 + (ay - 0.5) * go)); // (The hand moves to where it will go; the map stands.)
    for (const [list, way] of [[IN, 'wheel-in'], [OUT, 'wheel-out']]) for (const at of list) if (Math.round(at * FPS) === f) { me.act(way); rolled.push(f); }
    me.step(); me.step(); me.draw(); const m = M.mapNow(me.g), px = me.px;
    for (let y = 0; y < h; y += 1) { let o = y * BY * W * 3; for (let x = 0; x < w; x += 1) { const p = px[y * w + x] || me.ground; for (let k = 0; k < BY; k += 1) { big[o++] = p & 255; big[o++] = (p >>> 8) & 255; big[o++] = (p >>> 16) & 255; } } for (let k = 1; k < BY; k += 1) big.copy(big, (y * BY + k) * W * 3, y * BY * W * 3, (y * BY + 1) * W * 3); }
    if (m.says !== null && m.suns > 0) { const of = m.says.names.map((n) => `${n.id}${n.x.toFixed(0)}`).join(); if (layer.of !== of) layer = { of, suns: await rgba(m.says, { suns: 1, rest: 0 }), rest: await rgba(m.says, { suns: 0, rest: 1 }) }; over(layer.suns, m.suns); over(layer.rest, m.rest); }
    const c = me.cam(), v = me.g.visit, to = v.heart ?? v.spot ?? me.g.systems[v.system]; log.push({ t: +t.toFixed(3), away: +(Math.hypot(to.x - c.x, to.y - c.y, to.z - c.z) / me.R).toFixed(4), high: +(c.y / me.R).toFixed(4), suns: +m.suns.toFixed(2), rest: +m.rest.toFixed(2), rolled: rolled.includes(f) });
    for (const [n, at] of Object.entries(STILLS)) if (Math.round(at * FPS) === f) await sharp(big, { raw: { width: W, height: H, channels: 3 } }).png({ compressionLevel: 9 }).toFile(`${out}/POSTS-STILL-${n}.png`);
    // (The rolls, small, at the foot: a mark for each so far, the newest bright for a moment.)
    rolled.forEach((r, n) => { const lit = Math.max(0.25, 1 - (f - r) / 12), X = W / 2 - 280 + n * 26, wide = 14; for (let y = H - 14; y < H - 8; y += 1) for (let x = X; x < X + wide; x += 1) for (let k = 0; k < 3; k += 1) big[(y * W + x) * 3 + k] = Math.max(big[(y * W + x) * 3 + k], [250, 226, 160][k] * lit); });
    if (raw !== null) fs.writeSync(raw, Buffer.from(px.buffer, px.byteOffset, px.byteLength)); if (!enc.stdin.write(Buffer.from(big))) await new Promise((r) => enc.stdin.once('drain', r));
  }
  enc.stdin.end(); await new Promise((r) => enc.on('close', r)); fs.writeFileSync(`${out}/film.json`, JSON.stringify(log)); if (raw !== null) fs.closeSync(raw);
  console.log(`began ${log[0].away}, came to ${log[60].away}, ${log[230].away}; ${(fs.statSync(`${out}/posts-film.mp4`).size / 1e6).toFixed(1)} MB; the map there from ${log.find((l) => l.suns > 0)?.t} s; again from ${log.find((l) => l.t > 21 && l.suns > 0)?.t} s; lowest ${Math.min(...log.map((l) => l.high))}; at rest among the arms ${log[595].away}, ${log[595].high}`);
})();
