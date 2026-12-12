/**
 * LIVING SKY part 4's filmed strip: six frames from above of the box of wisps round a camera that flies from a gap into an arm and a
 * cloud, makes a fast pass, stops, and stands 15 seconds (the lane it made closes). Plain dithered dots (no art): the faint grey
 * ground is the gas of the field, rose dots are the wisps' light (brightest where a wisp is lit most), white is the camera and its
 * way. It reads `starfieldplus/wisps.ts` and `cyclical/field.ts` and nothing else; no browser.
 * Run: node scripts/omega-wisps-strip.cjs [out.png]
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { WISPS: W, FIELD, LAYOUT } = require('../Temp/LIVING-SKY/wisps-load.cjs');

const out = process.argv[2] || 'I:/DEBASER/sessions/handovers/living-sky-wisps-strip.png';
const R = LAYOUT.RADIUS.spiral;
const seed = 1998;
const field = FIELD.fieldOf('spiral', seed, R, LAYOUT.armsOf('spiral', seed), 'young');
const o = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
const gas = (x, y, z) => field.at(x, y, z, o).gas;
const gasAt = W.nearGas((x, y, z) => gas(x, y, z) + (gas(x, y, z) > 0.3 ? 0.5 : 0));
const cam = (x, z, fx, fz) => ({ x, y: 0, z, yaw: 0, pitch: 0, focal: 300, fx, fy: 0, fz, rx: fz, ry: 0, rz: -fx, ux: 0, uy: 1, uz: 0 });

const a0 = 0.4;
const dir = [-Math.cos(a0), -Math.sin(a0)];
const w = W.makeWisps(seed);
const dt = 1 / 30;
const frames = [];
const lobe = new Float32Array(12);
const grab = (label, camera) => {
  frames.push({ label, camera: { ...camera }, wisps: w.list.map((p, i) => { W.lobesOf(w, i, lobe); return { x: p.x, z: p.z, light: p.light, lobes: Array.from(lobe) }; }) });
};
const fly = (from, to, speed, count) => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const steps = Math.max(1, Math.round(length / speed / dt));
  for (let s = 1; s <= steps; s += 1) {
    const x = from[0] + ((to[0] - from[0]) * s) / steps;
    const z = from[1] + ((to[1] - from[1]) * s) / steps;
    W.stepWisps(w, { camera: cam(x, z, dir[0], dir[1]), dt, width: 480, height: 270, motion: true, gasAt });
    count(s / steps, x, z);
  }
};
const start = [Math.cos(a0) * 0.95 * R, Math.sin(a0) * 0.95 * R];
const mid = [Math.cos(a0) * 0.55 * R, Math.sin(a0) * 0.55 * R];
const end = [Math.cos(a0) * 0.4 * R, Math.sin(a0) * 0.4 * R];
for (let k = 0; k < 40; k += 1) W.stepWisps(w, { camera: cam(start[0], start[1], dir[0], dir[1]), dt, width: 480, height: 270, motion: true, gasAt });
grab('GAP', cam(start[0], start[1], dir[0], dir[1]));
const marks = [0.5, 1];
let m = 0;
fly(start, mid, 140, (t, x, z) => { if (m < marks.length - 1 && t >= marks[m]) { m += 1; } });
grab('INTO AN ARM', cam(mid[0], mid[1], dir[0], dir[1]));
fly(mid, end, 140, () => {});
grab('IN A CLOUD', cam(end[0], end[1], dir[0], dir[1]));
// A fast pass of 500 units, then stop.
const after = [end[0] + dir[0] * 500, end[1] + dir[1] * 500];
let halfway = null;
fly(end, after, 300, (t, x, z) => { if (halfway === null && t >= 0.55) { halfway = [x, z]; grab('FAST PASS', cam(x, z, dir[0], dir[1])); } });
grab('JUST STOPPED', cam(after[0], after[1], dir[0], dir[1]));
for (let k = 0; k < 15 * 30; k += 1) W.stepWisps(w, { camera: cam(after[0], after[1], -dir[0], -dir[1]), dt, width: 480, height: 270, motion: true, gasAt });
grab('15 S LATER, TURNED ROUND', cam(after[0], after[1], -dir[0], -dir[1]));

// Draw: top-down, the box 1,400 across in 140 cells.
const CELLS = 140, DOT = 2, SIDE = CELLS * DOT, GAP = 8, COLS = 3, ROWS = 2;
const Wd = COLS * SIDE + (COLS + 1) * GAP, Hd = ROWS * SIDE + (ROWS + 1) * GAP;
const px = Buffer.alloc(Wd * Hd * 3);
for (let i = 0; i < Wd * Hd; i += 1) { px[i * 3] = 14; px[i * 3 + 1] = 12; px[i * 3 + 2] = 22; }
const put = (x, y, c) => { const i = (y * Wd + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
frames.slice(0, 6).forEach((f, n) => {
  const x0 = GAP + (n % COLS) * (SIDE + GAP), y0 = GAP + Math.floor(n / COLS) * (SIDE + GAP);
  const unit = W.WISPS.box / CELLS;
  for (let j = 0; j < CELLS; j += 1) for (let i = 0; i < CELLS; i += 1) {
    const wx = f.camera.x + ((i + 0.5) / CELLS - 0.5) * W.WISPS.box, wz = f.camera.z + ((j + 0.5) / CELLS - 0.5) * W.WISPS.box;
    const g = Math.min(1, gas(wx, 0, wz));
    let light = 0;
    for (const p of f.wisps) {
      if (p.light <= 0.0005) continue;
      const dx0 = wx - p.x, dz0 = wz - p.z;
      for (let l = 0; l < 3; l += 1) {
        const dx = dx0 - p.lobes[l * 4], dz = dz0 - p.lobes[l * 4 + 2], r = p.lobes[l * 4 + 3];
        const d2 = (dx * dx + dz * dz) / (r * r);
        if (d2 < 1) light = Math.max(light, (p.light / W.WISPS.light) * (1 - d2) * (1 - d2));
      }
    }
    const t = BAYER[(j % 4) * 4 + (i % 4)] + 0.5;
    const lit = light * 16 > t;
    const ground = g > 0.05 && Math.pow(g, 0.7) * 6 > t;
    for (let dy = 0; dy < DOT; dy += 1) for (let dx = 0; dx < DOT; dx += 1) {
      if (lit) put(x0 + i * DOT + dx, y0 + j * DOT + dy, [226, 96, 138]);
      else if (ground && dx === 0 && dy === 0) put(x0 + i * DOT + dx, y0 + j * DOT + dy, [52, 46, 78]);
    }
  }
  // The camera (a small cross) and its way (a short line of dots).
  const cx = Math.floor(CELLS / 2), cz = Math.floor(CELLS / 2);
  for (let k = -3; k <= 3; k += 1) for (const [ax, az] of [[k, 0], [0, k]]) for (let dy = 0; dy < DOT; dy += 1) for (let dx = 0; dx < DOT; dx += 1) put(x0 + (cx + ax) * DOT + dx, y0 + (cz + az) * DOT + dy, [240, 240, 240]);
  for (let k = 5; k <= 16; k += 2) { const ax = Math.round(f.camera.fx * k), az = Math.round(f.camera.fz * k); put(x0 + (cx + ax) * DOT, y0 + (cz + az) * DOT, [240, 240, 240]); }
  // The frame's rim.
  for (let k = 0; k < SIDE; k += 1) { put(x0 + k, y0, [40, 36, 60]); put(x0 + k, y0 + SIDE - 1, [40, 36, 60]); put(x0, y0 + k, [40, 36, 60]); put(x0 + SIDE - 1, y0 + k, [40, 36, 60]); }
});
const crcTable = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (buf) => { let c = -1; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
const raw = Buffer.alloc((Wd * 3 + 1) * Hd);
for (let y = 0; y < Hd; y += 1) { raw[y * (Wd * 3 + 1)] = 0; px.copy(raw, y * (Wd * 3 + 1) + 1, y * Wd * 3, (y + 1) * Wd * 3); }
const head = Buffer.alloc(13); head.writeUInt32BE(Wd, 0); head.writeUInt32BE(Hd, 4); head[8] = 8; head[9] = 2;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
console.log('frames, left to right, top to bottom: ' + frames.slice(0, 6).map((f, i) => `${i + 1} ${f.label} (${f.wisps.filter((p) => p.light > 0.03).length} lit)`).join(', '));
console.log(`each frame: the box ${W.WISPS.box} across seen from above, the camera in the middle looking the way its dotted line points; grey = the gas of the field, rose = the wisps' light; wrote ${out}`);
