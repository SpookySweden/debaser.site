// ICE IN NUMBERS.  node Temp/ice/numbers.cjs [--kinds ice,temperate] [--many 4]   how much of the land ice lies on and lay on, joints before the blend, lakes, how wide a valley is, milliseconds a piece.
const Lib = require('../land-by-rain/lib.cjs'); const path = require('node:path');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
/** The site's laws without the drawing, ice on. */
function loadIce(opts) { const L = Lib.load(opts); L.ice = L.of(path.join(Lib.GROWN, 'ice.ts')); L.ground = L.of(path.join(Lib.GROWN, 'ground.ts')); L.ice.GROWN.ice = true; return L; }
const landOf = (L, w) => { const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); return land; };
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
/** Places worth looking at: where ice ends near high ground (green), or where bare ground, ice and heights lie together. */
function spots(L, land, many = 1) {
  const { world } = land; const { h, at, bal, iceWas, iceQ } = world; const list = [];
  for (let c = 0; c < h.length; c += 1) {
    if (h[c] < 0.03 || h[c] > 0.45 || Math.abs(at[c * 3 + 1]) > 0.8) continue; const q = [...at.subarray(c * 3, c * 3 + 3)]; const l = Math.hypot(q[2], q[0]), e = [q[2] / l, 0, -q[0] / l], n = [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]];
    let high = 0, lies = 0, ran = 0, sea = 0; for (let k = 0; k < 24; k += 1) { const a = k * 0.785, d = 0.03 * (1 + (k >> 3)); const j = L.ball.cellAt(...unit(q.map((v, i) => v + d * (Math.cos(a) * e[i] + Math.sin(a) * n[i])))); high = Math.max(high, h[j]); if (h[j] <= 0) sea += 1; else { if (bal[j] > 0) lies += 1; if (iceWas[j] > 5e-5) ran += 1; } }
    const cold = land.w.kind === 'ice'; list.push([Math.min(1, high) * 2 - Math.abs(lies / 24 - (cold ? 0.55 : 0.25)) * 2 + (cold ? 0 : ran / 24) - Math.max(0, sea - 5) * 0.2 + (cold ? 0 : -Math.min(1, iceQ[c] * 1e4) * 0.3), q]);
  }
  list.sort((a, b) => b[0] - a[0]); const out = []; for (const [, q] of list) { if (out.every((o) => o[0] * q[0] + o[1] * q[1] + o[2] * q[2] < 0.9)) out.push(q); if (out.length === many) break; } return out;
}
/** The iced ground of two neighbours on the line between them: [how far apart, how far apart it was before ice, thickness's part]. */
function joints(L, land, l, q) {
  const B = L.ball, K = B.KEEPS; const name = B.pieceAt(l, ...q); const a = Lib.grow(L, land, name), p = B.whereIs(name); const out = [];
  for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const o = Lib.grow(L, land, B.pieceAt(l, ...Lib.point(L, p.f, p.a0 + p.side * (0.5 + i), p.b0 + p.side * (0.5 + j)))); for (let m = B.EDGE; m < K - B.EDGE; m += 1) { const [x, y] = i ? [i > 0 ? K - B.EDGE : B.EDGE, m] : [m, j > 0 ? K - B.EDGE : B.EDGE]; const z = Lib.placeOf(L, name, x, y); const [u, v] = Lib.within(L, o.name, z); const g = y * K + x; if (a.h[g] <= 0) continue; const d = Math.abs((a.top ?? a.h)[g] - L.grid.read(o.top ?? o.h, K, u, v)); out.push([d, Math.abs(a.h[g] - L.grid.read(o.h, K, u, v)), Math.abs((a.ice?.[g] ?? 0) - (o.ice === undefined ? 0 : L.grid.read(o.ice, K, u, v)))]); } }
  return out;
}
module.exports = { ...Lib, loadIce, landOf, spots, joints, unit };
if (require.main === module) {
  const L = loadIce(); const mid = (l, f = 0.5) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * f))] ?? 0;
  for (const kind of opt('kinds', 'ice,temperate').split(',')) {
    const lies = [], lay = [], D = { 1: [], 2: [] }, lakes = [], widths = [[], []], ms = { ice: [0, 0], rain: [0, 0] }; let left = 0;
    for (let nth = 0; nth < +opt('many', 4); nth += 1) {
      const w = Lib.worldOf(L, kind, nth); const land = landOf(L, w); const { world } = land; let all = 0, a = 0, b = 0; for (let c = 0; c < world.h.length; c += 1) if (world.h[c] > 0) { all += 1; if (world.bal[c] > 0 || world.iceQ[c] > 1e-5) a += 1; if (world.iceWas[c] > 1e-5) b += 1; } lies.push(a / all); lay.push(b / all);
      for (const q of spots(L, land, 2)) {
        for (const l of [1, 2]) { const name = L.ball.pieceAt(l, ...q); for (const m of L.pieces.parentsOf(name)) Lib.grow(L, land, m); land.kept.delete(name); const t = performance.now(); Lib.grow(L, land, name); ms.ice[0] += performance.now() - t; ms.ice[1] += 1; const { sky } = world; land.kept.delete(name); world.sky = undefined; const t2 = performance.now(); Lib.grow(L, land, name); ms.rain[0] += performance.now() - t2; world.sky = sky; land.kept.delete(name); D[l].push(...joints(L, land, l, q)); }
        for (const l of [1, 2]) { const p = land.kept.get(L.ball.pieceAt(l, ...q)); const K = L.ball.KEEPS; const by = new Map(); if (p.level) for (let i = 0; i < K * K; i += 1) if (p.level[i] > 0 && p.top[i] < p.level[i]) by.set(p.level[i], (by.get(p.level[i]) ?? 0) + 1); for (const [v, n] of by) lakes.push(`${l}:${n}`); }
        const p = land.kept.get(L.ball.pieceAt(2, ...q)), K = L.ball.KEEPS; if (p.top) for (let i = 0; i < K * K; i += 1) { const x = i % K, y = (i / K) | 0; if (x < 20 || y < 20 || x > K - 21 || y > K - 21 || p.h[i] <= 0.02 || p.area[i] < 1.5e-4 || p.area[i] > 1.2e-3 || (x + y) % 3 || p.rec[i] === 8 || p.ice[i] > 0.01) continue; if (p.h[i] - (p.top[i] - p.ice[i]) < 0.03) continue; const dx = L.grid.DX[p.rec[i]], dy = L.grid.DY[p.rec[i]]; for (const [n, g] of [p.top, p.h].entries()) { let sum = 0; for (const sg of [-1, 1]) { let m = 1; for (; m < 18; m += 1) if (g[(y + sg * dx * m) * K + x - sg * dy * m] > g[i] + 0.05) break; sum += m; } widths[n].push(sum * L.ball.SIZE[2]); } }
      }
      left += 1;
    }
    const J = (l, k) => `${(D[l].reduce((s, d) => s + d[k], 0) / D[l].length).toFixed(4)}, 1% over ${mid(D[l].map((d) => d[k]), 0.99).toFixed(3)}`;
    console.log(`${kind} (${left}): lies on ${lies.map((v) => (v * 100).toFixed(0)).join(' ')}%, lay on ${lay.map((v) => (v * 100).toFixed(0)).join(' ')}%`);
    for (const l of [1, 2]) console.log(`  ${L.ball.NAMES[l]} joints: seen ${J(l, 0)}; the ground before ice ${J(l, 1)}; ice's thickness ${J(l, 2)}`);
    console.log(`  a valley 0.05 over its floor: ${mid(widths[0]).toFixed(4)} was ${mid(widths[1]).toFixed(4)} (${widths[0].length}); lakes ${lakes.join(' ')}; a piece ${(ms.ice[0] / ms.ice[1]).toFixed(0)} ms, without ice ${(ms.rain[0] / ms.ice[1]).toFixed(0)}`);
  }
}
