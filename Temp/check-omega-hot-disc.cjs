// HOT DISC in the suite: `hot-disc/check.cjs` with its planted faults (the matter round a great hole cuts no black blocks out of the sky).
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const r = spawnSync(process.execPath, [path.join(__dirname, 'hot-disc', 'check.cjs'), '--plants'], { stdio: 'inherit' });
process.exit(r.status ?? 1);
