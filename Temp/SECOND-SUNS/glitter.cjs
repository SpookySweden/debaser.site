/* THE SUN'S PATH ON THE SEA under the evening's sky, a commit's (left) beside this tree's (right), with a sun 24, 12, 6 and 2 degrees up ahead, on visitors' ground (READ off): node Temp/SECOND-SUNS/glitter.cjs <commit> <out.png> */
'use strict';
const sharp = require('sharp'), { load, fly } = require('../terrain-readable/lib.cjs');
const [rev, out] = process.argv.slice(2), [W, H] = [480, 270];
(async () => {
  const codes = [load({ rev }), load()], tiles = [];
  for (const [row, up] of [24, 12, 6, 2].entries()) {
    const seen = [];
    for (const [col, L] of codes.entries()) {
      L.Air.EVENING.on = true;
      L.FIN.READ.on = false;
      L.T.SKYCOVER.depth = 0.7;
      let px = null;
      const e = (up * Math.PI) / 180;
      fly(L, { kind: 'ocean', path: 'still', away: 1.006, frames: 14, W, H, clouds: true, user: 0.05, suns: (_n, { g, t }) => ({ first: g.map((v, i) => v * Math.sin(e) + t[i] * Math.cos(e)) }) }, (f) => { px = f.px.slice(); });
      seen.push(px);
      const b = Buffer.alloc(W * H * 3);
      for (let i = 0; i < W * H; i += 1) { b[i * 3] = px[i] & 255; b[i * 3 + 1] = (px[i] >>> 8) & 255; b[i * 3 + 2] = (px[i] >>> 16) & 255; }
      tiles.push({ input: await sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * 2, H * 2, { kernel: 'nearest' }).png().toBuffer(), left: col * (W * 2 + 4), top: row * (H * 2 + 4) });
    }
    console.log(`GLITTER ${up} up: ${seen[0].reduce((n, c, i) => n + Number(c !== seen[1][i]), 0)} cells other`);
  }
  await sharp({ create: { width: 2 * (W * 2 + 4), height: 4 * (H * 2 + 4), channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
})();
