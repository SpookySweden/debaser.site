// Step 1's own proof for WHAT ROCK CAN BEAR (planet.ts BEARS): the highest land with and without; nothing under 5.5 km moves; no height overtakes another; the slope told is the slope there; off, all is the line's to the last bit.
// node Temp/bones-day/1-peaks.cjs [worlds] [--rev a2079d1fc]
const path = require('node:path'), X = require('../world-ladder/lib.cjs'), args = process.argv.slice(2), rev = args.includes('--rev') ? args[args.indexOf('--rev') + 1] : null;
const WORLDS = (args[0] && !args[0].startsWith('--') ? args[0] : 'temperate:3,temperate:0,temperate:8,temperate:6,ocean:1,temperate:2,desert:0').split(','), N = 60000, W0 = 0.0157;
const t0 = Date.now(), L = X.open({}, 'none'), P = L.get(path.join(L.bench.TERRAIN, 'planet.ts')), S = L.get(path.join(L.bench.TERRAIN, 'grown', 'peaks-switch.ts')).GROWN, pts = L.T.fibonacci(N), was = S.borne; let bad = 0;
const old = rev ? X.open({ rev }, 'none') : null, PO = old?.get(path.join(old.bench.TERRAIN, 'planet.ts'));
for (const name of WORLDS) {
  const [kind, nth] = name.split(':'), w = L.bench.worldOf(L, kind, +nth).w, bare = { ...w, eight: false }, wo = old?.bench.worldOf(old, kind, +nth).w, a = new Float64Array(N), b = new Float64Array(N), a0 = new Float64Array(N), b0 = new Float64Array(N); let moved = 0, off = 0, near = 0, far = 0, worst = 0, tried = 0;
  for (let k = 0; k < N; k += 1) { const p = [pts[k * 3], pts[k * 3 + 1], pts[k * 3 + 2]]; S.borne = false; a[k] = P.sampleBefore(w, ...p, W0, true); if (old) { const s = [...P.OUT]; if (PO.sampleBefore(wo, ...p, W0, true) !== a[k] || s.some((v, n) => v !== PO.OUT[n])) off += 1; } S.borne = true; b[k] = P.sampleBefore(w, ...p, W0, true); if (a[k] <= 0.9 && a[k] !== b[k]) { near += 1; far = Math.max(far, Math.abs(a[k] - b[k])); }
    // (The law itself, on the bare ground: `finish.ts` mixes several readings of it, so a finished height just under the mark may hold some of one above it.)
    S.borne = false; const was0 = P.sampleBefore(bare, ...p, W0, true); a0[k] = was0; S.borne = true; b0[k] = P.sampleBefore(bare, ...p, W0, true); if (was0 <= 0.9 && was0 !== b0[k]) moved += 1;
    // (The slope is asked against the slope without the law: it must be flatter by 1 / (1 + x)^2, x as in planet.ts. The world's own slope is no exact one either: its plates' edges and its warps are left out of it.)
    if (was0 > 0.9) { const on = Math.hypot(P.OUT[1], P.OUT[2], P.OUT[3]), x = (was0 - 0.9) / 0.6; S.borne = false; P.sampleBefore(bare, ...p, W0, true); const sl = Math.hypot(P.OUT[1], P.OUT[2], P.OUT[3]); tried += 1; if (sl > 1e-9) worst = Math.max(worst, Math.abs((on / sl) * (1 + x) * (1 + x) - 1)); } }
  const order = [...a.keys()].sort((x, y) => a0[x] - a0[y]); let turned = 0; for (let k = 1; k < N; k += 1) if (b0[order[k]] < b0[order[k - 1]] - 1e-12) turned += 1; const top = (v) => Math.round(v.reduce((m, x) => Math.max(m, x), -9) * 6100); if (moved || off || turned || worst > 1e-9) bad += 1;
  console.log(name.padEnd(12), 'highest', top(a), '->', top(b), 'm | under 5.5 km moved:', moved, `(finished: ${near} places, by ${Math.round(far * 6100)} m at most)`, '| overtaken:', turned, '| slope off by at most', (100 * worst).toFixed(9), 'in 100 of', tried, old ? `| off, other than ${rev}: ${off}` : '');
}
S.borne = was; console.log(bad ? 'RED' : 'holds', Date.now() - t0, 'ms'); process.exitCode = bad ? 1 : 0;
