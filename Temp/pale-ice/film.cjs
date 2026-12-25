/**
 * PALE WORLDS, moving: an ice world turning slowly under a sun that stands still, then the way down to it; today on the left, both switches on on the right. Every fourth picture is also kept as a strip.
 * And how much flickers: cells that change from a picture to the next and back again in the one after. node Temp/pale-ice/film.cjs <folder> <kind> <nth>
 */
const fs = require('node:fs'); const path = require('node:path'); const { spawn } = require('node:child_process'); const sharp = require('sharp');
const { load, fly, worldOf, paletteOf } = require('../terrain-readable/lib.cjs');
const [out, kind, nth] = [process.argv[2], process.argv[3], Number(process.argv[4])]; const S = 320; const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; fs.mkdirSync(out, { recursive: true });
const TURN = 240, DOWN = 300;
/** All pictures of one state, one after another. */
function pictures(on) {
  const L = load(); L.FIN.READ.on = false; if (L.Air?.EVENING !== undefined) L.Air.EVENING.on = false; L.G.PALE.ice = L.G.PALE.storm = on; const got = [];
  const { w, body, system, planet } = worldOf(L, kind, nth); const p = paletteOf(L, true); const weather = L.C.makeWeather(); L.C.stepWeather(weather, L.systems, system, planet, 1000, 4000); const grid = weather.grids.get(system * 16 + planet) ?? null;
  const pick = (list, at) => p[list[Math.min(list.length - 1, Math.floor(at * list.length))]] ?? 0xffffffff; const ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true }); const [lx, ly, lz] = unit([-0.5, -0.3, -0.8]); const px = new Uint32Array(S * S);
  const view = (n) => ({ cx: S / 2, cy: S / 2, r: S * 0.42, away: 6, lx, ly, lz, spin: 0.6 + n * 0.004, tilt: 0.2, colour: pick(L.dyes.PLANET_DYES, L.systems[system].planets[planet].tone % 1), sun: pick(L.dyes.SUN_HEAT, L.systems[system].heat), airHeight: body.air, palette: p, clock: 1000 + n / 30, manmade: false, bakeMs: 1e6, now: () => 0, crispStep: 0, weather: grid === null ? null : { cloud: grid.cloud, storm: grid.storm, rows: L.C.LAT, cols: L.C.LON, sunAt: grid.sunAt } });
  for (let n = 0; n < 40; n += 1) { px.fill(0); const s = L.T.terrainDraw(ts, w, px, S, S, view(0)); if (s.wanted === 0 && n > 17) break; }
  for (let n = 0; n < TURN; n += 1) { px.fill(0); L.T.terrainDraw(ts, w, px, S, S, view(n)); got.push(px.slice()); }
  const g = unit([0.62, 0.34, 0.71]); const t = unit([g[2], 0, -g[0]]);
  fly(L, { kind, nth, path: 'down', away: 1.05, frames: DOWN, W: S, H: S, over: { g, t }, white: true, sunHigh: 0.5 }, (f) => got.push(f.px.slice()));
  return got;
}
const flicker = (got, from, to) => { let back = 0, all = 0; for (let n = from + 2; n < to; n += 1) for (let i = 0; i < S * S; i += 1) { const [a, b, c] = [got[n - 2][i], got[n - 1][i], got[n][i]]; if ((c & 0xffffff) === 0) continue; all += 1; if (a === c && a !== b) back += 1; } return (100 * back) / all; };
(async () => {
  const [was, now] = [pictures(false), pictures(true)]; const count = Math.min(was.length, now.length);
  for (const [what, a, b] of [['turning', 0, TURN], ['coming down', TURN, count]]) console.log(`${kind}:${nth} ${what}: cells that change and change back the next picture: ${flicker(was, a, b).toFixed(2)} of 100 today, ${flicker(now, a, b).toFixed(2)} with both on`);
  const Z = 2, W = S * 2 * Z + 16, H = S * Z; const frame = (n) => { const o = Buffer.alloc(W * H * 3, 12); [was[n], now[n]].forEach((px, side) => { const x0 = side * (S * Z + 16); for (let y = 0; y < H; y += 1) for (let x = 0; x < S * Z; x += 1) { const c = px[((y / Z) | 0) * S + ((x / Z) | 0)]; const o1 = (y * W + x0 + x) * 3; o[o1] = c & 255; o[o1 + 1] = (c >>> 8) & 255; o[o1 + 2] = (c >>> 16) & 255; } }); return o; };
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(out, `${kind}${nth}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] }); const ended = new Promise((r) => ff.on('close', r));
  for (let n = 0; n < count; n += 1) if (!ff.stdin.write(frame(n))) await new Promise((r) => ff.stdin.once('drain', r)); ff.stdin.end(); if ((await ended) !== 0) process.exitCode = 1;
  // The strip: eight pictures of the turning, eight of the way down, the new one only.
  const parts = []; for (let k = 0; k < 16; k += 1) { const n = k < 8 ? k * 30 : TURN + Math.round(((k - 8) * (DOWN - 1)) / 7); const raw = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i += 1) { raw[i * 3] = now[n][i] & 255; raw[i * 3 + 1] = (now[n][i] >>> 8) & 255; raw[i * 3 + 2] = (now[n][i] >>> 16) & 255; } parts.push({ input: await sharp(raw, { raw: { width: S, height: S, channels: 3 } }).png().toBuffer(), left: (k % 4) * (S + 6), top: (k >> 2) * (S + 6) }); }
  await sharp({ create: { width: 4 * (S + 6), height: 4 * (S + 6), channels: 3, background: '#0b0d10' } }).composite(parts).png().toFile(path.join(out, `${kind}${nth}-strip.png`));
})();
