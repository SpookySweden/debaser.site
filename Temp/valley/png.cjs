// A picture (0xAABBGGRR a cell) written as a PNG, each cell `k` by `k`.
const zlib = require('node:zlib'), fs = require('node:fs');
const T = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = T[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const part = (name, data) => { const l = Buffer.alloc(4), e = Buffer.alloc(4), b = Buffer.concat([Buffer.from(name), data]); l.writeUInt32BE(data.length); e.writeUInt32BE(crc(b)); return Buffer.concat([l, b, e]); };
module.exports = function png(file, px, w, h, k = 1) {
  const W = w * k, raw = Buffer.alloc((W * 3 + 1) * h * k), head = Buffer.alloc(13);
  for (let y = 0; y < h; y += 1) { const at = y * k * (W * 3 + 1); for (let x = 0; x < W; x += 1) { const c = px[y * w + ((x / k) | 0)], q = at + 1 + x * 3; raw[q] = c & 255; raw[q + 1] = (c >>> 8) & 255; raw[q + 2] = (c >>> 16) & 255; } for (let n = 1; n < k; n += 1) raw.copy(raw, at + n * (W * 3 + 1), at, at + W * 3 + 1); }
  head.writeUInt32BE(W, 0); head.writeUInt32BE(h * k, 4); head[8] = 8; head[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', zlib.deflateSync(raw, { level: 6 })), part('IEND', Buffer.alloc(0))]));
};
