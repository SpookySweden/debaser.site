/* The five depths about ONE place, each a quarter of the one before: found once, roughly; then all of them gathered about it. node --max-old-space-size=6000 Temp/WEB-HAIRS/chain.cjs <out> [--which 1] [--minute 27] [--budget 1800000] [--mesh 128] [--turn 0] [--only 4,5] [--seat 0] */
'use strict';
const K = require('./kit.cjs'), { Z, C, opt } = K;
const WIDE = [1, 1 / 4, 1 / 16, 1 / 64, 1 / 256];
/** The inks' own scale at each depth (matter in a cell: where light begins, where it is full), how many galaxies to a map's cube of even matter, and how much of the depth is lit. */
const LOW = [0.11, 0.2, 0.32, 0.7, 5], FULL = [5, 16, 70, 220, 420], CROWD = 3.4e8, STARS = [0, 0, 0.018, 0.9, 7], DEEP = [0.2, 0.5, 0.9, 1, 1];
/** Between two depths: `at` 1 to 5, any number. */
const between = (list, at) => { const i = Math.max(0, Math.min(3, Math.floor(at) - 1)), t = Math.max(0, Math.min(1, at - 1 - i)); return list[i] > 0 && list[i + 1] > 0 ? list[i] ** (1 - t) * list[i + 1] ** t : list[i] * (1 - t) + list[i + 1] * t; };
function chain({ n = 456, which = 1, minute = 27, budget = 1.8e6, M = 128, seat = 0 } = {}) {
  return K.keep(['chain 5', n, which, minute, budget, M, seat], () => {
    const room = Z.newRoom(), law = K.lawFor(n, room), top = C.movesAt(minute), whole = K.keptWhole(law, top, 256, n), dim = [M, M, M], says = [], go = (many, first, goals) => {
      let run = whole, place = first; const runs = [];
      for (let k = 1; k < 5; k += 1) { if (goals && k < 4) place = goals; else if (k > 1 || !first) { const f = K.rope(run, place ?? [0.5, 0.25, 0], (k === 4 ? 0.3 : 0.2) * WIDE[k - 1], WIDE[k - 1] * (k === 1 ? 0.012 : 0.022), k === 1 ? which : k === 4 ? seat : 0, k === 4 ? 0.5 : 0); place = f.place; } run = Z.nearer(law, run, place, 0.68 * WIDE[k], top, many, k === 4 && !goals ? [64, 64, 64] : dim, k < 4); if (goals) { runs.push(run); says.push(`${k + 1}: ${run.count} dots, one in ${Math.round(1 / run.d)}, ${(run.ms / 1000).toFixed(1)} s`); run.ball = 0.66 * WIDE[k]; } else if (k === 3) return { place }; }
      return { runs, place };
    };
    const { place: goal } = go(8e5, null, null), { runs, place } = go(budget, goal, goal); for (const r of runs) r.low = []; says.push(`${(room.most() / 1e6).toFixed(0)} MB at most in the kernel; the place ${place.map((v) => v.toFixed(6)).join(' ')}`);
    return { whole: { ...whole, low: [] }, runs, place, says };
  });
}
const look = (at, run, over = {}) => ({ wide: 4 ** (1 - at), many: 4, low: between(LOW, at), full: between(FULL, at), warm: 1.1, stand: 0.4, deep: between(DEEP, at), bright: (CROWD * run.d ** 3 * between(STARS, at)) / 4, ...over });
module.exports = { chain, look, between, WIDE, LOW, FULL, STARS, CROWD, DEEP };
for (const [k, v] of String(opt('set', '')).split(',').filter(Boolean).map((s) => s.split('='))) { const L = K.L; if (k in L.TILE) L.TILE[k] = Number(v); else Z.FALL[k] = Number(v); }
if (require.main === module) {
  const out = process.argv[2]; require('node:fs').mkdirSync(out, { recursive: true });
  const { whole, runs, place, says } = chain({ which: Number(opt('which', 1)), minute: Number(opt('minute', 27)), budget: Number(opt('budget', 1.8e6)), M: Number(opt('mesh', 128)), seat: Number(opt('seat', 0)) }), room = Z.newRoom(); console.log(says.join('\n'));
  for (const k of opt('only', '1,2,3,4,5').split(',').map(Number)) { const run = k === 1 ? whole : runs[k - 2], p = K.paint(room, run, `${out}/fall-${k}.png`, look(k, run, { place, turn: Number(opt('turn', 0)) * Math.PI / 180, many: k === 1 ? 1 : 6, bright: look(k, run).bright * 4 / 6 })); console.log(`${k}: lit ${p.lit.toFixed(2)}, half ${p.half.toFixed(2)}, top ${p.top.toFixed(0)}`); }
}
