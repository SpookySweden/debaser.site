/* ONE SUN GOING DOWN, the sky's light ALL ROUND: by how far a piece of sky is from the sun, evening off and on, from 25 degrees to 9 under, a degree at a time; seen toward the sun, to the side and away from it (READ off, as visitors have it).
   node Temp/SECOND-SUNS/sunset-round.cjs <depth of air> [out.png: looking away, every two degrees] */
'use strict';
const sharp = require('sharp'), { load, fly } = require('../terrain-readable/lib.cjs');
const depth = Number(process.argv[2]), out = process.argv[3], [W, H] = [320, 180], BANDS = [[0, 30], [30, 60], [60, 90], [90, 120], [120, 181]];
const un = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const light = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
(async () => {
  const L = load(), g = un([0.3, 0.5, 0.81]), over = { g, t: un(cross(g, [0, 0, 1])) }, ups = Array.from({ length: 35 }, (_, k) => 25 - k), tiles = [];
  const table = {};
  for (const on of [false, true]) for (const up of ups) {
    const sums = BANDS.map(() => [0, 0]);
    for (const turn of [0, 90, 180]) {
      L.Air.EVENING.on = on; L.FIN.READ.on = false; L.T.SKYCOVER.depth = depth;
      const e = (up * Math.PI) / 180, a = (turn * Math.PI) / 180; let got = null, sun = null;
      // (The camera's own way ahead is taken from its picture: its rays as `fly` has them.)
      fly(L, { kind: 'temperate', path: 'still', away: 1.01, frames: 10, W, H, over, clouds: false, user: 0, suns: (_n, at) => { sun = { at: { g: [...at.g], t: [...at.t], right: [...at.right] }, way: at.g.map((v, i) => v * Math.sin(e) + (at.t[i] * Math.cos(a) + at.right[i] * Math.sin(a)) * Math.cos(e)) }; return { first: sun.way }; } }, (f) => { got = { px: f.px.slice(), at: { ...f.probe.PROBE_AT }, biome: Uint8Array.from(f.probe.sBiome) }; });
      const { GW, SN } = got.at, focal = Math.max(W, H) * 0.55, { g: up0, t, right } = sun.at;
      let line = H; for (let y = 0; y < H; y += 1) if (got.biome[Math.floor(y / SN) * GW + Math.floor(W / 2 / SN)] !== 255) { line = y; break; }
      // (The horizon at the middle stands so many cells under level: from there each cell's way.)
      const dip = Math.acos(1 / 1.01), tip = Math.atan((line - H / 2) / focal) - dip;
      for (let y = 0; y < line - 2; y += 1) for (let x = 0; x < W; x += 1) {
        if (got.biome[Math.floor(y / SN) * GW + Math.floor(x / SN)] !== 255) continue;
        const [u, v] = [(x + 0.5 - W / 2) / focal, (H / 2 - y - 0.5) / focal], [c, s] = [Math.cos(tip), Math.sin(tip)], ahead = c - v * s, high = v * c + s;
        const way = un(t.map((q, i) => q * ahead + right[i] * u + up0[i] * high)), from = (Math.acos(Math.max(-1, Math.min(1, dot(way, sun.way)))) * 180) / Math.PI, b = BANDS.findIndex(([lo, hi]) => from >= lo && from < hi);
        sums[b][0] += light(got.px[y * W + x]); sums[b][1] += 1;
      }
      if (out && turn === 180 && up % 2 !== 0 && up >= -9) { const buf = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i += 1) { const q = got.px[i]; buf[i * 3] = q & 255; buf[i * 3 + 1] = (q >>> 8) & 255; buf[i * 3 + 2] = (q >>> 16) & 255; } const k = (25 - up) / 2; tiles.push({ input: await sharp(buf, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), left: (k % 6) * (W + 4), top: Math.floor(k / 6) * 2 * (H + 4) + (on ? H + 4 : 0) }); }
    }
    table[`${on}/${up}`] = sums.map(([l, n]) => (n > 200 ? l / n : NaN));
  }
  console.log(`ROUND air ${depth}: the sky's light by degrees from the sun (${BANDS.map((b) => b.join('-')).join(', ')})`);
  for (const on of [false, true]) {
    for (const up of ups) if (up % 2 !== 0) console.log(`ROUND air ${depth} ${on ? 'on ' : 'off'} ${String(up).padStart(3)}: ${table[`${on}/${up}`].map((v) => v.toFixed(1).padStart(6)).join(' ')}`);
    BANDS.forEach((band, b) => { let [least, rise, at, step, was] = [Infinity, 0, 0, 0, NaN]; for (const up of ups) { const v = table[`${on}/${up}`][b]; if (Number.isNaN(v)) continue; if (v - least > rise) [rise, at] = [v - least, up]; least = Math.min(least, v); if (!Number.isNaN(was)) step = Math.max(step, v - was); was = v; } console.log(`RISE air ${depth} ${on ? 'on ' : 'off'} ${band.join('-')} degrees from the sun: ${rise.toFixed(1)} in all (at ${at}), ${step.toFixed(2)} at most from one degree to the next`); });
  }
  if (out) await sharp({ create: { width: 6 * (W + 4), height: 6 * (H + 4), channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toFile(out);
})();
