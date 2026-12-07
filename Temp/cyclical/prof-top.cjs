// Summarises a .cpuprofile: self time by function (top 25). node Temp/cyclical/prof-top.cjs <file.cpuprofile | folder>
const fs = require('node:fs');
const path = require('node:path');
let file = process.argv[2];
if (fs.statSync(file).isDirectory()) file = path.join(file, fs.readdirSync(file).filter((f) => f.endsWith('.cpuprofile')).sort().pop());
const p = JSON.parse(fs.readFileSync(file, 'utf8'));
const self = new Map();
const dt = p.timeDeltas;
const byId = new Map(p.nodes.map((n) => [n.id, n]));
const hits = new Map();
for (let i = 0; i < p.samples.length; i += 1) hits.set(p.samples[i], (hits.get(p.samples[i]) || 0) + (dt[i] || 0));
let total = 0;
for (const [id, t] of hits) {
  const f = byId.get(id).callFrame;
  const key = `${f.functionName || '(anon)'} ${f.url.split(/[\\/]/).slice(-2).join('/')}:${f.lineNumber + 1}`;
  self.set(key, (self.get(key) || 0) + t);
  total += t;
}
for (const [k, t] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(`${((100 * t) / total).toFixed(1).padStart(5)}%  ${k}`);
