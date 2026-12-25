// The gas way's own kit: its files compiled for Node (as portrait-kit does), a grown air kept in the scratch folder, pictures to PNG.
const fs = require('node:fs'), path = require('node:path'), os = require('node:os'), crypto = require('node:crypto');
const kit = require('../omega-crowd/portrait-kit.cjs');
const sharp = require('sharp');
const KEPT = path.join(os.tmpdir(), 'gas-way-air');
const src = path.join(__dirname, '../../app/lib/backdrops/starfieldplus/gas');
const G = kit.of('starfieldplus', 'gas', 'grow.ts');
function air(seed, turn, fresh = false) {
  fs.mkdirSync(KEPT, { recursive: true });
  const key = crypto.createHash('sha1').update(fs.readFileSync(path.join(src, 'grow.ts'))).update(`${seed} ${turn}`).digest('hex').slice(0, 12);
  const file = path.join(KEPT, key);
  if (!fresh && fs.existsSync(file)) return { w: G.GROWN.w, h: G.GROWN.h, cells: new Uint8Array(fs.readFileSync(file)), belts: G.beltsOf(turn) };
  const t = performance.now(); let longest = 0, steps = 0, was = t;
  const work = G.growSteps({ seed, turn });
  for (;;) { const s = work.next(); const now = performance.now(); longest = Math.max(longest, now - was); was = now; steps += 1; if (s.done) { fs.writeFileSync(file, s.value.cells); console.log(`grown: seed ${seed} turn ${turn}, ${s.value.belts} belts, ${((now - t) / 1000).toFixed(1)} s, ${steps} steps, longest ${longest.toFixed(0)} ms`); return s.value; } }
}
async function png(px, w, h, file, zoom = 1) {
  const raw = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i += 1) { const p = px[i] === 0 ? 0x0a0808 : px[i]; raw[i * 3] = p & 255; raw[i * 3 + 1] = (p >>> 8) & 255; raw[i * 3 + 2] = (p >>> 16) & 255; }
  await sharp(raw, { raw: { width: w, height: h, channels: 3 } }).resize(w * zoom, h * zoom, { kernel: 'nearest' }).png().toFile(file);
}
module.exports = { kit, G, air, png, sharp, KEPT };
const S = kit.of('starfieldplus', 'gas', 'skin.ts'), C = kit.of('starfieldplus', 'gas', 'curls.ts'), D = kit.of('starfieldplus', 'gas', 'draw.ts'), LK = kit.of('starfieldplus', 'gas', 'looks.ts'), WAY = kit.of('starfieldplus', 'gas', 'way.ts');
let curls = null;
const curlsOf = () => { if (curls === null) { const w = C.curlSteps(); let s; do s = w.next(); while (!s.done); curls = s.value; } return curls; };
/** The world's frame as the view facing it sees it (its pole `lat` degrees toward us, turned `turn`, leaned `lean`). */
const frameOf = (lat, turn, lean = 0) => {
  const a = (lat * Math.PI) / 180, l = (lean * Math.PI) / 180;
  const tip = ([x, y, z]) => [x * Math.cos(l) - y * Math.sin(l), x * Math.sin(l) + y * Math.cos(l), z];
  const pole = tip([0, -Math.cos(a), -Math.sin(a)]), side = tip([0, Math.sin(a), -Math.cos(a)]), right = tip([1, 0, 0]);
  const x = [0, 1, 2].map((n) => right[n] * Math.cos(turn) + side[n] * Math.sin(turn));
  const z = [x[1] * pole[2] - x[2] * pole[1], x[2] * pole[0] - x[0] * pole[2], x[0] * pole[1] - x[1] * pole[0]];
  return [...x, ...pole, ...z];
};
/** The page's own framing at a height: the disc's radius and middle (`step-visit.ts`). */
const framing = (w, h, height) => {
  const focal = Math.max(w, h) * 0.55, away = 1 + height, r = focal / Math.sqrt(Math.max(4e-5, away * away - 1));
  const near = Math.min(1, Math.max(0, (2.4 - away) / 1.3)), tilt = 1 - 0.8 * Math.min(1, Math.max(0, (1.1 - away) / 0.07));
  return { focal, r, cx: w / 2, cy: h / 2 + near * (r - (h / 6) * tilt) };
};
const skins = new Map();
const skinOf = (seed, turn) => { const key = seed + ' ' + turn; if (!skins.has(key)) skins.set(key, S.makeSkin(air(seed, turn), curlsOf())); return skins.get(key); };
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
function still(w, h, one, height, more = {}) {
  const px = new Uint32Array(w * h).fill(0xff0a0808);
  const [lx, ly, lz] = unit(one.light ?? [-0.55, -0.45, -0.7]);
  const v = { ...framing(w, h, height), height, lx, ly, lz, frame: frameOf(one.lat ?? 14, one.at ?? 0, one.lean ?? 0), sun: one.sun ?? [1, 0.97, 0.92], black: 0xff0a0808, clock: 0, still: true, ringOf: one.seed, ...(one.view ?? {}), ...more };
  const skin = skinOf(one.seed, one.turn);
  const look = LK.lookOf(one.kind);
  D.drawGas(px, w, h, v, look, skin, 1e9); px.fill(0xff0a0808);
  if (v.ring) D.drawGasRing(px, w, h, v, look, one.seed, 1);
  D.drawGas(px, w, h, v, look, skin, 1e9);
  if (v.ring && height > 0.4) D.drawGasRing(px, w, h, v, look, one.seed, 1, true);
  return { px, v, look, skin, ms: () => { const t = []; for (let n = 0; n < 30; n += 1) { const a = performance.now(); D.drawGas(px, w, h, v, look, skin, 1e9); t.push(performance.now() - a); } return t.sort((a, b) => a - b)[15]; } };
}
Object.assign(module.exports, { S, C, D, LK, WAY, curlsOf, frameOf, framing, skinOf, still, unit });
/** The turning that brings longitude `lon` (radians) of the map under the camera. */
module.exports.atLon = (lat, lon, lean = 0) => { let best = 0, least = 9; for (let n = 0; n < 720; n += 1) { const t = (n / 720) * Math.PI * 2, m = frameOf(lat, t, lean); const d = Math.abs(Math.atan2(Math.sin(Math.atan2(-m[2], -m[8]) - lon), Math.cos(Math.atan2(-m[2], -m[8]) - lon))); if (d < least) [least, best] = [d, t]; } return best; };
