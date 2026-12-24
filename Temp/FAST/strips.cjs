/*
 * PROOF 6, the ground in strips, one for each core: a whole picture against its left and right half, each drawn by a copy of the ground's code of its own, as two threads would.
 * Runs in a checkout with the new ground's files in it (ground.sh).   node Temp/FAST/strips.cjs [--parts 2] [--views 0,2,5]
 */
'use strict';
const { open } = require('../new-ground/laptop.cjs'), { worldOf, paletteOf, placeOf } = require('../terrain-readable/lib.cjs');
const opt = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }, W = 384, H = 216, parts = Number(opt('parts', 2)), wide = W / parts;
const VIEWS = [['green close by', 'temperate', 0, 1.012], ['green a little up', 'temperate', 0, 1.05], ['sand close by', 'desert', 4, 1.012], ['green from orbit', 'temperate', 0, 2.2], ['-', 'temperate', 0, 1.05], ['coming down, green', 'temperate', 0, 1.006, true]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], fine = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }, at = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; }, tick = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const L = [open('net'), ...Array.from({ length: parts }, () => open('net'))];
  for (const v of opt('views', '0,2,5').split(',').map(Number)) {
    const [name, kind, nth, away, down] = VIEWS[v], fov = Math.atan(H / 2 / (W * 0.55)), sets = L.map((l) => { const { w, body } = worldOf(l, kind, nth), place = placeOf(l, w), cam = l.T.makeCamera(...place.g, ...place.t, down ? 2.35 : away, 0.003), right = cross(place.t, place.g), up = 0.62, flat = Math.sqrt(1 - up * up); return { l, w, body, cam, palette: paletteOf(l), sun: fine(place.g.map((q, i) => q * up + (-right[i] * 0.8 - place.t[i] * 0.6) * flat)), ts: Object.assign(l.T.makeTerrainState(), { riversAtOnce: true }), basis: { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 } }; });
    let clock = 1000; const width = (k) => (k === 0 ? W : wide), px = sets.map((_, k) => new Uint32Array(width(k) * H)), times = sets.map(() => []), apart = [];
    const draw = (k) => { const s = sets[k]; s.l.T.cameraBasis(s.cam, s.basis); px[k].fill(0); const t = performance.now(); const got = s.l.T.terrainDraw(s.ts, s.w, px[k], width(k), H, { cx: W / 2 - (k === 0 ? 0 : (k - 1) * wide), cy: H / 2, r: H / 2, away: Infinity, lx: s.sun[0], ly: s.sun[1], lz: s.sun[2], spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], colour: 0xffa0c0c0, sun: 0xffe0f0ff, airHeight: s.body.air, palette: s.palette, clock, manmade: false, fovHalf: fov, camera: { ...s.basis }, now: () => performance.now(), crispStep: 0, weather: null }); return [performance.now() - t, got]; };
    for (const s of sets) for (let n = 0; n < 60; n += 1) s.l.T.cameraStep(s.cam, 1 / 60, fov);
    for (let n = 0; n < 1500; n += 1) { clock += 1 / 60; let done = n > 700; for (let k = 0; k < sets.length; k += 1) if (draw(k)[1].wanted !== 0) done = false; if (done) break; await tick(2); }
    const compare = () => { let d = 0; for (let k = 1; k < sets.length; k += 1) for (let y = 0; y < H; y += 1) for (let x = 0; x < wide; x += 1) if (px[k][y * wide + x] !== px[0][y * W + (k - 1) * wide + x]) d += 1; return d / (W * H); };
    const still = compare(), frames = down ? 170 : 80, from = 20;
    for (let n = 0; n < frames; n += 1) { clock += 1 / 60; const order = sets.map((_, k) => (k + n) % sets.length); for (const k of order) { const s = sets[k]; if (down) s.cam.lhAim = Math.log(1.35) + (Math.log(away - 1) - Math.log(1.35)) * Math.min(1, n / (frames - 1)); else s.l.T.cameraPan(s.cam, 0, 0.0022); s.l.T.cameraStep(s.cam, 1 / 60, fov); s.cam.idle = -1e9; const [ms] = draw(k); if (n >= from) times[k].push(ms); } apart.push(compare()); await tick(12); }
    const slowest = times[1].map((_, i) => Math.max(...times.slice(1).map((t) => t[i]))), two = (a) => `${at(a, 0.5).toFixed(1)} / ${at(a, 0.95).toFixed(1)}`;
    console.log(`STRIPS ${name}: whole ${two(times[0])} ms; ${parts} strips, the slowest of each picture ${two(slowest)} ms (${(at(times[0], 0.5) / at(slowest, 0.5)).toFixed(2)} and ${(at(times[0], 0.95) / at(slowest, 0.95)).toFixed(2)} times); cells that differ at rest ${(100 * still).toFixed(3)}, moving ${(100 * at(apart, 0.5)).toFixed(3)} (most ${(100 * Math.max(...apart)).toFixed(2)}) in 100`);
  }
  console.log(`STRIPS ${require('node:os').cpus()[0].model}`); process.exit(0);
})();
