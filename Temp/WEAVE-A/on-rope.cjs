// Where to look, all five depths, by one rule: a rope near the middle, thick and drawn long one way (`onRope` is lane B's, claude/weave-b, gather.cjs), seen from where it lies slantwise across the picture. Writes <out.json>. node --max-old-space-size=7000 on-rope.cjs <out.json> [deep 5]
"use strict";
const fs = require("fs"), { viewOf, F, N } = require("./lay.cjs"), out = process.argv[2], deep = Number(process.argv[3] ?? 5), places = [[0.4256, 0.1492, 0.0689]], all = {}, t0 = performance.now(); void N;
function onRope({ dots }, wide) {
  const n1 = 60, cell = (0.6 * wide) / n1, a = new Map(); for (let i = 0; i < dots.length; i += 4) { const c = [0, 1, 2].map((q) => Math.floor(dots[i + q] / cell + n1 / 2)); if (c.some((v) => v < 0 || v >= n1)) continue; const j = (c[2] * n1 + c[1]) * n1 + c[0]; a.set(j, (a.get(j) ?? 0) + 1); }
  let best = null; const thick = [...a].sort((p, q) => q[1] - p[1]).slice(0, 400);
  for (const [j] of thick) { const c = [j % n1, Math.floor(j / n1) % n1, Math.floor(j / n1 / n1)], R = 9, m = [0, 0, 0], s = [0, 0, 0, 0, 0, 0]; let w = 0;
    for (let z = -R; z <= R; z += 1) for (let y = -R; y <= R; y += 1) for (let x = -R; x <= R; x += 1) { if (x * x + y * y + z * z > R * R) continue; const X = c[0] + x, Y = c[1] + y, Z = c[2] + z; if (X < 0 || Y < 0 || Z < 0 || X >= n1 || Y >= n1 || Z >= n1) continue; const v = Math.min(60, a.get((Z * n1 + Y) * n1 + X) ?? 0); w += v; [x, y, z].forEach((p, q) => { m[q] += p * v; }); [x * x, y * y, z * z, x * y, y * z, z * x].forEach((p, q) => { s[q] += p * v; }); }
    m.forEach((v, q) => { m[q] = v / w; }); const [xx, yy, zz, xy, yz, zx] = [s[0] / w - m[0] ** 2, s[1] / w - m[1] ** 2, s[2] / w - m[2] ** 2, s[3] / w - m[0] * m[1], s[4] / w - m[1] * m[2], s[5] / w - m[2] * m[0]]; let v = [0.6, 0.5, 0.62]; let l = 0; for (let i = 0; i < 30; i += 1) { v = [xx * v[0] + xy * v[1] + zx * v[2], xy * v[0] + yy * v[1] + yz * v[2], zx * v[0] + yz * v[1] + zz * v[2]]; l = Math.hypot(...v); v = v.map((q) => q / l); }
    const long = l / (xx + yy + zz), off = Math.hypot(...m) / R, near = Math.hypot(...c.map((q) => q - n1 / 2)) / n1, worth = long * Math.log2(w) * (1 - off) * (1 - 0.6 * near); if (best === null || worth > best.worth) best = { worth, long, w, at: c.map((q) => (q + 0.5 - n1 / 2) * cell), way: v }; }
  return best;
}
for (let k = 1; k <= deep; k++) {
  const patch = F.chainOf(places)[k - 1], wide = 4 ** (1 - k), on = onRope(patch.cloth, wide), look = on.at.map((v, c) => v + patch.middle[c]); let best = null;
  for (let seen = 0; seen < 360; seen += 5) for (const tip of [0, 0.2, -0.2, 0.45, -0.45]) { const v = viewOf(k, { where: { look, seen, tip, aside: [0, 0] } }), dot = (a) => a[0] * on.way[0] + a[1] * on.way[1] + a[2] * on.way[2], slant = Math.abs(Math.atan(dot(v.down) / dot(v.right))), far = Math.abs(dot(v.ahead)) * 2 + Math.abs(slant - 0.42) + 0.15 * Math.abs(tip); if (!best || far < best.far) best = { far, seen, tip, slant }; }
  all[k] = { places: [...places], look, seen: best.seen, tip: best.tip, aside: [0, 0], way: on.way }; places.push(look); fs.writeFileSync(out, JSON.stringify(all, null, 1) + "\n");
  console.log(`${((performance.now() - t0) / 1000).toFixed(0)} s, depth ${k}: ${on.long.toFixed(2)} long, seen from ${best.seen}, tip ${best.tip}, slant ${((best.slant * 180) / Math.PI).toFixed(0)}`);
}
