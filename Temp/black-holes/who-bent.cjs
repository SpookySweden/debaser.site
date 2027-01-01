// Near by, which galaxies does a hole bend by their own depth, and how far? For every hole of some live universes. node Temp/black-holes/who-bent.cjs <from> <to> [zoom]
'use strict';
const { page, w, h } = require('./kit.cjs');
const [from, to, Z = 8] = process.argv.slice(2).map(Number);
const line = "layHeld(pixels, held, c.dot[j], c.x[j], c.y[j], 1 / c.zoom[j],";
const spy = (file, s) => (/cyclical[\\/]sim\.ts$/.test(file) ? s.replace(line, () => `(globalThis as any).BENT?.push({ i: c.dot[j], x: c.x[j], y: c.y[j], off: 1 / c.zoom[j], r: c.r[j] }); (globalThis as any).MOVED?.push(0); (globalThis as any).MOVED[(globalThis as any).MOVED.length - 1] = ${line}`).replace('  HELD.ink = null;\n  c.n = 0;', '  (globalThis as any).GLASS = held.glasses.slice(); (globalThis as any).CELLS = held.cells; (globalThis as any).WHO = held.catches;\n  HELD.ink = null;\n  c.n = 0;') : s);
const all = [];
let many = 0;
const own = { catch: 0, other: 0 };
for (let N = from; N < to; N += 1) {
  const p = page(true, N, 30.99, spy);
  const { cycle, rails } = p.state.cosmos;
  const { holes } = p.map.catchesOf(cycle);
  const sets = new Map();
  for (const r of holes) sets.set(r, (sets.get(r) ?? 0) + 1);
  console.log(`BENT ${N}: ${holes.length} holes, that are ever one: ${[...sets.values()].sort((a, b) => b - a).slice(0, 8).join(' ')}`);
  for (let k = 0; k < holes.length; k += 1) {
    if (!(rails.holeMass[k] > 1)) continue;
    Object.assign(globalThis, { BENT: [], MOVED: [], GLASS: [] });
    p.go(31, { x: rails.holeX[k], y: rails.holeY[k], z: Z });
    const g = globalThis.GLASS.sort((a, b) => Math.hypot(a.x - w / 2, a.y - h / 2) - Math.hypot(b.x - w / 2, b.y - h / 2))[0];
    if (g === undefined || Math.hypot(g.x - w / 2, g.y - h / 2) > 3) continue;
    many += 1;
    globalThis.BENT.forEach((q, n) => {
      const far = Math.hypot(q.x - g.x, q.y - g.y) / g.r;
      if (far > 5.72) return;
      const mine = globalThis.WHO[q.i] === g.catches;
      own[mine ? 'catch' : 'other'] += 1;
      all.push({ N, k, i: q.i, far, depth: ((q.off - g.off) * globalThis.CELLS) / g.r, moved: globalThis.MOVED[n], r: g.r, size: q.r, mine });
    });
  }
}
const foreign = all.filter((q) => !q.mine);
const say = (list, f) => { const v = list.map(f).sort((a, b) => a - b); return [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1].map((u) => v[Math.min(v.length - 1, Math.floor(u * v.length))]?.toFixed(2)).join(' '); };
console.log(`BENT all: ${many} holes, near them ${JSON.stringify(own)}; depth behind in discs, its catch ${say(all.filter((q) => q.mine), (q) => q.depth)}, the others ${say(foreign, (q) => q.depth)}; half width ${say(all, (q) => q.r)}`);
console.log(`BENT moved over 1 cell: ${foreign.filter((q) => q.moved > 1).length}, over 5: ${foreign.filter((q) => q.moved > 5).length}; the most: ${foreign.sort((a, b) => b.moved - a.moved).slice(0, 8).map((q) => `${q.N}/${q.k} gal ${q.i} off ${q.far.toFixed(1)} depth ${q.depth.toFixed(1)} moved ${q.moved.toFixed(0)}`).join(' | ')}`);
