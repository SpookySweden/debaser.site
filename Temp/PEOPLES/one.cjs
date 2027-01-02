/** One galaxy's history in numbers: node Temp/PEOPLES/one.cjs kept.json 0 [--wake 700000] [--years 1000000] [--short] */
const { load } = require('./load.cjs');
const opt = (n, d) => (process.argv.includes(n) ? Number(process.argv[process.argv.indexOf(n) + 1]) : d);
const H = load('app/lib/life/galaxy/history'), F = load('app/lib/life/galaxy/facts');
const { kind, galaxy } = JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8'))[Number(process.argv[3] ?? 0)];
const ask = { years: opt('--years', 1e6), wake: opt('--wake', undefined) };
const t = performance.now();
const h = H.historyOf(galaxy, ask);
const ms = performance.now() - t;
const count = (rows, key) => { const o = {}; for (const r of rows) o[key(r)] = (o[key(r)] ?? 0) + 1; return JSON.stringify(Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]))); };
const mid = (l) => (l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : 0);
const kindOf = (c) => (c < 0 ? 'none' : h.causes[c].kind);
console.log(`${kind} ${galaxy.seed}: ${ms | 0} ms; rows`, Object.entries(h).filter(([, v]) => Array.isArray(v)).map(([k, v]) => `${k} ${v.length}`).join(', '));
console.log('peoples woke', h.peoples.filter((p) => p.parent < 0).length, 'parted', h.peoples.filter((p) => p.parent >= 0).length, 'gone', h.peoples.filter((p) => p.end >= 0).length, 'life (gone) mid', mid(h.peoples.filter((p) => p.end >= 0).map((p) => p.to - p.from)));
console.log('ended by', count(h.peoples.filter((p) => p.end >= 0), (p) => kindOf(p.end)));
console.log('wars', h.wars.length, count(h.wars, (w) => kindOf(w.cause)), 'over', count(h.wars.filter((w) => w.end >= 0), (w) => kindOf(w.end)), 'length mid', mid(h.wars.filter((w) => w.end >= 0).map((w) => w.to - w.from)));
console.log('within', count(h.within, (w) => w.stance), 'ended', count(h.within.filter((w) => w.end >= 0), (w) => kindOf(w.end)), 'works', count(h.works, (w) => w.kind));
console.log('causes', count(h.causes, (c) => c.kind));
if (!process.argv.includes('--short')) for (let y = 0; y < h.years; y += h.years / 20) { const held = F.at(h.holds, y); const by = {}; for (const r of held) by[r.people] = (by[r.people] ?? 0) + 1; console.log(String(y).padStart(8), 'peoples', F.at(h.peoples, y).length, 'suns', held.length, 'largest', Math.max(0, ...Object.values(by)), 'wars', F.at(h.wars, y).length, 'trade', F.at(h.bonds, y).filter((b) => b.kind === 'trade').length, 'ally', F.at(h.bonds, y).filter((b) => b.kind === 'ally').length, 'dark', F.at(h.lights, y).filter((l) => l.level === 0).length, 'within', F.at(h.within, y).length); }
