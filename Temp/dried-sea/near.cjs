// One square of ground looked straight down on, read at several finenesses side by side.  node Temp/dried-sea/near.cjs out.png --id s203p0 --back 0.24 --half 0.03 --fps 0.0012,0.0006,0.0003,0.0001
const D = require('./lib.cjs');
D.switchOn();
const sharp = require('sharp');
const { load, paletteOf, worldOf } = require('../terrain-readable/lib.cjs');
const { placeBy } = require('./look.cjs');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; };
(async () => {
  const L = load(), pal = paletteOf(L), { w } = worldOf(L, null, 0, arg('id', 's203p0')), M = 500, T = L.T.TONES;
  const ink = L.READ.fourInks(w, L.PAL.huedPaletteOf(w, pal, { world: pal.coral, sun: pal.vellum }, true), L.HUE.hueOf(w), L.READ.kindsOn(w), pal, pal.white);
  const { g } = placeBy(L, w, Number(arg('back', 0.24)), Number(arg('turn', 0))), half = Number(arg('half', 0.03)), at = D.square(g, half, M), pics = [];
  for (const fp of arg('fps', '0.0012,0.0006,0.0003,0.0001').split(',').map(Number)) {
    const px = Buffer.alloc(M * M * 3);
    for (let i = 0; i < M * M; i += 1) { const v = ink[D.kindAt(L, w, at(i % M, (i / M) | 0), fp)[0] * T + 2]; px.set([v & 255, (v >>> 8) & 255, (v >>> 16) & 255], i * 3); }
    pics.push(await sharp(px, { raw: { width: M, height: M, channels: 3 } }).png().toBuffer());
  }
  await sharp({ create: { width: 2 * M + 6, height: Math.ceil(pics.length / 2) * (M + 6), channels: 3, background: '#fff' } }).composite(pics.map((input, i) => ({ input, left: (i % 2) * (M + 6), top: (i >> 1) * (M + 6) }))).png().toFile(process.argv[2]);
})();
