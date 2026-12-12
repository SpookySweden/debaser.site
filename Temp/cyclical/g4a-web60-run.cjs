// GRAND 4 (a) + the 60 Hz web: the dive meter, then the cyclical checks; logs Temp/cyclical/g4a60-meter.log, g4a60-cyc.log.
const { spawnSync } = require('child_process');
const fs = require('fs');
const run = (log, cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, shell: process.platform === 'win32' });
  fs.writeFileSync(log, `${r.stdout}${r.stderr}`);
  console.log(`${log}: exit ${r.status}`);
};
run('Temp/cyclical/g4a60-meter.log', 'node', ['scripts/omega-dive-film.cjs']);
run('Temp/cyclical/g4a60-cyc.log', 'npm', ['run', 'checks', '--', '--only', 'check-cyclical']);
