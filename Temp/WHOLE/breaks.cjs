/*
 * What changes when the map gathers gently (`today.cjs --gentle`), counted beside the map as it is: node Temp/WHOLE/breaks.cjs <cycle> <cycle> ...
 */
'use strict';
const V = require('../THE-VIEW/load.cjs');
const gentle = (file, source) => (/cyclical.rails\.ts$/.test(file) ? source.replace(/\bgrowthAt\(/g, 'movesAt(').replace(/webAt\(goo, i, 1\)/g, 'webAt(goo, i, 0.2)') + '\nfunction movesAt(t: number): number { return 0.2 * (0.4 + 0.6 * growthAt(t)); }\n' : source);
const near = (d, s) => d - s * Math.round(d / s), mid = (a, p = 0.5) => a.sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))];
const cycles = process.argv.slice(2).map(Number), out = {};
for (const [name, plant] of [['today', null], ['gentler', gentle]]) {
  const e = V.engine(plant), R = e.lib('cyclical/rails.ts'), G = e.lib('cyclical/great.ts'), S = e.lib('cyclical/surroundings.ts'), A = e.lib('cyclical/galaxies.ts'), P = e.lib('cyclical/places.ts');
  out[name] = cycles.map((n) => {
    const c = R.makeCycle(0, n), r = R.patchRailsOf(c), at = [5, 27, 50].map((m) => { const p = R.patchesAt(c, r, m / 60); return { x: Float32Array.from(p.x), y: Float32Array.from(p.y) }; });
    const N = r.n, seeds = Array.from({ length: 200 }, (_, i) => A.galaxySeed(0, n, c.matter, i * 90)), kinds = Array.from(P.placesOf(c).kind ?? []);
    const all = G.meetingsOf(c), kept = G.keptOf(all, G.GREAT.keep), way = [], shown = []; let most = 0;
    for (let i = 0; i < N; i += 3) { way.push(Math.hypot(near(at[1].x[i] - at[0].x[i], 1), near(at[1].y[i] - at[0].y[i], 0.5))); }
    for (let f = 0.1; f < 0.84; f += 0.01) { let k = 0; for (const m of kept) if (m.from <= f && (m.until ?? m.to) > f) k += 1; most = Math.max(most, k); }
    const count = [], pull = []; for (let i = 0; i < N; i += 61) { const s = S.surroundingsOf(c, 27 / 60, i); if (!s || s.gone) continue; count.push(s.count); pull.push(s.pull ? s.pull.strength : 0); }
    void shown;
    return { n, ignite: Array.from(r.ignite), tau: Array.from(r.tau), owner: Array.from(r.owner), swallow: Array.from(r.swallow), seeds, kinds, all: all.length, kept: kept.length, keys: Object.keys(all[0] ?? {}), most, way: mid(way), crowd: [mid([...count]), mid([...count], 0.9)], pull: [mid([...pull]), mid([...pull], 0.9)], hold: pull.filter((v) => v >= 0.5).length / pull.length };
  });
}
const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
console.log('fields of a meeting:', out.today[0].keys.join(' '));
cycles.forEach((n, k) => {
  const a = out.today[k], b = out.gentler[k], moved = a.owner.filter((v, i) => v !== b.owner[i]).length / a.owner.length, late = a.swallow.map((v, i) => Math.abs(v - b.swallow[i]) * 60).filter(Number.isFinite);
  console.log(`cycle ${n}: names the same ${same(a.seeds, b.seeds)}; kinds ${same(a.kinds, b.kinds)}; when each lights ${same(a.ignite, b.ignite)}; how long it burns ${same(a.tau, b.tau)}; another hole takes it: ${(100 * moved).toFixed(0)} in 100; taken at another minute: middle ${mid(late).toFixed(1)}, nine in ten under ${mid(late, 0.9).toFixed(1)} minutes`);
  console.log(`   meetings: ${a.all} -> ${b.all}, shown ${a.kept} -> ${b.kept}, most at once ${a.most} -> ${b.most}; way moved from 5:00 to 27:00 (hundredths of the width): ${(100 * a.way).toFixed(2)} -> ${(100 * b.way).toFixed(2)}; neighbours counted (middle, one in ten): ${a.crowd} -> ${b.crowd}; pull (the same): ${a.pull.map((v) => v.toFixed(2))} -> ${b.pull.map((v) => v.toFixed(2))}`);
});
