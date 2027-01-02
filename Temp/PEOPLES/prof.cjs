/** Where the time goes: node Temp/PEOPLES/prof.cjs file.cpuprofile */
const p = JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8'));
const own = new Map();
const by = new Map(p.nodes.map((n) => [n.id, n]));
p.samples.forEach((id, i) => {
  const f = by.get(id).callFrame;
  const k = `${f.functionName || '(nameless)'}:${f.lineNumber}`;
  own.set(k, (own.get(k) ?? 0) + p.timeDeltas[i]);
});
for (const [k, v] of [...own].sort((a, b) => b[1] - a[1]).slice(0, 22)) console.log(String((v / 1000) | 0).padStart(7), 'ms', k);
