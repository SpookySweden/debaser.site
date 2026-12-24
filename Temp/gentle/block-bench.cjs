/*
 * THE MAP GATHERS GENTLY, the block beside the map: is a cut through the block the same kind of web as the map is?
 *   node Temp/gentle/block-bench.cjs [--cycles 420,460] [--minutes 5,15,27,40]
 * For each, today and new, the map's own three numbers (Temp/gentle-map/bench.cjs) for the map and for cuts of the block as thick as the map's:
 * three beside it and three across it (a quarter turn). HOLLOWS: the share of the picture with under a third of its even share of the galaxies;
 * CROWDS: the galaxies in its fullest twentieth; NEAR: those within two squares of a crest of the galaxies themselves; MOVES: 5:00 to 27:00, in cells of 478.
 */
'use strict';
const { block } = require('../BLOCK/run.cjs');
const { threads } = require('../gentle-map/bench.cjs');
const near = (d, span) => d - span * Math.round(d / span);

/** How many, HOLLOWS, CROWDS, NEAR, and the share of the picture that is near a crest. */
function numbers({ R }, xs, ys) {
  const pieces = new Float64Array(64 * 32);
  for (let i = 0; i < xs.length; i += 1) pieces[Math.min(31, Math.floor((ys[i] / R.H) * 32)) * 64 + Math.min(63, Math.floor((xs[i] / R.W) * 64))] += 1;
  const sorted = pieces.slice().sort().reverse();
  const t = threads(R, xs, ys);
  let on = 0;
  for (let i = 0; i < xs.length; i += 1) on += t.near[Math.min(127, Math.floor((ys[i] / R.H) * 128)) * 256 + Math.min(255, Math.floor((xs[i] / R.W) * 256))];
  return [xs.length, pieces.filter((k) => k < xs.length / pieces.length / 3).length / pieces.length, sorted.slice(0, 102).reduce((a, b) => a + b, 0) / xs.length, on / xs.length, t.chance];
}
const mean = (list) => list[0].map((_, k) => list.reduce((a, r) => a + r[k], 0) / list.length);
/** The same of cuts of a block at a minute, and how far its galaxies have moved from 5:00 to 27:00. */
function cuts(e, life, minute = 27) {
  const { L, F, R } = e;
  const p = L.placesAt(life, minute / 60);
  const cut = (across, middle) => {
    const [xs, ys] = [[], []];
    for (let i = 0; i < p.count; i += 1) {
      const off = across ? near(p.y[i] - middle, R.H) : near(p.z[i] - middle, F.D);
      if (Math.abs(off) >= L.HALF_CUT) continue;
      xs.push(p.x[i]);
      ys.push(across ? (((p.z[i] + F.D / 2) / F.D) * R.H) % R.H : p.y[i]);
    }
    return numbers(e, xs, ys);
  };
  const [a, b] = [5, 27].map((m) => L.placesAt(life, m / 60));
  const was = new Map(Array.from(a.who, (w, k) => [w, k]));
  const moved = [];
  b.who.forEach((w, k) => { const j = was.get(w); if (j !== undefined) moved.push(Math.hypot(near(a.x[j] - b.x[k], 1), near(a.y[j] - b.y[k], R.H), near(a.z[j] - b.z[k], F.D))); });
  return { beside: mean([0.1, 0.17, -0.12].map((z) => cut(false, z))), across: mean([0.08, 0.25, 0.4].map((y) => cut(true, y))), moved: moved.sort((q, r) => q - r)[moved.length >> 1] * 478 };
}
module.exports = { numbers, cuts };

if (require.main === module) {
  const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or);
  const e = block();
  const { L, R } = e;
  e.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
  const say = (m) => `${String(Math.round(m[0])).padStart(6)} galaxies  hollows ${(100 * m[1]).toFixed(0).padStart(3)}%  crowds ${(100 * m[2]).toFixed(0).padStart(3)}%  near ${(100 * m[3]).toFixed(0).padStart(3)}% (chance ${(100 * m[4]).toFixed(0)}%)`;
  for (const gentle of [false, true]) {
    Object.assign(R.GENTLE, { on: gentle, from: 0 });
    for (const n of arg('--cycles', '420,460').split(',').map(Number)) {
      const c = R.makeCycle(0, n);
      const t0 = performance.now();
      const life = L.makeLife(c);
      const ms = performance.now() - t0;
      let last = null;
      for (const minute of arg('--minutes', '5,15,27,40').split(',').map(Number)) {
        const s = R.stateAt(c, minute / 60);
        const own = [[], []];
        for (let i = 0; i < c.matter.n; i += 1) if (!s.matterIn[i]) { own[0].push(s.matterX[i]); own[1].push(s.matterY[i]); }
        last = cuts(e, life, minute);
        console.log(`${gentle ? 'NEW  ' : 'TODAY'} ${n} ${String(minute).padStart(2)}:00  the map ${say(numbers(e, ...own))}\n                 beside  ${say(last.beside)}\n                 across  ${say(last.across)}`);
      }
      console.log(`                 moves ${last.moved.toFixed(1)} cells; its holes held back ${life.held}, stopped ${life.stopped}, left out ${life.leftOut}; made in ${Math.round(ms)} ms`);
    }
  }
}
