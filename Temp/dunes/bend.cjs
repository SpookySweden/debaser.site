// Why some places had their steep side up the wind: how far the crests are bent (in waves) against how many places are the wrong way round, and at how many of those a crest runs back over itself. node Temp/dunes/bend.cjs
const B = require('./lib.cjs');
for (const bend of [1, 0.6, 0.4]) {
  const L = B.load({ plants: [['grown/dunes.ts', 'const BEND = 0.4;', `const BEND = ${bend};`]] }); const { N, D } = L; let all = 0, wrong = 0, folds = 0, both = 0;
  for (const w of B.worldsOf(L, 'desert', 8)) { let n = 0; for (const q of B.spread(L, 3000)) { if (n >= 60) break; const W = B.windWay(L, w, q); if (Math.abs(q[1]) > 0.85 || Math.abs(W.dir) < 0.95 || B.sandAt(L, w, q) < 0.8) continue; n += 1; let cube = 0, was = null, back = false;
    for (let i = -350; i < 350; i += 1) { const p = B.step(q, W.along, i * 4e-5); N.combedAt(w, ...p, 1e-6, 1); const h = D.DUNE[0]; if (was !== null) cube += (h - was) ** 3; was = h; const bent = (d) => { const o = B.step(p, W.along, d); return bend * L.T.snoise(w.warpNoise, o[0] * 150 + 317.3, o[1] * 150 - 317.3, o[2] * 150 + 222.1); }; const wave = 1500 / B.TAU / Math.hypot(p[0], p[2]); if (wave + (Math.sign(W.dir) * (bent(1e-6) - bent(-1e-6))) / 2e-6 < 0) back = true; }
    all += 1; if (back) folds += 1; if (cube > 0) { wrong += 1; if (back) both += 1; } } }
  console.log(`bent by ${bend} of a wave: ${wrong} of ${all} places the wrong way round, ${both} of them where a crest runs back over itself (at ${folds} places it does)`);
}
