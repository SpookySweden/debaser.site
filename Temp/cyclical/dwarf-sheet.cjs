/**
 * The dwarfs' picture: the web at its widest from the real sim, as Luke sees it (600 by 323 cells, DETAIL HIGH, the signal theme's
 * ground), four panels: TODAY (the dwarfs off: main's picture) and the same sky at three moments 2 seconds apart. Squares kept square.
 * Run: node Temp/cyclical/dwarf-sheet.cjs <out.png> [share of the cycle, 0.45] [scale, 2] [crop x y w h, in cells]
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { loadLib, skyOf, W, H } = require('../check-dwarfs.cjs');

const out = process.argv[2];
const f = Number(process.argv[3] || 0.45);
const scale = Number(process.argv[4] || 2);
const [cx, cy, cw, ch] = process.argv.length > 8 ? process.argv.slice(5, 9).map(Number) : [0, 0, W, H];
const lib = loadLib();
const sky = skyOf(lib);
const from = sky.at(f);
const one = sky.start(from);
const ground = one.env.ground;
const panels = [];
for (let k = 0; k < 3; k += 1) {
  one.frame(from + k * 2000);
  if (k === 0) panels.push(['TODAY', Uint32Array.from(one.off)]);
  panels.push([`${k * 2} S`, Uint32Array.from(one.on)]);
}

const GLYPHS = { T: '111010010010010', O: '111101101101111', D: '110101101101110', A: '010101111101101', Y: '101101010010010', S: '011100010001110', 0: '111101101101111', 2: '110001010100111', 4: '101101111001001', ' ': '000000000000000' };
const gap = 8;
const head = 20;
const PW = cw * scale;
const PH = ch * scale + head;
const width = PW * 2 + gap * 3;
const height = PH * 2 + gap * 3;
const raw = Buffer.alloc((width * 3 + 1) * height, 40);
for (let y = 0; y < height; y += 1) raw[y * (width * 3 + 1)] = 0;
const put = (x, y, p) => {
  const o = y * (width * 3 + 1) + 1 + x * 3;
  raw[o] = p & 255;
  raw[o + 1] = (p >>> 8) & 255;
  raw[o + 2] = (p >>> 16) & 255;
};
panels.forEach(([label, pixels], k) => {
  const x0 = gap + (k % 2) * (PW + gap);
  const y0 = gap + (k >> 1) * (PH + gap);
  [...label].forEach((letter, n) => {
    const dots = GLYPHS[letter];
    for (let d = 0; d < 15; d += 1) if (dots[d] === '1') for (let q = 0; q < 9; q += 1) put(x0 + n * 12 + (d % 3) * 3 + (q % 3), y0 + Math.floor(d / 3) * 3 + Math.floor(q / 3), 0xffffff);
  });
  for (let y = 0; y < ch * scale; y += 1) {
    const row = (cy + Math.floor(y / scale)) * W + cx;
    for (let x = 0; x < PW; x += 1) put(x0 + x, y0 + head + y, pixels[row + Math.floor(x / scale)] || ground);
  }
});
const table = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const v of buf) c = table[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => {
  const size = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([size, body, sum]);
};
const top = Buffer.alloc(13);
top.writeUInt32BE(width, 0);
top.writeUInt32BE(height, 4);
top[8] = 8;
top[9] = 2;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', top), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log(`${out}: ${width} x ${height}, the web at ${f} of the cycle (minute ${(f * 60).toFixed(0)}), cells ${cx},${cy} ${cw} x ${ch}, ${scale} times; top left today, then 0, 2 and 4 seconds`);
