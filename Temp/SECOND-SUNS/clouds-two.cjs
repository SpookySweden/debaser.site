/* CLOUDS UNDER TWO SUNS, a commit's (left) beside this tree's (right): node Temp/SECOND-SUNS/clouds-two.cjs <commit> <out.png>. Rows: a red sun low and a yellow one higher; the other way round; an orange and a hot one; and the first on visitors' ground (READ off). */
'use strict';
const sharp = require('sharp'), { load, fly, paletteOf } = require('../terrain-readable/lib.cjs');
const [rev, out] = process.argv.slice(2), [W, H] = [480, 270];
const ROWS = [['red low, yellow higher', 0.03, 0.42, true], ['yellow low, red higher', 0.42, 0.03, true], ['orange low, hot higher', 0.2, 0.95, true], ['red low, yellow higher, READ off', 0.03, 0.42, false]];
(async () => {
  const codes = [load({ rev }), load()], tiles = [];
  for (const [row, [name, h1, h2, readable]] of ROWS.entries()) {
    const seen = codes.map((L) => {
      L.Air.EVENING.on = true;
      L.FIN.READ.on = readable;
      L.T.SKYCOVER.depth = 0.7;
      const pal = L.dyes.SUN_HEAT.map((n) => paletteOf(L, true)[n]), ink = (h) => pal[Math.min(pal.length - 1, Math.floor(h * pal.length))];
      const way = ({ g, t, right }, up, round) => { const [e, a] = [(up * Math.PI) / 180, (round * Math.PI) / 180]; return g.map((v, i) => v * Math.sin(e) + (t[i] * Math.cos(a) + right[i] * Math.sin(a)) * Math.cos(e)); };
      let px = null;
      fly(L, { kind: 'ocean', path: 'still', away: 1.006, frames: 14, W, H, clouds: true, user: 0, sunInk: ink(h1), suns: (_n, at) => { const [x, y, z] = way(at, 22, 25); return { first: way(at, 5, -25), second: { x, y, z, lit1: 1, lit2: 1, ink: ink(h2), heats: [h1, h2] } }; } }, (f) => { px = f.px.slice(); });
      return px;
    });
    const greens = seen.map((px) => px.reduce((n, c) => { const [r, g, b] = [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]; return n + Number(g > Math.max(r, b) + 12); }, 0));
    console.log(`CLOUDS ${name}: ${seen[0].reduce((n, c, i) => n + Number(c !== seen[1][i]), 0)} cells other; green cells ${greens[0]} before, ${greens[1]} new`);
    for (const [col, px] of seen.entries()) {
      const b = Buffer.alloc(W * H * 3);
      for (let i = 0; i < W * H; i += 1) { b[i * 3] = px[i] & 255; b[i * 3 + 1] = (px[i] >>> 8) & 255; b[i * 3 + 2] = (px[i] >>> 16) & 255; }
      tiles.push({ input: await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toBuffer(), left: col * (W * 2 + 4), top: row * (H * 2 + 4) });
    }
  }
  await sharp({ create: { width: 2 * (W * 2 + 4), height: ROWS.length * (H * 2 + 4), channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toFile(out);
})();
