// Runs a check with some sources as HEAD has them (restored after): node at-head.cjs <check> <file>...
const fs = require('fs');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..', '..', '..');
const [check, ...files] = process.argv.slice(2);
const kept = files.map((f) => [f, fs.readFileSync(path.join(ROOT, f))]);
try {
  for (const f of files) fs.writeFileSync(path.join(ROOT, f), execFileSync('git', ['show', 'HEAD:' + f], { cwd: ROOT }));
  const r = spawnSync(process.execPath, [path.join(ROOT, check)], { encoding: 'utf8', cwd: ROOT });
  console.log(((r.stdout || '') + (r.stderr || '')).split('\n').filter((l) => /FAIL|ok|Error|^\d\./.test(l)).slice(0, 12).join('\n'));
  console.log('exit', r.status);
} finally {
  for (const [f, b] of kept) fs.writeFileSync(path.join(ROOT, f), b);
}
