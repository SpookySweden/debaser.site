// OMEGA GRAND part 8's check, shown red: each plant breaks one promise in a copy of jets.ts (the real file is never touched)
// and Temp/check-starfieldplus-jets.cjs, pointed at the copy, must fail on it. Run: node Temp/omega-grand/mutate-jets.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 20 * 60_000).unref();

const ROOT = path.join(__dirname, '..', '..');
const OWN = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'jets.ts');
const CHECK = path.join(ROOT, 'Temp', 'check-starfieldplus-jets.cjs');
const PLANTS = [
  ["in the disc's own plane", ['x: Math.sin(0.7) * Math.sin(TIP), y: Math.cos(TIP), z: -Math.cos(0.7) * Math.sin(TIP)', 'x: Math.cos(0.7), y: 0, z: Math.sin(0.7)']],
  ["the galaxy's axis, not the matter's", ['x: Math.sin(0.7) * Math.sin(TIP), y: Math.cos(TIP), z: -Math.cos(0.7) * Math.sin(TIP)', 'x: 0, y: 1, z: 0']],
  ['jets in a spiral', ['JETS_FROM = 15;', 'JETS_FROM = 5;']],
  ['none in the smaller giants', ['JETS_FROM = 15;', 'JETS_FROM = 25;']],
  ['too short', ['JET_LONG = 0.95;', 'JET_LONG = 0.4;']],
  ['one way alone', ['const way = n < JET_DOTS ? 1 : -1;', 'const way = 1;']],
  ['too long', ['JET_LONG = 0.95;', 'JET_LONG = 1.6;']],
  ['touching the hole', ['const CLEAR = 1.6;', 'const CLEAR = 0;'], ['(WHOLE - CLEAR)', '0.1']],
  ['fat', ['const JET_WIDENS = 0.12;', 'const JET_WIDENS = 0.5;']],
  ['a ruled line', ['const JET_WIDENS = 0.12;', 'const JET_WIDENS = 0;']],
  ['a pole from far off', ['Math.max(LEAST, Math.min(1, cells / ALL_FROM))', '1']],
  ['a pole close up', ['JET_DOTS = 2600;', 'JET_DOTS = 26000;']],
  ['no knots', ['const KNOTTED = 0.5;', 'const KNOTTED = 0;']],
  ['white all along', ['const GOLD_AT = 0.4;', 'const GOLD_AT = 30;']],
  ['gold at the foot', ['const GOLD_AT = 0.4;', 'const GOLD_AT = 0.001;']],
  ['as bright at the tip', ['const THINS = 0.8;', 'const THINS = 0;'], ['const FADES = 0.9;', 'const FADES = 0;']],
  ['it stands', ['const gone = look.clock * JET_SPEED;', 'const gone = 0;']],
  ['it falls in', ['const gone = look.clock * JET_SPEED;', 'const gone = -look.clock * JET_SPEED;']],
  ['never bent', ['if (grand.on && bendPoint', 'if (false && bendPoint']],
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jets-plant-'));
const run = (env) => spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, ...env } });
let bad = 0;
try {
  const base = run({});
  console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${(base.stdout + base.stderr).split('\n').find((l) => /ok:|Assert/.test(l)) ?? ''}`);
  if (base.status !== 0) bad += 1;
  else
    for (const [name, ...swaps] of PLANTS) {
      let text = fs.readFileSync(OWN, 'utf8').replace(/\r\n/g, '\n');
      const missing = swaps.find(([from]) => !text.includes(from));
      if (missing) {
        console.log(`MISSING ${name}: "${missing[0]}"`);
        bad += 1;
        continue;
      }
      for (const [from, to] of swaps) text = text.replace(from, () => to);
      const plant = path.join(dir, 'jets.ts');
      fs.writeFileSync(plant, text);
      const r = run({ JETS_SRC: plant });
      const why = /AssertionError[^:]*: ([^\n]*)/.exec(r.stderr)?.[1] ?? r.stderr.split('\n').find((l) => l.trim()) ?? '';
      const red = r.status !== 0 && /AssertionError/.test(r.stderr);
      if (!red) bad += 1;
      console.log(`${red ? 'red' : r.status === 0 ? 'STILL GREEN' : 'FELL OVER'}  ${name}: ${why.slice(0, 130)}`);
    }
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(bad === 0 ? `mutate-jets: unplanted green, all ${PLANTS.length} plants turned the check red` : `mutate-jets: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
