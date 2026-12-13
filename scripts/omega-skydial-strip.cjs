/**
 * LIVING SKY part 9 as the site draws it: HOME's galaxy from the same three places, with the SKY dial at SPARSE, at 50 (as it
 * comes) and at RICH: clouds, wisps, suns and far stars together, nothing moved. Run: node scripts/omega-skydial-strip.cjs [out.png]
 */
const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');
const kit = require('../Temp/omega-crowd/portrait-kit.cjs');
const out = process.argv[2] || 'I:/DEBASER/sessions/handovers/living-sky-skydial-strip.png';
const [W, H] = [640, 360];
const { world } = kit.galaxy('spiral', 1998, { home: true });
const GAP = 6, COLS = 3, ROWS = 3;
const Wd = COLS * W + (COLS + 1) * GAP, Hd = ROWS * H + (ROWS + 1) * GAP;
const px = Buffer.alloc(Wd * Hd * 3);
for (let i = 0; i < Wd * Hd; i += 1) { px[i * 3] = 40; px[i * 3 + 1] = 40; px[i * 3 + 2] = 48; }
const put = (x, y, c) => { const i = (y * Wd + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '(': '010100100100010', ')': '010001001001010', ' ': '000000000000000',
};
const text = (x0, y0, label, c) => {
  let x = x0;
  for (const ch of label.toUpperCase()) {
    const g = FONT[ch] || FONT[' '];
    for (let r = 0; r < 5; r += 1) for (let q = 0; q < 3; q += 1) if (g[r * 3 + q] === '1') for (let dy = 0; dy < 2; dy += 1) for (let dx = 0; dx < 2; dx += 1) put(x + q * 2 + dx, y0 + r * 2 + dy, c);
    x += 8;
  }
};
const SPOTS = [[40, 0.45], [40, 0.75], [150, 0.6]];
const DIALS = [[0, 'SKY SPARSE'], [50, 'SKY AT 50 (AS IT COMES)'], [100, 'SKY RICH']];
SPOTS.forEach(([k, p], row) => {
  DIALS.forEach(([sky, label], col) => {
    const values = kit.VALUES({ orbits: 0, sky });
    const { state, e } = kit.stateAt(world, W, H, values, k, p);
    kit.picture(state, values, W, H, e);
    const pixels = kit.picture(state, values, W, H, e);
    const x0 = GAP + col * (W + GAP);
    const y0 = GAP + row * (H + GAP);
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const c = pixels[y * W + x];
      put(x0 + x, y0 + y, c === 0 ? [0, 0, 0] : [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]);
    }
    text(x0 + 6, y0 + 6, label, [225, 225, 235]);
  });
});
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
const raw = Buffer.alloc((Wd * 3 + 1) * Hd);
for (let y = 0; y < Hd; y += 1) { raw[y * (Wd * 3 + 1)] = 0; px.copy(raw, y * (Wd * 3 + 1) + 1, y * Wd * 3, (y + 1) * Wd * 3); }
const head = Buffer.alloc(13); head.writeUInt32BE(Wd, 0); head.writeUInt32BE(Hd, 4); head[8] = 8; head[9] = 2;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('rows: three places in HOME; columns: SPARSE, 50, RICH; wrote ' + out);
