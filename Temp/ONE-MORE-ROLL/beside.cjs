/* PICTURES SIDE BY SIDE, each whole and unchanged, a thin line between: node Temp/ONE-MORE-ROLL/beside.cjs <out.png> <columns> <pictures ...> [--crop x,y,w,h: the same piece of each] [--by 1: so many times larger, cell for cell] */
'use strict';
const sharp = require('sharp'), args = process.argv.slice(2), take = (n) => { const i = args.indexOf(`--${n}`); return i < 0 ? null : args.splice(i, 2)[1]; }, crop = take('crop'), by = Number(take('by') ?? 1), [out, cols, ...files] = args;
(async () => {
  const cut = crop === null ? null : crop.split(',').map(Number), its = await Promise.all(files.map(async (f) => { let s = sharp(f).removeAlpha(); if (cut) s = s.extract({ left: cut[0], top: cut[1], width: cut[2], height: cut[3] }); if (by !== 1) { const m = cut ? { width: cut[2], height: cut[3] } : await sharp(f).metadata(); s = sharp(await s.png().toBuffer()).resize(m.width * by, m.height * by, { kernel: 'nearest' }); } return s.png().toBuffer({ resolveWithObject: true }); }));
  const w = Math.max(...its.map((q) => q.info.width)), h = Math.max(...its.map((q) => q.info.height)), n = Number(cols), rows = Math.ceil(its.length / n), gap = 6;
  await sharp({ create: { width: w * n + gap * (n - 1), height: h * rows + gap * (rows - 1), channels: 3, background: '#333333' } }).composite(its.map((q, i) => ({ input: q.data, left: (i % n) * (w + gap), top: Math.floor(i / n) * (h + gap) }))).png({ compressionLevel: 9, palette: true }).toFile(out); console.log(out);
})();
