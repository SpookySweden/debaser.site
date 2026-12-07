// Runs the three checks, then the three plant runs, in order (one heavy-step call). Run: node Temp/cyclical/run-all-gravity2.cjs
const path = require('node:path');
const { spawnSync } = require('node:child_process');
let bad = 0;
for (const f of ['check-cyclical-tools.cjs', 'check-cyclical-debris.cjs', 'check-cyclical-throw.cjs', 'cyclical/mutate-tools.cjs', 'cyclical/mutate-debris.cjs', 'cyclical/mutate-throw.cjs']) {
  console.log(`=== ${f}`);
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', f)], { encoding: 'utf8' });
  process.stdout.write(r.stdout + (r.status === 0 ? '' : r.stderr));
  if (r.status !== 0) bad += 1;
}
console.log(bad === 0 ? 'ALL GREEN' : `${bad} FAILED`);
process.exit(bad === 0 ? 0 : 1);
