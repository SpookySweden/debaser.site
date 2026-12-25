// Reads and writes 8-bit PNG with nothing but node. read(file) -> {w,h,px: RGB bytes}; write(file, w, h, rgb)
const fs = require('fs'), zlib = require('zlib');
function read(file) {
  const b = fs.readFileSync(file); let at = 8, w, h, kind, parts = [], pal;
  while (at < b.length) {
    const n = b.readUInt32BE(at), t = b.toString('latin1', at + 4, at + 8), d = b.subarray(at + 8, at + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); if (d[8] !== 8 || d[12]) throw Error('8 bit, not interlaced only'); kind = d[9]; }
    if (t === 'PLTE') pal = d;
    if (t === 'IDAT') parts.push(d);
    at += 12 + n;
  }
  const c = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[kind], raw = zlib.inflateSync(Buffer.concat(parts)), row = w * c;
  const o = Buffer.alloc(row * h);
  for (let y = 0, p = 0; y < h; y++) {
    const f = raw[p++];
    for (let x = 0; x < row; x++, p++) {
      const i = y * row + x, a = x >= c ? o[i - c] : 0, u = y ? o[i - row] : 0, q = x >= c && y ? o[i - row - c] : 0;
      let v = 0;
      if (f === 1) v = a; else if (f === 2) v = u; else if (f === 3) v = (a + u) >> 1;
      else if (f === 4) { const s = a + u - q, A = Math.abs(s - a), U = Math.abs(s - u), Q = Math.abs(s - q); v = A <= U && A <= Q ? a : U <= Q ? u : q; }
      o[i] = raw[p] + v;
    }
  }
  const px = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++)
    px[i * 3 + k] = kind === 3 ? pal[o[i] * 3 + k] : c < 3 ? o[i * c] : o[i * c + k];
  return { w, h, px };
}
function write(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const bit = (t, d) => { const o = Buffer.alloc(d.length + 12); o.writeUInt32BE(d.length); o.write(t, 4, 'latin1'); d.copy(o, 8); o.writeUInt32BE(zlib.crc32(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bit('IHDR', hd), bit('IDAT', zlib.deflateSync(raw, { level: 9 })), bit('IEND', Buffer.alloc(0))]));
}
module.exports = { read, write };
