// Plants for GL8a TIDE LINE (tide.ts: starReal, tideReal): one bug each is put into a copy of app/lib/backdrops/cyclical/tide.ts and
// Temp/check-cyclical-tide-real.cjs must go RED on it (and green on the real file first). Run: node Temp/cyclical/mutate-tide-real.cjs [--only name]
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const REAL = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'tide.ts');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-tide-real.cjs');
const OUT = path.join(ROOT, 'Temp', 'tide');
const src = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const PLANTS = [
  // 20.9's two named plants
  ['shift-not-turned-forward', [['    out[0] += wt * (sx * c - sz * sn);', '    out[0] += wt * sx;', 1], ['    out[2] += wt * (sx * sn + sz * c);', '    out[2] += wt * sz;', 1]]],
  ['star-looked-up-at-the-grains-own-angle', [['const u = (angle - turn - s.ringOff[ring]) / step;', 'const u = (angle - s.ringOff[ring]) / step;', 1]]],
  // proof 1: a lone disc reads 0
  ['height-offset-in-the-shift', [['    out[1] += wt * sy;', '    out[1] += wt * (sy + 0.02 * s.ringR[TIDE.rings - 1]);', 1]]],
  // proof 3: the turning held at the key instead of curved through the keys (a step at every key)
  ['turning-held-at-the-key', [['    gather(s, kn, 0, ring, k0, 5);\n    const turn = curve(CH, t, kn, k0, w, NaN);', '    gather(s, kn, 0, ring, k0, 5);\n    const turn = CH[1];', 1]]],
  // proof 3 on its own: the straight blend put back in the curve (starReal and tideReal both read it, so proof 2 still holds; the speed kinks at every key)
  ['straight-blend-put-back', [['return (2 * c - 3 * u + 1) * y[1] + (c - 2 * u + w) * H * m0 + (-2 * c + 3 * u) * y[2] + (c - u) * H * m1;', 'return y[1] + w * (y[2] - y[1]);', 1]]],
  // proofs 2 and 4: starReal without the twin's turning, and with the twin's radius left out
  ['star-real-without-the-turning', [['const ang = s.theta0[star] + psi + turn;', 'const ang = s.theta0[star] + psi;', 1]]],
  ['star-real-twin-radius-left-out', [['const rho = Math.max(0, rt + dr);\n  const ang', 'const rho = Math.max(0, dr);\n  const ang', 1]]],
  // the twin's turning read from the wrong channel
  ['turning-channel-is-the-height', [['gather(s, kn, 0, ring, k0, 5);', 'gather(s, kn, 0, ring, k0, 1);', 1]]],
  // tideAt put to tideReal's use: the shift of the star at the grain's angle, turned back, not forward
  ['shift-turned-the-wrong-way', [['    const sn = Math.sin(turn);\n    const wt', '    const sn = -Math.sin(turn);\n    const wt', 1]]],
];
const run = (file) => spawnSync(process.execPath, [CHECK], { env: { ...process.env, TIDE_SRC: file }, encoding: 'utf8' });
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
fs.mkdirSync(OUT, { recursive: true });
const base = run(REAL);
if (base.status !== 0) { console.log('REAL tide.ts is RED:\n' + (base.stderr + base.stdout).split('\n').slice(0, 8).join('\n')); process.exit(2); }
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
  const file = path.join(OUT, `plant-real-${name.replace(/[^a-z0-9]+/gi, '-')}.ts`);
  fs.writeFileSync(file, text);
  const r = run(file);
  const why = (r.stderr.match(/(?:AssertionError[^:]*|Error): (.*)/) || [])[1] || (r.status === 0 ? '' : r.stderr.split('\n')[0]);
  if (r.status === 0) { console.log(`PLANT ${name}: STILL GREEN (not caught)`); bad += 1; } else console.log(`PLANT ${name}: red - ${why.slice(0, 120)}`);
}
console.log(bad ? `${bad} plant(s) not red` : `all ${only ? 1 : PLANTS.length} plants red`);
process.exit(bad ? 1 : 0);
