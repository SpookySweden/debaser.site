/*
 * THE MAP GATHERS GENTLY, the bench: how clear the web is and how much it moves, today and at three strengths.
 *   node Temp/gentle-map/bench.cjs [--cycles 420,431,460,466,470] [--shares 0,0.2,0.3,0.4]      (0: today; 1: as the switch has it, the loose ones carried on to their threads; between: that share of the growth and no more)
 * A THREAD is a crest of the goo's own density at that moment (256 by 128 squares, the grid the site lays its threads on): higher than
 * both its neighbours across it, and thicker than the average. NEAR: the share of the galaxies not yet taken within two squares of one;
 * CHANCE: the share of the map that is; LIFT: how much more often than by chance (1: no web at all).
 * Those move with the galaxies, so a tangle has crests too. HOLD asks what the brief asks: the threads are today's own at 5:00, when they
 * stand clear, the same ones for every strength, and the galaxies are counted by them all hour. (HOLD's own chance is said once.)
 * STYLE, what Luke wants kept (24 December): HOLLOWS, the share of the map (in 64 by 32 pieces) with less than a third of its even share of
 * the galaxies; CROWDS, the share of the galaxies in the fullest twentieth of it.
 */
'use strict';
const { engine } = require('../THE-VIEW/load.cjs');
const [FW, FH] = [256, 128];
const MINUTES = [5, 15, 27, 40, 47];
const wrap = (v, n) => ((v % n) + n) % n;

function soften(a, passes) {
  const b = new Float64Array(a.length);
  for (let p = 0; p < passes; p += 1) {
    for (let y = 0; y < FH; y += 1) for (let x = 0; x < FW; x += 1) b[y * FW + x] = (a[y * FW + wrap(x - 1, FW)] + 2 * a[y * FW + x] + a[y * FW + wrap(x + 1, FW)]) / 4;
    for (let y = 0; y < FH; y += 1) for (let x = 0; x < FW; x += 1) a[y * FW + x] = (b[wrap(y - 1, FH) * FW + x] + 2 * b[y * FW + x] + b[wrap(y + 1, FH) * FW + x]) / 4;
  }
  return a;
}
/** The squares within two of a crest of these places. */
function threads(R, xs, ys) {
  const d = new Float64Array(FW * FH);
  for (let i = 0; i < xs.length; i += 1) d[Math.min(FH - 1, Math.floor((ys[i] / R.H) * FH)) * FW + Math.min(FW - 1, Math.floor((xs[i] / R.W) * FW))] += (FW * FH) / xs.length;
  soften(d, 2);
  const at = (x, y) => d[wrap(y, FH) * FW + wrap(x, FW)];
  const near = new Uint8Array(FW * FH);
  let crests = 0;
  for (let y = 0; y < FH; y += 1) for (let x = 0; x < FW; x += 1) {
    const v = at(x, y);
    if (v < 1.5) continue;
    // Which of the four ways across it falls off most steeply.
    let best = 0;
    let way = null;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const bend = (2 * v - at(x + dx, y + dy) - at(x - dx, y - dy)) / (dx * dx + dy * dy);
      if (bend > best) [best, way] = [bend, [dx, dy]];
    }
    if (way === null || v < at(x + way[0], y + way[1]) || v < at(x - way[0], y - way[1])) continue;
    crests += 1;
    for (let j = -2; j <= 2; j += 1) for (let i = -2; i <= 2; i += 1) if (i * i + j * j <= 4) near[wrap(y + j, FH) * FW + wrap(x + i, FW)] = 1;
  }
  return { near, crests, chance: near.reduce((a, b) => a + b, 0) / near.length };
}
function cycleOf(e, n, share) {
  const R = e.lib('cyclical/rails.ts');
  if (R.GENTLE) Object.assign(R.GENTLE, { on: share > 0, from: 0, ...(share === 1 ? {} : { share: share || 0.2, far: 0 }), ...JSON.parse(process.env.GENTLE ?? '{}') });
  return R.makeCycle(0, n);
}
const FIXED = new Map();
/** The threads of cycle `n` as today's map has them at 5:00. */
function threadsOf(e, n) {
  if (!FIXED.has(n)) {
    const R = e.lib('cyclical/rails.ts');
    const was = { ...(R.GENTLE ?? {}) };
    if (R.GENTLE) R.GENTLE.on = false;
    const c = R.makeCycle(0, n);
    const s = R.stateAt(c, 5 / 60);
    if (R.GENTLE) Object.assign(R.GENTLE, was);
    FIXED.set(n, threads(R, s.gooX, s.gooY));
  }
  return FIXED.get(n);
}
/** How empty the hollows are and how full the crowds, of what is outside. */
function style(e, c, minute) {
  const R = e.lib('cyclical/rails.ts');
  const s = R.stateAt(c, minute / 60);
  const pieces = new Float64Array(64 * 32);
  let all = 0;
  for (let i = 0; i < c.matter.n; i += 1) if (!s.matterIn[i]) { all += 1; pieces[Math.min(31, Math.floor((s.matterY[i] / R.H) * 32)) * 64 + Math.min(63, Math.floor((s.matterX[i] / R.W) * 64))] += 1; }
  const sorted = pieces.slice().sort().reverse();
  return { hollows: pieces.filter((k) => k < all / pieces.length / 3).length / pieces.length, crowds: sorted.slice(0, 102).reduce((a, b) => a + b, 0) / all };
}
/** NEAR and CHANCE of cycle `c` at a minute of the hour, by what is outside. */
function clear(e, c, minute) {
  const R = e.lib('cyclical/rails.ts');
  const s = R.stateAt(c, minute / 60);
  const [gx, gy] = [[], []];
  for (let i = 0; i < c.goo.n; i += 1) if (!s.gooIn[i]) { gx.push(s.gooX[i]); gy.push(s.gooY[i]); }
  const t = threads(R, gx, gy);
  const held = threadsOf(e, c.n);
  let [on, all, hold] = [0, 0, 0];
  for (let i = 0; i < c.matter.n; i += 1) if (!s.matterIn[i]) {
    all += 1;
    const k = Math.min(FH - 1, Math.floor((s.matterY[i] / R.H) * FH)) * FW + Math.min(FW - 1, Math.floor((s.matterX[i] / R.W) * FW));
    on += t.near[k];
    hold += held.near[k];
  }
  return { near: on / all, chance: t.chance, lift: on / all / t.chance, outside: all / c.matter.n, hold: hold / all, by: held.chance };
}
module.exports = { engine, cycleOf, clear, style, threads, threadsOf, MINUTES };

if (require.main === module) {
  const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
  const cycles = arg('--cycles', '420,431,460,466,470').split(',').map(Number);
  const e = engine();
  const { GENTLE } = e.lib('cyclical/rails.ts');
  e.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
  const R = e.lib('cyclical/rails.ts');
  const G = e.lib('cyclical/great.ts');
  for (const share of arg('--shares', '0,0.2,0.3,0.4,1').split(',').map(Number)) {
    const sums = MINUTES.map(() => ({ near: 0, chance: 0, lift: 0, outside: 0, hold: 0, by: 0 }));
    let moved = 0;
    const kept27 = { hollows: 0, crowds: 0 };
    let met = [];
    let kept = [];
    for (const n of cycles) {
      const c = cycleOf(e, n, share);
      MINUTES.forEach((m, k) => { const q = clear(e, c, m); for (const key in q) sums[k][key] += q[key] / cycles.length; });
      const st = style(e, c, 27);
      for (const key in st) kept27[key] += st[key] / cycles.length;
      const [a, b] = [R.stateAt(c, 5 / 60), R.stateAt(c, 27 / 60)];
      const d = [];
      for (let i = 0; i < c.matter.n; i += 1) { const dx = a.matterX[i] - b.matterX[i]; const dy = a.matterY[i] - b.matterY[i]; d.push(Math.hypot(dx - Math.round(dx), dy - 0.5 * Math.round(dy * 2))); }
      moved += (d.sort((p, q) => p - q)[d.length >> 1] * 478) / cycles.length;
      const all = G.meetingsOf(c);
      met.push(all.length);
      kept.push(G.keptOf(all, undefined, G.thinOf(n)).length);
    }
    console.log(share === 0 ? 'TODAY' : share === 1 ? 'NEW' : `SHARE ${share}`, `moves ${moved.toFixed(1)} cells (of 478) from 5:00 to 27:00; at 27:00 hollows ${(100 * kept27.hollows).toFixed(0)}% of the map, ${(100 * kept27.crowds).toFixed(0)}% in crowds; meetings ${met}, shown ${kept}`);
    MINUTES.forEach((m, k) => console.log(`   ${m}:00  near ${(100 * sums[k].near).toFixed(0)}%  chance ${(100 * sums[k].chance).toFixed(0)}%  lift ${sums[k].lift.toFixed(2)}  outside ${(100 * sums[k].outside).toFixed(0)}%   HOLD ${(100 * sums[k].hold).toFixed(0)}% (chance ${(100 * sums[k].by).toFixed(0)}%)`));
  }
  GENTLE.on = false;
}
