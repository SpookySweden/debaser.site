// Round eight against the noise ground, side by side (coordinator-1218, 2026-12-18: what do rivers, streams and lit slopes look like with R8 on?).
// node Temp/terrain-bake2/pairs.cjs <kind> [nth] [what]    what: river | stream | slope (default all)
// For a world of that kind: the spot on its greatest river / its first small stream / its steepest lit face, one panel off and one on
// (the same world, spot, heading, light), at two heights; writes Temp/pairs/<kind>-<what>-<away>.png (off left, on right) and prints
// what each state shows there: the share of the panel's pixels in water, the biome mix and the river reading at the spot.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const D = require('./drive.cjs');

const OUT = path.join(__dirname, '..', 'pairs');
fs.mkdirSync(OUT, { recursive: true });
const { T, W, H, palette } = D;
const FOV = 0.5;
const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const CALM = { rows: 16, cols: 32, sunAt: 0, cloud: new Float32Array(512), storm: new Float32Array(512) };
const TINTS = { temperate: 'light-blue', desert: 'coral', airless: 'orchid', ice: 'mint', volcanic: 'tangerine', ocean: 'light-blue' };
// The light, said against the camera (right, down, forward): high behind the left shoulder (as the sheets), and low from the side.
const LIGHTS = { DAY: [-0.45, -0.8, -0.3], SIDE: [-0.85, -0.55, 0.1] };

const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function png(file, w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y += 1) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3);
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

/** The camera at point g (unit), heading n (tangent), `away` radii from the middle, standing back 2 heights, as drive.cjs does. */
function basisAt(g, n, away) {
  const nl = Math.hypot(...n);
  const back = 2 * (away - 1);
  const q = g.map((v, i) => v - (n[i] / nl) * back);
  const ql = Math.hypot(...q);
  const cam = T.makeCamera(q[0] / ql, q[1] / ql, q[2] / ql, n[0] / nl, n[1] / nl, n[2] / nl, away, 0.00005);
  cam.user = 0;
  for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
  cam.user = 0;
  return T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
}

function panel(w, g, heading, away, light) {
  const basis = basisAt(g, heading, away);
  const [a, b, c] = LIGHTS[light];
  const l = [a * basis.rx + b * basis.dx + c * basis.fx, a * basis.ry + b * basis.dy + c * basis.fy, a * basis.rz + b * basis.dz + c * basis.fz];
  const ll = Math.hypot(...l);
  const ts = Object.assign(T.makeTerrainState(), { riversAtOnce: true });
  const px = new Uint32Array(W * H);
  const clock = 100;
  const v = (bakeMs) => ({ cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: l[0] / ll, ly: l[1] / ll, lz: l[2] / ll, spin: 0.9, tilt: 0.2, colour: palette[TINTS[w.kind] ?? 'light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock, fovHalf: FOV, camera: basis, bakeMs, weather: CALM, frame: IDENTITY });
  D.TL.bakeHand.start = null;
  for (let k = 0; k < 400; k += 1) {
    const s = T.terrainDraw(ts, w, px, W, H, v(1e6));
    if (s.wanted === 0 && s.baked === 0) break;
  }
  px.fill(0);
  T.terrainDraw(ts, w, px, W, H, v(1e6));
  const rgb = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i += 1) {
    rgb[i * 3] = px[i] & 255;
    rgb[i * 3 + 1] = (px[i] >>> 8) & 255;
    rgb[i * 3 + 2] = (px[i] >>> 16) & 255;
  }
  return { rgb, ts, basis };
}

/** Where on the world to look, found on the OFF world (the map does not move), for each thing asked. */
function spotsOf(w) {
  const out = {};
  const net = T.makeRivers(w);
  T.bakeRiversSome(net, Infinity);
  const ro = T.makeRiverOut();
  let best = -1;
  for (let c = 0; c < net.cells; c += 1) {
    if (net.height[c] < 0.02 || Math.abs(net.P[c * 3 + 1]) > 0.6) continue; // inland, away from the poles
    if (best >= 0 && net.flow[c] <= net.flow[best]) continue;
    T.riverAt(net, net.P[c * 3], net.P[c * 3 + 1], net.P[c * 3 + 2], 1e-4, ro);
    if (ro.river > 0.5) best = c;
  }
  if (best >= 0) out.river = [net.P[best * 3], net.P[best * 3 + 1], net.P[best * 3 + 2]];
  const so = T.makeSubOut();
  const pts = T.fibonacci(40000);
  for (let n = 0; n < 40000; n += 1) {
    const [x, y, z] = [pts[n * 3], pts[n * 3 + 1], pts[n * 3 + 2]];
    T.subriverAt(net, x, y, z, 3e-5, so);
    if (so.river < 0.9) continue;
    T.sample(w, x, y, z, 0.0005, true);
    if (Math.abs(y) > 0.55 || T.sample(w, x, y, z, 0.005, false) < 0.02) continue; // inland, away from the poles
    out.stream = [x, y, z];
    break;
  }
  return out;
}

const tangent = (g) => {
  // any tangent: the pole's cross the point
  const up = Math.abs(g[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const t = [up[1] * g[2] - up[2] * g[1], up[2] * g[0] - up[0] * g[2], up[0] * g[1] - up[1] * g[0]];
  return t;
};

const kind = process.argv[2] ?? 'temperate';
const nth = Number(process.argv[3] ?? 0);
const only = process.argv[4];
const worlds = (eight) => D.worldsOf([kind], nth + 1, eight)[nth];
const off = worlds(false);
const on = worlds(true);
const spots = spotsOf(off);
console.log(kind, nth, 'spots', Object.keys(spots).join(','));
const share = (rgb) => {
  // blue-ish water pixels share: b > r + 12 and b > g (the shelf's blue) for a quick number; ice rivers read near-white-blue, so also report it.
  let wat = 0;
  for (let i = 0; i < W * H; i += 1) {
    const [r, g, b] = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
    if (b > r + 12 && b >= g) wat += 1;
  }
  return (100 * wat) / (W * H);
};
for (const what of ['river', 'stream']) {
  if (only && only !== what) continue;
  const g = spots[what];
  if (!g) {
    console.log(`${what}: none on this world`);
    continue;
  }
  const n = tangent(g);
  for (const away of [1.003, 1.0008]) {
    for (const light of ['DAY', 'SIDE']) {
      const a = panel(off, g, n, away, light);
      const b = panel(on, g, n, away, light);
      const both = Buffer.alloc(W * 2 * 3 * H);
      for (let y = 0; y < H; y += 1) {
        a.rgb.copy(both, y * W * 6, y * W * 3, (y + 1) * W * 3);
        b.rgb.copy(both, y * W * 6 + W * 3, y * W * 3, (y + 1) * W * 3);
      }
      const f = path.join(OUT, `${kind}${nth}-${what}-${away}-${light}${process.env.PAIRS_TAG ?? ""}.png`);
      png(f, W * 2, H, both);
      console.log(`${what} away ${away} ${light}: water-blue pixels off ${share(a.rgb).toFixed(2)}%  on ${share(b.rgb).toFixed(2)}%  -> ${path.basename(f)}`);
    }
  }
}
