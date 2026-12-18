// TWINKLE's check shown red: each plant breaks one promise in a copy of twinkle.ts (the real file is never touched) and
// Temp/check-starfield-twinkle.cjs, pointed at the copy (TWINKLE_SRC), must fail on it. Unplanted it must be green (run first).
//   node Temp/starfield/mutate-twinkle.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 14 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'twinkle.ts');
const CHECK = path.join(__dirname, '..', 'check-starfield-twinkle.cjs');
const SRC = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');

const RET = 'return 1 + TWINKLE.depth * g * wave;';
const GUARD = 'if (!(gasLight > 0) || !Number.isFinite(time)) return 1;';
const PLANTS = [
  { name: 'twinkle in clear space (a floor of gas 0.2)', from: [RET], to: ['return 1 + TWINKLE.depth * Math.max(g, 0.2) * wave;'], also: [[GUARD, 'if (!Number.isFinite(time)) return 1; gasLight = gasLight > 0 ? gasLight : 0;']] },
  { name: 'same phase for every star', from: ['TURN * (speed * time + a * INV32)', 'TURN * (speed * TWINKLE.second * time + b * INV32)'], to: ['TURN * (speed * time)', 'TURN * (speed * TWINKLE.second * time)'] },
  { name: 'same speed and phase from the low byte of the hash (256 stars repeat)', from: ['const a = mix(starHash);'], to: ['const a = mix(starHash & 255);'] },
  { name: 'a jump between frames (the swing is a square wave)', from: ['TWINKLE.mainShare * Math.sin(TURN * (speed * time + a * INV32))'], to: ['TWINKLE.mainShare * Math.sign(Math.sin(TURN * (speed * time + a * INV32)))'] },
  { name: 'too fast: the swing outruns the frame limit', from: ['slowest: 0.3,\n  fastest: 0.9,'], to: ['slowest: 1.8,\n  fastest: 5.4,'] },
  { name: 'gas quantised in quarters (a jump as the gas moves)', from: ['const g = gasLight < 1 ? gasLight : 1;'], to: ['const g = Math.ceil((gasLight < 1 ? gasLight : 1) * 4) / 4;'] },
  { name: 'mean drift (a small constant lift, still inside the range)', from: [RET], to: ['return 1 + TWINKLE.depth * g * (wave * 0.9 + 0.1);'] },
  { name: 'mean drift (the swing only goes up)', from: [RET], to: ['return 1 + TWINKLE.depth * g * (0.5 + 0.5 * wave);'] },
  { name: 'allocates a typed array per call', from: [RET], to: ['void new Float64Array(1);\n  ' + RET] },
  { name: 'allocates an object per call (escapes to a global)', from: [RET], to: ['globalThis.__sink = [a, b, g, time];\n  ' + RET] },
  { name: 'twinkle falls with more gas (a sine of the gas)', from: [RET], to: ['return 1 + TWINKLE.depth * Math.sin(g * Math.PI) * wave;'] },
  { name: 'NaN at gas 0 (divides by the gas)', from: [RET], to: ['return 1 + TWINKLE.depth * g * wave * (gasLight / gasLight);'], also: [[GUARD, 'if (!Number.isFinite(time)) return 1;'], ['const g = gasLight < 1 ? gasLight : 1;', 'const g = gasLight < 1 ? gasLight : 1;']] },
  { name: 'own: the swing is too deep (multiplier goes negative)', from: ['depth: 0.5,'], to: ['depth: 1.4,'] },
  { name: 'own: gas past 1 keeps rising (no clamp)', from: ['const g = gasLight < 1 ? gasLight : 1;'], to: ['const g = gasLight;'] },
  { name: 'own: a NaN time gives NaN', from: ['|| !Number.isFinite(time)'], to: [''] },
  { name: 'own: reads a random', from: [RET], to: ['void Math.random();\n  ' + RET] },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'twinkle-plant-'));
const run = (env) => spawnSync(process.execPath, ['--expose-gc', CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
const first = (r) => (/AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '').slice(0, 170);

let bad = 0;
let planted = 0;
try {
  const base = run({});
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').filter((l) => l.trim()).pop() ?? ''}`);
  if (base.status !== 0) bad += 1;
  for (const p of PLANTS) {
    let src = SRC;
    let missing = false;
    const pairs = p.from.map((f, i) => [f, p.to[i]]).concat(p.also ?? []);
    for (const [f, t] of pairs) {
      if (!src.includes(f)) missing = true;
      else src = src.split(f).join(t);
    }
    if (missing) {
      console.log(`MISSING ${p.name}: text not in the source`);
      bad += 1;
      continue;
    }
    planted += 1;
    const file = path.join(dir, 'twinkle.ts');
    fs.writeFileSync(file, src);
    const r = run({ TWINKLE_SRC: file });
    if (r.status === 0) bad += 1;
    console.log(`${r.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${first(r)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-twinkle: unplanted green, all ${planted} plants turned the check red` : `mutate-twinkle: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
