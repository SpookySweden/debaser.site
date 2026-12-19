// Plants for GL8a TIDE LINE 2 (tide.ts: fateOf, starFated, tideFated): one bug each is put into a copy of app/lib/backdrops/cyclical/tide.ts and
// Temp/check-cyclical-tide-fated.cjs must go RED on it (and green on the real file first). Run: node Temp/cyclical/mutate-tide-fated.cjs [--only name]
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const REAL = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'tide.ts');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-tide-fated.cjs');
const OUT = path.join(ROOT, 'Temp', 'tide');
const src = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const SPIN = 'const spin = om * ((W1 > 0 ? W1 * turnOn(g, fate.pass1, h) : 0) + (W2 > 0 ? W2 * turnOn(g, fate.pass2, h) : 0));';
const PLANTS = [
  // 20.11's named plants
  ['spin-left-out', [[SPIN, 'const spin = 0;', 1]]],
  ['turning-on-not-centred-on-the-pass', [['const u = Math.min(1, Math.max(0, (t - (p - h)) / (2 * h)));', 'const u = Math.min(1, Math.max(0, (t - p) / (2 * h)));', 1]]],
  ['spin-given-to-every-star', [['const W1 = (fate.w1[side] as Uint8Array)[star] / 255;', 'const W1 = 1;', 1]]],
  ['star-looked-up-at-the-grains-own-angle (no T1)', [['const ua = (angle - t1[r0] - s.ringOff[r0]) / step;', 'const ua = (angle - s.ringOff[r0]) / step;', 1], ['const ub = (angle - t1[r0 + 1] - s.ringOff[r0 + 1]) / step;', 'const ub = (angle - s.ringOff[r0 + 1]) / step;', 1]]],
  ['sliding-lookup-put-back (20.9: the star at the angle now)', [['  cellOf(fate, s, disc, radius, angle);\n  // the four stars', '  cellOf(fate, s, disc, radius, angle - 20 * g);\n  // the four stars', 1]]],
  ['turning-on-with-a-corner', [['return u < 1 ? 2 * h * (u * u * u - (u * u * u * u) / 2) : t - p;', 'return u < 1 ? h * u : t - p;', 1]]],
  // proof 1: a lone disc reads 0
  ['height-offset-in-the-fated-shift', [['  out[1] = dyy;\n  out[2] = rho * Math.sin(ang) - rr * Math.sin(base);', '  out[1] = dyy + 0.02 * rr;\n  out[2] = rho * Math.sin(ang) - rr * Math.sin(base);', 1]]],
  // the fate: W never reaches 1 (a flung star is never drawn where it really is)
  ['fate-window-too-wide (ln 4 for full)', [['const FATE_HI = Math.log(2);', 'const FATE_HI = Math.log(4);', 1]]],
  // 20.12: the split test left out (no grain takes a star whole), and the threshold so high that none is split
  ['split-test-left-out', [['  CELL[10] = (fate.split[disc] as Uint8Array)[(r0 * TIDE.round + a0) * 2 + which];', '  CELL[10] = 0;', 1]]],
  ['split-grain-blended-anyway (grainSplit still says split)', [['  if (CELL[10] === 1) {\n    // (20.12, withdrawn, a setting) one star whole', '  if (false) {\n    // (20.12, withdrawn, a setting) one star whole', 1]]],
  ['split-threshold-too-high (50 radii)', [['export const FATE = { split: 0.5, splitOn: false,', 'export const FATE = { split: 50, splitOn: false,', 1]]],
  // 20.13: the light
  ['light-areas-taken-with-their-signs', [['  const t1 = Math.abs((c[2] - c[0]) * (c[5] - c[1]) - (c[4] - c[0]) * (c[3] - c[1])) / 2;\n  const t2 = Math.abs((c[4] - c[0]) * (c[7] - c[1]) - (c[6] - c[0]) * (c[5] - c[1])) / 2;', '  const t1 = ((c[2] - c[0]) * (c[5] - c[1]) - (c[4] - c[0]) * (c[3] - c[1])) / 2;\n  const t2 = ((c[4] - c[0]) * (c[7] - c[1]) - (c[6] - c[0]) * (c[5] - c[1])) / 2;', 1]]],
  ['light-power-one', [['thin: { power: 0.5,', 'thin: { power: 1,', 1]]],
  ['light-above-one-allowed', [['const l = Math.min(1, Math.pow(a0 / a1, FATE.thin.power));', 'const l = Math.pow(a0 / a1, FATE.thin.power);', 1]]],
  // T1 left out of the base angle
  ['base-angle-without-T1', [['const base = s.theta0[star] + (fate.t1[side] as Float64Array)[ring];', 'const base = s.theta0[star];', 1]]],
];
const run = (file) => spawnSync(process.execPath, [CHECK], { env: { ...process.env, TIDE_SRC: file }, encoding: 'utf8' });
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
fs.mkdirSync(OUT, { recursive: true });
const base = run(REAL);
if (base.status !== 0) { console.log('REAL tide.ts is RED:\n' + (base.stderr + base.stdout).split('\n').slice(0, 10).join('\n')); process.exit(2); }
console.log('real tide.ts: green');
let bad = 0;
for (const [name, edits] of PLANTS) {
  if (only && only !== name) continue;
  let text = src;
  for (const [from, to, count] of edits) {
    const n = text.split(from).length - 1;
    if (n !== count) { console.log(`PLANT ${name}: expected ${count} of "${from.slice(0, 40)}", found ${n}`); bad += 1; text = null; break; }
    text = text.split(from).join(to);
  }
  if (text === null) continue;
  const file = path.join(OUT, `plant-fated-${name.replace(/[^a-z0-9]+/gi, '-')}.ts`);
  fs.writeFileSync(file, text);
  const r = run(file);
  const why = (r.stderr.match(/(?:AssertionError[^:]*|Error): (.*)/) || [])[1] || (r.status === 0 ? '' : r.stderr.split('\n')[0]);
  if (r.status === 0) { console.log(`PLANT ${name}: STILL GREEN (not caught)`); bad += 1; } else console.log(`PLANT ${name}: red - ${why.slice(0, 150)}`);
}
console.log(bad ? `${bad} plant(s) not red` : `all ${only ? 1 : PLANTS.length} plants red`);
process.exit(bad ? 1 : 0);
