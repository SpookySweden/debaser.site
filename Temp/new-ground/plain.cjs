// THE NEW GROUND, piece E: stills of the second fall of D3's film (real.cjs's `film` path, its last three seconds): the plain that lay in stripes of water.
//   node Temp/new-ground/plain.cjs outdir [--ways new,D] [--at 900,1000,1080,1190]
const { Worker, isMainThread, workerData } = require('node:worker_threads'), { execFileSync } = require('node:child_process'), path = require('node:path'), fs = require('node:fs');
const out = process.argv[2], opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, W = 384, H = 216;
const ease = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
if (isMainThread) { fs.mkdirSync(out, { recursive: true }); for (const way of opt('ways', 'new,D').split(',')) new Worker(__filename, { argv: process.argv.slice(2), workerData: way }); } else {
  const { open } = require('./hour.cjs'), { worldOf, paletteOf, placeOf } = require('../terrain-readable/lib.cjs'), L = open(workerData, true), { w, body } = worldOf(L, 'temperate', 0), place = placeOf(L, w), palette = paletteOf(L);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], fine = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, focal = W * 0.55, fov = Math.atan(H / 2 / focal), right = cross(place.t, place.g), up = 0.62, flat = Math.sqrt(1 - up * up);
  const sun = fine(place.g.map((v, i) => v * up + (-right[i] * 0.8 - place.t[i] * 0.6) * flat)), cam = L.T.makeCamera(...place.g, ...place.t, 2.35, 0.003), ts = Object.assign(L.T.makeTerrainState(), { riversAtOnce: true }), basis = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 }, px = new Uint32Array(W * H);
  // (Only the pictures wanted are drawn, each till it is whole.)
  const high = (s) => (s < 11 ? [1.35, 0.006, ease((s - 1.5) / 4.8)] : s < 14.5 ? [0.006, 0.7, ease((s - 11) / 2.5)] : [0.7, 0.005, ease((s - 14.5) / 2.8)]), slide = (s) => (s > 6 && s < 11 ? 0.002 * ease(s - 6) * ease(11 - s) : s > 12.5 && s < 14.5 ? 0.45 * ease((s - 12.5) / 0.6) * ease((14.5 - s) / 0.6) : s > 17.6 ? 0.002 * ease(s - 17.6) : 0);
  let clock = 1000; const want = opt('at', '900,1000,1080,1190').split(',').map(Number);
  for (let n = 0; n < 60; n += 1) L.T.cameraStep(cam, 1 / 60, fov);
  for (let n = 0; n <= Math.max(...want); n += 1) {
    const [a, b, t] = high(n / 60); cam.lhAim = Math.log(a) + (Math.log(b) - Math.log(a)) * t; if (slide(n / 60) > 0) L.T.cameraPan(cam, 0, slide(n / 60)); L.T.cameraStep(cam, 1 / 60, fov); cam.idle = -1e9;
    if (!want.includes(n)) continue;
    for (let k = 0; k < 40; k += 1) { clock += 0.5; px.fill(0); L.T.cameraBasis(cam, basis); const s = L.T.terrainDraw(ts, w, px, W, H, { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: sun[0], ly: sun[1], lz: sun[2], spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], colour: 0xffa0c0c0, sun: 0xffe0f0ff, airHeight: body.air, palette, clock, manmade: false, fovHalf: fov, camera: { ...basis }, bakeMs: 1e6, now: () => 0, crispStep: 0, weather: null }); if (s.wanted === 0 && k > 3) break; }
    for (let i = 0; i < px.length; i += 1) if (px[i] === 0) px[i] = 0xff000000;
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', '-', '-vf', `scale=${W * 4}:${H * 4}:flags=neighbor`, '-frames:v', '1', path.join(out, `${n}-${workerData}.png`)], { input: Buffer.from(px.buffer) });
  }
}
