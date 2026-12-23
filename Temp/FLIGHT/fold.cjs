/* Where a .cpuprofile's time goes: by function itself, and by the whole of the named ones. `node fold.cjs <file> [how many]` */
const p = JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8'));
const by = new Map(p.nodes.map((n) => [n.id, n])), self = new Map(), whole = new Map(), up = new Map();
for (const n of p.nodes) for (const c of n.children ?? []) up.set(c, n.id);
let all = 0;
const name = (n) => `${n.callFrame.functionName || '(nameless)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`;
p.samples.forEach((id, i) => { const ms = (p.timeDeltas[i] ?? 0) / 1000; let n = by.get(id); all += ms; self.set(name(n), (self.get(name(n)) ?? 0) + ms); const seen = new Set(); for (; n; n = by.get(up.get(n.id))) { if (seen.has(name(n))) continue; seen.add(name(n)); whole.set(name(n), (whole.get(name(n)) ?? 0) + ms); } });
const say = (m) => [...m].sort((a, b) => b[1] - a[1]).slice(0, Number(process.argv[3] ?? 40)).map(([k, v]) => `${v.toFixed(0).padStart(7)} ms ${((100 * v) / all).toFixed(1).padStart(5)}%  ${k}`).join('\n');
console.log(`all ${all.toFixed(0)} ms\nITSELF\n${say(self)}\nWHOLE\n${say(whole)}`);
