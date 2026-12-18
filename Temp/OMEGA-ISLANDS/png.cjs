/** Writes RGBA (ABGR Uint32) frames side by side into a PNG, scaled up `k` times. Shared by the GRAND ARMS-2 strips. */
const fs = require('node:fs');
const zlib = require('node:zlib');
const crcOf = (() => {
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) { let c = i; for (let j = 0; j < 8; j += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; }
  return (buf) => { let c = 0xffffffff; for (const b of buf) c = t[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
})();
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crcOf(td));
  return Buffer.concat([len, td, c]);
};
function writeStrip(file, frames, w, h, k = 1, gap = 6) {
  const W = (w * frames.length + gap * (frames.length - 1)) * k;
  const H = h * k;
  const raw = Buffer.alloc((W * 4 + 1) * H);
  for (let y = 0; y < H; y += 1) {
    raw[y * (W * 4 + 1)] = 0;
    for (let x = 0; x < W; x += 1) {
      const gx = Math.floor(x / k);
      const col = Math.floor(gx / (w + gap));
      const lx = gx - col * (w + gap);
      let p = 0xff302830;
      if (col < frames.length && lx < w) p = frames[col][Math.floor(y / k) * w + lx] >>> 0;
      const o = y * (W * 4 + 1) + 1 + x * 4;
      raw[o] = p & 255; raw[o + 1] = (p >>> 8) & 255; raw[o + 2] = (p >>> 16) & 255; raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
module.exports = { writeStrip };
