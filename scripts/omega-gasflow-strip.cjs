/**
 * LIVING SKY part 7's filmed strip: a top-down slice (3,000 x 1,500 units) of a cloud you are in. Frames 1-3: the threads stream
 * along the arm (to the right) at 0, 8 and 16 s, the camera still (the two-phase flow of `starfieldplus/gasflow.ts`, a smooth
 * key of the sample's place). Frames 4-6: you fly 600 units right through it (the white dot is you) and the clear air trails
 * behind: at 1 s after you stop, 4 s, and 8 s (filled in). The gas is a stand-in value noise, not `nebulae.ts`'s.
 * Run: node scripts/omega-gasflow-strip.cjs [out.png]
 */
const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');
const out = process.argv[2] || 'I:/DEBASER/sessions/handovers/living-sky-gasflow-strip.png';
const W = 360, H = 180, GAP = 6, COLS = 2, ROWS = 3, UNIT = 3000 / W;
const Wd = COLS * W + (COLS + 1) * GAP, Hd = ROWS * H + (ROWS + 1) * GAP;
const px = Buffer.alloc(Wd * Hd * 3);
for (let i = 0; i < Wd * Hd; i += 1) { px[i * 3] = 8; px[i * 3 + 1] = 8; px[i * 3 + 2] = 16; }
const put = (x, y, c) => { const i = (y * Wd + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010', K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010', P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010', U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010', Z: '111001010100111',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001', 5: '111100110001110', 6: '011100111101111', 7: '111001010010010', 8: '111101111101111', 9: '111101111001110', '.': '000000000000010', ' ': '000000000000000',
};
const text = (x0, y0, label, c) => {
  let x = x0;
  for (const ch of label.toUpperCase()) {
    const g = FONT[ch] || FONT[' '];
    for (let r = 0; r < 5; r += 1) for (let q = 0; q < 3; q += 1) if (g[r * 3 + q] === '1') for (let dy = 0; dy < 2; dy += 1) for (let dx = 0; dx < 2; dx += 1) put(x + q * 2 + dx, y0 + r * 2 + dy, c);
    x += 8;
  }
};
const hash = (x, y) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const vnoise = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1); return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy; };
// The gas: an oval cloud with threads (0 to 1).
const F = require('../Temp/LIVING-SKY/wisps-load.cjs').GASFLOW;
const SIZE = 2600;
const keyAt = (x, y) => { const u = x / 1300 + 50, v = y / 1300 + 50; return vnoise(u, v); };
const gasBase = (x, y) => { const e = Math.hypot(x / 1300, y / 600); const edge = Math.max(0, 1 - e * e); return edge; };
const gasFlow = (x, y, t, moving) => {
  const fl = F.flowAt(t, keyAt(x, y), SIZE, moving);
  const read = (sx) => { const px = x - sx; return 0.6 * vnoise(px / 260 + 3, y / 260 + 7) + 0.4 * vnoise(px / 90 + 11, y / 90 + 5); };
  const n = fl.weightA * read(fl.shiftA) + fl.weightB * read(fl.shiftB);
  return Math.max(0, Math.min(1, (n - 0.3) * 1.8)) * gasBase(x, y);
};
const frames = [
  { label: 'STREAMING 0 S', t: 0 }, { label: 'STREAMING 8 S', t: 8 }, { label: 'STREAMING 16 S', t: 16 },
  { label: 'THE WAKE 1 S AFTER STOPPING', fly: 1 }, { label: 'THE WAKE 4 S AFTER', fly: 4 }, { label: 'THE WAKE 8 S AFTER: FILLED IN', fly: 8 },
];
const INK = [210, 110, 130];
frames.forEach((f, k) => {
  const x0 = GAP + (k % COLS) * (W + GAP), y0 = GAP + Math.floor(k / COLS) * (H + GAP);
  const wake = F.newWake();
  let cam = -300;
  if (f.fly !== undefined) {
    F.stepWake(wake, cam, 0, 0, 0.1, true);
    for (let i = 0; i < 60; i += 1) { cam += 10; F.stepWake(wake, cam, 0, 0, 0.1, true); }
    // Stopped: the camera is off in the cloud's far edge, so only the path flown is read (its own hollow is the caller's).
    for (let i = 0; i < f.fly * 10; i += 1) F.stepWake(wake, 4000, 0, 0, 0.1, true);
  }
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const x = (i - W / 2) * UNIT, y = (j - H / 2) * UNIT;
    let v = gasFlow(x, y, f.t !== undefined ? f.t : 3, true);
    if (f.fly !== undefined) v *= 1 - F.wakeClearAt(wake, x, y, 0, 400) * 0.9;
    v = Math.min(1, v * 0.9);
    put(x0 + i, y0 + j, [Math.min(255, 12 + INK[0] * v), Math.min(255, 12 + INK[1] * v), Math.min(255, 18 + INK[2] * v)]);
  }
  if (f.fly !== undefined) { const sx = Math.round(W / 2 + cam / UNIT); for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) if (Math.abs(dx) + Math.abs(dy) <= 3) put(x0 + Math.min(W - 3, sx) + dx, y0 + H / 2 + dy, [255, 255, 255]); }
  text(x0 + 6, y0 + 6, f.label, [225, 225, 235]);
});
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
const raw = Buffer.alloc((Wd * 3 + 1) * Hd);
for (let y = 0; y < Hd; y += 1) { raw[y * (Wd * 3 + 1)] = 0; px.copy(raw, y * (Wd * 3 + 1) + 1, y * Wd * 3, (y + 1) * Wd * 3); }
const head = Buffer.alloc(13); head.writeUInt32BE(Wd, 0); head.writeUInt32BE(Hd, 4); head[8] = 8; head[9] = 2;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('frames, left to right, top to bottom: ' + frames.map((f, k) => (k + 1) + ' ' + f.label).join(', '));
console.log('wrote ' + out);

