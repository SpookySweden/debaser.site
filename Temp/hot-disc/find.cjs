// The great holes of cycle 463 at share 0.4, by weight: `node Temp/hot-disc/find.cjs`
const K = require('./kit.cjs'); const L = K.load(); const p = K.into(L, {}); const c = p.state.cosmos; const G = L('cyclical/galaxies.ts');
const m = c.cycle.matter; const all = [];
for (let i = 0; i < m.n; i += 1) { if (c.rails.matterIn[i] === 1) continue; const suns = p.S.heartSunsOf(c, i); if (suns > 0) all.push([suns, i, G.galaxySeed(c.u, c.n, m, i), p.S.heartNow(c, i).suns]); }
all.sort((a, b) => a[0] - b[0]);
console.log(all.length, 'with a heart; cycle', c.n); for (const q of [0, 0.02, 0.1, 0.25, 0.5, 0.75, 0.9, 0.98, 1]) console.log(q, all[Math.min(all.length - 1, Math.floor(q * all.length))].join(' '));
console.log('the giant:', all.find((a) => a[1] === 11506));
