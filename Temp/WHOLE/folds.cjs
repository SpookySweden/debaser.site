/*
 * How much of the cloth has fallen in one way (walls), two (threads) and all three (knots), by one yardstick, for the lane's web and for the bench's. Numbers only.
 *   node Temp/WHOLE/folds.cjs lane [--n 456] [--strengths 1,1.5,2,2.5]     (needs the lane's files: `git checkout origin/claude/web-in-depth -- app/lib/backdrops/cyclical`)
 * The bench's own come from `room.cjs --folds`.
 */
'use strict';
/** `d(i, q)`: how far dot i has gone, way q, in squares, on `nx` by `ny` by `nz` that is read `edge` squares inside its faces. */
function sharesOf(d, [nx, ny, nz], edge = 2) {
  let [n, one, two, three] = [0, 0, 0, 0]; const e = [1, nx, nx * ny], v = new Float64Array(9);
  for (let z = edge; z < nz - edge; z += 2) for (let y = edge; y < ny - edge; y += 2) for (let x = edge; x < nx - edge; x += 2) {
    const i = (z * ny + y) * nx + x; for (let q = 0; q < 3; q += 1) for (let k = 0; k < 3; k += 1) v[q * 3 + k] = 0.5 * (d(i + e[k], q) - d(i - e[k], q)) + (q === k ? 1 : 0);
    const a = v[0], b = (v[1] + v[3]) / 2, c = (v[2] + v[6]) / 2, f = v[4], g = (v[5] + v[7]) / 2, h = v[8], m = (a + f + h) / 3, p1 = b * b + c * c + g * g, p = Math.sqrt(((a - m) ** 2 + (f - m) ** 2 + (h - m) ** 2 + 2 * p1) / 6) + 1e-9, A = (a - m) / p, D = (f - m) / p, F = (h - m) / p, B = b / p, C = c / p, G = g / p, t = Math.acos(Math.max(-1, Math.min(1, (A * (D * F - G * G) - B * (B * F - G * C) + C * (B * G - D * C)) / 2))) / 3, most = m + 2 * p * Math.cos(t), least = m + 2 * p * Math.cos(t + (2 * Math.PI) / 3), middle = 3 * m - most - least;
    n += 1; if (most < 0.32) three += 1; else if (middle < 0.32) two += 1; else if (least < 0.32) one += 1;
  }
  return [one, two, three].map((s) => ((100 * s) / n).toFixed(1));
}
module.exports = { sharesOf };
if (require.main !== module) return;
const { lib } = require('../THE-VIEW/load.cjs'), R = lib('cyclical/web-ripples.ts'), C = lib('cyclical/web-cloth.ts'), { makeCycle } = lib('cyclical/rails.ts'), opt = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i === -1 ? or : process.argv[i + 1]; };
for (const n of opt('n', '456').split(',').map(Number)) { const ripples = R.makeRipples(makeCycle(0, n, { detail: 'low' })); for (const s of opt('strengths', '1,1.5,2,2.5').split(',').map(Number)) { const say = [0, 1, 2].map((k) => { const l = R.LATTICES[k], g = (m) => C.gatherLattice({ ...ripples, amp: ripples.amp * s }, k, m, null), at = g(27), far = g(50).far; return `${l.name} walls ${sharesOf((i, q) => at.off[i * 3 + q] / 256, l.dim, 4).join(' threads ').replace(/ threads ([\d.]+)$/, ' knots $1')}, at 50:00 as far as ${far.toFixed(1)} of ${l.reach}`; }); console.log(`LANE cycle ${n} strength ${s}: ${say.join(' | ')}`); } }
