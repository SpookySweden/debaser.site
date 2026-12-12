/**
 * LIVING SKY part 3's filmed strip: the whole sky (every direction, east-west across, up-down down: the turn all round the plane
 * is the middle line) from six places - the heart's court, an arm, a gap, the edge, above the disc, a void dwarf. Plain dots, each
 * lit far star one cell, its brightness the star's own light x its brightness, its colour its heat moved by the table's young share
 * (blue-white young, gold old; the heat list as an illustration, not the site's inks). It reads `starfieldplus/starsky.ts` and
 * `cyclical/field.ts` and nothing else; no browser.
 * Run: node scripts/omega-starsky-strip.cjs [out.png]
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { STARSKY: S, FIELD, LAYOUT } = require('../Temp/LIVING-SKY/wisps-load.cjs');

const out = process.argv[2] || 'I:/DEBASER/sessions/handovers/living-sky-starsky-strip.png';
const R = LAYOUT.RADIUS.spiral, RD = LAYOUT.RADIUS.dwarf, N = 7200;
let a = 12345;
const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const dirs = new Float64Array(N * 3), tone = new Float64Array(N);
for (let n = 0; n < N; n += 1) { const z = rnd() * 2 - 1, p = rnd() * Math.PI * 2, r = Math.sqrt(1 - z * z); dirs[n * 3] = r * Math.cos(p); dirs[n * 3 + 1] = z; dirs[n * 3 + 2] = r * Math.sin(p); tone[n] = rnd(); }
const HEAT_OF = [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5];
const RAMP = [[150, 190, 255], [245, 245, 255], [240, 232, 205], [250, 212, 112], [245, 150, 72], [240, 118, 100]];
const colour = (n, tint) => { const h = Math.max(0, Math.min(5, HEAT_OF[Math.floor(((tone[n] * 7.31) % 1) * HEAT_OF.length)] + tint * 5)); const i = Math.min(4, Math.floor(h)), f = h - i; return RAMP[i].map((c, k) => c + (RAMP[i + 1][k] - c) * f); };

const spiral = FIELD.fieldFor('spiral', 1998, R, 'young');
const dwarf = FIELD.fieldFor('dwarf', 5, RD, 'young');
// A gap: the least gas of the places 0.5R round the disc.
let gap = 0, least = 9;
for (let q = 0; q < 360; q += 1) { const ang = (q / 360) * Math.PI * 2; const g = spiral.at(Math.cos(ang) * 0.5 * R, 0, Math.sin(ang) * 0.5 * R).gas; if (g < least) { least = g; gap = ang; } }
const PLACES = [
  ['HEART COURT 0.15R', [0.15 * R, 0, 0], spiral, R],
  ['AN ARM 0.5R', [0.5 * R, 0, 0], spiral, R],
  ['A GAP 0.5R', [Math.cos(gap) * 0.5 * R, 0, Math.sin(gap) * 0.5 * R], spiral, R],
  ['THE EDGE 1.05R', [1.05 * R, 0, 0], spiral, R],
  ['ABOVE THE DISC 0.5R, 0.6R UP', [0.5 * R, 0.6 * R, 0], spiral, R],
  ['A VOID DWARF 0.4R', [0.4 * RD, 0, 0], dwarf, RD],
];
const W = 360, H = 180, DOT = 1, GAP = 6, COLS = 2, ROWS = 3;
const SW = W * DOT, SH = H * DOT, Wd = COLS * SW + (COLS + 1) * GAP, Hd = ROWS * SH + (ROWS + 1) * GAP;
const px = Buffer.alloc(Wd * Hd * 3);
for (let i = 0; i < Wd * Hd; i += 1) { px[i * 3] = 8; px[i * 3 + 1] = 8; px[i * 3 + 2] = 16; }
const put = (x, y, c) => { const i = (y * Wd + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
const lines = [];
// A label on each frame: a 3 x 5 dot font (capitals, digits and a few marks), 2 cells to a dot.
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
PLACES.forEach(([label, p, field, radius], k) => {
  const s = S.makeSky(7, dirs, N);
  S.stepSky(s, { x: p[0], y: p[1], z: p[2], radius, field, share: 1, outside: 0, snap: true });
  const x0 = GAP + (k % COLS) * (SW + GAP), y0 = GAP + Math.floor(k / COLS) * (SH + GAP);
  for (let i = 0; i < SW; i += 1) { put(x0 + i, y0 + Math.floor(SH / 2), [24, 24, 40]); }
  for (let n = 0; n < N; n += 1) {
    if (!(s.light[n] > 0.02)) continue;
    const lon = Math.atan2(dirs[n * 3 + 2], dirs[n * 3]), lat = Math.asin(dirs[n * 3 + 1]);
    const X = Math.min(SW - 1, Math.floor(((lon + Math.PI) / (Math.PI * 2)) * SW)), Y = Math.min(SH - 1, Math.floor((0.5 - lat / Math.PI) * SH));
    const b = s.light[n] * (0.35 + 0.65 * ((tone[n] * 13) % 1));
    const c = colour(n, s.tint[n]).map((v) => Math.round(v * b));
    put(x0 + X, y0 + Y, c);
  }
  for (let i = 0; i < SW; i += 1) { put(x0 + i, y0, [40, 36, 60]); put(x0 + i, y0 + SH - 1, [40, 36, 60]); }
  for (let j = 0; j < SH; j += 1) { put(x0, y0 + j, [40, 36, 60]); put(x0 + SW - 1, y0 + j, [40, 36, 60]); }
  text(x0 + 6, y0 + 6, label, [200, 200, 215]);
  text(x0 + 6, y0 + 20, s.lit + ' LIT OF ' + N, [120, 120, 140]);
  lines.push(`${k + 1} ${label} (${s.lit} lit of ${N})`);
});
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
const raw = Buffer.alloc((Wd * 3 + 1) * Hd);
for (let y = 0; y < Hd; y += 1) { raw[y * (Wd * 3 + 1)] = 0; px.copy(raw, y * (Wd * 3 + 1) + 1, y * Wd * 3, (y + 1) * Wd * 3); }
const head = Buffer.alloc(13); head.writeUInt32BE(Wd, 0); head.writeUInt32BE(Hd, 4); head[8] = 8; head[9] = 2;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('frames, left to right, top to bottom: ' + lines.join(', '));
console.log('each frame: the whole sky (left to right all round, the middle line is the plane of the disc, the top straight up); blue-white = young, gold = old; wrote ' + out);
