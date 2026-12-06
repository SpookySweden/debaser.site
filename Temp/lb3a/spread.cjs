const idx = require(process.argv[2]);
const c = {};
for (const b of idx.builds) for (const t of b.tags) c[t] = (c[t] || 0) + 1;
console.log(Object.entries(c).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t}=${n}${t.startsWith('k:') ? '(' + idx.words[t].word + ')' : ''}`).join('  '));
const lanes = {}; for (const b of idx.builds) lanes[b.lane] = (lanes[b.lane] || 0) + 1; console.log(lanes);
