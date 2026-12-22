/*
 * NEBULAE's bench: one nebula alone on the black, from the real makers, the real look and a real layer.
 *   node Temp/NEBULAE/bench.cjs <out.png> kind=birth seed=3 age=0.5 from=0,0,-1.6 at=0,0,0 lamps=x,y,z,heat,power;... off=1 waist=0 size=600x322 layer=natural
 */
const path = require('node:path');
const { loader } = require('../SPLIT-OMEGA/same-sky.cjs');
const { png, dyes } = require('./png.cjs');
const L = loader(process.env.TREE ?? path.join(__dirname, '..', '..'));
const [M, V, P] = [L.of('starfieldplus/nebula/makers.ts'), L.of('starfieldplus/nebula/volume.ts'), L.of('../../../Temp/NEBULAE/place.ts')], Y = L.of('seeing/layers.ts'), E = L.of('engine.ts');
const opt = Object.fromEntries(process.argv.slice(3).map((a) => a.split('=')));
const nums = (s) => s.split(',').map(Number);
const [W, H] = (opt.size ?? '300x161').split('x').map(Number);
const D = dyes(), palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...D(n).map((q) => Math.round(q * 255)))]));
const lamps = opt.lamps === 'none' ? [] : (opt.lamps ?? '0.1,0.25,0,0.95,1').split(';').map((s) => { const [x, y, z, heat, power = 1] = nums(s); return { x, y, z, heat, power }; });
const v = V.finish(M.makeNebula({ kind: opt.kind ?? 'birth', seed: Number(opt.seed ?? 3), along: Number(opt.along ?? 0.5), lamps, waist: Number(opt.waist ?? 0), side: Number(opt.side ?? 64) }));
const on = lamps.map(() => opt.off !== '1');
V.finish(V.lightVolume(v, Number(opt.age ?? 0.5), (k) => on[k]));
const eye = nums(opt.from ?? '0,0.1,-1.7'), at = nums(opt.at ?? '0,0,0');
const norm = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); };
const f = norm(at.map((q, i) => q - eye[i])), r = norm([f[2], 0, -f[0]]), u = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]];
const px = new Uint32Array(W * H);
const t = process.hrtime.bigint();
P.drawStanding(px, W, H, { x: eye[0], y: eye[1], z: eye[2], fx: f[0], fy: f[1], fz: f[2], rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], focal: Number(opt.focal ?? 0.9) * H }, [{ volume: v, x: 0, y: 0, z: 0, size: 1, on }], { eye: Y.eyeOf(opt.layer ?? 'natural', palette), ground: E.pixel(3, 7, 5), expose: Number(opt.expose ?? 1) });
png(process.argv[2], [px], 1, W, H, W < 400 ? 3 : 2);
console.log(`${opt.kind ?? 'birth'} ${opt.seed ?? 3}: looked at in ${(Number(process.hrtime.bigint() - t) / 1e6).toFixed(0)} ms`);
