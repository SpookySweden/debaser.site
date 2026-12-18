// Are slopes lit from the side under round eight? (coordinator-1218, 2026-12-18) node Temp/terrain-bake2/side.cjs [kinds]
// The same ground by the same light from the camera's left and from its right: a slope facing one has its back to the other, so many
// pixels are brighter by the one and many by the other. Counts of pixels (of the ground, not the sky) differing by more than 20 in
// their brightest channel, off and on, per world kind and near view.
const D = require('./drive.cjs');
const { T, W, H, palette } = D;
const FOV = 0.5;
const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const CALM = { rows: 16, cols: 32, sunAt: 0, cloud: new Float32Array(512), storm: new Float32Array(512) };
const TINTS = { temperate: 'light-blue', desert: 'coral', airless: 'orchid', ice: 'mint', volcanic: 'tangerine', ocean: 'light-blue' };
const kinds = (process.argv[2] ?? 'temperate,desert,ice,airless').split(',');
const VIEWS = [['range', 1.01], ['range', 1.004], ['valley', 1.004]];
function basisAt(g, n, away) {
  const nl = Math.hypot(...n);
  const q = g.map((v, i) => v - (n[i] / nl) * 2 * (away - 1));
  const ql = Math.hypot(...q);
  const cam = T.makeCamera(q[0] / ql, q[1] / ql, q[2] / ql, n[0] / nl, n[1] / nl, n[2] / nl, away, 0.00005);
  cam.user = 0;
  for (let f = 0; f < 240; f += 1) T.cameraStep(cam, 1 / 60, FOV);
  cam.user = 0;
  return T.cameraBasis(cam, { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 });
}
function draw(w, basis, light) {
  const [a, b, c] = light;
  const l = [a * basis.rx + b * basis.dx + c * basis.fx, a * basis.ry + b * basis.dy + c * basis.fy, a * basis.rz + b * basis.dz + c * basis.fz];
  const ll = Math.hypot(...l);
  const ts = Object.assign(T.makeTerrainState(), { riversAtOnce: true });
  const px = new Uint32Array(W * H);
  const v = () => ({ cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: l[0] / ll, ly: l[1] / ll, lz: l[2] / ll, spin: 0.9, tilt: 0.2, colour: palette[TINTS[w.kind] ?? 'light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock: 100, fovHalf: FOV, camera: basis, bakeMs: 1e6, weather: CALM, frame: IDENTITY });
  D.TL.bakeHand.start = null;
  for (let k = 0; k < 400; k += 1) {
    const s = T.terrainDraw(ts, w, px, W, H, v());
    if (s.wanted === 0 && s.baked === 0) break;
  }
  px.fill(0);
  T.terrainDraw(ts, w, px, W, H, v());
  return px;
}
const bright = (p) => Math.max(p & 255, (p >>> 8) & 255, (p >>> 16) & 255);
for (const kind of kinds) {
  for (const eight of [false, true]) {
    const w = D.worldsOf([kind], 1, eight)[0];
    const row = [];
    for (const [spot, away] of VIEWS) {
      const S = D.SPOTS[spot];
      const basis = basisAt(S.p, S.heading, away);
      const left = draw(w, basis, [-0.9, -0.3, 0.3]);
      const right = draw(w, basis, [0.9, -0.3, 0.3]);
      let more = 0;
      let less = 0;
      let ground = 0;
      for (let i = H * 0.45 * W | 0; i < W * H; i += 1) {
        ground += 1;
        const d = bright(left[i]) - bright(right[i]);
        if (d > 20) more += 1;
        else if (d < -20) less += 1;
      }
      row.push(`${spot} ${away}: ${(100 * more / ground).toFixed(1)}% brighter / ${(100 * less / ground).toFixed(1)}% darker`);
    }
    console.log(`${kind} R8 ${eight ? 'ON ' : 'OFF'} left-lit against right-lit: ${row.join(' | ')}`);
  }
}
