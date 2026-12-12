// The 60 Hz web's last proofs: the dive check with speed off (Temp/cyclical/dive-run.cjs -> dive-run.log), then verify:clean on
// the working tree's commit. Logs Temp/cyclical/web60-dive.log, web60-verify.log.
const { spawnSync } = require('child_process');
const fs = require('fs');
const run = (log, cmd, args) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 28, shell: process.platform === 'win32' });
  fs.writeFileSync(log, `${r.stdout}${r.stderr}`);
  console.log(`${log}: exit ${r.status}`);
};
run('Temp/cyclical/web60-dive.log', 'node', ['Temp/cyclical/dive-run.cjs']);
