// Reads and writes 8-bit PNG with nothing but node: { w, h, d } with d = rgb bytes.
const zlib = require("zlib"), fs = require("fs");
function read(file) {
  const b = fs.readFileSync(file); let p = 8, w = 0, h = 0, type = 0, pal = null; const parts = [];
  while (p < b.length) {
    const n = b.readUInt32BE(p), t = b.toString("latin1", p + 4, p + 8), at = p + 8;
    if (t === "IHDR") { w = b.readUInt32BE(at); h = b.readUInt32BE(at + 4); type = b[at + 9]; if (b[at + 8] !== 8 || b[at + 12]) throw new Error("only 8 bit, not interlaced: " + file); }
    if (t === "PLTE") pal = b.subarray(at, at + n);
    if (t === "IDAT") parts.push(b.subarray(at, at + n));
    p = at + n + 4;
  }
  const c = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type], raw = zlib.inflateSync(Buffer.concat(parts)), s = w * c, o = Buffer.alloc(s * h), d = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (s + 1)];
    for (let x = 0; x < s; x++) {
      const v = raw[y * (s + 1) + 1 + x], l = x >= c ? o[y * s + x - c] : 0, u = y ? o[(y - 1) * s + x] : 0, q = x >= c && y ? o[(y - 1) * s + x - c] : 0;
      let a = 0;
      if (f === 1) a = l; else if (f === 2) a = u; else if (f === 3) a = (l + u) >> 1;
      else if (f === 4) { const e = l + u - q, i = Math.abs(e - l), j = Math.abs(e - u), k = Math.abs(e - q); a = i <= j && i <= k ? l : j <= k ? u : q; }
      o[y * s + x] = v + a;
    }
  }
  for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) d[i * 3 + k] = type === 3 ? pal[o[i] * 3 + k] : c < 3 ? o[i * c] : o[i * c + k];
  return { w, h, d };
}
const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const v of b) c = TABLE[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
function chunk(t, d) { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(t, 4, "latin1"); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, d.length + 8)), d.length + 8); return b; }
function write(file, { w, h, d }) {
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(d.buffer, d.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const i = Buffer.alloc(13); i.writeUInt32BE(w, 0); i.writeUInt32BE(h, 4); i[8] = 8; i[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", i), chunk("IDAT", zlib.deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]));
}
const cut = (p, x0, y0, w, h) => { const d = Buffer.alloc(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) { const X = x + x0, Y = y + y0; d[(y * w + x) * 3 + k] = X >= 0 && Y >= 0 && X < p.w && Y < p.h ? p.d[(Y * p.w + X) * 3 + k] : 0; } return { w, h, d }; };
const scale = (p, n) => { const w = p.w * n, h = p.h * n, d = Buffer.alloc(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.d.copy(d, (y * w + x) * 3, (((y / n) | 0) * p.w + ((x / n) | 0)) * 3, (((y / n) | 0) * p.w + ((x / n) | 0)) * 3 + 3); return { w, h, d }; };
const small = (p, n) => { const w = (p.w / n) | 0, h = (p.h / n) | 0, d = Buffer.alloc(w * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) d[(y * w + x) * 3 + k] = p.d[(y * n * p.w + x * n) * 3 + k]; return { w, h, d }; };
function sheet(rows, gap = 8) {
  const w = Math.max(...rows.map((r) => r.reduce((a, p) => a + p.w + gap, -gap))), h = rows.reduce((a, r) => a + Math.max(...r.map((p) => p.h)) + gap, -gap), d = Buffer.alloc(w * h * 3, 255); let y = 0;
  for (const r of rows) { let x = 0; for (const p of r) { for (let j = 0; j < p.h; j++) p.d.copy(d, ((y + j) * w + x) * 3, j * p.w * 3, (j + 1) * p.w * 3); x += p.w + gap; } y += Math.max(...r.map((p) => p.h)) + gap; }
  return { w, h, d };
}
module.exports = { read, write, cut, scale, small, sheet };
