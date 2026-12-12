// The new check, check-cyclical-aim-oval, on the fix and then on the fault planted back (the roll's aim not taking the galaxy
// the hover names: `aimOf` as it was): the first must pass, the second fail. Run: node Temp/cyclical/aim-oval-plant.cjs
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
const f = path.join(ROOT, 'app/lib/backdrops/cyclical/sim.ts');
const good = fs.readFileSync(f, 'utf8');
const a = 'const named = best < 0 && !hole ? hoverDot(state, px, py, env) : -1;';
if (good.split(a).length !== 2) throw new Error('fix not found');
const run = (name) => {
  const r = spawnSync('npm', ['run', 'checks', '--', '--names', 'check-cyclical-aim-oval.cjs'], { cwd: ROOT, encoding: 'utf8', shell: true, timeout: 15 * 60_000 });
  const out = `${r.stdout}${r.stderr}`;
  console.log(`=== ${name}: exit ${r.status}`);
  console.log(out.split('\n').filter((l) => /^(ok -|PASS|FAIL|AssertionError|.*passed)/.test(l.trim())).slice(-14).join('\n'));
};
run('fix');
try {
  fs.writeFileSync(f, good.replace(a, () => 'const named = -1; // PLANT: the aim as it was'));
  run('plant (aim as it was)');
} finally {
  fs.writeFileSync(f, good);
}
console.log(fs.readFileSync(f, 'utf8') === good ? 'restored' : 'NOT RESTORED');
