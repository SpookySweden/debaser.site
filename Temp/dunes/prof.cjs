// What a tile of sand costs to bake, today and combed: node Temp/dunes/prof.cjs (alone on the machine)
const B = require('./lib.cjs'); const L = B.load(); const { TL } = L;
const run = (on) => { L.LIFE.GROWN.dunes = on; const w = B.worldsOf(L, 'desert', 1)[0]; const net = L.R.makeRivers(w); L.R.bakeRiversSome(net, Infinity); const tiles = []; const P = L.T.FA;
  for (const q of B.spread(L, 400)) { if (B.sandAt(L, w, q) < 0.9) continue; for (const level of [8, 9, 10, 11, 12]) { L.T.faceOf(...q); const n = 1 << level; const i = Math.min(n - 1, Math.floor((P[1] + 1) / 2 * n)), j = Math.min(n - 1, Math.floor((P[2] + 1) / 2 * n)); tiles.push(TL.makeTile(P[0], level, i, j, null, w.eight)); } if (tiles.length >= 200) break; }
  return { w, net, tiles }; };
const a = run(false), b = run(true); const best = [1e9, 1e9]; const by = [{}, {}];
for (let r = 0; r < 7; r += 1) [a, b].forEach((o, n) => { let all = 0; o.tiles.forEach((t) => { const t0 = performance.now(); TL.bakeTile(o.w, t, 0, o.net); const d = performance.now() - t0; all += d; if (r > 1) by[n][t.level] = (by[n][t.level] ?? 0) + d; }); best[n] = Math.min(best[n], all); });
console.log(`a tile of sand: today ${(best[0] / a.tiles.length).toFixed(3)} ms, combed ${(best[1] / b.tiles.length).toFixed(3)} ms (${(100 * (best[1] / best[0] - 1)).toFixed(1)}% more)`);
for (const l of Object.keys(by[0])) console.log(`  level ${l}: ${(by[0][l] / 5 / (a.tiles.length / 5)).toFixed(3)} -> ${(by[1][l] / 5 / (a.tiles.length / 5)).toFixed(3)} ms`);
