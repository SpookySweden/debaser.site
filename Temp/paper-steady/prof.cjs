// What a .cpuprofile says, by function and line: node prof.cjs dir
const fs = require('node:fs'), path = require('node:path');
for (const f of fs.readdirSync(process.argv[2]).filter((n) => n.endsWith('.cpuprofile'))) {
  const p = JSON.parse(fs.readFileSync(path.join(process.argv[2], f), 'utf8')), by = {};
  const node = new Map(p.nodes.map((n) => [n.id, n]));
  p.samples.forEach((id, k) => { const c = node.get(id).callFrame, name = c.functionName + ' ' + path.basename(c.url) + ':' + c.lineNumber; by[name] = (by[name] ?? 0) + (p.timeDeltas[k] ?? 0); });
  const all = Object.values(by).reduce((a, b) => a + b, 0), mine = Object.entries(by).filter(([n]) => n.includes('net2.cjs')), sum = mine.reduce((a, b) => a + b[1], 0);
  console.log('│', f, 'all', (all / 1e6).toFixed(1), 's; net2', (sum / 1e6).toFixed(1), 's');
  for (const [n, v] of mine.sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log('│', (100 * v / sum).toFixed(1).padStart(5) + '%', n);
}
