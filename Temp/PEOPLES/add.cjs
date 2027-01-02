/** Adds up what count.cjs printed: node Temp/PEOPLES/add.cjs log log ... (the lines that begin with ADD) */
const fs = require('node:fs');
const all = process.argv.slice(2).flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').filter((l) => /(^|\sZ? ?)ADD \[/.test(l) || l.includes('Z ADD [')).flatMap((l) => JSON.parse(l.slice(l.indexOf('ADD [') + 4))));
const mid = (l) => (l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : 0);
const pct = (l, p) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * p))];
const sum = (key) => { const o = {}; for (const g of all) for (const [k, v] of Object.entries(g[key])) o[k] = (o[k] ?? 0) + v; const t = Object.values(o).reduce((a, b) => a + b, 0) || 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v} (${((100 * v) / t).toFixed(1)}%)`).join(', '); };
const range = (key) => { const l = all.map((g) => g[key]); return `${pct(l, 0)} / ${pct(l, 0.1)} / ${mid(l)} / ${pct(l, 0.9)} / ${pct(l, 1)}`; };
console.log(`${all.length} galaxies: ${['spiral', 'giant', 'dwarf'].map((k) => `${all.filter((g) => g.kind === k).length} ${k}s`).join(', ')}. Ranges: least / tenth / middle / nine tenths / most`);
for (const key of ['suns', 'green', 'woke', 'parted', 'gone', 'wars', 'long', 'moved', 'oftenest', 'within', 'trade', 'ally', 'closed', 'burnt', 'first', 'chains', 'rows', 'cpu']) console.log(key.padEnd(9), range(key));
for (const kind of ['spiral', 'giant', 'dwarf']) { const l = all.filter((g) => g.kind === kind); console.log(`${kind}: woke ${mid(l.map((g) => g.woke))}, parted ${mid(l.map((g) => g.parted))}, wars ${mid(l.map((g) => g.wars))}, cpu ${mid(l.map((g) => g.cpu))} ms (most ${Math.max(...l.map((g) => g.cpu))})`); }
const lives = all.flatMap((g) => g.lives);
console.log(`lives of ${lives.length} that ended: tenth ${pct(lives, 0.1)}, middle ${mid(lives)}, nine tenths ${pct(lives, 0.9)}, most ${pct(lives, 1)}; the longest in each galaxy: middle ${mid(all.map((g) => g.longest))}`);
console.log(`silent galaxies (nobody ever): ${all.filter((g) => g.woke === 0).length}; with no war at all: ${all.filter((g) => g.wars === 0).length}; one war in ${(all.reduce((a, g) => a + g.wars, 0) / Math.max(1, all.reduce((a, g) => a + g.moved, 0))).toFixed(2)} moves a sun`);
console.log(`deepest fall within 60,000 years (share of held suns lost): ${['least', 'tenth', 'middle', 'nine tenths', 'most'].map((w, i) => `${w} ${Math.round(100 * pct(all.map((g) => g.peaks?.fall ?? 0), [0, 0.1, 0.5, 0.9, 1][i]))}%`).join(', ')}; galaxies that lost half: ${all.filter((g) => (g.peaks?.fall ?? 0) >= 0.5).length}`);
for (const m of [...new Set(all.map((g) => g.minute ?? 0))].sort()) { const l = all.filter((g) => (g.minute ?? 0) === m); console.log(`minute ${m}: ${l.length} galaxies, green ${mid(l.map((g) => g.green))}, silent ${l.filter((g) => g.woke === 0).length}, one people only ${l.filter((g) => g.woke + g.parted === 1).length}, without war ${l.filter((g) => g.wars === 0).length}, peoples ${mid(l.map((g) => g.woke + g.parted))}, wars ${mid(l.map((g) => g.wars))}`); }
const total = (key) => all.reduce((a, g) => a + (g[key] ?? 0), 0);
console.log(`moons: over ${(100 * total('moonOfGreen') / all.length).toFixed(0)}% of green worlds, over ${(100 * total('moonOfCradles') / all.length).toFixed(0)}% of cradles`);
console.log(`one world for two: ${total('oneWorld')} times; wars for that world ${total('worldWars')}. The wild (no lane): ${total('wildSuns')} suns, ${total('wokeWild')} woke there, ${total('fledWild')} of ${total('fled')} flights went there, ${total('darkWars')} wars with no front on a lane`);
console.log(`words broken ${total('broken')}, of which something came ${total('brokenRemembered')}; wars with a wrong in their chain ${total('warsFromWrong')}; pacts from fear ${total('fearPacts')}`);
for (const key of ['woken', 'why', 'over', 'ends', 'stance', 'left', 'works']) console.log(`${key}: ${sum(key)}`);
console.log(`LIFE of those who begin wars ${mid(all.map((g) => g.lifeOfAttackers)).toFixed(0)}, of all ${mid(all.map((g) => g.lifeOfAll)).toFixed(0)}`);
console.log('year      peoples  suns held  greatest  wars  dark   (middle of all galaxies)');
for (let i = 0; i < all[0].marks.length; i += 2) { const m = all.map((g) => g.marks[i]); console.log(String(i * 50_000).padEnd(9), String(mid(m.map((x) => x[0]))).padStart(5), `${Math.round(100 * mid(m.map((x) => x[1])))}%`.padStart(9), `${Math.round(100 * mid(m.map((x) => x[2])))}%`.padStart(10), String(mid(m.map((x) => x[3]))).padStart(6), String(mid(m.map((x) => x[4]))).padStart(6)); }
