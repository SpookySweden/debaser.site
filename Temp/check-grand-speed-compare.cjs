/*
 * GRAND SPEED, before against after (the frames check-grand-speed-bench.cjs kept): per stage, how many cells differ and by how much
 * (the mean and the most, over the colour channels, 0-255), and a strip of PNGs: before above, after below, each of the five
 * stages at share 0.25, and the difference (brightened) in a third row.
 *   node Temp/check-grand-speed-compare.cjs <before tag> <after tag> [strip.png]
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const [W, H] = [640, 360];
const [before, after, out] = [process.argv[2], process.argv[3], process.argv[4]];
const load = (tag, share, stage) => new Uint32Array(new Uint8Array(fs.readFileSync(path.join(__dirname, `gs-${tag}-${share}-${stage}.bin`))).buffer);
const crc = (() => {
  const t = new Uint32Array(256).map((_, n) => {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  return (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = t[(c ^ b) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
})();
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
};
const png = (rgb, w, h) => {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  head.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
// (Pixels are 0xAABBGGRR: engine.pixel packs little-endian R, G, B.)
const channels = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const SCALE = 0.5;
const [cw, ch] = [Math.floor(W * SCALE), Math.floor(H * SCALE)];
const rows = 3;
const strip = Buffer.alloc(cw * 5 * ch * rows * 3);
let allMean = 0;
for (let stage = 0; stage < 5; stage += 1) {
  const [a, b] = [load(before, '025', stage), load(after, '025', stage)];
  let [sum, most, cells] = [0, 0, 0];
  for (let i = 0; i < W * H; i += 1) {
    if (a[i] === b[i]) continue;
    cells += 1;
    const [p, q] = [channels(a[i]), channels(b[i])];
    const d = (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2])) / 3;
    sum += d;
    most = Math.max(most, d);
  }
  const mean = sum / (W * H);
  allMean += mean / 5;
  console.log(`stage ${stage}: ${cells} of ${W * H} cells differ (${((cells / (W * H)) * 100).toFixed(3)}%), mean per cell ${mean.toFixed(4)}, most ${most.toFixed(0)} (of 255)`);
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      const i = Math.floor(y / SCALE) * W + Math.floor(x / SCALE);
      const [p, q] = [channels(a[i]), channels(b[i])];
      for (let row = 0; row < rows; row += 1) {
        const o = ((row * ch + y) * cw * 5 + stage * cw + x) * 3;
        const v = row === 0 ? p : row === 1 ? q : p.map((c, k) => Math.min(255, Math.abs(c - q[k]) * 4));
        strip[o] = v[0];
        strip[o + 1] = v[1];
        strip[o + 2] = v[2];
      }
    }
  }
}
console.log(`mean over the five stages: ${allMean.toFixed(4)} per cell`);
if (out) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, png(strip, cw * 5, ch * rows));
  console.log(`strip written: ${out}`);
}
