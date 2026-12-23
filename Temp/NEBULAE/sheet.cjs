/* Several pngs of one size to one sheet, scaled down, to look at together: node sheet.cjs out.png cols a.png b.png ... (our own png.cjs files only) */
const fs = require('node:fs'), zlib = require('node:zlib');
const { png } = require('./png.cjs');
const read = (f) => { const b = fs.readFileSync(f); const w = b.readUInt32BE(16), h = b.readUInt32BE(20); let o = 8; const parts = []; while (o < b.length) { const n = b.readUInt32BE(o), t = b.toString('latin1', o + 4, o + 8); if (t === 'IDAT') parts.push(b.subarray(o + 8, o + 8 + n)); o += 12 + n; } const raw = zlib.inflateSync(Buffer.concat(parts)); const px = new Uint32Array(w * h); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const q = y * (w * 3 + 1) + 1 + x * 3; px[y * w + x] = 0xff000000 | raw[q] | (raw[q + 1] << 8) | (raw[q + 2] << 16); } return { w, h, px }; };
const [out, cols, ...files] = process.argv.slice(2);
const all = files.map(read);
png(out, all.map((a) => a.px), Number(cols), all[0].w, all[0].h, 1);
