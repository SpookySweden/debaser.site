/* The web's own matter for the bench: the page's helper gathers depth after depth about a rope, and each depth's cloth is kept as plain numbers for `threads.c`. node --max-old-space-size=7000 Temp/WEAVE-B/gather.cjs [--deep 5]
 * kept/cloth-k.bin: 8 whole numbers (nx, ny, nz, 0...), 8 reals (the picture's width, the ball, the dots' gap, 0...), then for every dot of the lattice where it is (x, y, z from the ball's middle, heat), 1e9 where there is none. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { lib, opt, ripples } = require('../WEB-DEPTH/kit.cjs'), T = lib('cyclical/web-thread.ts'), N = lib('cyclical/web-near.ts'), H = lib('cyclical/web-hairs.ts');
const n = 456, minute = 27, out = path.join(__dirname, 'kept'), r = ripples(n), deep = Number(opt('deep', 5)), t0 = performance.now(); fs.mkdirSync(out, { recursive: true });
/** The best place on a rope near the middle: thick, and drawn long one way (by how its neighbours lie). */
function onRope({ dots }, wide) {
  const n1 = 60, cell = (0.6 * wide) / n1, a = new Map(); for (let i = 0; i < dots.length; i += 4) { const c = [0, 1, 2].map((q) => Math.floor(dots[i + q] / cell + n1 / 2)); if (c.some((v) => v < 0 || v >= n1)) continue; const j = (c[2] * n1 + c[1]) * n1 + c[0]; a.set(j, (a.get(j) ?? 0) + 1); }
  let best = null; const thick = [...a].sort((p, q) => q[1] - p[1]).slice(0, 400);
  for (const [j] of thick) { const c = [j % n1, Math.floor(j / n1) % n1, Math.floor(j / n1 / n1)], R = 9, m = [0, 0, 0], s = [0, 0, 0, 0, 0, 0]; let w = 0;
    for (let z = -R; z <= R; z += 1) for (let y = -R; y <= R; y += 1) for (let x = -R; x <= R; x += 1) { if (x * x + y * y + z * z > R * R) continue; const X = c[0] + x, Y = c[1] + y, Z = c[2] + z; if (X < 0 || Y < 0 || Z < 0 || X >= n1 || Y >= n1 || Z >= n1) continue; const v = Math.min(60, a.get((Z * n1 + Y) * n1 + X) ?? 0); w += v; [x, y, z].forEach((p, q) => { m[q] += p * v; }); [x * x, y * y, z * z, x * y, y * z, z * x].forEach((p, q) => { s[q] += p * v; }); }
    m.forEach((v, q) => { m[q] = v / w; }); const [xx, yy, zz, xy, yz, zx] = [s[0] / w - m[0] ** 2, s[1] / w - m[1] ** 2, s[2] / w - m[2] ** 2, s[3] / w - m[0] * m[1], s[4] / w - m[1] * m[2], s[5] / w - m[2] * m[0]]; let v = [0.6, 0.5, 0.62]; let l = 0; for (let i = 0; i < 30; i += 1) { v = [xx * v[0] + xy * v[1] + zx * v[2], xy * v[0] + yy * v[1] + yz * v[2], zx * v[0] + yz * v[1] + zz * v[2]]; l = Math.hypot(...v); v = v.map((q) => q / l); }
    const long = l / (xx + yy + zz), off = Math.hypot(...m) / R, near = Math.hypot(...c.map((q) => q - n1 / 2)) / n1, worth = long * Math.log2(w) * (1 - off) * (1 - 0.6 * near); if (best === null || worth > best.worth) best = { worth, long, w, at: c.map((q) => (q + 0.5 - n1 / 2) * cell), way: v }; }
  return best;
}
const helper = T.makeWebHelper(false), places = [[0.4256, 0.1492, 0.0689]], all = [];
for (let k = 1; k <= deep; k += 1) {
  const { reply } = helper({ id: k, u: 0, n, spread: 0, minute, hairs: { net: true, u: 0, n, minute, until: N.untilOf(minute, 0, 50), place: places[k - 1], depth: k, ...(k === 1 ? { first: r.at[2], amp: r.amp } : {}) } }); if (reply.type !== 'patch') throw new Error(JSON.stringify(reply));
  const { cloth, middle, ball, net } = reply.patch, wide = H.wideOf(k), { q, r: c, d, dots } = cloth, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < q.length; i += 1) { lo[i % 3] = Math.min(lo[i % 3], q[i]); hi[i % 3] = Math.max(hi[i % 3], q[i]); }
  const dim = lo.map((v, i) => (hi[i] - v + 1) * c), body = new Float32Array(dim[0] * dim[1] * dim[2] * 4).fill(1e9);
  for (let i = 0, o = 0; i < q.length; i += 3) for (let z = 0; z < c; z += 1) for (let y = 0; y < c; y += 1) for (let x = 0; x < c; x += 1, o += 4) body.set(dots.subarray(o, o + 4), (((((q[i + 2] - lo[2]) * c + z) * dim[1] + (q[i + 1] - lo[1]) * c + y) * dim[0]) + (q[i] - lo[0]) * c + x) * 4);
  fs.writeFileSync(`${out}/cloth-${k}.bin`, Buffer.concat([Buffer.from(Int32Array.from([...dim, 0, ...lo.map((v) => v * c), 0]).buffer), Buffer.from(Float32Array.from([wide, ball, d, 0, 0, 0, 0, 0]).buffer), Buffer.from(body.buffer)]));
  if (net) fs.writeFileSync(`${out}/net.bin`, Buffer.from(net.at.buffer, net.at.byteOffset, net.at.byteLength));
  const on = onRope(cloth, wide); all.push({ depth: k, wide, middle, look: on.at, way: on.way }); places.push(on.at.map((v, i) => v + middle[i]));
  console.log(`${((performance.now() - t0) / 1000).toFixed(1)} s  depth ${k}: ${dim.join(' x ')} lattice, ${dots.length / 4} dots, gap ${(d / wide).toFixed(4)} of the picture; rope at ${on.at.map((v) => (v / wide).toFixed(3))}, ${on.long.toFixed(2)} long, ${on.w} dots`);
}
fs.writeFileSync(`${out}/places.json`, `${JSON.stringify(all, null, 1)}\n`);
