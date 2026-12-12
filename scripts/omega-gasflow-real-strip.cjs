/**
 * LIVING SKY part 7 as the site draws it (`nebulae.ts` by `gasflow.ts`): HOME's biggest lit cloud (`Temp/LIVING-SKY/gaslight-scene.cjs`).
 * Frames 1-4, from 2,400 away: no flow (as before part 7), then the flow at 0, 10 and 20 s (the threads stream along the arm).
 * Frames 5-8, from 700 off: no wake; just after a flight of 600 through its middle (the dotted line under it), 3 s on, 8 s on.
 * Run: node scripts/omega-gasflow-real-strip.cjs [out.png]
 */
const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');
const S = require('../Temp/LIVING-SKY/gaslight-scene.cjs');
const { kit, cloud, W, H, picture, cameraAt } = S;
const F = kit.of('starfieldplus', 'gasflow.ts');
const out = process.argv[2] || 'I:/DEBASER/sessions/handovers/living-sky-gasflow-real-strip.png';
const GAP = 6, COLS = 2, ROWS = 4;
const Wd = COLS * W + (COLS + 1) * GAP, Hd = ROWS * H + (ROWS + 1) * GAP;
const px = Buffer.alloc(Wd * Hd * 3);
for (let i = 0; i < Wd * Hd; i += 1) { px[i * 3] = 40; px[i * 3 + 1] = 40; px[i * 3 + 2] = 48; }
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= Wd || y >= Hd) return; const i = (y * Wd + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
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
const only = [cloud];
const flow = { wake: F.newWake(), moving: true };
const far = { ground: black, only };
// The wake: flown 600 through its middle at 100 a second (left to right), then seen from 700 off, standing there.
const near = cameraAt(cloud.x, cloud.y, cloud.z - 700);
const flown = { wake: F.newWake(), moving: true };
const fly = () => {
  for (let t = 0; t <= 6; t += 1 / 30) F.stepWake(flown.wake, cloud.x - 300 + 100 * t, cloud.y, cloud.z, 1 / 30, true);
};
const stand = (s) => {
  for (let t = 0; t < s; t += 1 / 30) F.stepWake(flown.wake, near.x, near.y, near.z, 1 / 30, true);
};
const frames = [
  { label: 'NO FLOW (AS BEFORE PART 7)', p: () => picture({ ...far, clock: 100 }) },
  { label: 'FLOWING, 0 S', p: () => picture({ ...far, flow, clock: 100 }) },
  { label: 'FLOWING, 10 S ON', p: () => picture({ ...far, flow, clock: 110 }) },
  { label: 'FLOWING, 20 S ON', p: () => picture({ ...far, flow, clock: 120 }) },
  { label: 'FROM 700 OFF: NO WAKE', p: () => picture({ ...far, camera: near, flow: { wake: F.newWake(), moving: true }, clock: 100 }) },
  { label: 'JUST FLOWN THROUGH: THE LANE', p: () => (fly(), picture({ ...far, camera: near, flow: flown, clock: 100 })) },
  { label: '3 S ON: FILLING IN', p: () => (stand(3), picture({ ...far, camera: near, flow: flown, clock: 100 })) },
  { label: '8 S ON: FILLED IN', p: () => (stand(5), picture({ ...far, camera: near, flow: flown, clock: 100 })) },
];
frames.forEach((f, k) => {
  const x0 = GAP + (k % COLS) * (W + GAP);
  const y0 = GAP + Math.floor(k / COLS) * (H + GAP);
  const p = f.p();
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const c = p[y * W + x];
    put(x0 + x, y0 + y, c === 0 ? [0, 0, 0] : [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]);
  }
  // The path flown: a dotted line under the wake frames, a marker, not part of the picture.
  if (k >= 4) for (let x = -300; x <= 300; x += 25) {
    const [dx, dy] = S.onScreen(cloud.x + x, cloud.y, cloud.z, near);
    put(x0 + Math.round(dx), y0 + Math.round(dy) + 14, [255, 255, 255]);
  }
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
console.log(`HOME's biggest lit cloud (reach ${Math.round(cloud.reach)}) from 2,400 away, on black; the dotted line marks the path flown; wrote ${out}`);
