// check-starfieldplus-grand's failing claim in full (the runner keeps only its first line): compile through the runner, then run
// the check itself and print its failure lines. Run: node Temp/cyclical/grand-why.cjs
const { spawnSync } = require('child_process');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
spawnSync('npm', ['run', 'checks', '--', '--names', 'check-starfieldplus-grand.cjs'], { cwd: ROOT, encoding: 'utf8', shell: true });
const r = spawnSync(process.execPath, ['Temp/check-starfieldplus-grand.cjs'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
const out = `${r.stdout}${r.stderr}`;
const at = out.indexOf('failed:');
console.log(`exit ${r.status}`);
console.log(at >= 0 ? out.slice(at, at + 2500) : out.slice(-2500));
