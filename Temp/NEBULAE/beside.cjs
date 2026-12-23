/*
 * NEBULAE: one nebula as two trees of the code make it, side by side, and what making, lighting and looking took in each.
 *   node Temp/NEBULAE/beside.cjs <another tree holding app/lib> <out.png> [kind=birth seed=3 age=0.5 from=0,0.1,-1.7 side=96 size=300x161]
 */
const path = require('node:path');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const { png, dyes } = require('./png.cjs');
const opt = Object.fromEntries(process.argv.slice(4).map((a) => a.split('=')));
const nums = (s) => s.split(',').map(Number);
const [W, H] = (opt.size ?? '300x161').split('x').map(Number);
const D = dyes();
const px = [process.argv[2], path.join(__dirname, '..', '..')].map((root) => {
  const L = loader(root);
  const [M, V, P] = [L.of('starfieldplus/nebula/makers.ts'), L.of('starfieldplus/nebula/volume.ts'), L.of(require('node:fs').existsSync(path.join(root, 'app/lib/backdrops/starfieldplus/nebula/place.ts')) ? 'starfieldplus/nebula/place.ts' : '../../../Temp/NEBULAE/place.ts')], Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
  const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))]));
  const lamps = opt.lamps === 'none' ? [] : (opt.lamps ?? '0.1,0.25,0,0.95,1;-0.5,0.1,0.3,0.6,0.4').split(';').map((s) => { const [x, y, z, heat, power = 1] = nums(s); return { x, y, z, heat, power }; });
  const said = [];
  const timed = (what, f) => { const t = process.hrtime.bigint(); const r = f(); said.push(`${what} ${(Number(process.hrtime.bigint() - t) / 1e6).toFixed(0)} ms`); return r; };
  // (Once small, so the code is warm.)
  V.finish(V.lightVolume(V.finish(M.makeNebula({ kind: 'birth', seed: 1, along: 0, lamps, side: 24 })), 0.5));
  const v = timed('made', () => V.finish(M.makeNebula({ kind: opt.kind ?? 'birth', seed: Number(opt.seed ?? 3), along: Number(opt.along ?? 0.5), long: Number(opt.long ?? 1.5), thick: Number(opt.thick ?? 0.5), lamps, side: Number(opt.side ?? 96) })));
  const on = lamps.map(() => true);
  timed('lit', () => V.finish(V.lightVolume(v, Number(opt.age ?? 0.5), () => true)));
  const eye = nums(opt.from ?? '0,0.1,-1.7'), at = nums(opt.at ?? '0,0,0');
  const norm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
  const f = norm(at.map((q, i) => q - eye[i])), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
  const cam = { x: eye[0], y: eye[1], z: eye[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: Number(opt.focal ?? 0.9) * H };
  const out = new Uint32Array(W * H);
  const how = { eye: Y.eyeOf(opt.layer ?? 'natural', palette), ground: E.pixel(3, 7, 5), expose: 1 };
  P.drawStanding(new Uint32Array(80 * 45), 80, 45, { ...cam, focal: 40 }, [{ volume: v, x: 0, y: 0, z: 0, size: 1, on }], how);
  timed('looked', () => P.drawStanding(out, W, H, cam, [{ volume: v, x: 0, y: 0, z: 0, size: 1, on }], how));
  console.log(said.join(', '), `(${W * H} lines at most)`);
  return out;
});
png(process.argv[3], px, 2, W, H, 2);
