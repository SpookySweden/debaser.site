/**
 * LIVING SKY part 6's filmed strip: a slice through a cloud (3,000 x 1,500 units, a cell about 8 units) lit by suns, then a nova
 * going out through it. Pure arithmetic from `starfieldplus/gaslight.ts`; the gas is a plain value noise standing in for
 * `nebulae.ts`'s (an illustration of the light, not the site's drawing). Frame 1: a gold, a blue and a rose sun 500 apart, each
 * patch its own colour, blending between. Frames 2-6: a nova at the middle at 1.5, 3, 6 and 9 s (the shell), and 30 s (the glow).
 * Run: node scripts/omega-gaslight-strip.cjs [out.png]
 */
const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');
const { GASLIGHT: G } = require('../Temp/LIVING-SKY/wisps-load.cjs');
const out = process.argv[2] || 'I:/DEBASER/sessions/handovers/living-sky-gaslight-strip.png';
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
const gasAt = (x, y) => { const e = Math.hypot(x / 1300, y / 600); const edge = Math.max(0, 1 - e * e); const n = 0.6 * vnoise(x / 260 + 3, y / 260 + 7) + 0.4 * vnoise(x / 90 + 11, y / 90 + 5); return Math.max(0, Math.min(1, (n - 0.3) * 1.8)) * edge; };
const BASE = [210, 90, 120]; // the cloud's own rose ink
const SUNS = [{ x: -500, y: 0, z: 0, heat: 0.6, c: [255, 190, 70] }, { x: 0, y: -80, z: 0, heat: 0.7, c: [90, 150, 255] }, { x: 500, y: 40, z: 0, heat: 0.3, c: [255, 90, 110] }];
const mixc = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const NOVA = [150, 210, 255];
const frames = [
  { label: 'THREE SUNS IN ONE CLOUD', age: -1 },
  { label: 'NOVA 1.5 S', age: 1.5 },
  { label: 'NOVA 3 S', age: 3 },
  { label: 'NOVA 6 S', age: 6 },
  { label: 'NOVA 9 S: THE SHELL ENDS', age: 9 },
  { label: 'NOVA 30 S: THE GLOW', age: 30 },
];
const cloud = { kind: 'lit', x: 0, y: 0, z: 0, reach: 1300 };
frames.forEach((f, k) => {
  const x0 = GAP + (k % COLS) * (W + GAP), y0 = GAP + Math.floor(k / COLS) * (H + GAP);
  const set = G.pickSuns(cloud, SUNS, () => true);
  const sl = G.newSunLight(), na = G.newNovaAt();
  const novas = G.newNovas();
  if (f.age >= 0) { G.startNova(novas, 0, 0, 0, 0, true); G.stepNovas(novas, f.age); }
  const nsuns = f.age < 0 ? SUNS.length : 0;
  for (let j = 0; j < H; j += 1) for (let i = 0; i < W; i += 1) {
    const x = (i - W / 2) * UNIT, y = (j - H / 2) * UNIT;
    let g = gasAt(x, y);
    let c = BASE;
    if (nsuns > 0) {
      G.lightAt(set, x, y, 0, sl);
      let sc = [0, 0, 0];
      for (let q = 0; q < set.n; q += 1) { const s = SUNS[set.k[q]]; sc = [sc[0] + s.c[0] * sl.share[q], sc[1] + s.c[1] * sl.share[q], sc[2] + s.c[2] * sl.share[q]]; }
      c = mixc(BASE, sc, sl.amount);
      g *= 0.5 + sl.amount * 0.9;
    } else {
      G.novaAt(novas, x, y, 0, na);
      if (na.glow > 0) c = mixc(c, NOVA, na.glow);
      c = mixc(c, [255, 255, 255], na.white);
      g = Math.min(1, g * 0.55 * na.boost);
    }
    const v = Math.min(1, g);
    put(x0 + i, y0 + j, [Math.min(255, 12 + c[0] * v), Math.min(255, 12 + c[1] * v), Math.min(255, 18 + c[2] * v)]);
  }
  if (f.age < 0) for (const s of SUNS) { const sx = Math.round(W / 2 + s.x / UNIT), sy = Math.round(H / 2 + s.y / UNIT); for (let dy = -2; dy <= 2; dy += 1) for (let dx = -2; dx <= 2; dx += 1) if (Math.abs(dx) + Math.abs(dy) <= 3) put(x0 + sx + dx, y0 + sy + dy, [255, 255, 255]); }
  else { const sx = W / 2, sy = H / 2; for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) put(x0 + sx + dx, y0 + sy + dy, [255, 255, 255]); }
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
console.log('each frame: a top-down slice 3,000 x 1,500 units; white dots are suns / the nova; wrote ' + out);

