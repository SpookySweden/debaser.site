// GL6c plant: the companion list keyed on the height alone (no k): check-omega-deepfield claim 4 (spread) must go red.
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const F = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'deepfield.ts');
const was = fs.readFileSync(F, 'utf8');
const swaps = [['const cells = (baseOf(view.w, view.h) / view.height) * k;', 'const cells = baseOf(view.w, view.h) / view.height;'], [' || Math.abs(k / near.k - 1) > 0.08) {', ') {']];
let s = was;
for (const [a, b] of swaps) { if (s.split(a).length !== 2) throw new Error('not once: ' + a); s = s.replace(a, b); }
try {
  fs.writeFileSync(F, s);
  const r = spawnSync(process.execPath, [path.join(__dirname, '..', '..', process.argv[2] || 'check-omega-deepfield.cjs')], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  console.log(out.split('\n').filter((l) => /4\.|FAIL|fail|Error|DIAG/.test(l)).slice(0, 60).join('\n'));
  console.log(r.status === 0 ? 'PLANT MISSED' : 'PLANT CAUGHT');
} finally { fs.writeFileSync(F, was); }
