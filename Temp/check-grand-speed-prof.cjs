// Top functions (self time) of a .cpuprofile: node Temp/check-grand-speed-prof.cjs <dir or file> [how many]
const fs = require('node:fs');
const path = require('node:path');
const given = process.argv[2];
const file = fs.statSync(given).isDirectory() ? path.join(given, fs.readdirSync(given).filter((f) => f.endsWith('.cpuprofile')).sort().pop()) : given;
const prof = JSON.parse(fs.readFileSync(file, 'utf8'));
const self = new Map();
const byId = new Map(prof.nodes.map((n) => [n.id, n]));
prof.samples.forEach((id, i) => {
  const n = byId.get(id);
  const key = `${n.callFrame.functionName || '(anon)'} ${path.basename(n.callFrame.url)}:${n.callFrame.lineNumber + 1}`;
  self.set(key, (self.get(key) ?? 0) + (prof.timeDeltas[i] ?? 0));
});
const total = [...self.values()].reduce((a, b) => a + b, 0);
for (const [k, v] of [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, Number(process.argv[3] ?? 18))) console.log(`${((v / total) * 100).toFixed(1).padStart(5)}%  ${k}`);
