/* What the plan makes of the names: each file's size, who it reads, and any ring of files that read each other. */
const { decls } = require('./graph.cjs');
const { NAMES } = require('./plan.cjs');
const starts = new Map(NAMES);
const fileOf = new Map(); const seen = new Set(); let cur = null;
for (const d of decls) { for (const n of d.names) if (starts.has(n)) { cur = starts.get(n); seen.add(n); } d.file = cur; for (const n of d.names) fileOf.set(n, cur); }
for (const [n] of NAMES) if (!seen.has(n)) console.log('NOT FOUND', n);
const files = [...new Set(decls.map((d) => d.file))];
const edges = {}; for (const f of files) edges[f] = {};
for (const d of decls) for (const u of d.uses) { const g = fileOf.get(u); if (g !== d.file) (edges[d.file][g] ??= []).push(`${d.names[0]}>${u}`); }
for (const f of files) console.log(f.padEnd(13), String(decls.filter((d) => d.file === f).reduce((a, d) => a + d.to - d.from + 1, 0)).padStart(5), Object.keys(edges[f]).join(' '));
const reach = (a) => { const s = new Set(); const go = (x) => { for (const y in edges[x]) if (!s.has(y)) { s.add(y); go(y); } }; go(a); return s; };
const R = Object.fromEntries(files.map((f) => [f, reach(f)]));
for (const f of files) for (const g in edges[f]) if (R[g].has(f)) console.log('RING', f, '->', g, edges[f][g].join(' ').slice(0, 260));
for (const d of decls) if (d.isLet) for (const e of decls) if (e.file !== d.file && d.names.some((n) => e.writes.has(n))) console.log('SHARED LET', d.names[0], d.file, 'written in', e.names[0], e.file);
