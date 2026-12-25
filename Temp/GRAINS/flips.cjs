/* WHICH GALAXIES GO BETWEEN PLAIN OVAL AND GRAINS ON A ROLL IN, and why: every change of every galaxy in view, with what decided before and after it.
     node Temp/GRAINS/flips.cjs [size=600x323] [--map old] [--walk]     (--walk: the old check's own way in, cycle 1169, no wheel) */
'use strict';
const { load } = require('../SPARKLE/kit.cjs'), size = /^\d+x\d+$/.test(process.argv[2] || '') ? process.argv[2] : '600x323', [w, h] = size.split('x').map(Number), old = process.argv.includes('--map'), walk = process.argv.includes('--walk');
const K = load(), { S, C, D, R, palette, ground } = K, ST = K.at('cyclical/stamps'); if (old) R.GENTLE.on = false;
const MIN = walk ? 60 : 10, LEN = MIN * 60_000, values = { ...K.at('cyclical/looks').OMEGA_DEFAULT, minutes: MIN, detail: 'high', cell: 4, moments: 0, spin: 0, drift: 0, flybys: 0 };
let moment = 0; S.CYCLICAL_CLOCK.now = () => moment; S.CYCLICAL_CLOCK.perf = () => moment;
const long = (c, j) => ((c.trait[j] & 3) === 1 ? c.r[j] * S.longOf(c.zoom[j]) : c.r[j]), SM = S.SMUDGE, LK = S.STAMP_LOOK;
/** What decided for each galaxy of the crowd as it was last drawn, by the drawing's own rules. */
function told(c, state) {
  const cellsOf = (j) => { const r = c.r[j] * S.longOf(c.zoom[j]) * SM.halo, a = Math.min(w, c.x[j] + r) - Math.max(0, c.x[j] - r), d = Math.min(h, c.y[j] + r) - Math.max(0, c.y[j] - r), l = S.longOf(c.zoom[j]), kind = c.trait[j] & 3; return a <= 0 || d <= 0 ? 0 : (Math.PI * c.r[j] ** 2 * (kind === 1 ? SM.flat * l : 1) * (kind === 0 ? 1 : SM.halo ** 2) + 1) * Math.min(1, (a * d) / (4 * r * r)); };
  let total = 0, limit = Infinity; const all = Array.from({ length: c.n }, (_, j) => j); for (const j of all) total += cellsOf(j);
  if (total > SM.cells) { let used = 0; for (const j of [...all].sort((a, b) => c.away[a] - c.away[b])) { used += cellsOf(j); if (used > SM.cells) { limit = c.away[j]; break; } } }
  const ranked = all.filter((j) => c.colour[j] !== 0 && c.away[j] < limit && c.dot[j] >= 0).sort((a, b) => long(c, b) - long(c, a)), rank = new Map(ranked.map((j, q) => [j, q])), on = new Set((c.stampedDots ?? []).slice(0, c.stamped)), out = new Map();
  for (const j of all) { const d = c.dot[j]; if (d < 0 || c.colour[j] === 0) continue; const a = long(c, j), flat = (c.trait[j] & 3) === 1 ? SM.flat / S.longOf(c.zoom[j]) : 1;
    const why = on.has(d) ? 'GRAINS' : S.goingNow(state, d).shown < 1 ? 'going' : c.away[j] >= limit ? 'plain: past the budget by its place' : c.moving === true ? 'gliding' : a < ST.STAMPS.least ? 'small' : rank.get(j) >= LK.most ? 'rank' : (ST.lookOf(K.P.KIND_IDS[c.trait[j] & 3]) === 'spiral' && flat < ST.STAMPS.edgeOn) ? 'edge-on' : 'its cost past what is left';
    out.set(d, { why, on: on.has(d), a, zoom: c.zoom[j], rank: rank.get(j) ?? -1, x: c.x[j], y: c.y[j] }); }
  return { out, total, n: ranked.length };
}
const sum = { rolls: 0, frames: 0, changed: 0, twice: 0, most: 0 }, ways = new Map(), shown = [];
for (const [cycle, f] of walk ? [[1169, 0.155], [480, 0.155]] : [480, 481, 482, 483].flatMap((n) => [0.16, 0.35, 0.6].map((q) => [n, q]))) for (const [px0, py0] of walk ? [[0.5, 0.5]] : [[0.5, 0.5], [0.3, 0.62]]) {
  moment = C.CYCLE_EPOCH + (cycle + f) * LEN; let seed = 7; const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296), env = { w, h, pointer: { x: w * px0, y: h * py0, down: false }, solids: [], random, ground, still: false }, e = D.omegaEngine, s = e.init(env, values), px = new Uint32Array(w * h);
  const frame = () => { moment += 1000 / 60; e.step(s, values, env); e.render(s, values, px, palette, env); }; for (let k = 0; k < 8; k += 1) frame();
  const root = s.cosmos.root; let roll = null;
  if (walk) { const g = new Float64Array(288), { rails, cycle: cy } = s.cosmos; for (let i = 0; i < cy.matter.n; i += 1) if (rails.matterIn[i] !== 1) g[Math.min(11, Math.max(0, Math.floor(rails.matterY[i] * 24))) * 24 + Math.min(23, Math.max(0, Math.floor(rails.matterX[i] * 24)))] += 1; let best = 0; g.forEach((n, q) => { if (n > g[best]) best = q; }); roll = { ...root.cam, x: ((best % 24) + 0.5) / 24, y: (Math.floor(best / 24) + 0.5) / 24, z: 22 }; Object.assign(root, { cam: { ...roll }, camTo: { ...roll }, glide: null, roamed: true }); frame(); }
  const was = new Map(), flips = new Map(); sum.rolls += 1; let [nmost, tmost] = [0, 0];
  for (let k = 0; k < (walk ? 120 : 900) && s.rung !== 'galaxy'; k += 1) {
    if (walk) { roll = { ...roll, z: roll.z * 1.004 }; Object.assign(root, { cam: { ...roll }, camTo: { ...roll } }); } else if (k % 24 === 0) e.action(s, 'wheel-in', values, env);
    frame(); const c = s.cosmos.crowd; if (c === undefined || c.n === 0) continue; sum.frames += 1; const { out: now, total, n } = told(c, s.cosmos); nmost = Math.max(nmost, n); tmost = Math.max(tmost, total);
    for (const [d, t] of now) { const b = was.get(d); if (b !== undefined && b.on !== t.on) { const l = flips.get(d) ?? []; l.push({ k, from: b.why, to: t.why, a: t.a, zoom: t.zoom, rank: t.rank }); flips.set(d, l); } }
    for (const d of [...was.keys()]) if (!now.has(d)) was.delete(d); for (const [d, t] of now) was.set(d, t); }
  sum.changed += flips.size; let here = 0; for (const [d, l] of flips) { sum.most = Math.max(sum.most, l.length); for (const q of l) { const key = `${q.from} -> ${q.to}`; const o = ways.get(key) ?? { n: 0, again: 0, big: 0 }; o.n += 1; if (l.length > 1) o.again += 1; o.big = Math.max(o.big, q.a); ways.set(key, o); } if (l.length > 1) { here += 1; if (shown.length < 24) shown.push(`cycle ${cycle} at ${f}, dot ${d}: ${l.slice(0, 7).map((q) => `${q.k}: ${q.from} -> ${q.to} (${q.a.toFixed(0)} cells, zoom ${q.zoom.toFixed(1)}, rank ${q.rank})`).join(' | ')}`); } }
  sum.twice += here; console.log(`ROLL ${size} cycle ${cycle} at ${f} pointer ${px0}: ${flips.size} changed, ${here} more than once; at most ${nmost} shaped, ${Math.round(tmost)} cells of ${SM.cells}; ended ${s.rung}`);
}
console.log(`ALL ${size}${old ? ' THE OLD MAP' : ''}${walk ? ' THE OLD WAY IN' : ''}: ${sum.rolls} rolls, ${sum.frames} pictures, ${sum.changed} changed, ${sum.twice} more than once, the most ${sum.most}`);
for (const [k, o] of [...ways].sort((a, b) => b[1].n - a[1].n)) console.log(`WAY ${k}: ${o.n}, of them ${o.again} in a galaxy that changes again, the longest ${o.big.toFixed(0)} cells`); for (const l of shown) console.log(`SEEN ${l.slice(0, 700)}`); process.exit(0);
