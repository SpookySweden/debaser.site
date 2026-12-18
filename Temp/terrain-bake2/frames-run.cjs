// Frame cost, each switch twice in turn (off, on, off, on), each in its own process: node Temp/terrain-bake2/frames-run.cjs [runs]
const { spawnSync } = require('node:child_process');
const path = require('node:path');
for (const m of ['off', 'on', 'off', 'on']) spawnSync(process.execPath, [path.join(__dirname, 'frames.cjs'), m, process.argv[2] ?? '3'], { stdio: 'inherit' });
