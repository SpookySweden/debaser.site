// CYCLICAL gasdraw's check, shown red: each plant breaks one promise in a copy of gasdraw.ts (the real file is never touched)
// and Temp/check-cyclical-gasdraw.cjs, pointed at the copy (GASDRAW_SRC), must fail on it. Unplanted it must be green (run first).
//   node Temp/cyclical/mutate-gasdraw.cjs
// Dropped as equivalent: MOST_KEPT 4096 -> 8192 (only the cache's size; no answer changes).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 14 * 60_000).unref();

const REAL = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'gasdraw.ts');
const CHECK = path.join(__dirname, '..', 'check-cyclical-gasdraw.cjs');
const SRC = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
const V = 'const v = base * share;';
const PLANTS = [
  { name: 'ignores kind', from: ['meanGasOf(kind, seed) / GAS_DRAW.ref', 'const kept = KEPT[kind];'], to: ["meanGasOf('spiral', seed) / GAS_DRAW.ref", 'const kept = KEPT.spiral;'] },
  { name: 'ignores seed', from: ['meanGasOf(kind, seed) / GAS_DRAW.ref'], to: ['meanGasOf(kind, 1) / GAS_DRAW.ref'] },
  { name: 'a step in f (halves at 0.5)', from: [V], to: ['const v = base * (age < 0.5 ? 1 : 0.5) * share;'] },
  { name: 'a step in f (drops at the named 0.25)', from: [V], to: ['const v = age < 0.25 ? base * share : base * share * 0.7;'] },
  { name: 'constant 0.5', from: [V], to: ['const v = 0.5;'] },
  { name: 'inverted rank', from: ['base = 1 - Math.exp(-meanGasOf(kind, seed) / GAS_DRAW.ref);'], to: ['base = Math.exp(-meanGasOf(kind, seed) / GAS_DRAW.ref);'] },
  { name: 'NaN at f 0', from: [V], to: ['const v = f === 0 ? NaN : base * share;'] },
  { name: 'random', from: [V], to: ['const v = base * share * (0.5 + Math.random() * 0.5);'] },
  { name: 'plus 1', from: [V], to: ['const v = base * share + 1;'] },
  { name: 'ignores the stage (gas never fades)', from: ['const share = gasShares(STAGE_OF(age), age).gas;'], to: ['const share = 1;'] },
  { name: 'no cache (samples the field every call)', from: ['kept.set(seed, base);', 'let base = kept.get(seed);'], to: ['', 'let base: number | undefined = undefined;'] },
  { name: 'a one-point sample (rank is luck)', from: ['samples: 1200,'], to: ['samples: 1,'] },
  { name: 'NaN f reads as NaN', from: ['(f < 0 ? 0 : f > 1 ? 1 : f) : f > 0 ? 1 : 0'], to: ['(f < 0 ? 0 : f > 1 ? 1 : f) : NaN'] },
  { name: 'reads a clock', from: [V], to: ['const v = base * share + 0 * Date.now();'] },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gasdraw-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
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
    p.from.forEach((f, i) => {
      if (!src.includes(f)) missing = true;
      else src = src.split(f).join(p.to[i]);
    });
    if (missing) {
      console.log(`MISSING ${p.name}: text not in the source`);
      bad += 1;
      continue;
    }
    planted += 1;
    const file = path.join(dir, 'gasdraw.ts');
    fs.writeFileSync(file, src);
    const r = run({ GASDRAW_SRC: file });
    if (r.status === 0) bad += 1;
    console.log(`${r.status === 0 ? 'STILL GREEN' : 'red'}  ${p.name}: ${first(r)}`);
  }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-gasdraw: unplanted green, all ${planted} plants turned the check red` : `mutate-gasdraw: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
