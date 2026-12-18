/**
 * Plants for GL7 THE TIDE and GL7b THE TIDE'S KEYS: one bug each is put into a copy of app/lib/backdrops/cyclical/tide.ts and Temp/check-cyclical-tide.cjs
 * must go RED on it (and green on the real file first). Run: node Temp/cyclical/mutate-tide.cjs [--only name]
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const REAL = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'tide.ts');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-tide.cjs');
const OUT = path.join(ROOT, 'Temp', 'tide');
const src = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const KICK = '          vx[i] += hdt * ax[i];\n          vy[i] += hdt * ay[i];\n          vz[i] += hdt * az[i];\n';
const PLANTS = [
  ['turning-senses-swapped', [['* vc * self.turn;', '* vc * -self.turn;', 2]]],
  ['pull-between-test-stars', [['          ax[i] = gx;', '          if (i < n) for (let q = 0; q < n; q += 1) if (q !== i) { const ex = x[q] - px; const ey = y[q] - py; const ez = z[q] - pz; const w = 0.005 / Math.pow(ex * ex + ey * ey + ez * ez + 1e4, 1.5); gx += w * ex; gy += w * ey; gz += w * ez; }\n          ax[i] = gx;', 1]]],
  ['same-seed-for-two-pairs', [['hash(self.seed, k)', 'hash(1, k)', 1]]],
  ['blend-reads-wrong-keyframe', [['const w = Math.min(1, (g - t[lo]) / (t[lo + 1] - t[lo]));', 'const w = 1 - Math.min(1, (g - t[lo]) / (t[lo + 1] - t[lo]));', 1]]],
  ['clock-read', [['  const plan = yield* planKeys(sepOf, fold, mean);', '  Date.now();\n  const plan = yield* planKeys(sepOf, fold, mean);', 1]]],
  ['math-random-call', [['  const plan = yield* planKeys(sepOf, fold, mean);', '  Math.random();\n  const plan = yield* planKeys(sepOf, fold, mean);', 1]]],
  ['visitor-pull-left-out', [['if (i < n && mOther !== 0) {', 'if (false) {', 1]]],
  ['softening-ten-times-bigger', [['  soft: 0.1,', '  soft: 1,', 1]]],
  ['slice-boundary-skips-a-step', [['yield state.done;', 'yield state.done;\n          step += 1;', 1]]],
  ['tideAt-from-the-starting-place', [['rho * Math.cos(th + psi) -', 'rho * Math.cos(th + psi + s.twin[(k0 * s.tracks + track) * 3 + 1]) -', 1], ['rho * Math.sin(th + psi) -', 'rho * Math.sin(th + psi + s.twin[(k0 * s.tracks + track) * 3 + 1]) -', 1]]],
  ['plain-euler-not-leapfrog', [[KICK + '          x[i] += dt * vx[i];', '          x[i] += dt * vx[i];', 1], ['          vx[i] += hdt * ax[i];\n          vy[i] += hdt * ay[i];\n          vz[i] += hdt * az[i];\n        }\n        const isKey', '          vx[i] += dt * ax[i];\n          vy[i] += dt * ay[i];\n          vz[i] += dt * az[i];\n        }\n        const isKey', 1]]],
  ['passes-twice-as-slow', [['const T = long ? P / (f2 - f1) :', 'const T = 2 * (long ? P / (f2 - f1) :', 1], ['(0.5625 * f1);', '(0.5625 * f1));', 1]]],
  ['hole-left-unsoftened', [['return share * (self.radius > 0 ? self.radius : other.radius);', 'return share * self.radius;', 1]]],
  ['softening-ten-times-bigger [lone-disc claim, blend claim skipped]', [['  soft: 0.1,', '  soft: 1,', 1]], { TIDE_SKIP_BLEND: '1' }],
  ['circle-at-the-formula-speed', [['const vc = (h0 * Math.sin(2 * Math.asin(Math.min(1, (omega * dt) / 2)))) / dt;', 'const vc = omega * h0;', 1]]],
  // GL7b THE TIDE'S KEYS (GALAXY-LIFE 20.7)
  ['straight-blend-put-back', [['return (2 * c - 3 * u + 1) * y[1] + (c - 2 * u + w) * H * m0 + (-2 * c + 3 * u) * y[2] + (c - u) * H * m1;', 'return y[1] + w * (y[2] - y[1]);', 1]]],
  ['keys-spread-evenly-from-0', [['const a = last < 0 ? 0 : Math.floor(last / 4) * 4;', 'const a = 0;', 1]]],
  ['stepped-past-the-end-no-key-kept', [['for (let step = 0; step < steps; step += 1) {', 'for (let step = 0; step < steps + twoM; step += 1) {', 1]]],
  ['run-on-past-the-last-key', [['Math.min(tide.fold, Math.max(0,', 'Math.min(1, Math.max(0,', 1], ['const w = Math.min(1, (g - t[lo]) / (t[lo + 1] - t[lo]));', 'const w = (g - t[lo]) / (t[lo + 1] - t[lo]);', 1]]],
  ['second-step-size-in-one-stretch', [['visitor(fold * ((step + 1) / steps));', 'visitor(fold * ((step + 1) / steps < 0.5 ? 0.5 * ((step + 1) / steps) : 1.5 * ((step + 1) / steps) - 0.5));', 1]]],
  ['rates-per-moment-not-per-time', [['sd.rate[at] = (x[i] * vx[i] + z[i] * vz[i]) / hi - outN;', 'sd.rate[at] = length * ((x[i] * vx[i] + z[i] * vz[i]) / hi - outN);', 1], ['sd.rate[at + 1] = (x[i] * vz[i] - z[i] * vx[i]) / (hi * hi) - turnN;', 'sd.rate[at + 1] = length * ((x[i] * vz[i] - z[i] * vx[i]) / (hi * hi) - turnN);', 1], ['sd.rate[at + 2] = vy[i] - vy[n];', 'sd.rate[at + 2] = length * (vy[i] - vy[n]);', 1]]],
  ['rates-from-the-two-keys-before-the-last', [['sd.rate[at] = (x[i] * vx[i] + z[i] * vz[i]) / hi - outN;', 'sd.rate[at] = (sd.scale * (sd.dr[key * count + job.star0 + i] - sd.dr[(key - 1) * count + job.star0 + i])) / ((keyF[key] - keyF[key - 1]) * length);', 1], ['sd.rate[at + 1] = (x[i] * vz[i] - z[i] * vx[i]) / (hi * hi) - turnN;', 'sd.rate[at + 1] = (sd.dpsi[key * count + job.star0 + i] - sd.dpsi[(key - 1) * count + job.star0 + i]) / ((keyF[key] - keyF[key - 1]) * length);', 1], ['sd.rate[at + 2] = vy[i] - vy[n];', 'sd.rate[at + 2] = (sd.scale * (sd.dy[key * count + job.star0 + i] - sd.dy[(key - 1) * count + job.star0 + i])) / ((keyF[key] - keyF[key - 1]) * length);', 1]]],
  // GL7b run 3, THE TIDE'S FIVE FIXES (20.8)
  ['fold-given-a-default-again', [['  fold: number,\n  mean: number,\n): Generator', '  fold: number = 1,\n  mean: number,\n): Generator', 1]]],
  ['mean-radius-given-a-default-again', [['  fold: number,\n  mean: number,\n): Generator', '  fold: number,\n  mean: number = 2200,\n): Generator', 1]]],
  ['hole-takes-its-partners-radius-again', [['const plan = yield* planKeys(sepOf, fold, mean);', 'const plan = yield* planKeys(sepOf, fold, ((a.radius || b.radius) + (b.radius || a.radius)) / 2);', 1]]],
  ['rates-wrong-on-the-inner-rings (a proof over the outer ones alone would miss it)', [['sd.rate[at] = (x[i] * vx[i] + z[i] * vz[i]) / hi - outN;', 'sd.rate[at] = (job.track < 12 ? 3 : 1) * ((x[i] * vx[i] + z[i] * vz[i]) / hi - outN);', 1], ['sd.rate[at + 1] = (x[i] * vz[i] - z[i] * vx[i]) / (hi * hi) - turnN;', 'sd.rate[at + 1] = (job.track < 12 ? 3 : 1) * ((x[i] * vz[i] - z[i] * vx[i]) / (hi * hi) - turnN);', 1]]],
  // GL7b tidefix (TRUE BODIES): the plan search's hand-backs, and the check's guard against a make with no mean
  ['key-plan-search-in-one-go (the first slice would take its 30 ms)', [['    if (m % PLAN_SLICE === 0) yield 0;', '', 1]]],
  ['timing-make-called-without-the-mean [a make leaving the mean out must throw]', [['const TAU = Math.PI * 2;', 'const TAU = Math.PI * 2;', 1]], { TIDE_PLANT_NO_MEAN: '1' }],
];
const run = (file, extra = {}) => spawnSync(process.execPath, [CHECK], { env: { ...process.env, TIDE_SRC: file, ...extra }, encoding: 'utf8' });
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
fs.mkdirSync(OUT, { recursive: true });
const base = run(REAL);
if (base.status !== 0) { console.log('REAL tide.ts is RED:\n' + base.stderr.split('\n').slice(0, 8).join('\n')); process.exit(2); }
console.log('real tide.ts: green');
let bad = 0;
for (const [name, edits, extra] of PLANTS) {
  if (only && only !== name) continue;
  let text = src;
  for (const [from, to, count] of edits) {
    const n = text.split(from).length - 1;
    if (n !== count) { console.log(`PLANT ${name}: expected ${count} of "${from.slice(0, 40)}", found ${n}`); bad += 1; text = null; break; }
    text = text.split(from).join(to);
  }
  if (text === null) continue;
  const file = path.join(OUT, `plant-${name.replace(/[^a-z0-9]+/gi, '-')}.ts`);
  fs.writeFileSync(file, text);
  const r = run(file, extra || {});
  const why = (r.stderr.match(/(?:AssertionError[^:]*|Error): (.*)/) || [])[1] || (r.status === 0 ? '' : r.stderr.split('\n')[0]);
  if (r.status === 0) { console.log(`PLANT ${name}: STILL GREEN (not caught)`); bad += 1; } else console.log(`PLANT ${name}: red - ${why.slice(0, 110)}`);
}
console.log(bad ? `${bad} plant(s) not red` : `all ${only ? 1 : PLANTS.length} plants red`);
process.exit(bad ? 1 : 0);
