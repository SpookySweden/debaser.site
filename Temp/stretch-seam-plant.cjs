// Plants for check-omega-stretch-seam (G0): each copies app/lib to Temp/stretch-seam-plants/<name>, breaks one centre so it
// skips `seen`, runs the check against it and wants it to FAIL. Run from the repo: node Temp/stretch-seam-plant.cjs
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO = process.cwd();
const SIM = path.join('backdrops', 'starfieldplus', 'sim.ts');
const PLANTS = [
  ['planet-drawn-skips-seen', 'const pp = stretched(state, system, planet, bx, by, bz, at, NO_MOON, drawnAt);\n      const px = pp.x, py = pp.y, pz = pp.z;', 'const px = bx + at.x, py = by + at.y, pz = bz + at.z;'],
  ['camera-target-skips-seen', 'stretched(state, system, planet, out.x, out.y, out.z, orbitAt, NO_MOON, out);', 'out.x += orbitAt.x;\n    out.y += orbitAt.y;\n    out.z += orbitAt.z;'],
];
let bad = 0;
for (const [name, from, to] of PLANTS) {
  const root = path.join(REPO, 'Temp', 'stretch-seam-plants', name);
  fs.rmSync(root, { recursive: true, force: true });
  fs.cpSync(path.join(REPO, 'app', 'lib'), path.join(root, 'lib'), { recursive: true });
  const file = path.join(root, 'lib', SIM);
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (text.split(from).length !== 2) throw new Error(`${name}: anchor not found once`);
  fs.writeFileSync(file, text.replace(from, () => to));
  const run = spawnSync(process.execPath, [path.join(REPO, 'Temp', 'check-omega-stretch-seam.cjs')], { cwd: REPO, encoding: 'utf8', env: { ...process.env, SEAM_LIB: path.join(root, 'lib'), SEAM_OUT: path.join(root, 'out') } });
  // Caught only by a claim, never by a failed compile.
  const caught = run.status !== 0 && /FAIL /.test(run.stdout || '');
  if (!caught) bad += 1;
  const first = (run.stdout || '').split('\n').find((l) => l.includes('FAIL')) || (run.stderr || '').split('\n').find((l) => l.trim()) || '';
  console.log(`${caught ? 'RED (caught)' : 'GREEN (MISSED)'}  ${name}: ${first.trim().slice(0, 200)}`);
}
fs.rmSync(path.join(REPO, 'Temp', 'stretch-seam-plants'), { recursive: true, force: true });
if (bad > 0) { console.log(`${bad} plant(s) missed`); process.exit(1); }
console.log('every plant caught');
