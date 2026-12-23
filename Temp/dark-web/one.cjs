// node one.cjs <out folder under Temp> <check file under Temp>: the engine made fresh, then one check run by itself with all its words (for a worker: the runner keeps only the last line).
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const TEMP = path.join(__dirname, '..');
const [out, check] = process.argv.slice(2);
spawnSync(process.execPath, [path.join(__dirname, 'make.cjs'), path.join(TEMP, '..'), path.join(TEMP, out)], { stdio: 'inherit' });
process.exit(spawnSync(process.execPath, [path.join(TEMP, check)], { stdio: 'inherit' }).status ?? 1);
