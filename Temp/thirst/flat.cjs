// THE FLAT GROUND, three ways side by side, from above: as it is now (no pattern) | (a) waves any way, read softly | (b) holes and spots only. Judged by eye.
//   node Temp/thirst/flat.cjs <out.png> [kind:nth ...]
const { load, worldOf } = require('../terrain-readable/lib.cjs'); const { belts, square, inkOf } = require('./map.cjs'); const sharp = require('sharp');
const F = 'grown/thirst.ts';
const A = [[F, 't[7] = smooth(STEEP_NONE, STEEP_FULL, s * RELIEF);', 't[7] = 1; { const f = smooth(STEEP_NONE, STEEP_FULL, s * RELIEF); const r = [part(5) - 0.5, part(6) - 0.5, part(7) - 0.5]; const o = r[0] * t[0] + r[1] * t[1] + r[2] * t[2]; let m = 0; for (let n = 0; n < 3; n += 1) { r[n] -= o * t[n]; m += r[n] * r[n]; } m = Math.sqrt(m); let q = 0; for (let n = 0; n < 3; n += 1) { OUT[1 + n] = f * OUT[1 + n] / (s || 1) + (1 - f) * r[n] / m; q += OUT[1 + n] ** 2; } q = Math.sqrt(q); for (let n = 0; n < 3; n += 1) OUT[1 + n] *= s / q; }'],
  [F, 'const one = smooth(0.35, 0.8, (Math.sqrt(ux * ux + uy * uy + uz * uz) * LONG) / all);', 'const one = 1;'], [F, 'export function bandsAt(', 'export function bandsAt(w: World, x: number, y: number, z: number, fp: number): number { let v = 0; const d = LONG * 0.2; for (const [a, b, c] of [[0, 0, 0], [d, 0, 0], [-d, 0, 0], [0, d, 0], [0, -d, 0], [0, 0, d], [0, 0, -d]]) v += bandsHard(w, x + a, y + b, z + c, fp); return v / 7; }\nfunction bandsHard(']];
const B = [[F, 'export function bandsAt(w: World, x: number, y: number, z: number, fp: number): number {', `export function bandsAt(w: World, x: number, y: number, z: number, fp: number): number {
  const own = bandsHard(w, x, y, z, fp); if (!seen(x, y, z, fp)) return 0;
  const near = trainsBy(w, Math.floor((x + 1) / APART) + 2, Math.floor((y + 1) / APART) + 2, Math.floor((z + 1) / APART) + 2); let best = 9, flat = 0;
  for (let n = 0; n < near.length; n += EACH) { const d = Math.hypot(x - near[n], y - near[n + 1], z - near[n + 2]) / LONG; if (d > 0.5 || d >= best) continue; let lone = true; for (let m = 0; m < near.length && lone; m += EACH) if (near[m + 6] > near[n + 6] && Math.hypot(near[m] - near[n], near[m + 1] - near[n + 1], near[m + 2] - near[n + 2]) < 0.95 * LONG) lone = false; if (lone) { best = d; flat = 1 - near[n + 7]; } }
  return best > 0.42 || flat < 0.5 ? own : 11 - best / 0.42; }
function bandsHard(w: World, x: number, y: number, z: number, fp: number): number {`],
  ['grown/life.ts', 'who = better + BELT * dry * bands(w, x, y, z, at.fp) > 0 ? 2 : 0;', '{ const v = bands(w, x, y, z, at.fp); if (v < 2) who = better + BELT * dry * v > 0 ? 2 : 0; else { const f = v - 10; who = Math.abs(better) / BELT < 0.12 + f * 0.9 && Math.abs(better) > 0.1 * BELT ? (better > 0 ? 0 : 2) : better > 0 ? 2 : 0; } }']];
(async () => {
  const [out, ...which] = process.argv.slice(2); const rows = []; const Ls = [[], A, B].map((plants) => { const L = load({ plants }); L.LIFE.GROWN.on = true; L.LIFE.GROWN.thirst.on = true; return L; });
  for (const id of which) { const [kind, nth] = id.split(':'); const all = Ls.map((L) => { const { w } = worldOf(L, kind, Number(nth)); const net = L.T.makeRivers(w); L.T.bakeRiversSome(net, Infinity); return { L, w, net }; }); for (const p of belts(all[0].L, all[0].w, { least: 0, most: 0.0011, many: 2 })) rows.push(all.map(({ L, w, net }) => square(L, w, net, p, 8, 16))); }
  const n = rows[0][0].n, G = 8, wide = 3 * n + 2 * G, px = Buffer.alloc(rows.length * (n + G) * wide * 3, 20);
  rows.forEach((r, ri) => r.forEach((s, si) => { for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) px.set(inkOf(Ls[0], s.kinds[y * n + x], s.lit[y * n + x]), ((ri * (n + G) + y) * wide + si * (n + G) + x) * 3); }));
  await sharp(px, { raw: { width: wide, height: rows.length * (n + G), channels: 3 } }).png().toFile(out); console.log(rows.length, 'rows');
})();
