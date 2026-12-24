/* ONE SUN GOING DOWN UNDER DEEP AIR, seen toward it, as visitors have the ground (READ off): the evening off above, on below, from 25 degrees to 3 under, every two. And in numbers the sky's light (of 255): all of it, near the sun, far from it.
   node Temp/SECOND-SUNS/sunset-look.cjs <out.png> [depth 1]   The view is check-starfield-terrain's SUNSET: a mild world, 1.01 radii, over (0.3, 0.5, 0.81). */
'use strict';
const sharp = require('sharp'), { load, fly } = require('../terrain-readable/lib.cjs');
const [out, deep] = process.argv.slice(2), depth = Number(deep ?? 1), [W, H] = [320, 180];
const un = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const light = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
(async () => {
  const L = load(), g = un([0.3, 0.5, 0.81]), over = { g, t: un(cross(g, [0, 0, 1])) }, tiles = [], ups = Array.from({ length: 15 }, (_, k) => 25 - 2 * k), COLS = 5;
  const label = (text) => Buffer.from(`<svg width="${W}" height="20"><rect width="100%" height="100%" fill="#000"/><text x="6" y="15" font-family="monospace" font-size="13" fill="#fff">${text}</text></svg>`);
  for (const [row, on] of [false, true].entries()) for (const [k, up] of ups.entries()) {
    L.Air.EVENING.on = on; L.FIN.READ.on = false; L.T.SKYCOVER.depth = depth;
    const e = (up * Math.PI) / 180; let px = null, probe = null;
    fly(L, { kind: 'temperate', path: 'still', away: 1.01, frames: 10, W, H, over, clouds: false, user: 0, suns: (_n, at) => ({ first: at.g.map((v, i) => v * Math.sin(e) + at.t[i] * Math.cos(e)) }) }, (f) => { px = f.px.slice(); probe = { at: { ...f.probe.PROBE_AT }, biome: Uint8Array.from(f.probe.sBiome) }; });
    const { GW, SN } = probe.at, focal = Math.max(W, H) * 0.55, sums = { all: [0, 0], near: [0, 0], far: [0, 0] };
    // (Where the sun is on the picture: ahead, so much higher than the horizon, which lies lower than level by the dip.)
    let line = H; for (let y = 0; y < H; y += 1) { const s = Math.floor(y / SN) * GW + Math.floor(W / 2 / SN); if (probe.biome[s] !== 255) { line = y; break; } }
    const sunY = line - Math.tan(e + Math.acos(1 / 1.01)) * focal;
    for (let y = 0; y < line - 2; y += 1) for (let x = 0; x < W; x += 1) {
      const s = Math.floor(y / SN) * GW + Math.floor(x / SN); if (probe.biome[s] !== 255) continue;
      const l = light(px[y * W + x]), from = (Math.atan(Math.hypot(x - W / 2, y - sunY) / focal) * 180) / Math.PI;
      for (const key of from < 12 ? ['all', 'near'] : from > 28 ? ['all', 'far'] : ['all']) { sums[key][0] += l; sums[key][1] += 1; }
    }
    const mean = (key) => (sums[key][0] / Math.max(1, sums[key][1])).toFixed(1);
    console.log(`SUNSET ${on ? 'on ' : 'off'} ${String(up).padStart(3)} degrees: all ${mean('all')}, near the sun ${mean('near')}, far from it ${mean('far')}`);
    const b = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i += 1) { const c = px[i]; b[i * 3] = c & 255; b[i * 3 + 1] = (c >>> 8) & 255; b[i * 3 + 2] = (c >>> 16) & 255; }
    const [left, top] = [(k % COLS) * (W + 4), Math.floor(k / COLS) * 2 * (H + 24) + row * (H + 24)];
    tiles.push({ input: label(`${up} up, evening ${on ? 'ON' : 'off'}: ${mean('all')}`), left, top }, { input: await sharp(b, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), left, top: top + 20 });
  }
  await sharp({ create: { width: COLS * (W + 4), height: 3 * 2 * (H + 24), channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toFile(out);
})();
