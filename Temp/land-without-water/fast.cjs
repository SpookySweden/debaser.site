// THE FAST SQUARE (round/dead-fast.ts) held against the plain one (round/dead-square.ts, planet.ts `sample`): heights, kinds, edges, milliseconds. node Temp/land-without-water/fast.cjs [--ids a,b] [--levels 0,1] [--each 3] [--procs 3]
const path = require('node:path'), { spawn } = require('node:child_process'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
// (Few hits; many; many small craters; trenches; mountain; a gorge; all frost and trenches; metal; metal with a gorge; scarps and frost; one that is kept.)
const IDS = opt('ids', 's319p2,s53p1,s178p0,s12p1,s16p4,s93p2,s22p0,s22p1,s1p0,s44p5,s0p0').split(','), LEVELS = opt('levels', '0,1,2,3,4,5,6,7,8').split(',').map(Number), EACH = +opt('each', 3), med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
if (process.argv.includes('--one')) {
  const { open, worldOf } = require('../world-pasts/lib.cjs'), L = open(), { TERRAIN } = require('../terrain-bake2/loader.cjs'), { makeLoader } = require('../terrain-bake2/loader.cjs'), load = makeLoader(), get = (n) => load(path.join(TERRAIN, n));
  const S = get('round/dead-square.ts'), F = get('round/dead-fast.ts'), Q = get('round/squares.ts'), P = get('planet.ts'), PA = get('past.ts'), { SIDE, EDGE, CORE, facePoint } = Q, N = SIDE * SIDE, R = 6371000, out = [];
  for (const id of IDS) {
    const found = worldOf(L, id); PA.PASTS.on = true; const w = P.makeWorld(found.body, found.sun); const t0 = performance.now(), holds = F.fastHolds(w), guard = performance.now() - t0; // (in one set of files)
    const e = w.past?.list.filter((o) => o.what !== 'flood').sort((a, b) => b.size - a.size) ?? [], special = e.filter((o) => ['mountain', 'crack', 'scarp'].includes(o.what)), all = [];
    for (const l of LEVELS) {
      const t4 = 4 ** l, side = 2 / t4, step = side / CORE, row = { id, l, off: [], kind: 0, many: 0, edge: 0, old: [], now: [], worst: null, guard, holds };
      for (let n = 0; n < EACH; n += 1) {
        // (On the wall of something great, or at the middle of something else; the third anywhere.)
        const o = n === 0 ? e[0] : n === 1 ? special[l % Math.max(1, special.length)] ?? e[1] : null, a = 1.7 * n + l, p = o ? [o.x + (o.what === 'basin' ? o.size * 0.9 : 0), o.y, o.z] : [Math.cos(a), Math.sin(a * 1.3), Math.sin(a)]; let f = 0, top = -9; Q.FACES.forEach((G, k) => { const d = Q.dot(p, G.slice(0, 3)); if (d > top) { top = d; f = k; } });
        const G = Q.FACES[f], in_ = (v) => Math.min(t4 - 1, Math.max(0, Math.floor(((v / top + 1) / 2) * t4))), i = in_(Q.dot(p, G.slice(3, 6))), j = in_(Q.dot(p, G.slice(6, 9)));
        if (n === 0) F.fastLieOf(w, l, f, i, j); let t = performance.now(); const B = F.fastLieOf(w, l, f, i, j); row.now.push(performance.now() - t); t = performance.now(); const A = S.lieOf(w, l, f, i, j); row.old.push(performance.now() - t);
        for (let k = 0; k < N; k += 1) { const d = Math.abs(A.h[k] - B.h[k]) * 0.0012 * R; row.off.push(d); if (A.kinds[k] !== B.kinds[k]) row.kind += 1; row.many += 1; if (row.worst === null || d > row.worst.d) row.worst = { d, at: `${l}/${f}/${i}/${j} ${k % SIDE},${Math.floor(k / SIDE)}`, kinds: `${A.kinds[k]}${B.kinds[k]}` }; }
        if (t4 > 1) { const ni = i + 1 < t4 ? i + 1 : i - 1, C = F.fastLieOf(w, l, f, ni, j), [left, right] = ni > i ? [B, C] : [C, B]; for (let r = 0; r < SIDE; r += 1) for (let c = 0; c < 8; c += 1) row.edge = Math.max(row.edge, Math.abs(left.h[r * SIDE + 128 + c] - right.h[r * SIDE + c]) * 0.0012 * R); }
      }
      row.off.sort((x, y) => x - y); all.push({ ...row, step: step * R, most: row.off.at(-1), p999: row.off[Math.floor(row.off.length * 0.999)], middle: row.off[row.off.length >> 1], off: undefined });
    }
    out.push(...all);
  }
  console.log(JSON.stringify(out)); process.exit(0);
}
(async () => {
  const procs = +opt('procs', 3), rows = []; await Promise.all(Array.from({ length: procs }, async (_, k) => { const mine = IDS.filter((x, n) => n % procs === k); if (mine.length === 0) return; const c = spawn(process.execPath, [__filename, '--one', '--ids', mine.join(), '--levels', LEVELS.join(), '--each', EACH], { stdio: ['ignore', 'pipe', 'inherit'] }); let t = ''; c.stdout.on('data', (d) => { t += d; }); await new Promise((ok) => c.on('exit', ok)); rows.push(...JSON.parse(t)); }));
  for (const id of IDS) { const r = rows.filter((x) => x.id === id); console.log(`${id}: ${r[0].holds ? 'fast' : 'the plain way'}, the guard ${r[0].guard.toFixed(0)} ms; ${r.map((x) => `L${x.l} most ${x.most.toFixed(2)} m = ${(x.most / x.step).toFixed(4)} kinds ${((100 * x.kind) / x.many).toFixed(2)}%`).join(' | ')}`); }
  console.log('\nlevel  a sample   greatest off   as a share   one in 1000   middle     kinds other   edge       ms before  ms now');
  for (const l of LEVELS) { const r = rows.filter((x) => x.l === l && x.holds); if (r.length === 0) continue; const w = r.reduce((a, b) => (b.most > a.most ? b : a)), kind = r.reduce((s, x) => s + x.kind, 0) / r.reduce((s, x) => s + x.many, 0); console.log(`${l}      ${w.step.toFixed(0).padStart(6)} m  ${w.most.toFixed(3).padStart(9)} m  ${(w.most / w.step).toFixed(5).padStart(9)}  ${Math.max(...r.map((x) => x.p999)).toFixed(3).padStart(9)} m  ${med(r.map((x) => x.middle)).toFixed(4)} m  ${(100 * kind).toFixed(3)}%  ${Math.max(...r.map((x) => x.edge)).toExponential(1)} m  ${med(r.flatMap((x) => x.old)).toFixed(0).padStart(4)}  ${med(r.flatMap((x) => x.now)).toFixed(1).padStart(6)} (most ${Math.max(...r.flatMap((x) => x.now)).toFixed(0)})   ${w.id} ${w.worst.at} ${w.worst.kinds}`); }
})();
