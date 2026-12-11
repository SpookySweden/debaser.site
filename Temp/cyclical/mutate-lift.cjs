// The planted faults of Temp/check-cyclical-lift.cjs: node Temp/cyclical/mutate-lift.cjs. Every line must say `red`.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-lift.cjs');
const whole = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'lift.ts'), 'utf8').replace(/\r\n/g, '\n');
const at = path.join(os.tmpdir(), `lift-plant-${process.pid}.ts`);
const PLANTS = [
  ['a galaxy\'s own height only (threads shatter)', 'made.web[i] = LIFT.web * ranks[rung(patch)];', 'made.web[i] = LIFT.web * ((hash(patch, 5) / 4294967296) * 2 - 1);'],
  ["the web's height only (nothing between you and it)", '+ LIFT.own * (', '+ 0 * ('],
  ['open everywhere (the wide picture moves)', '(height <= 1 / LIFT.to ? 1 : smooth(', '(height <= 1 / LIFT.to ? 1 : 1 + 0 * smooth('],
  ['never open', '(height <= 1 / LIFT.to ? 1 :', '(height <= 1 / LIFT.to ? 0 :'],
  ['knots high, voids deep', 'raw[n] = 1 - place[n]', 'raw[n] = place[n] - 1'],
  ['those gone past still drawn', 'return off * LIFT.gone > 1 ? 1 / off : 0;', 'return 1 / Math.abs(off);'],
  ['the way it goes back to front', 'height - open * lift[i]', 'height + open * lift[i]'],
  ['the aimed one let go of', 'return (low + high) / 2;', 'return flat;'],
  ['aiming at another moves the view', 'const height = heightOf(z, lift);', 'const height = heightOf(z, to);'],
  ['the cosmos has edges', 'if (dx > W / 2) dx -= W;', 'if (dx > W) dx -= W;'],
  ['a height that differs with DETAIL', 'hash(cycle.u, cycle.n, patch, 0x11f7)', 'hash(cycle.u, cycle.n, i, 0x11f7)'],
  ['what goes by is picked', 'if (placed.zoom[n] > (LIFT.fade + LIFT.gone) / 2) continue;', ''],
  ["the web's height at a place is one height", 'sum / all;', 'sum * 0;'],
];
let green = 0;
for (const [name, from, to] of [['unplanted', '', ''], ...PLANTS]) {
  if (!whole.includes(from)) {
    console.log(`MISSING ${name}`);
    green += 1;
    continue;
  }
  fs.writeFileSync(at, whole.replace(from, () => to));
  const run = spawnSync(process.execPath, [CHECK], { cwd: ROOT, env: { ...process.env, LIFT_SRC: at }, encoding: 'utf8' });
  const why = /AssertionError[^:]*: (.*)/.exec(run.stderr)?.[1] ?? run.stderr.trim().split('\n').find((l) => l.includes('Error')) ?? run.stdout.trim();
  console.log(`${run.status === 0 ? 'green' : 'red  '} ${name}: ${why.slice(0, 120)}`);
  if ((run.status === 0) === (name !== 'unplanted')) green += 1;
}
fs.rmSync(at, { force: true });
process.exit(green === 0 ? 0 : 1);
