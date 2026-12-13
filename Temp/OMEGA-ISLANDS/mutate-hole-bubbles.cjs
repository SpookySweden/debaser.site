/**
 * Plants for Temp/check-hole-bubbles.cjs (UV3b): each breaks hole-look.ts one way and the check must fail on it.
 * Run: node Temp/OMEGA-ISLANDS/mutate-hole-bubbles.cjs
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..', '..');
const src = fs.readFileSync(path.join(root, 'app', 'lib', 'backdrops', 'cyclical', 'hole-look.ts'), 'utf8').replace(/\r\n/g, '\n');
const plants = [
  ['bubbles that never fade', '1 - j / (BUBBLE_FADE + 1)', '1'],
  ['bubbles before dawn and after POINT B', 'if (f >= STILL_FROM || f < LIT_FROM) return null;', ''],
  ['matter thinned with the goo', 'gooAt(cell) >= 0 && BAYER', 'cell !== 0 && BAYER'],
  ['matter tinted by the wall', 'if (tone < 0) continue;', ''],
  ['no wall', 'if (q < wallIn) continue;', 'if (true) continue;'],
  ['a wall that is not broken where the web is thin', 'const thick = gooAt(inner) >= 0 ? 1 : 0.12;', 'const thick = 1;'],
  ['an ellipse, not a cone', 'wide * (0.22 + 0.78 * t) *', 'wide * 0.9 *'],
  ['a flat fill inside', 'pixels[y * w + x] = 0;\n    }\n  }\n}', 'pixels[y * w + x] = ink.floor;\n    }\n  }\n}'],
  ['bubbles over the disc', 'const clear2 = (r + CLEAR) * (r + CLEAR);\n  const top', 'const clear2 = 0;\n  const top', 'const lead = r + CLEAR + 1;', 'const lead = 0;'],
  ['bubbles past twelve discs', 'Math.min(BUBBLE_LONGEST, 6 + 2 * (bubble.level - 1))', '(6 + 6 * (bubble.level - 1))'],
  ['no cap at a high zoom', 'BUBBLE_FRAME * h)', 'h * 9)'],
];
let missed = 0;
for (const [name, from, to, from2, to2] of plants) {
  if (!src.includes(from)) {
    console.log(`PLANT NOT APPLIED: ${name}`);
    missed += 1;
    continue;
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hole-plant-'));
  const file = path.join(dir, 'hole-look.ts');
  fs.writeFileSync(file, ((from2 ? src.replace(from, to).replace(from2, to2) : src.replace(from, to))));
  const run = spawnSync('node', [path.join(root, 'Temp', 'check-hole-bubbles.cjs')], { env: { ...process.env, HOLE_LOOK_SRC: file }, encoding: 'utf8' });
  const caught = run.status !== 0;
  if (!caught) missed += 1;
  console.log(`${caught ? 'caught' : 'MISSED'}: ${name}`);
}
console.log(missed === 0 ? 'ALL PLANTS CAUGHT' : `${missed} PLANT(S) NOT CAUGHT`);
process.exit(missed === 0 ? 0 : 1);
