// Compile OMEGA for the dive check and run it with speed off; print the first failure and the last line.
const { execSync } = require('child_process');
const fs = require('fs');
execSync('node Temp/cyclical/dive-out.cjs', { stdio: 'inherit' });
let out = '';
try {
  out = execSync('node Temp/check-cyclical-dive.cjs', { env: { ...process.env, CYCLICAL_SPEED: 'off' }, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
} catch (e) {
  out = (e.stdout || '') + (e.stderr || '');
}
fs.writeFileSync('Temp/cyclical/dive-run.log', out);
const lines = out.trim().split('\n');
const bad = lines.findIndex((l) => l.includes('AssertionError'));
if (bad >= 0) console.log(lines.slice(bad, bad + 2).join('\n').slice(0, 400));
console.log(lines[lines.length - 1].slice(0, 200));
