/**
 * LIVING SKY part 6 as the site draws it (`nebulae.ts` lit by `gaslight.ts`): HOME's biggest lit cloud, seen from 2,400 away
 * (`Temp/LIVING-SKY/gaslight-scene.cjs`). Frame 1: no suns, no nova (as before part 6). Frame 2: a gold and a blue sun 500 apart (COLOURS WHITE, so the colour is theirs)
 * in it. Frames 3-7: a nova at its middle at 1, 2 and 3 s (the shell going out), then 14 s and 50 s (the glow, fading). Frame 8:
 * motion off, the glow only. Run: node scripts/omega-gaslight-real-strip.cjs [out.png]
 */
const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');
const S = require('../Temp/LIVING-SKY/gaslight-scene.cjs');
const { kit, cloud, W, H, picture, novasAt } = S;
const out = process.argv[2] || 'I:/DEBASER/sessions/handovers/living-sky-gaslight-real-strip.png';
const GAP = 6, COLS = 2, ROWS = 4;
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
const black = kit.E.pixel(0, 0, 0);
const inks = [kit.palette.daffodil, kit.palette['royal-blue']];
const suns = [-250, 250].map((off) => ({ x: cloud.x + off, y: cloud.y, z: cloud.z, radius: 6, heat: 0.5 }));
const pink = kit.palette['brilliant-pink'];
const nova = (age, motion = true) => novasAt([{ x: cloud.x, y: cloud.y, z: cloud.z, age, colour: pink, motion }]);
const frames = [
  { label: 'NO SUNS, NO NOVA', p: () => picture({ ground: black }) },
  { label: 'GOLD AND BLUE SUNS (COLOURS WHITE)', p: () => picture({ ground: black, suns, colours: 'white', sunColour: (k) => inks[k] }) },
  { label: 'NOVA 1 S: THE SHELL', p: () => picture({ ground: black, novas: nova(1) }) },
  { label: 'NOVA 2 S', p: () => picture({ ground: black, novas: nova(2) }) },
  { label: 'NOVA 3 S: AT THE EDGE', p: () => picture({ ground: black, novas: nova(3) }) },
  { label: 'NOVA 14 S: THE GLOW', p: () => picture({ ground: black, novas: nova(14) }) },
  { label: 'NOVA 50 S: FADING', p: () => picture({ ground: black, novas: nova(50) }) },
  { label: 'MOTION OFF: THE GLOW ONLY', p: () => picture({ ground: black, novas: nova(0, false) }) },
];
const [sx, sy] = S.onScreen(cloud.x, cloud.y, cloud.z);
frames.forEach((f, k) => {
  const x0 = GAP + (k % COLS) * (W + GAP);
  const y0 = GAP + Math.floor(k / COLS) * (H + GAP);
  const p = f.p();
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const c = p[y * W + x];
    put(x0 + x, y0 + y, c === 0 ? [0, 0, 0] : [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]);
  }
  // The star (or the suns): a white dot, a marker, not part of the picture.
  const dots = k === 1 ? suns.map((s) => S.onScreen(s.x, s.y, s.z)) : k >= 2 ? [[sx, sy]] : [];
  for (const [dx, dy] of dots) for (let a = -1; a <= 1; a += 1) for (let b = -1; b <= 1; b += 1) put(x0 + Math.round(dx) + a, y0 + Math.round(dy) + b, [255, 255, 255]);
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
console.log(`HOME's biggest lit cloud (reach ${Math.round(cloud.reach)}) from 2,400 away, on black; white dots mark the suns / the nova; wrote ${out}`);
