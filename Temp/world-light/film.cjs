/* eslint-disable */
/**
 * ONE LIGHT, the film: twelve seconds, one world turning through its day (five), then the way down till today's ground light has taken over (seven). Raw pictures (rgb24), today or one light.
 *   node Temp/world-light/film.cjs <folder> <today | one> [kind temperate] [nth 0]
 * Then, at home: node Temp/world-light/film.cjs --lay <folder with both> <film.mp4>   (both beside each other, near-black)
 */
const fs = require('node:fs'); const path = require('node:path');
const [W, H, FPS, TURN, DOWN] = [480, 270, 24, 120, 168];
if (process.argv[2] === '--lay') {
  const { spawnSync } = require('node:child_process'); const [from, to] = process.argv.slice(3); const files = []; const walk = (d) => { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p); else files.push(p); } }; walk(from);
  const of = (side) => ['-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', String(FPS), '-i', files.find((f) => f.endsWith(`film-${side}.rgb`))];
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...of('today'), ...of('one'), '-filter_complex', '[0][1]hstack,scale=iw*2:ih*2:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-crf', '14', '-preset', 'veryfast', to], { stdio: 'inherit' });
  // (Twelve moments of it on one sheet, a second apart, today over one light.)
  if (r.status === 0) spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...of('today'), ...of('one'), '-filter_complex', `[0][1]vstack,select='not(mod(n\\,${FPS}))',tile=4x3:padding=6`, '-frames:v', '1', to.replace(/\.mp4$/, '-moments.png')], { stdio: 'inherit' });
  process.exit(r.status ?? 1);
}
const { load, fly, worldOf, placeOf } = require('../terrain-readable/lib.cjs'); const [out, side, kind = 'temperate', nth = '0'] = process.argv.slice(2);
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const L = load(); L.FIN.READ.on = false; L.get('one-light.ts').ONE_LIGHT.on = side === 'one';
fs.mkdirSync(out, { recursive: true }); const file = fs.openSync(path.join(out, `film-${side}.rgb`), 'w'); const raw = Buffer.alloc(W * H * 3); const from = Date.now(); let last = null; let eye = null;
// (It begins so far round that the land the bench picks comes under the eye for the way down; and a few pictures are drawn before the first, so that it begins moving.)
const BACK = 1.2, BEFORE = 8; const land = placeOf(L, worldOf(L, kind, Number(nth)).w); const aside = [land.t[1] * land.g[2] - land.t[2] * land.g[1], land.t[2] * land.g[0] - land.t[0] * land.g[2], land.t[0] * land.g[1] - land.t[1] * land.g[0]]; const over = { g: unit(land.g.map((v, i) => v * Math.cos(BACK) + aside[i] * Math.sin(BACK))), t: land.t };
const moved = [];
fly(L, {
  over, skip: BEFORE, runUp: BEFORE, kind, nth: Number(nth), path: 'still', away: 2.5, frames: TURN + DOWN, W, H,
  // (Its day: the sun goes from behind the left edge to the hour the way down is flown by, against the eye, which goes round the world.)
  suns: (n, { g, t, right }) => { const dot = (v) => v[0] * eye[0] + v[1] * eye[1] + v[2] * eye[2]; const a = (eye === null ? 0 : Math.atan2(dot(right), dot(g))) - 1.75 + 1.05 * Math.min(1, Math.max(0, n) / TURN); return { first: unit(g.map((v, i) => v * Math.cos(a) + right[i] * Math.sin(a) - t[i] * 0.2)) }; },
  // (It turns all the while, a sixth of the way round and then hardly: a view that stands is sampled over four pictures, today as well, and that was a stutter in the film.)
  steer: (cam, at, T) => { const n = at - BEFORE; eye = cam.g; T.cameraPan(cam, -0.016 * Math.min(1, Math.max(0.12, 1 - (n - TURN) / 60)), 0); const f = Math.min(1, Math.max(0, (n - TURN) / (DOWN - 24))); cam.lhAim = Math.log(1.5) + (Math.log(0.05) - Math.log(1.5)) * f; },
}, ({ px }) => {
  let d = 0; for (let i = 0; i < W * H; i += 1) { const p = px[i]; raw[i * 3] = Math.max(11, p & 255); raw[i * 3 + 1] = Math.max(13, (p >>> 8) & 255); raw[i * 3 + 2] = Math.max(16, (p >>> 16) & 255); if (last !== null) d += Math.abs((p & 255) - (last[i] & 255)) + Math.abs(((p >>> 8) & 255) - ((last[i] >>> 8) & 255)) + Math.abs(((p >>> 16) & 255) - ((last[i] >>> 16) & 255)); }
  moved.push(d / (W * H * 3)); last = px.slice(); fs.writeSync(file, raw);
});
fs.closeSync(file); console.log(`MOVED ${side} ${JSON.stringify(moved.map((v) => +v.toFixed(3)))}`); console.log(side, kind, moved.length, 'pictures', Date.now() - from, 'ms');
