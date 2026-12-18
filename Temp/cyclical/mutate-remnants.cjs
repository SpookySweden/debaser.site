// CYCLICAL remnants' check, shown red: each plant breaks one promise in a copy of remnants.ts (the real file is never touched)
// and Temp/check-cyclical-remnants.cjs, pointed at the copy (REMNANTS_SRC), must fail on it. Unplanted it must be green (run first).
//   node Temp/cyclical/mutate-remnants.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();

const DIR = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical');
const CHECK = path.join(__dirname, '..', 'check-cyclical-remnants.cjs');
const SRC = fs.readFileSync(path.join(DIR, 'remnants.ts'), 'utf8').replace(/\r\n/g, '\n');

const STAGE = "if (SCRATCH.stage !== 'spent') continue;";
const YEARS = 'if (!(years >= 0) || !(radius > 0)) return null;';
// `from` is a list of texts, each replaced (everywhere it occurs) by the same place in `to`.
const PLANTS = [
  { name: 'shells round living suns', from: [STAGE, YEARS], to: ['', 'if (!(radius > 0)) return null; years = Math.abs(years);'] },
  { name: 'a ring on a giant\'s remnant (every sun a white dwarf)', from: ['const dwarf = !(sun.mass >= REMNANTS.massive);'], to: ['const dwarf = true;'] },
  { name: 'shells not growing', from: ['(1 - Math.exp(-years / REMNANTS.growYears))'], to: ['0'] },
  { name: 'non-deterministic (a counter in the seed)', from: ['const random = streamOf(((galaxy.seed ^ 0x3c6ef372) + Math.imul(d.index + 1, 0x9e3779b1)) >>> 0);'], to: ['const random = streamOf((((galaxy.seed ^ 0x3c6ef372) + Math.imul(d.index + 1, 0x9e3779b1)) >>> 0) + ((globalThis.__remn = (globalThis.__remn || 0) + 1)));'] },
  { name: 'a record with radius 0 (the ring)', from: ['d.r * REMNANTS.ringShare,'], to: ['0,'] },
  { name: 'a NaN record', from: ['fine: 0.42 + random() * 0.2,'], to: ['fine: NaN,'] },
  { name: 'unbounded count', from: ['if (out.length + need > REMNANTS.mostRecords) continue;'], to: [''] },
  { name: 'a ring bigger than the shell', from: ['ringShare: 0.3,'], to: ['ringShare: 1.4,'] },
  // my own
  { name: 'shells round swallowed suns', from: [STAGE], to: ["if (SCRATCH.stage !== 'spent' && SCRATCH.stage !== 'swallowed') continue;"] },
  { name: 'shells that never fade', from: ['const strength = Math.exp(-years / REMNANTS.fadeYears);'], to: ['const strength = 1;'] },
  { name: 'a cache that serves the first f for every f', from: ['let list = per.get(step);', 'per.set(step, list);'], to: ['let list = per.get(0);', 'per.set(0, list);'] },
  { name: 'a sun outside the galaxy gets a shell', from: ['if (away > REMNANTS.inside * R) continue;'], to: [''] },
  { name: 'writes its input', from: ['stageInto(SCRATCH, fate, f);'], to: ['fate.tau = fate.tau; stageInto(SCRATCH, fate, f);'] },
  { name: 'a ring as big as its shell\'s middle is not smaller (ring share 0.9 of shell is still a ring: holds nothing under half)', from: ['ringShare: 0.3,'], to: ['ringShare: 0.8,'] },
];

const run = (file) => {
  const env = { ...process.env, REMNANTS_SRC: file };
  return spawnSync(process.execPath, [CHECK], { env, encoding: 'utf8' });
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'remnants-plant-'));
// The copy sits in the real folder's place for relative imports: write it beside remnants.ts under a temp name, then remove it.
const copyOf = (n) => path.join(DIR, `.plant-remnants-${n}.ts`);
let bad = 0;
try {
  const base = run(path.join(DIR, 'remnants.ts'));
  console.log(`unplanted: ${base.status === 0 ? 'green' : 'RED (stop)'}`);
  if (base.status !== 0) {
    console.log((base.stdout + base.stderr).slice(-1500));
    process.exit(1);
  }
  PLANTS.forEach((p, n) => {
    let text = SRC;
    p.from.forEach((from, k) => {
      if (!text.includes(from)) throw new Error(`plant "${p.name}": text not found: ${from}`);
      text = text.split(from).join(p.to[k]);
    });
    const file = copyOf(n);
    fs.writeFileSync(file, text);
    const r = run(file);
    fs.rmSync(file, { force: true });
    const red = r.status !== 0;
    if (!red) bad += 1;
    const why = red ? ((r.stderr + r.stdout).split('\n').find((l) => /AssertionError|Error/.test(l)) || '').trim().slice(0, 140) : '';
    console.log(`${red ? 'RED  ' : 'GREEN (not caught!)'} ${p.name}${why ? `\n        ${why}` : ''}`);
  });
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
  for (let n = 0; n < PLANTS.length; n += 1) fs.rmSync(copyOf(n), { force: true });
}
console.log(bad === 0 ? `all ${PLANTS.length} plants turned the check red` : `${bad} plant(s) NOT caught`);
process.exit(bad === 0 ? 0 : 1);
