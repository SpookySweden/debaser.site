// The + key's fix (coordinator-1211, 2026-12-12: "= never dives"): the dive check with speed off on the fix, then with the fix
// planted out of sim.ts (the new claim must go red), then sim.ts put back. Logs Temp/cyclical/eq-fix.log, eq-plant.log.
const { spawnSync } = require('child_process');
const fs = require('fs');
const f = 'app/lib/backdrops/cyclical/sim.ts';
const fixed = fs.readFileSync(f, 'utf8');
// The plant: the key never picks a galaxy (zoom about the middle at the web's height, as before the fix).
const line = 'const middle = viewAt(env.w, env.h, root.cam).z >= ZOOM.smudgeFrom ?';
const planted = 'const middle = false ?';
if (fixed.split(line).length !== 2) throw new Error('the fix line is not there once');
const run = (log) => {
  const r = spawnSync('node', ['Temp/cyclical/dive-run.cjs'], { encoding: 'utf8', maxBuffer: 1 << 28 });
  fs.copyFileSync('Temp/cyclical/dive-run.log', log);
  console.log(`${log}: ${(r.stdout || '').trim()}`);
};
run('Temp/cyclical/eq-fix.log');
try {
  fs.writeFileSync(f, fixed.replace(line, planted));
  run('Temp/cyclical/eq-plant.log');
} finally {
  fs.writeFileSync(f, fixed);
}
console.log(fs.readFileSync(f, 'utf8') === fixed ? 'sim.ts put back' : 'SIM.TS NOT PUT BACK');
