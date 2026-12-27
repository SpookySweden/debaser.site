/* Plain sums of the cloth, to look for faults before anything is painted: thin slices and whole depths of each lattice. node Temp/WEB-DEPTH/plain.cjs <out> [--n 456] [--minute 27] */
'use strict';
const { lib, png } = require('../THE-VIEW/load.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : Number(process.argv[i + 1]); };
const R = lib('cyclical/rails.ts'), W = lib('cyclical/web-ripples.ts'), Q = lib('cyclical/web-cloth.ts'), out = process.argv[2];
const r = W.makeRipples(R.makeCycle(0, opt('n', 456))), centre = Q.chooseCentre(r), cloth = Q.clothAt(r, opt('minute', 27), centre); console.log(centre);
/** The box from its middle, `wide` across, `deep` deep: each dot's cell sampled; places by carry. */
function flat(name, w, h, wide, deep, across = 0, down = 1, into = 2, mid = W.MIDDLE) {
  const a = new Float32Array(w * h), o = new Float64Array(4), s = w / wide, tall = (wide * h) / w; let i = 0;
  for (const l of W.LATTICES) { const finer = W.LATTICES[W.LATTICES.indexOf(l) + 1], per = 2, c = l.cell / per, vol = c ** 3;
    for (let z = 0; z < l.dim[2] * per; z += 1) { const Z = l.from[2] + z * c; for (let y = 0; y < l.dim[1] * per; y += 1) { const Y = l.from[1] + y * c; for (let x = 0; x < l.dim[0] * per; x += 1) { const X = l.from[0] + x * c, q = [X, Y, Z]; if (Math.abs(Q.nearest(q[into] - mid[into])) > deep / 2 + 0.12 || Math.abs(Q.nearest(q[across] - mid[across])) > wide / 2 + 0.12 || Math.abs(Q.nearest(q[down] - mid[down])) > tall / 2 + 0.12) continue; if (l.edge > 0 && Q.heldOf(l, X, Y, Z) === 0) continue; if (finer && X > finer.from[0] && Y > finer.from[1] && Z > finer.from[2] && X < finer.from[0] + finer.dim[0] * finer.cell && Y < finer.from[1] + finer.dim[1] * finer.cell && Z < finer.from[2] + finer.dim[2] * finer.cell && Q.heldOf(finer, X, Y, Z) > 0) continue;
      Q.movedBy(cloth, X, Y, Z, o); const d = Q.nearest(q[into] + o[into] - mid[into]); if (Math.abs(d) > deep / 2) continue; const u = Q.nearest(q[across] + o[across] - mid[across]) * s + w / 2 - 0.5, v = Q.nearest(q[down] + o[down] - mid[down]) * s + h / 2 - 0.5, a0 = Math.floor(u), b0 = Math.floor(v), fu = u - a0, fv = v - b0; for (let e = 0; e < 4; e += 1) { const gx = a0 + (e & 1), gy = b0 + (e >> 1); if (gx < 0 || gy < 0 || gx >= w || gy >= h) continue; a[gy * w + gx] += vol * (e & 1 ? fu : 1 - fu) * (e >> 1 ? fv : 1 - fv); } i += 1; } } } }
  const even = deep / s / s, px = Uint32Array.from(a, (v) => { const t = Math.max(0, Math.min(255, Math.round(255 * (Math.log2(v / even + 0.05) + 4.3) / 8.5))); return ((255 << 24) | (t << 16) | (t << 8) | t) >>> 0; }); png(`${out}/${name}.png`, px, w, h, 2); console.log(name);
}
if (process.argv.includes('--thin')) flat('slice', 512, 512, 4, 0.12); else flat('whole', 512, 512, 4, 4);
if (process.argv.includes('--thin')) flat('slice-block', 640, 384, 1.9, 0.05);
