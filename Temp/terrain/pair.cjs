/*
 * T7 SPEED (R1206-09): the same view drawn by two builds of the terrain, one above the other, as a PNG to judge by eye.
 *   node Temp/terrain/pair.cjs <compiled A> <compiled B> <out.png> [--dusk] [--up] heights...
 * Each height is one column: A on top, B below. The temperate world beside its highest range, as Temp/raybench does.
 */
const path = require('node:path');
const sharp = require('sharp');
const args = process.argv.slice(2);
const dusk = args.includes('--dusk');
const plain = args.filter((a) => !a.startsWith('--'));
const [A, B, out] = plain;
const heights = plain.slice(3).map(Number);
const W = 456;
const H = 256;
const FOV = 0.5;

function drawn(outDir) {
  const root = path.resolve(outDir);
  const dir = path.join(root, 'backdrops', 'starfieldplus');
  const T = require(path.join(dir, 'terrain', 'index.js'));
  const Bo = require(path.join(dir, 'bodies.js'));
  const U = require(path.join(dir, 'universe.js'));
  const E = require(path.join(root, 'backdrops', 'engine.js'));
  const themes = require(path.join(root, 'ui', 'themes.js'));
  const palette = {};
  for (const [name, hex] of Object.entries(themes.DYES)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
  let w = null;
  for (const e of Bo.makeBodies(U.makeUniverse())) {
    for (const b of e.bodies) {
      if (w !== null || b.kind === 'gas' || b.kind === 'anomaly') continue;
      const x = T.makeWorld(b, e.suns[0]);
      if (x.kind === 'temperate') w = x;
    }
  }
  const pts = T.fibonacci(20000);
  let best = 0;
  let top = -1;
  for (let n = 0; n < 20000; n += 1) {
    const h = T.sample(w, pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2], 0.005, false);
    if (h > top) {
      top = h;
      best = n;
    }
  }
  const g = [pts[best * 3], pts[best * 3 + 1], pts[best * 3 + 2]];
  // A weather of its own: bands of cloud, so the clouds' reading shows.
  const rows = 16;
  const cols = 32;
  const cloud = new Float32Array(rows * cols);
  const storm = new Float32Array(rows * cols);
  for (let r = 0; r < rows; r += 1) for (let c = 0; c < cols; c += 1) cloud[r * cols + c] = 0.45 + 0.35 * Math.sin(r * 1.7 + c * 0.9);
  return heights.map((away) => {
    const back = 2 * (away - 1);
    const n = [-g[0] * g[1], 1 - g[1] * g[1], -g[2] * g[1]];
    const nl = Math.hypot(...n) || 1;
    const q = g.map((v, i) => v - (n[i] / nl) * back);
    const ql = Math.hypot(...q);
    const cam = T.makeCamera(q[0] / ql, q[1] / ql, q[2] / ql, 0, 1, 0, away, 0.00005);
    for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
    const camera = T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
    const ts = Object.assign(T.makeTerrainState(), { riversAtOnce: true });
    const sun = dusk ? [0.2, -0.97, 0.15] : [-0.3, -0.6, -0.74];
    const v = { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: sun[0], ly: sun[1], lz: sun[2], spin: 0.9, tilt: 0.2, colour: palette['light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock: 100, manmade: false, weather: { cloud, storm, rows, cols, sunAt: 0 }, bakeMs: 1e9, fovHalf: FOV, camera };
    const px = new Uint32Array(W * H);
    for (let k = 0; k < 80; k += 1) {
      const s = T.terrainDraw(ts, w, px, W, H, { ...v, clock: 100 + k });
      if (s.wanted === 0 && s.baked === 0) break;
    }
    px.fill(0);
    T.terrainDraw(ts, w, px, W, H, { ...v, clock: 200 });
    return px;
  });
}

const a = drawn(A);
const b = drawn(B);
const Z = 3;
const SW = W * heights.length;
const SH = H * 2;
const raw = Buffer.alloc(SW * SH * 3);
for (let n = 0; n < heights.length; n += 1) {
  let differ = 0;
  let gap = 0;
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const pa = a[n][y * W + x];
      const pb = b[n][y * W + x];
      const d = Math.max(Math.abs((pa & 255) - (pb & 255)), Math.abs(((pa >>> 8) & 255) - ((pb >>> 8) & 255)), Math.abs(((pa >>> 16) & 255) - ((pb >>> 16) & 255)));
      if (d > 0) differ += 1;
      gap += d;
      [[pa, 0], [pb, H]].forEach(([p, at]) => {
        const o = ((y + at) * SW + n * W + x) * 3;
        raw[o] = p & 255;
        raw[o + 1] = (p >>> 8) & 255;
        raw[o + 2] = (p >>> 16) & 255;
      });
    }
  }
  console.log(`${heights[n]}: ${((100 * differ) / (W * H)).toFixed(1)}% of cells differ, the mean gap ${(gap / (W * H)).toFixed(2)} of 255`);
}
const zoom = heights.length > 1 ? 2 : Z;
sharp(raw, { raw: { width: SW, height: SH, channels: 3 } }).resize(SW * zoom, SH * zoom, { kernel: 'nearest' }).png().toFile(out);
