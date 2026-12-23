// Where the storm's own time goes: `node --cpu-prof` read by function. `node Temp/storm-fast/parts.cjs <file.cpuprofile> [how many]`
const p = JSON.parse(require('node:fs').readFileSync(process.argv[2], 'utf8'));
const by = new Map(p.nodes.map((n) => [n.id, n]));
const self = new Map();
p.samples.forEach((id, i) => { const n = by.get(id); const name = `${n.callFrame.functionName || '(nameless)'} ${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`; self.set(name, (self.get(name) ?? 0) + p.timeDeltas[i] / 1000); });
const all = [...self.values()].reduce((a, b) => a + b, 0);
for (const [name, ms] of [...self].sort((a, b) => b[1] - a[1]).slice(0, Number(process.argv[3] ?? 30))) console.log(`${((ms / all) * 100).toFixed(1).padStart(5)}%  ${ms.toFixed(0).padStart(6)} ms  ${name}`);
