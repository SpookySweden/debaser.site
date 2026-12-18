// CYCLICAL: which lone, untight system can check-cyclical-moon-weight watch now that QUO-55 is dealt tight (no moons, by design)?
// Runs the check once per candidate (MOON_WEIGHT_SYSTEM) and prints its first failure or "held". Read-only.
const { spawnSync } = require('child_process');
const names = (process.argv[2] || 'CY ENVEX|TOV-97|QUO KELCY|DRA-95|RA-14|ZE QUOSA|YU-14|NARTEL-63').split('|');
for (const name of names) {
  const r = spawnSync(process.execPath, ['Temp/check-cyclical-moon-weight.cjs'], { encoding: 'utf8', env: { ...process.env, MOON_WEIGHT_SYSTEM: name }, maxBuffer: 1 << 26 });
  const out = (r.stdout || '') + (r.stderr || '');
  const fail = out.split('\n').find((l) => /AssertionError|Error:|FAIL|not ok/.test(l));
  console.log(`${r.status === 0 ? 'HELD' : 'red '} ${name}: ${r.status === 0 ? out.trim().split('\n').pop() : fail ?? out.trim().split('\n').pop()}`.slice(0, 300));
}
