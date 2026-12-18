// Scratch (never committed as a check): builds the planted copies for the API1218-CLOUDSCHECK proof, in this folder.
// orig.cjs   = the check as on origin/main (git show), paths pointed one folder up.
// nowrap.cjs = the repaired check with the hush wrap's one line removed.
// nosim.cjs  = the repaired check, run with SIM_SRC naming a sim.ts whose drawWisps call (line ~4135) does nothing.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const here = __dirname;
const root = path.join(here, '..', '..');
const fix = (s) => s;
const orig = execFileSync('git', ['show', 'HEAD:Temp/check-omega-clouds.cjs'], { cwd: root, encoding: 'utf8' });
fs.writeFileSync(path.join(here, '..', 'zz-cloudscheck-orig.cjs'), fix(orig));
const now = fs.readFileSync(path.join(root, 'Temp', 'check-omega-clouds.cjs'), 'utf8');
const wrapLine = /^ *v\.hush\.x = v\.hush\.y = v\.hush\.z = 1e12;\r?\n/m;
if (!wrapLine.test(now)) throw new Error('wrap line not found');
fs.writeFileSync(path.join(here, '..', 'zz-cloudscheck-nowrap.cjs'), fix(now.replace(wrapLine, '')));
fs.writeFileSync(path.join(here, '..', 'zz-cloudscheck-nosim.cjs'), fix(now));
const sim = fs.readFileSync(path.join(root, 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts'), 'utf8');
const call = 'drawWisps(pixels, w, h, camera, wisps, { ground: farGround, clock: still ? 0 : clock, hush });';
if (!sim.includes(call)) throw new Error('drawWisps call not found');
fs.writeFileSync(path.join(here, 'sim-nowisps.ts'), sim.replace(call, 'void hush;'));
console.log('plants made');
