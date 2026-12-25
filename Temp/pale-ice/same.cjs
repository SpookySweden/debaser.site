/**
 * What this branch changes on the site as it stands, both switches off: nothing but the mend under broken cloud. node Temp/pale-ice/same.cjs <the commit it was cut from>
 * 1. The old code with that one line mended against this tree: every sky the same. 2. The old code as it was against this tree: the scenes that differ are named (worlds with cloud over flat ground).
 */
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { execFileSync, spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..'); const base = process.argv[2]; const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pale-'));
try { execFileSync('git', ['cat-file', '-e', `${base}^{commit}`], { cwd: ROOT }); } catch { execFileSync('git', ['fetch', '-q', '--depth', '1', 'origin', base], { cwd: ROOT }); }
execFileSync('git', ['archive', '-o', path.join(dir, 'a.tar'), base, 'app/lib'], { cwd: ROOT }); execFileSync('tar', ['-xf', 'a.tar'], { cwd: dir });
const same = (what) => { const r = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'SPLIT-OMEGA', 'same-sky.cjs'), dir, ROOT, '--jobs', '4'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }); console.log(`\n${what}\n${(r.stdout + r.stderr).trim()}`); return r.status; };
const only = process.argv[3];
if (only !== 'old') { const f = path.join(dir, 'app/lib/backdrops/starfieldplus/terrain/globe.ts'); const t = fs.readFileSync(f, 'utf8'); if (t.split('const tv = t + bayer;').length !== 2) throw new Error('the line'); fs.writeFileSync(f, t.replace('const tv = t + bayer;', 'const tv = t + (dithered ? bayer : 0.5);')); if (same('OLD CODE, THAT LINE MENDED, against this tree') !== 0) process.exit(1); } else same('OLD CODE against this tree (it differs where cloud lies over flat ground)');
