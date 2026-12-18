// Red-first proof for check-web-search-panel: plant a bug in each rule, expect the check to fail, restore, expect it to pass.
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const file = 'app/lib/web/search-panel.ts';
const original = fs.readFileSync(file, 'utf8');
const run = () => spawnSync('node', ['scripts/run-checks.cjs', '--only', 'check-web-search-panel'], { encoding: 'utf8', shell: false });
const plants = [
  ['chip removal rewrites nothing', "removed: withFilter(box, 'type', 'all')", 'removed: box'],
  ['chip removal clears every filter', "removed: withFilter(box, 'in', 'all')", 'removed: clearedChips(box)'],
  ['READ AS drops the source', "parts.push(search.source === 'all' ? 'ALL SOURCES' : `${sourceLabel(box)} ONLY`);", "parts.push('ALL SOURCES');"],
  ['RECENT keeps duplicates', 'return [text, ...list.filter((entry) => entry.toLowerCase() !== key)].slice(0, max);', 'return [text, ...list].slice(0, max);'],
];
let bad = 0;
try {
  for (const [name, from, to] of plants) {
    if (!original.includes(from)) throw new Error('plant not found: ' + name);
    fs.writeFileSync(file, original.replace(from, to));
    const r = run();
    const red = r.status !== 0;
    console.log(`${red ? 'RED (good)' : 'STILL GREEN (bad)'}: ${name}`);
    if (!red) bad += 1;
  }
} finally {
  fs.writeFileSync(file, original);
}
const g = run();
console.log(g.status === 0 ? 'GREEN after restore' : 'NOT GREEN after restore\n' + g.stdout);
process.exit(bad === 0 && g.status === 0 ? 0 : 1);
