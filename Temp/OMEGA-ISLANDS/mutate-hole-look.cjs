/**
 * Plants for Temp/check-hole-look.cjs (UV3a): each breaks hole-look.ts one way and the check must fail on it.
 * Run: node Temp/OMEGA-ISLANDS/mutate-hole-look.cjs
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'app', 'lib', 'backdrops', 'cyclical', 'hole-look.ts'), 'utf8');
const plants = [
  ['a quiet hole with a ring', 'if (look.state === QUIET || !(r >= 0.5)) return;', 'if (!(r >= 0.5)) return;'],
  ['light inside the clear gap', 'const clear2 = (r + CLEAR) * (r + CLEAR);', 'const clear2 = r * r * 0.5;'],
  ['a ring after POINT B', 'if (f >= STILL_FROM || f < LIT_FROM) return QUIET_LOOK;', 'if (f < LIT_FROM) return QUIET_LOOK;'],
  ['a ring in the colour of the wrong meal', 'mix(ink.white, ink.meal, smooth(along * 1.3) * to)', 'mix(ink.white, (ink.meal ^ 0x00ffffff) >>> 0, smooth(along * 1.3) * to)'],
  ['no jets when blazing', 'if (blazing) drawJets(', 'if (false) drawJets('],
];
let missed = 0;
for (const [name, from, to] of plants) {
  if (!src.includes(from)) {
    console.log(`PLANT NOT APPLIED: ${name}`);
    missed += 1;
    continue;
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hole-plant-'));
  const file = path.join(dir, 'hole-look.ts');
  fs.writeFileSync(file, src.replace(from, to));
  const run = spawnSync('node', [path.join(root, 'Temp', 'check-hole-look.cjs')], { env: { ...process.env, HOLE_LOOK_SRC: file }, encoding: 'utf8' });
  const caught = run.status !== 0;
  if (!caught) missed += 1;
  console.log(`${caught ? 'caught' : 'MISSED'}: ${name}`);
}
console.log(missed === 0 ? 'ALL PLANTS CAUGHT' : `${missed} PLANT(S) NOT CAUGHT`);
process.exit(missed === 0 ? 0 : 1);
