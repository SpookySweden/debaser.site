const path = require('path');
const C = path.join(__dirname, '..', '..', 'omega-where-out/backdrops/cyclical');
const rails = require(path.join(C, 'rails.js'));
const sur = require(path.join(C, 'surroundings.js'));
const cyc = require(path.join(C, 'cycle.js'));
const q = (a, k) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[Math.floor(k * (b.length - 1))] : NaN; };
for (const n of [5, 350, 900]) {
  const cycle = rails.makeCycle(0, n, { detail: 'low' });
  const N = 18050;
  const out = [];
  for (const f of [0.05, 0.2, 0.3, 0.4, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75]) {
    const by = { void: [], thread: [], knot: [] };
    let gone = 0;
    for (let p = 0; p < N; p += 31) { const s = sur.surroundingsOf(cycle, f, p); if (s.gone) { gone++; continue; } by[s.place].push(s.count); }
    const m = (a) => (a.reduce((x, y) => x + y, 0) / Math.max(1, a.length)).toFixed(0);
    out.push(`f${f} t${cyc.universeTime(f).toFixed(2)} gone${gone} V ${m(by.void)}/${q(by.void, .5)} T ${m(by.thread)}/${q(by.thread, .5)} K ${m(by.knot)}/${q(by.knot, .5)}`);
  }
  console.log(`n=${n}\n  ` + out.join('\n  '));
}
