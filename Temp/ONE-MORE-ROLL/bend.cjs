/* THE WEB BENT TO THE MAP: how far each of the map's galaxies is from the nearest lit thread of the web at depth 0, before and after, in cells at 600 x 323 (as `law.cjs` counts it), what it costs, and how much cloth is drawn.
   node --max-old-space-size=6000 Temp/ONE-MORE-ROLL/bend.cjs [--n 480] [--minutes 10,20,27,35] */
'use strict';
const { layer, cut, far, galaxies, ripples, centre, K, opt, W, H } = require('./law.cjs');
const lib = (n) => K.lib(`cyclical/${n}`);
/** Middle and nine in ten: unbent, bent; and the steepest of the bend. */
function apart(minute, says = () => undefined) {
  const C = lib('web-cloth.ts'), B = lib('out-bend.ts'), cloth = C.clothAt(ripples, minute, centre), { list } = galaxies(minute), map = Float32Array.from(list.flatMap(([x, y]) => [x, y])), told = () => { const a = layer(C, minute, 2, true, undefined, 3, cloth.at[1].off), t = cut(a, 0.12), d = far(a.map((v) => (v >= t && v > 0 ? 1 : 0))), l = list.map(([x, y]) => d(x * W, y * W)).sort((p, q) => p - q); return [l[l.length >> 1], l[Math.floor(l.length * 0.9)]]; }, was = told();
  const t0 = performance.now(), level = B.bendFor(cloth, map), t1 = performance.now(); B.layBent(cloth, level); const t2 = performance.now(); let steep = 0, most = 0; const { way, nx, ny, cell } = level; for (let i = 0; i < nx * ny; i += 1) { most = Math.max(most, Math.hypot(way[i * 3], way[i * 3 + 1])); for (const j of [i % nx < nx - 1 ? i + 1 : i + 1 - nx, (i + nx) % (nx * ny)]) steep = Math.max(steep, Math.hypot(...[0, 1, 2].map((c) => way[j * 3 + c] - way[i * 3 + c])) / cell); }
  const now = told(); says(`${minute}:00: ${was.map((v) => v.toFixed(1)).join(' / ')} -> ${now.map((v) => v.toFixed(1)).join(' / ')} cells; cloth drawn by at most ${(100 * steep).toFixed(0)} in 100, moved by at most ${(most * 600).toFixed(1)} cells; ${(t1 - t0).toFixed(0)} ms to find, ${(t2 - t1).toFixed(0)} to lay`); return { was, now, steep };
}
module.exports = { apart };
if (require.main === module) for (const m of opt('minutes', '10,20,27,35').split(',').map(Number)) apart(m, console.log);
