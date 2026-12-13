/**
 * Planted faults for `Temp/check-omega-nopop.cjs`: each breaks one of the fades in a copy of `nebulae.ts`, and the check must go red
 * on every one.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const REPO = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(REPO, 'app', 'lib', 'backdrops', 'starfieldplus', 'nebulae.ts'), 'utf8').replace(/\r\n/g, '\n');
const PLANTS = [
  ['a cloud with no room goes at once', 'room ? Math.min(1, was + dt / CLOUD_FADE) : Math.max(0, was - dt / CLOUD_FADE)', 'Number(room)'],
  ['its strength is not turned down', '(p.cloud.strength ?? 1) * p.show,', '(p.cloud.strength ?? 1),'],
  ['it never goes', 'Math.max(0, was - dt / CLOUD_FADE)', 'was'],
  ['no snap on a camera jump', ' && Math.hypot(camera.x - shownAt.x, camera.y - shownAt.y, camera.z - shownAt.z) < look.radius * 0.05', ''],
  ['fades when none is asked for', 'const fade = look.fade === true;', 'const fade = true;'],
  ['no hold on the room', 'fade && ROOM.has(p.cloud.lobes) ? HOLD : 1', '1'],
  ['the hold never lets go', 'const HOLD = 1.25;', 'const HOLD = 100;'],
  ['the wisp ink does not come up with its light', ' * smooth(0, FIRST_LIGHT, wisp.light);', ';'],
  ['a wisp with no samples left is skipped', '    drawn += 1;\n', '    if (worked + (i1 - i0 + 1) * (j1 - j0 + 1) > NEAR.mostSamples) continue;\n    drawn += 1;\n'],
  ['a fading cloud left in the kept gas', "moved === 'too far' || faded || ", "moved === 'too far' || "],
  ['never read coarser', 'while (step < 8 && worked + box(step) > NEAR.mostSamples) step *= 2;', ''],
];
let missed = 0;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nopop-'));
for (const [name, from, to] of PLANTS) {
  if (src.split(from).length !== 2) {
    console.log(`FAIL ${name}: the plant no longer fits`);
    missed += 1;
    continue;
  }
  const copy = path.join(dir, 'nebulae.ts');
  fs.writeFileSync(copy, src.replace(from, () => to));
  const run = spawnSync(process.execPath, [path.join(REPO, 'Temp', 'check-omega-nopop.cjs')], { env: { ...process.env, NEBULAE_SRC: copy }, encoding: 'utf8' });
  const caught = run.status !== 0 && /FAIL: /.test(run.stderr);
  if (!caught) missed += 1;
  console.log(`${caught ? 'ok  ' : 'FAIL'} ${name}${caught ? '' : `: not caught ${run.stderr.slice(0, 200)}`}`);
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(missed === 0 ? `plant-nopop: all ${PLANTS.length} caught` : `plant-nopop: ${missed} of ${PLANTS.length} missed`);
process.exit(missed === 0 ? 0 : 1);
