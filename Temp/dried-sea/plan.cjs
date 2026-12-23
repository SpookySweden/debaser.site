// The pans looked straight down on: each world whole, then two closer squares.  node Temp/dried-sea/plan.cjs out.png [--worlds 0,3] [--halves 1.02,0.3,0.07,0.015]
const D = require('./lib.cjs');
D.switchOn();
const sharp = require('sharp');
const { load, paletteOf } = require('../terrain-readable/lib.cjs');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
(async () => {
  const L = load(), pal = paletteOf(L), M = Number(arg('size', 700)), T = L.T.TONES;
  const all = D.saltWorlds(L), halves = arg('halves', '1.02,0.3,0.07').split(',').map(Number), pics = [];
  for (const k of arg('worlds', '0,3').split(',').map(Number)) {
    const { w, id } = all[k];
    const ink = L.READ.fourInks(w, L.PAL.huedPaletteOf(w, pal, { world: pal.mint, sun: pal.vellum }, true), L.HUE.hueOf(w), L.READ.kindsOn(w), pal, pal.white);
    const c = D.shoreOf(L, w);
    console.log(k, id, 'pans', JSON.stringify(Array.from({ length: 6 }, (_, n) => Array.from(w.dry.slice(n * 7 + 3, n * 7 + 7), (v) => +v.toFixed(2)))));
    for (const half of halves) {
      const px = Buffer.alloc(M * M * 3), at = D.square(c, half, M), l = Math.hypot(c[0], c[2]), e = [c[2] / l, 0, -c[0] / l], u = [c[1] * e[2], c[2] * e[0] - c[0] * e[2], -c[1] * e[0]];
      const fp = (2 * half) / M;
      for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
        let q;
        if (half > 0.9) { const a = (((x + 0.5) / M) * 2 - 1) * half, b = (((y + 0.5) / M) * 2 - 1) * half, z = 1 - a * a - b * b; if (z <= 0) continue; q = c.map((v, m) => v * Math.sqrt(z) + e[m] * a + u[m] * b); } else q = at(x, y);
        const kind = D.kindAt(L, w, q, half > 0.9 ? fp : fp)[0], v = ink[kind * T + 2];
        px.set([v & 255, (v >>> 8) & 255, (v >>> 16) & 255], (y * M + x) * 3);
      }
      pics.push(await sharp(px, { raw: { width: M, height: M, channels: 3 } }).png().toBuffer());
    }
  }
  const n = halves.length;
  await sharp({ create: { width: n * (M + 8), height: Math.ceil(pics.length / n) * (M + 8), channels: 3, background: '#000' } }).composite(pics.map((input, i) => ({ input, left: (i % n) * (M + 8), top: Math.floor(i / n) * (M + 8) }))).png().toFile(process.argv[2]);
})();
