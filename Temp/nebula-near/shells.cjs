/*
 * DO SHELLS HOLD? The sky round you kept in a few shells by distance, each shell with ONE distance a line (as `kept.ts` keeps one a knot): after a move of a tenth of the cloud, how many cells
 * out of place is the light, against where its own gas is? From ten places inside, 600 lines each, with the law of `march.ts`. Wanted: 3 in the middling line, 8 for one line in ten.
 *   node Temp/nebula-near/shells.cjs [move=0.1] [cuts=0.25/0.7]
 * `haze=0`: the walls and threads alone, without the thin gas between them.
 * `from=outside`: the same for BEFORE YOU, from ten places before the cloud (1.6 to 1.0 off); cuts are then depths before (-) and behind its middle: cuts=-0.35/0.1.
 */
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const OUT = opt.from === 'outside';
const PLACES = OUT ? [1.6, 1.45, 1.3, 1.15, 1.0].flatMap((far) => [[0, 0.62, 0.78], [-0.65, 0.12, -0.75]].map((w) => w.map((q) => q * far))) : [[0.1, 0.08, 0.1], [0.22, 0.05, 0.15], [0.05, -0.04, -0.02], [-0.08, 0, -0.1], [0.3, 0.1, -0.2], [-0.3, 0.05, 0.2], [0, 0.3, 0.1], [0.1, -0.3, 0], [-0.25, -0.15, -0.2], [0.05, 0.15, 0.4]];
/** (`soft=0.2`: gas so near to a cut is shared by both sides of it.) */
const soft = Number(opt.soft ?? 0), behind = (far, cut) => { if (cut === undefined) return 1; if (soft <= 0) return far >= cut ? 1 : 0; const t = Math.max(0, Math.min(1, (far - cut) / (2 * soft) + 0.5)); return t * t * (3 - 2 * t); };
/** (`fresh=0.02`: the nearest shell is made anew all the time, from no more than so far ago; those behind it from `move` ago.) */
const fresh = Number(opt.fresh ?? opt.move ?? 0.1);
const N = OUT ? 2400 : 600, move = Number(opt.move ?? 0.1), focal = 0.9 * 323;
const SETS = (opt.cuts !== undefined ? [opt.cuts] : OUT ? ['', '0', '-0.35/0.1', '-0.55/-0.25/0/0.3'] : ['', '0.25/0.7', '0.12/0.3/0.7', '0.08/0.18/0.4/0.8']).map((s) => s.split('/').filter(Boolean).map(Number));
if (!isMainThread) {
  const { ROOT, loader, tell, cloudOf, inksOf, norm } = require('./cloud.cjs'), { phaseAt, M } = require('./law.cjs');
  tell(workerData.told);
  const swaps = [[M, 'export const SLABS = 14;', 'export const SLABS = 1500;'], [M, 'const SLABS_NEAR = 48;', 'const SLABS_NEAR = 1500;'], [M, 'if (sDust < 0.004 && sGlow < 0.0008) return;', 'if (sDust <= 0 && sGlow <= 0) return;'], [M, '    now = s;\n', '    close();\n    now = s;\n']];
  const L = loader(ROOT, swaps), R = L.of(M), Y = L.of('seeing/layers.ts'), { v, on } = cloudOf(L), inks = inksOf(L), out = R.newTold(), seen = Y.newSeen();
  for (const n of workerData.mine) {
    const eye = PLACES[n], { near, inside } = phaseAt(Math.hypot(...eye));
    const met = { near, inside: opt.haze === '0' ? 0 : inside, pixel: 1 / focal, to: Infinity };
    const mid = OUT ? Math.hypot(...eye) : 0, front = norm(eye.map((q) => -q));
    const lines = SETS.map(() => []), split = [0, 0, 0, 0];
    for (let q = 0; q < N; q += 1) {
      const z = 1 - (2 * (q + 0.5)) / N, a = q * 2.399963, c = Math.sqrt(1 - z * z), d = [c * Math.cos(a), z, c * Math.sin(a)];
      if (OUT && d[0] * front[0] + d[1] * front[1] + d[2] * front[2] < 0.5) continue;
      R.look(v, on, ...eye, ...d, 0.5, out, 1, met);
      let pass = 1; const bits = [];
      for (let k = 0; k < out.n; k += 1) { Y.see(out.slab[k], inks.eye, seen); const much = pass * (Math.max(seen.r, seen.g, seen.b) + 0.15 * (1 - seen.passG)); bits.push([out.at[k], much]); pass *= seen.passG; split[out.at[k] < 0.12 ? 0 : out.at[k] < 0.25 ? 1 : out.at[k] < 0.7 ? 2 : 3] += much; }
      const all = bits.reduce((s, b) => s + b[1], 0);
      if (all <= 1e-6) continue;
      // (A move straight aside; the worst way there is.)
      SETS.forEach((cuts, s) => { let miss = 0; for (let k = 0; k <= cuts.length; k += 1) { const mine = bits.map(([at, much]) => [at, much * behind(at - mid, cuts[k - 1]) * (1 - (cuts[k] === undefined ? 0 : behind(at - mid, cuts[k])))]).filter((b) => b[1] > 0), w = mine.reduce((x, b) => x + b[1], 0); if (w <= 0) continue; const one = mine.reduce((x, b) => x + b[1] / Math.max(0.02, b[0]), 0) / w; const go = k === 0 ? fresh : move; for (const [at, much] of mine) miss += much * Math.abs(Math.atan(go / Math.max(0.02, at)) - Math.atan(go * one)); } lines[s].push((miss / all) * focal); });
    }
    parentPort.postMessage({ n, lines, split });
  }
} else {
  const { told } = require('./cloud.cjs'), said = told(), got = [];
  const HANDS = 3; let left = PLACES.length;
  for (let h = 0; h < HANDS; h += 1) { const w = new Worker(__filename, { argv: process.argv.slice(2), workerData: { told: said, mine: PLACES.map((_, n) => n).filter((n) => n % HANDS === h) } }); w.on('error', (e) => { throw e; }); w.on('message', (m) => { got[m.n] = m; if ((left -= 1) > 0) return;
    const at = (l, p) => [...l].sort((x, y) => x - y)[Math.floor(l.length * p)] ?? 0;
    got.forEach((g, n) => { const s = g.split.reduce((x, y) => x + y, 0); console.log(`AT ${PLACES[n].join('/')}: light nearer than 0.12, 0.25, 0.7, beyond: ${g.split.map((q) => ((100 * q) / s).toFixed(0)).join(' ')}%; out of place, middling (one in ten): ${g.lines.map((l, k) => `${SETS[k].length + 1} shell${SETS[k].length ? 's' : ''} ${at(l, 0.5).toFixed(1)} (${at(l, 0.9).toFixed(1)})`).join(', ')}`); });
    SETS.forEach((c, k) => { const all = got.flatMap((g) => g.lines[k]); console.log(`ALL, cuts ${c.join(' ') || 'none'}: ${at(all, 0.5).toFixed(1)} (${at(all, 0.9).toFixed(1)})`); });
    process.exit(0); }); }
}
