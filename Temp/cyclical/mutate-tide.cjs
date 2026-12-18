/**
 * Plants for GL7 THE TIDE: one bug each is put into a copy of app/lib/backdrops/cyclical/tide.ts and Temp/check-cyclical-tide.cjs
 * must go RED on it (and green on the real file first). Run: node Temp/cyclical/mutate-tide.cjs [--only name]
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const REAL = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'tide.ts');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-tide.cjs');
const OUT = path.join(ROOT, 'Temp', 'tide');
const src = fs.readFileSync(REAL, 'utf8');
const KICK = '          vx[i] += hdt * ax[i];\n          vy[i] += hdt * ay[i];\n          vz[i] += hdt * az[i];\n';
const PLANTS = [
  ['turning-senses-swapped', [['* vc * self.turn;', '* vc * -self.turn;', 2]]],
  ['pull-between-test-stars', [['          ax[i] = gx;', '          if (i < n) for (let q = 0; q < n; q += 1) if (q !== i) { const ex = x[q] - px; const ey = y[q] - py; const ez = z[q] - pz; const w = 0.005 / Math.pow(ex * ex + ey * ey + ez * ez + 1e4, 1.5); gx += w * ex; gy += w * ey; gz += w * ez; }\n          ax[i] = gx;', 1]]],
  ['same-seed-for-two-pairs', [['hash(self.seed, k)', 'hash(1, k)', 1]]],
  ['blend-reads-wrong-keyframe', [['return { k0, w: t - k0 };', 'return { k0, w: 1 - (t - k0) };', 1]]],
  ['clock-read', [['  const K = TIDE.keys;\n  const discs', '  const K = TIDE.keys;\n  Date.now();\n  const discs', 1]]],
  ['math-random-call', [['  const K = TIDE.keys;\n  const discs', '  const K = TIDE.keys;\n  Math.random();\n  const discs', 1]]],
  ['visitor-pull-left-out', [['if (i < n && mOther !== 0) {', 'if (false) {', 1]]],
  ['softening-ten-times-bigger', [['  soft: 0.1,', '  soft: 1,', 1]]],
  ['slice-boundary-skips-a-step', [['yield state.done;', 'yield state.done;\n          step += 1;', 1]]],
  ['tideAt-from-the-starting-place', [['rho * Math.cos(th + psi)', 'rho * Math.cos(th + psi + s.twin[ta + 1] * (1 - w) + s.twin[tb + 1] * w)', 1], ['rho * Math.sin(th + psi)', 'rho * Math.sin(th + psi + s.twin[ta + 1] * (1 - w) + s.twin[tb + 1] * w)', 1]]],
  ['plain-euler-not-leapfrog', [[KICK + '          x[i] += dt * vx[i];', '          x[i] += dt * vx[i];', 1], ['          vx[i] += hdt * ax[i];\n          vy[i] += hdt * ay[i];\n          vz[i] += hdt * az[i];\n        }\n        const isKey', '          vx[i] += dt * ax[i];\n          vy[i] += dt * ay[i];\n          vz[i] += dt * az[i];\n        }\n        const isKey', 1]]],
  ['passes-twice-as-slow', [['const T = long ? P / (f2 - f1) :', 'const T = 2 * (long ? P / (f2 - f1) :', 1], ['(0.5625 * f1);', '(0.5625 * f1));', 1]]],
  ['hole-left-unsoftened', [['return share * (self.radius > 0 ? self.radius : other.radius);', 'return share * self.radius;', 1]]],
  ['softening-ten-times-bigger [lone-disc claim, blend claim skipped]', [['  soft: 0.1,', '  soft: 1,', 1]], { TIDE_SKIP_BLEND: '1' }],
  ['circle-at-the-formula-speed', [['const vc = (h0 * Math.sin(2 * Math.asin(Math.min(1, (omega * dt) / 2)))) / dt;', 'const vc = omega * h0;', 1]]],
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
