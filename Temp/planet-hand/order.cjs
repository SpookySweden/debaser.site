// CAUSE BEFORE EFFECT: does the land keep the order of strokes when old ones are only added up? node order.cjs
// A valley that falls along x. LIVED: each stroke in its turn, with a rest between. ADDED UP: all amounts at once, then a rest. GROUPS: one pause after another, each added up, in order.
const { makeLand } = require('./land.js'); const M = 128, REST = 900;
const valley = () => { const L = makeLand(M, 1); L.crag.fill(256); for (let i = 0; i < M * M; i += 1) { const x = i % M, y = (i / M) | 0; L.rock[i] = 9000 - x * 45 + Math.min(4000, Math.abs(y - 64) * 150); L.soil[i] = 60; } L.settle(); return L; };
const rest = (L, n = REST) => { for (let k = 0; k < n; k += 1) L.step(); };
const pour = (L, what, spots, ticks) => { for (let k = 0; k < ticks; k += 1) { for (const [x, y, r] of spots) L.act(what, x, y, r, false); L.step(); } };
const DAM = [[84, 52, 5], [84, 58, 5], [84, 64, 5], [84, 70, 5], [84, 76, 5]];
const S = { rain: (L) => pour(L, 'rain', [[30, 64, 10]], 150), dam: (L) => pour(L, 'raise', DAM, 90), lava: (L) => pour(L, 'lava', [[60, 64, 6]], 120), sand: (L) => pour(L, 'sand', [[70, 64, 8]], 120), pit: (L) => pour(L, 'lower', [[82, 64, 8]], 90) };
// All of a group's amounts laid down in one step: the acts of every stroke without a step between.
const added = (L, names) => { const step = L.step; L.step = () => {}; for (const n of names) S[n](L); L.step = step; rest(L); };
const behind = (L, field) => { let s = 0; for (let y = 34; y < 94; y += 1) for (let x = 60; x < 84; x += 1) s += L[field][y * M + x]; return s / 1024; };
const apart = (A, B) => { let s = 0, n = 0; for (let i = 0; i < M * M; i += 1) { const d = Math.abs(A.G[i] - B.G[i]); if (d > 256) n += 1; s = Math.max(s, d); } return `${n} places differ by over a quarter sheet, ${(s / 1024).toFixed(1)} sheets at worst`; };
const cost = []; const timed = (what, run) => { const t = process.hrtime.bigint(); const r = run(); cost.push(`${what} ${(Number(process.hrtime.bigint() - t) / 1e9).toFixed(1)} s`); return r; };
for (const [title, order, field] of [['RAIN, THEN A DAM', ['rain', 'dam'], 'water'], ['A DAM, THEN RAIN', ['dam', 'rain'], 'water'], ['LAVA, THEN A DAM', ['lava', 'dam'], 'rock'], ['SAND, THEN A DAM', ['sand', 'dam'], 'sand'], ['SAND, THEN A PIT', ['sand', 'pit'], 'sand']]) {
  const lived = timed('lived', () => { const L = valley(); for (const n of order) { S[n](L); rest(L); } return L; }); const sum = timed('added up', () => { const L = valley(); added(L, order); return L; }); const groups = timed('groups', () => { const L = valley(); for (const n of order) added(L, [n]); return L; });
  const o = valley(); const f = (L) => (behind(L, field) - behind(o, field)).toFixed(0);
  console.log(`     by order ${title}: ${field} above the dam: lived ${f(lived)}, added up ${f(sum)}, groups in order ${f(groups)}; added up: ${apart(lived, sum)}; groups: ${apart(lived, groups)}`);
}
console.log(`     by order seconds: ${cost.slice(0, 3).join(', ')}`);
