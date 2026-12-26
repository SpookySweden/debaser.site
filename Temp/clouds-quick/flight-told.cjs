/* eslint-disable */
/* Two sides' flights set beside each other: node Temp/clouds-quick/flight-told.cjs main=<a.json,b.json> new=<...>. Per side: how long each kind of look took (ms), from which moment after a turn of the wheel the finest picture of that stop stood, pictures with no cloud on them, and what went soft again while you stood still. */
const fs = require('node:fs'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), sides = Object.fromEntries(Object.entries(opt).map(([k, v]) => [k, v.split(',').map((f) => JSON.parse(fs.readFileSync(f, 'utf8')))]));
const mid = (l, q = 0.5) => { const s = [...l].sort((a, b) => a - b); return s.length === 0 ? NaN : s[Math.min(s.length - 1, Math.floor(s.length * q))]; }, f = (n) => (Number.isFinite(n) ? n.toFixed(0) : '-').padStart(6), names = Object.keys(sides);
// Looks, by kind (a sky, a sky at leisure, one from outside by how many dots).
const sort = (l) => (l.kind.startsWith('sky') ? (l.kind.endsWith('patient') ? 'the sky round you, at leisure' : 'the sky round you') : l.kind.startsWith('outside') ? `from outside, ${l.dots < 6000 ? 'to 77' : l.dots < 40000 ? 'to 200' : 'over 200'} dots across` : null);
const kinds = [...new Set(names.flatMap((n) => sides[n].flatMap((r) => r.looks.map(sort))))].filter(Boolean).sort();
console.log(`looks: asked for, then answered after (ms): middle / one in ten over${' '.repeat(8)}${names.join('                    ')}`);
for (const k of kinds) console.log(`${k.padEnd(44)}${names.map((n) => { const l = sides[n].flatMap((r) => r.looks.filter((q) => sort(q) === k && q.took !== undefined)); return `${String(Math.round(l.length / sides[n].length)).padStart(4)} times${f(mid(l.map((q) => q.took)))} /${f(mid(l.map((q) => q.took), 0.9))}`; }).join('  |')}`);
/**
 * By stops, and so by the same view on both sides: how sharp what stands is (dots for every cell, 1 at the most), when it was as sharp as the less sharp side ever is there, and what of it was lost again at rest.
 */
const by = (r) => { const m = new Map(); for (const q of r.frames) { if (q[2] === 0) continue; if (!m.has(q[2])) m.set(q[2], []); m.get(q[2]).push(q); } return m; };
const told = Object.fromEntries(names.map((n) => [n, sides[n].map(by)])), ref = told[names[0]][0], sums = Object.fromEntries(names.map((n) => [n, { after: 0, stops: 0, none: 0, lost: 0, mean: 0, less: 0 }]));
console.log(`\nstop, how far off: as sharp as both ever are there, after so many ms (how sharp on the mean; at its best; lost again at rest)`);
for (const [k, its] of ref) {
  const off = its[its.length - 1][3]; if (off > 6) continue;
  const best = (l) => Math.max(...l.map((q) => q[4])), bar = 0.98 * Math.min(...names.flatMap((n) => told[n].map((r) => best(r.get(k) ?? []))));
  const row = names.map((n) => {
    const all = told[n].map((r) => r.get(k)).filter(Boolean).map((l) => { let [peak, lost] = [0, 0]; for (const q of l) { if (q[7] !== 1 && k !== [...ref.keys()].find((x) => (ref.get(x)?.length ?? 0) > 800)) continue; peak = Math.max(peak, q[4]); lost = Math.max(lost, peak - q[4]); } return { after: (l.find((q) => q[4] >= bar)?.[0] ?? NaN) - l[0][0], mean: l.reduce((s, q) => s + q[4], 0) / l.length, best: best(l), lost, none: l.filter((q) => q[3] < 5 && q[6] === 0).length }; });
    const m = (key) => mid(all.map((q) => q[key])), s = sums[n]; s.after += m('after'); s.stops += 1; s.none += m('none'); s.lost += m('lost') > 0.05 ? 1 : 0; s.mean += m('mean');
    return `${f(m('after'))} (${m('mean').toFixed(2)}, ${m('best').toFixed(2)}, ${m('lost').toFixed(2)})`;
  });
  console.log(`${String(k).padStart(3)} ${off.toFixed(2).padStart(6)}: ${row.join('   ')}`);
}
for (const n of names) { const s = sums[n]; console.log(`${n}: as sharp after ${(s.after / s.stops).toFixed(0)} ms on the mean of ${s.stops} stops; ${(s.mean / s.stops).toFixed(3)} sharp on the mean; ${s.none} pictures with no cloud nearer than 5; ${s.lost} stops where over 0.05 was lost again at rest; never answered: ${sides[n].map((r) => r.looks.filter((l) => l.took === undefined && !l.dropped).length).join(', ')}; pictures drawn in ${mid(sides[n].flatMap((r) => r.frames.map((q) => q[1]))).toFixed(1)} ms in the middle, one in twenty over ${mid(sides[n].flatMap((r) => r.frames.map((q) => q[1])), 0.95).toFixed(1)}`); }
