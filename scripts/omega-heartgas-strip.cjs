/**
 * LIVING SKY part 8's filmed strip: the heart draws the gas in (`starfieldplus/heartgas.ts`, the arithmetic only). A heart of radius
 * 10 (gulf 240, three gulfs 720, the hot disc between 58 and 280 units; the dark disc in the middle) with 60 lit wisps within its
 * reach and 36 beyond. Frame 1: today, every wisp a still veil (a faint blot). Frames 2-4 (looking down on the disc's plane): the
 * wisps within three gulfs are gone as still cloud, and 24 of the nearest stream round the heart the heart's own way, each a dotted
 * run of 2 to 6 cells along its motion (faint dots: where each was in the 2 s frame), the nearest faster and hotter (reddening), at 2, 10
 * and 20 s. Frames 5-6: the same from a court sun, low over the plane (the disc seen at a slant), at 10 and 20 s. The still blots
 * beyond three gulfs stay still. The disc's own band is a stand-in (dithered), not `grand.ts`'s.
 * Run: node scripts/omega-heartgas-strip.cjs [out.png]
 */
const fs = require('node:fs');
const zlib = require('node:zlib');
const path = require('node:path');
const out = process.argv[2] || 'I:/DEBASER/sessions/handovers/living-sky-heartgas-strip.png';
const H = require('../Temp/LIVING-SKY/wisps-load.cjs').HEARTGAS;
const W = 300, HH = 300, GAP = 6, COLS = 3, ROWS = 2, UNIT = 1560 / W;
const Wd = COLS * W + (COLS + 1) * GAP, Hd = ROWS * HH + (ROWS + 1) * GAP;
const px = Buffer.alloc(Wd * Hd * 3);
for (let i = 0; i < Wd * Hd; i += 1) { px[i * 3] = 8; px[i * 3 + 1] = 8; px[i * 3 + 2] = 16; }
const put = (x, y, c) => { if (x < 0 || y < 0 || x >= Wd || y >= Hd) return; const i = (y * Wd + x) * 3; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; };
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
const heart = { x: 0, y: 0, z: 0, r: 10 }, gulf = 240, reach = 3 * gulf;
const nrm = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normal = nrm([0.3, 0.9, 0.1]);
const e1 = nrm(cross(Math.abs(normal[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], normal));
const e2 = cross(normal, e1);
const unit = H.unitOf(heart.r), inner = H.HEARTGAS.discIn * unit, outer = H.edgeOf(heart.r, gulf);
const list = [];
for (let i = 0; i < 96; i += 1) {
  const d = i < 60 ? 300 + H.hash01(i, 1) * 400 : 750 + H.hash01(i, 2) * 600;
  const a = H.hash01(i, 3) * 6.283, b = (H.hash01(i, 4) - 0.5) * 120;
  list.push({ x: d * Math.cos(a) * e1[0] + d * Math.sin(a) * e2[0] + b * normal[0], y: d * Math.cos(a) * e1[1] + d * Math.sin(a) * e2[1] + b * normal[1], z: d * Math.cos(a) * e1[2] + d * Math.sin(a) * e2[2] + b * normal[2], size: 60 + H.hash01(i, 5) * 90, light: i % 10 === 9 && i < 60 ? 0 : 0.3, ink: i });
}
// A frame's view: face-on (looking down the normal) or slanted (tilt, a court sun low over the plane).
const project = (p, tilt) => {
  const a = p[0] * e1[0] + p[1] * e1[1] + p[2] * e1[2], b = p[0] * e2[0] + p[1] * e2[1] + p[2] * e2[2], up = p[0] * normal[0] + p[1] * normal[1] + p[2] * normal[2];
  return [a, b * Math.sin(tilt) + up * Math.cos(tilt)];
};
const frames = [
  { label: 'TODAY: STILL VEILS ROUND THE HEART', t: 0, still: true, tilt: Math.PI / 2 },
  { label: 'THE HEART DRAWS IT IN: 2 S', t: 2, tilt: Math.PI / 2 },
  { label: '10 S: STREAMING, THE NEAR FASTER', t: 10, tilt: Math.PI / 2 },
  { label: '20 S: GOING DOWN INTO THE DISC', t: 20, tilt: Math.PI / 2 },
  { label: 'FROM A COURT SUN 10 S', t: 10, tilt: 0.55 },
  { label: 'FROM A COURT SUN 20 S', t: 20, tilt: 0.55 },
];
const g = H.newHeartGas(96);
const state = [];
let t = 0;
for (const f of frames.slice().sort((a, b) => a.t - b.t)) {
  while (t < f.t - 1e-9) { H.stepHeartGas(g, { heart, gulf, normal, way: 1, dt: 1 / 60, share: 1, list }); t += 1 / 60; }
  f.snap = { rho: Array.from(g.rho), x: Array.from(g.x), y: Array.from(g.y), z: Array.from(g.z), tx: Array.from(g.tx), ty: Array.from(g.ty), tz: Array.from(g.tz), run: Array.from(g.run), heat: Array.from(g.heat), light: Array.from(g.light), off: Array.from(g.stillOff) };
  // where each was 5 s earlier: by stepping a second copy back is not possible, so keep the earlier snapshots: read below.
}
const snaps = {};
for (const f of frames) snaps[f.t] = f.snap;
frames.forEach((f, k) => {
  const x0 = GAP + (k % COLS) * (W + GAP), y0 = GAP + Math.floor(k / COLS) * (HH + GAP);
  const cx = W / 2, cy = HH / 2;
  const at = (p) => { const [a, b] = project([p[0] - heart.x, p[1] - heart.y, p[2] - heart.z], f.tilt); return [Math.round(cx + a / UNIT), Math.round(cy + b / UNIT)]; };
  // the hot disc's band (dithered), the dark disc, the reach's ring (dotted).
  const sin = Math.sin(f.tilt);
  for (let j = 0; j < HH; j += 1) for (let i = 0; i < W; i += 1) {
    const dx = (i - cx) * UNIT, dy = (j - cy) * UNIT / Math.max(0.2, sin);
    const d = Math.hypot(dx, dy);
    if (d < 56 * 0.8) put(x0 + i, y0 + j, [0, 0, 0]);
    else if (d >= inner && d <= outer && hash(i, j) < 0.5 * Math.pow(inner / d, 1.2)) put(x0 + i, y0 + j, [200 - 60 * (d - inner) / (outer - inner), 110, 40]);
  }
  for (let a = 0; a < 360; a += 3) { const r = reach / UNIT; put(x0 + Math.round(cx + r * Math.cos(a * Math.PI / 180)), y0 + Math.round(cy + r * Math.sin(a * Math.PI / 180) * Math.max(0.2, sin)), [60, 60, 80]); }
  // the still veils: every wisp today; beyond the reach only after.
  const dist = (w) => Math.hypot(w.x - heart.x, w.y - heart.y, w.z - heart.z);
  list.forEach((w, i) => {
    if (w.light <= 0) return;
    if (!f.still && dist(w) < reach) return;
    const [sx, sy] = at([w.x, w.y, w.z]);
    const r = Math.max(2, Math.round(w.size / 2 / UNIT));
    for (let dy = -r; dy <= r; dy += 1) for (let dx = -r; dx <= r; dx += 1) if (dx * dx + dy * dy <= r * r && hash(sx + dx, sy + dy) < 0.35) put(x0 + sx + dx, y0 + sy + dy, [130, 70, 110]);
  });
  if (!f.still) {
    const s = f.snap;
    const before = f.t >= 10 ? snaps[f.t - 8] || snaps[2] : null;
    for (let n = 0; n < 24; n += 1) {
      if (s.light[n] <= 0) continue;
      if (before && before.light[n] > 0) { const [bx, by] = at([before.x[n], before.y[n], before.z[n]]); put(x0 + bx, y0 + by, [90, 60, 80]); }
      const heat = s.heat[n];
      const col = [Math.min(255, 150 + 105 * heat), Math.round(150 - 60 * heat), Math.round(220 - 160 * heat)];
      const [sx, sy] = at([s.x[n], s.y[n], s.z[n]]);
      const [sx2, sy2] = at([s.x[n] + s.tx[n] * 10, s.y[n] + s.ty[n] * 10, s.z[n] + s.tz[n] * 10]);
      const [ux, uy] = [sx2 - sx, sy2 - sy];
      const l = Math.hypot(ux, uy) || 1;
      for (let c = 0; c < s.run[n]; c += 1) { const bx = Math.round(sx + (ux / l) * c * 3), by = Math.round(sy + (uy / l) * c * 3); put(x0 + bx, y0 + by, col); put(x0 + bx + 1, y0 + by, col); }
    }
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
console.log('wrote ' + out);
console.log('frames, left to right, top to bottom: ' + frames.map((f, k) => (k + 1) + ' ' + f.label).join(', '));
console.log('wrote ' + out);
