// Who stands right behind a hole? For every lone hole of some live universes: the galaxies drawn within a third of its disc's half width, near by, whose they are and when they are taken. node Temp/black-holes/who-behind.cjs <from> <to>
'use strict';
const { page, w, h } = require('./kit.cjs');
const [from, to] = process.argv.slice(2).map(Number);
const line = 'placeDots(placed, state.cycle, state.rails, view, MARGIN * lens, 0, undefined, band?.until);';
const spy = (file, s) => (/cyclical[\\/]sim\.ts$/.test(file) ? s.replace(line, () => `${line}\n  (globalThis as any).SEEN = Array.from({ length: placed.n }, (_, n) => ({ i: placed.dot[n], x: placed.x[n], y: placed.y[n], zoom: placed.zoom[n], light: placed.light[n] }));`) : s);
const near = (d, span) => d - span * Math.round(d / span);
const tally = { holes: 0, with: 0, own: 0, seat: 0, chance: 0 };
for (let N = from; N < to; N += 1) for (const M of [24, 31]) {
  const p = page(true, N, M - 0.01, spy);
  const { cycle, rails } = p.state.cosmos;
  p.go(M - 0.005, null);
  for (let k = 0; k < cycle.holes.length; k += 1) {
    if (!(rails.holeMass[k] > 1)) continue;
    p.go(M, { x: rails.holeX[k], y: rails.holeY[k], z: 8 });
    const me = p.map.LAST.shown.flatMap((s) => s.discs).sort((a, b) => Math.hypot(a.x - w / 2, a.y - h / 2) - Math.hypot(b.x - w / 2, b.y - h / 2))[0];
    if (me === undefined || Math.hypot(me.x - w / 2, me.y - h / 2) > 3) continue;
    tally.holes += 1;
    const close = globalThis.SEEN.map((g) => ({ ...g, off: Math.hypot(g.x - me.x, g.y - me.y) / me.r })).filter((g) => g.off < 1);
    // (How many there would be by chance: as thick as they stand between 3 and 6 half widths out.)
    tally.chance += globalThis.SEEN.filter((g) => { const o = Math.hypot(g.x - me.x, g.y - me.y) / me.r; return o > 3 && o < 6; }).length / 27;
    if (close.length > 0) tally.with += 1;
    for (const g of close.sort((a, b) => a.off - b.off).slice(0, 2)) {
      const [qx, qy] = [near(cycle.matter.qx[g.i] - cycle.holes[k].qx, 1), near(cycle.matter.qy[g.i] - cycle.holes[k].qy, 0.5)];
      if (cycle.owner[g.i] === k) tally.own += 1;
      if (Math.hypot(qx, qy) < 0.004) tally.seat += 1;
      if (tally.holes < 12) console.log(`BEHIND ${N} ${M}:00 hole ${k} (r ${me.r.toFixed(0)}): galaxy ${g.i} off ${g.off.toFixed(2)}, in depth ${(g.zoom / 8).toFixed(2)} of the hole's size, owner ${cycle.owner[g.i]} by ${cycle.by[g.i]}, taken at ${(cycle.swallow[g.i] * 60).toFixed(1)}, lit at ${(cycle.ignite[g.i] * 60).toFixed(1)}, began ${(Math.hypot(qx, qy) * 1000).toFixed(1)} thousandths from the hole's seat; on the map now ${(Math.hypot(near(rails.matterX[g.i] - rails.holeX[k], 1), near(rails.matterY[g.i] - rails.holeY[k], 0.5)) * 1000).toFixed(2)}`);
    }
  }
}
console.log(`BEHIND all: ${JSON.stringify(tally)}`);
