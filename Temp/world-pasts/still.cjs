// One still a world: today, and with its past. node Temp/world-pasts/still.cjs <folder> <ids,> [scale]
const fs = require('node:fs'); const path = require('node:path'); const { open, worldOf, ball, save, unit, cross } = require('./lib.cjs'); const { fly } = require('../terrain-readable/lib.cjs');
const [out, ids, scale = '3'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true }); const L = open(); const S = 270;
(async () => { for (const id of ids.split(',')) {
  const w = worldOf(L, id); const p = w.past; const b = p.list.filter((e) => e.what === 'basin').sort((a, c) => c.size - a.size)[0]; const r = p.rays.slice().sort((a, c) => c.long - a.long).find((e) => e.x * b.x + e.y * b.y + e.z * b.z > 0.1); const g = unit(r ? [b.x + r.x, b.y + r.y, b.z + r.z] : [b.x, b.y + 0.2, b.z + 0.3]); const right = unit(cross([0, 1, 0], g)); const up = cross(g, right);
  const sun = unit(g.map((x, n) => x * 0.55 - right[n] * 0.72 + up[n] * 0.42)); const from = Date.now(); const px = ball(L, w, { g, sun, S }); console.log(id, 'drawn', Date.now() - from, 'ms', p.list.length, 'things');
  // Today: the same place and sun, by today's own ground code.
  let last = null; L.P.PASTS.on = false; const t = unit(cross(right, g).map((x) => -x)); fly(L, { id, path: 'still', away: 1.8, frames: 1, W: S, H: S, over: { g, t }, white: true, suns: () => ({ first: sun }) }, (f) => { last = f.px; }); const today = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i += 1) { today[i * 3] = last[i] & 255; today[i * 3 + 1] = (last[i] >>> 8) & 255; today[i * 3 + 2] = (last[i] >>> 16) & 255; }
  await save([{ px: today, w: S, h: S }, { px, w: S, h: S }], path.join(out, `${id}.png`), Number(scale));
} })();
