/**
 * Red-first proof for Temp/check-omega-edit.cjs (CYCLICAL OMEGA's INSPECT and EDIT, SPEC-starfield-3.md push 5).
 * Plants three faults, one at a time, into a copy of the compiled edit model and runs the check against each copy
 * (OMEGA_EDIT_OUT). Each must fail with its own named assertion; then the check runs green on the real build.
 * Compile first (the check's header line), then: node Temp/cloud/prove-omega-edit.cjs
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'Temp', 'omega-edit-out');
const MODEL = path.join('lib', 'backdrops', 'cyclical', 'edit-model.js');
const CHECK = path.join(ROOT, 'Temp', 'check-omega-edit.cjs');

const plants = [
  {
    name: 'wrong units (a planet\'s size in Earths read as the raw sim number)',
    from: 'earthsPerRadius: 12.5,',
    to: 'earthsPerRadius: 1,',
  },
  {
    name: 'an edit not setting the body loose (it stays on its rail)',
    from: 'function loosen(b) {\n    b.loose = true;\n    b.orbit = null;\n}',
    to: 'function loosen(b) {\n}',
  },
  {
    name: 'reset leaving drift (the edited bodies kept, only marked as on rails)',
    from: 'bodies: placeAll(state.rails.map((b) => ({ ...b })), state.time) };',
    to: 'bodies: placeAll(state.bodies.map((b) => ({ ...b, loose: false })), state.time) };',
  },
  {
    name: 'a row let out of its range (the clamp on an edit taken away)',
    from: 'const clamp = (value, row) => Math.min(row.max, Math.max(row.min, value));',
    to: 'const clamp = (value, row) => value;',
  },
];

const copyDir = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else fs.copyFileSync(a, b);
  }
};

const run = (out) => spawnSync(process.execPath, [CHECK], { env: { ...process.env, OMEGA_EDIT_OUT: out }, encoding: 'utf8' });
const firstFailure = (text) => (text.split('\n').find((line) => line.startsWith('AssertionError')) ?? text.trim().split('\n').pop()).slice(0, 220);

let ok = true;
plants.forEach((plant, i) => {
  const dir = path.join(ROOT, 'Temp', `omega-edit-plant-${i + 1}`);
  fs.rmSync(dir, { recursive: true, force: true });
  copyDir(OUT, dir);
  const file = path.join(dir, MODEL);
  const source = fs.readFileSync(file, 'utf8');
  if (!source.includes(plant.from)) {
    console.log(`PLANT ${i + 1} (${plant.name}): could not plant, the text is not in the build`);
    ok = false;
    return;
  }
  fs.writeFileSync(file, source.replace(plant.from, plant.to));
  const result = run(dir);
  const caught = result.status !== 0;
  if (!caught) ok = false;
  console.log(`PLANT ${i + 1} (${plant.name}): ${caught ? 'CAUGHT' : 'MISSED'}`);
  if (caught) console.log(`  ${firstFailure(result.stderr)}`);
  fs.rmSync(dir, { recursive: true, force: true });
});

const green = run(OUT);
console.log(`REAL BUILD: ${green.status === 0 ? 'GREEN' : 'RED'}`);
if (green.status !== 0) {
  ok = false;
  console.log(green.stderr);
}
console.log(ok ? 'prove-omega-edit: every plant caught, the real build green' : 'prove-omega-edit: FAILED');
process.exit(ok ? 0 : 1);
