// Plants for check-omega-stretch-seam (G0, restated to G1's frame 2026-12-18): each copies app/lib to
// Temp/stretch-seam-plants/<name>, breaks one centre (G0's shrink back in the drawing, or in the camera's target alone), runs the check against it and wants it to FAIL. Run from the repo: node Temp/stretch-seam-plant.cjs
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const REPO = process.cwd();
const SIM = path.join('backdrops', 'starfieldplus', 'sim.ts');
const PLANTS = [
  // (Anchors restated 2026-12-19 to TRUE BODIES' G2 and section 24's lines: the frame is `frame`, the camera's target reads the full width.)
  ['frame-dropped', 'STRETCH_RATIOS.STARS = frame ? 1 : shrinkOf(state);', 'STRETCH_RATIOS.STARS = RATIOS.STARS;'],
  ['camera-target-g0-shrink', 'stretched(state, system, planet, out.x, out.y, out.z, orbitAt, NO_MOON, out, true);', 'orbitAt.x /= RATIOS.STARS;\n    orbitAt.y /= RATIOS.STARS;\n    orbitAt.z /= RATIOS.STARS;\n    stretched(state, system, planet, out.x, out.y, out.z, orbitAt, NO_MOON, out, true);'],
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
