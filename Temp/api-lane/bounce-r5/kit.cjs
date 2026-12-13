// The small drawing kit for the GALAXY-LIFE sheets (prototype, never shipped): a pixel buffer, a 3 by 5 font, shapes, a PNG writer.
const fs = require('node:fs');
const zlib = require('node:zlib');

const G = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111',
  M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101',
  S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
  Y: '101101010010010', Z: '111001010100111', 0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110',
  4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110',
  ' ': '000000000000000', '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '-': '000000111000000', '/': '001001010100100',
  '(': '010100100100010', ')': '010001001001010', '+': '000010111010000', '=': '000111000111000', '>': '100010001010100', '<': '001010100010001',
  "'": '010010000000000', '?': '110001010000010', '!': '010010010000010', '%': '101001010100101', x: '000101010101000', '·': '000000010000000',
};

function canvas(w, h, bg) {
  const px = new Uint8Array(w * h * 3);
  for (let i = 0; i < w * h; i += 1) px.set(bg, i * 3);
  const put = (x, y, c) => {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    px[(y * w + x) * 3] = c[0];
    px[(y * w + x) * 3 + 1] = c[1];
    px[(y * w + x) * 3 + 2] = c[2];
  };
  const get = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? [0, 0, 0] : [px[(y * w + x) * 3], px[(y * w + x) * 3 + 1], px[(y * w + x) * 3 + 2]]);
  const rect = (x0, y0, ww, hh, c) => { for (let y = 0; y < hh; y += 1) for (let x = 0; x < ww; x += 1) put(x0 + x, y0 + y, c); };
  const frame = (x0, y0, ww, hh, c) => {
    for (let x = 0; x < ww; x += 1) { put(x0 + x, y0, c); put(x0 + x, y0 + hh - 1, c); }
    for (let y = 0; y < hh; y += 1) { put(x0, y0 + y, c); put(x0 + ww - 1, y0 + y, c); }
  };
  const text = (x0, y0, label, c, s = 2) => {
    let x = x0;
    for (const ch of String(label).toUpperCase()) {
      const gl = G[ch] ?? G['?'];
      for (let r = 0; r < 5; r += 1) for (let q = 0; q < 3; q += 1) if (gl[r * 3 + q] === '1') rect(x + q * s, y0 + r * s, s, s, c);
      x += 4 * s;
    }
    return x;
  };
  const width = (label, s = 2) => String(label).length * 4 * s;
  const line = (x0, y0, x1, y1, c, dot = 1) => {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0)));
    for (let i = 0; i <= n; i += 1) if (i % dot === 0) put(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
  };
  const png = (file) => {
    const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
    const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
    const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const body = Buffer.concat([Buffer.from(t), d]); const k = Buffer.alloc(4); k.writeUInt32BE(crc(body)); return Buffer.concat([l, body, k]); };
    const raw = Buffer.alloc((w * 3 + 1) * h);
    for (let y = 0; y < h; y += 1) Buffer.from(px.buffer, y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
    const head = Buffer.alloc(13);
    head.writeUInt32BE(w, 0);
    head.writeUInt32BE(h, 4);
    head[8] = 8;
    head[9] = 2;
    fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  };
  return { w, h, px, put, get, rect, frame, text, width, line, png };
}
module.exports = { canvas };
