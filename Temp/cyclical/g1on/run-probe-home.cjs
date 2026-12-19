const { spawnSync } = require('child_process');
const path = require('path');
const r = spawnSync(process.execPath, [path.join(__dirname, 'probe-home.cjs'), '--web', '--dots', '1', '--scenarios', 'steady', '--rest', '0.15', '--jump', '0.6', '--nostrip'], { encoding: 'utf8', maxBuffer: 1 << 28 });
console.log(r.stdout + r.stderr + '\nPROBE exit ' + r.status);
