/**
 * The GRAVITY lane's red-first proof of its allowance in the shared Temp/check-structure.cjs (WAITING_WIRING), in one call:
 *   node Temp/gravity/prove-allowance.cjs
 * 1. planted: a copy of the check with WAITING_WIRING emptied must fail on gpu-gravity.ts and bake-client.ts (the outermost unwired modules) ("nothing imports this module");
 * 2. green: the real check passes. Writes only Temp/gravity/plant/check-structure-no-allowance.cjs.
 */
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const REAL = path.join(ROOT, 'Temp', 'check-structure.cjs');
const COPY = path.join(__dirname, 'plant', 'check-structure-no-allowance.cjs');
const from = "const WAITING_WIRING = new Set(['app/lib/backdrops/cyclical/nbody.ts', 'app/lib/backdrops/cyclical/octree.ts', 'app/lib/backdrops/cyclical/gpu-gravity.ts', 'app/lib/backdrops/shared/bake-client.ts']);";
const text = fs.readFileSync(REAL, 'utf8').replace(/\r\n/g, '\n');
if (text.split(from).length !== 2) throw new Error('the allowance line is not there exactly once');
fs.mkdirSync(path.dirname(COPY), { recursive: true });
// The copy sits elsewhere, so its own requires (if any) still point at Temp/.
fs.writeFileSync(COPY, text.replace(from, 'const WAITING_WIRING = new Set([]);').replace(/require\((['"])\.\//g, `require($1${path.join(ROOT, 'Temp').replace(/\\/g, '/')}/`));
const run = (file) => spawnSync(process.execPath, [file], { cwd: ROOT, encoding: 'utf8' });
let wrong = 0;
const planted = run(COPY);
const out = `${planted.stdout}\n${planted.stderr}`;
for (const [label, line] of [['gpu-gravity.ts', /cyclical\/gpu-gravity\.ts: nothing imports this module/], ['bake-client.ts', /shared\/bake-client\.ts: nothing imports this module/]]) {
  const caught = planted.status !== 0 && line.test(out);
  if (!caught) wrong += 1;
  console.log(`${caught ? 'OK  ' : 'BAD '} planted (allowance removed): ${(out.match(new RegExp(`.*${label.replace('.', '\\.')}.*`)) || [`no line about ${label}`])[0].trim()}`);
}
const real = run(REAL);
const green = real.status === 0;
if (!green) wrong += 1;
console.log(`${green ? 'OK  ' : 'BAD '} green: the real check ${green ? 'passes' : `fails:\n${real.stdout}\n${real.stderr}`}`);
console.log(wrong === 0 ? 'PROVED: allowance' : 'NOT PROVED: allowance');
process.exit(wrong === 0 ? 0 : 1);
