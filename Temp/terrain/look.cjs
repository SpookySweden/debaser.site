/*
 * T7 LOOK (R1206-09): one build's ground close in, as a PNG to judge by eye: rows the lights, columns the heights.
 *   node Temp/terrain/look.cjs <compiled> <out.png> [--kind temperate] [--nth 0] [--lights DAY,DUSK,NIGHT] [--no-craters] [--no-rivers] [--time] heights...
 */
const path = require('node:path');
const sharp = require('sharp');
const args = process.argv.slice(2);
const opt = (name, d) => { const i = args.indexOf('--' + name); return i < 0 ? d : args[i + 1]; };
const has = (name) => args.includes('--' + name);
const plain = args.filter((a, i) => !a.startsWith('--') && !['--kind', '--nth', '--lights', '--far', '--wet', '--lake'].includes(args[i - 1]));
const [dirA, out] = plain;
const heights = plain.slice(2).map(Number);
const W = 456, H = 256, FOV = 0.5;
const LIGHTS = { DAY: [-0.5, -0.45, -0.75], DUSK: [0.8, -0.25, -0.55], NIGHT: [0.42, -0.2, 0.88], MORNING: [0.88, -0.38, -0.27] };
const lights = opt('lights', 'DAY,DUSK,NIGHT').split(',');
const root = path.resolve(dirA);
const dir = path.join(root, 'backdrops', 'starfieldplus');
const T = require(path.join(dir, 'terrain', 'index.js'));
const Bo = require(path.join(dir, 'bodies.js'));
const U = require(path.join(dir, 'universe.js'));
const E = require(path.join(root, 'backdrops', 'engine.js'));
const themes = require(path.join(root, 'ui', 'themes.js'));
const palette = {};
for (const [name, hex] of Object.entries(themes.DYES)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
let w = null;
let left = Number(opt('nth', 0));
for (const e of Bo.makeBodies(U.makeUniverse())) for (const b of e.bodies) {
  if (w !== null || b.kind === 'gas' || b.kind === 'anomaly') continue;
  const x = T.makeWorld(b, e.suns[0]);
  if (x.kind === opt('kind', 'temperate') && left-- === 0) w = x;
}
if (w === null) throw new Error('no such world');
console.log('craters', w.craterDensity, w.kind);
if (has('no-craters')) w.craterDensity = 0;
const pts = T.fibonacci(20000);
let best = 0, top = -1;
for (let n = 0; n < 20000; n += 1) { const h = T.sample(w, pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2], 0.005, false); if (h > top) { top = h; best = n; } }
const g = [pts[best * 3], pts[best * 3 + 1], pts[best * 3 + 2]];
// --wet <n>: over the n-th quiet wet cell of land instead (where the small streams are).
if (has('wet')) {
  const net = T.makeRivers(w);
  T.bakeRiversSome(net, Infinity);
  let left = Number(opt('wet', 0));
  for (let c = 0; c < net.cells; c += 1) {
    if (net.height[c] < 0.01 || net.height[c] > 0.12 || net.lake[c] || net.rain[c] < 0.6 || net.flow[c] < 0.5 || net.flow[c] > 4 || Math.abs(net.P[c * 3 + 1]) > 0.7) continue;
    if (left-- === 0) for (let k = 0; k < 3; k += 1) g[k] = net.P[c * 3 + k];
  }
}
// --lake <n>: over the n-th biggest lake instead.
if (has('lake')) {
  const net = T.makeRivers(w);
  T.bakeRiversSome(net, Infinity);
  const seen = new Uint8Array(net.cells);
  const lakes = [];
  for (let c = 0; c < net.cells; c += 1) {
    if (!net.lake[c] || seen[c]) continue;
    const all = [c];
    seen[c] = 1;
    for (let k = 0; k < all.length; k += 1) for (let d = 0; d < 8; d += 1) { const m = net.nbr[all[k] * 8 + d]; if (m >= 0 && net.lake[m] && !seen[m]) { seen[m] = 1; all.push(m); } }
    const p = [0, 0, 0];
    for (const m of all) for (let k = 0; k < 3; k += 1) p[k] += net.P[m * 3 + k];
    const l = Math.hypot(...p);
    if (Math.abs(p[1] / l) < 0.75) lakes.push([all.length, p.map((v) => v / l)]);
  }
  lakes.sort((a, b) => b[0] - a[0]);
  console.log(lakes.length, 'lakes, cells:', lakes.slice(0, 12).map((l) => l[0]).join(' '));
  const at = lakes[Number(opt('lake', 0))][1];
  for (let k = 0; k < 3; k += 1) g[k] = at[k];
}
const ts = Object.assign(T.makeTerrainState(), { riversAtOnce: !has('no-rivers'), riversOff: has('no-rivers') });
// --cloudy: a weather of its own (bands of cloud), as pair.cjs has.
// --sparse: a few cells of cloud in a clear sky (a living world's).
const clouds = has('sparse') ? { rows: 16, cols: 32, sunAt: 0, storm: new Float32Array(512), cloud: Float32Array.from({ length: 512 }, (_, i) => (((i >> 5) * 7 + (i & 31) * 3) % 5 === 0 ? 0.55 : 0)) } : has('cloudy') ? { rows: 16, cols: 32, sunAt: 0, storm: new Float32Array(512), cloud: Float32Array.from({ length: 512 }, (_, i) => 0.45 + 0.35 * Math.sin((i >> 5) * 1.7 + (i & 31) * 0.9)) } : null;
// --far: the view set back that many times the height (2: under the range).
const SW = W * heights.length, SH = H * lights.length;
const raw = Buffer.alloc(SW * SH * 3);
heights.forEach((away, col) => {
  const back = Number(opt('far', 2)) * (away - 1);
  const n = [-g[0] * g[1], 1 - g[1] * g[1], -g[2] * g[1]];
  const nl = Math.hypot(...n) || 1;
  const q = g.map((v, i) => v - (n[i] / nl) * back);
  const ql = Math.hypot(...q);
  const cam = T.makeCamera(q[0] / ql, q[1] / ql, q[2] / ql, 0, 1, 0, away, 0.00005);
  for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
  const camera = T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
  lights.forEach((name, row) => {
    const l = LIGHTS[name];
    const ll = Math.hypot(...l);
    const px = new Uint32Array(W * H);
    let clock = 100;
    const v = () => ({ cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: l[0] / ll, ly: l[1] / ll, lz: l[2] / ll, spin: 0.9, tilt: 0.2, colour: palette['light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock, manmade: true, weather: clouds, bakeMs: 1e9, fovHalf: FOV, camera });
    for (let k = 0; k < 60; k += 1, clock += 1) { const s = T.terrainDraw(ts, w, px, W, H, v()); if (s.wanted === 0 && s.baked === 0) break; }
    px.fill(0);
    clock += 5;
    T.terrainDraw(ts, w, px, W, H, v());
    if (has('time')) { const took = []; for (let k = 0; k < 60; k += 1) { const t = performance.now(); T.terrainDraw(ts, w, px, W, H, v()); took.push(performance.now() - t); } took.sort((a, b) => a - b); console.log(away, name, 'draw', took[6].toFixed(2), took[30].toFixed(2)); }
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) { const p = px[y * W + x]; const o = ((row * H + y) * SW + col * W + x) * 3; raw[o] = p & 255; raw[o + 1] = (p >>> 8) & 255; raw[o + 2] = (p >>> 16) & 255; }
  });
});
sharp(raw, { raw: { width: SW, height: SH, channels: 3 } }).resize(SW * 2, SH * 2, { kernel: 'nearest' }).png().toFile(out);
