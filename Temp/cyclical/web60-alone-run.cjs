// The 60 Hz web alone, at the deepest 48: the dive film on origin/main (before) and on this tree (after), then checks:changed.
// Logs Temp/cyclical/web60-before.log, web60-after.log, web60-changed.log.
const { spawnSync } = require('child_process');
const fs = require('fs');
const run = (log, cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, shell: process.platform === 'win32' });
  fs.writeFileSync(log, `${r.stdout}${r.stderr}`);
  console.log(`${log}: exit ${r.status}`);
};
run('Temp/cyclical/web60-before.log', 'node', ['scripts/omega-dive-film.cjs', '--commit', 'origin/main', '--strip', 'Temp/cyclical/web60-before.png']);
run('Temp/cyclical/web60-after.log', 'node', ['scripts/omega-dive-film.cjs', '--strip', 'Temp/cyclical/web60-after.png']);
run('Temp/cyclical/web60-changed.log', 'npm', ['run', 'checks:changed']);
