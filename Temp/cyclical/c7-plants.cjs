// C7: compiles this tree's rails + places (and a ref's rails, for "a cycle before SCARS.from the same to the bit"), runs
// Temp/check-omega-scars.cjs green, then on three plants (each must go red). Usage: node Temp/cyclical/c7-plants.cjs [ref]
const { execFileSync, spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const ref = process.argv[2] || 'origin/main';
const root = path.resolve('Temp/cyclical/c7');
fs.rmSync(root, { recursive: true, force: true });
const tsc = (files, out) =>
  execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', ...files, '--outDir', out, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { stdio: 'inherit' });
const after = path.join(root, 'after');
tsc(['app/lib/backdrops/cyclical/rails.ts', 'app/lib/backdrops/cyclical/places.ts'], after);
// The ref's rails, from a copy of its files.
const src = path.join(root, 'ref-src');
const before = path.join(root, 'before');
const files = execFileSync('git', ['ls-tree', '-r', '--name-only', ref, 'app/lib/backdrops/'], { encoding: 'utf8' }).split('\n').filter((f) => /\.ts$/.test(f));
for (const f of files) {
  const to = path.join(src, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.writeFileSync(to, execFileSync('git', ['show', `${ref}:${f}`], { encoding: 'utf8', maxBuffer: 64 << 20 }));
}
tsc([path.join(src, 'app/lib/backdrops/cyclical/rails.ts')], before);
const find = (dir, name) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      const got = find(p, name);
      if (got) return got;
    } else if (p.endsWith(name)) return p;
  }
  return null;
};
const railsAfter = find(after, path.join('cyclical', 'rails.js'));
const railsBefore = find(before, path.join('cyclical', 'rails.js'));
const outDir = path.dirname(path.dirname(railsAfter));
// A cycle before SCARS.from the same to the bit.
const A = require(railsAfter);
const B = require(railsBefore);
let same = 0;
for (let n = A.SCARS.from - 5; n < A.SCARS.from; n += 1) {
  const a = A.makeCycle(0, n).ripples;
  const b = B.makeCycle(0, n).ripples;
  if (a.length !== b.length || a.some((v, i) => v !== b[i])) throw new Error(`cycle ${n}'s ripples changed before SCARS.from`);
  same += 1;
}
const moved = A.makeCycle(0, A.SCARS.from).ripples.some((v, i) => v !== B.makeCycle(0, A.SCARS.from).ripples[i]);
console.log(`${ref} against this tree: ${same} cycles before ${A.SCARS.from} the same to the bit; cycle ${A.SCARS.from} ${moved ? 'scarred' : 'NOT CHANGED'}`);
if (!moved) process.exitCode = 1;

const PLANTS = [
  ['none (green)', null],
  ['all weight on its own field (no memory)', ['keep: 0.5', 'keep: 0']],
  ['every past field weighed the same', ['keep: 0.5', 'keep: 1']],
  ['the memory before SCARS.from', ['if (n >= exports.SCARS.from) {', 'if (true) {']],
];
let wrong = 0;
for (const [name, plant] of PLANTS) {
  const dir = path.join(root, 'plant');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(outDir, dir, { recursive: true });
  if (plant !== null) {
    const file = path.join(dir, 'cyclical', 'rails.js');
    const s = fs.readFileSync(file, 'utf8');
    if (s.split(plant[0]).length !== 2) throw new Error(`plant not made: ${name}`);
    fs.writeFileSync(file, s.replace(plant[0], plant[1]));
  }
  const r = spawnSync(process.execPath, ['Temp/check-omega-scars.cjs'], { encoding: 'utf8', env: { ...process.env, SCARS_OUT: dir } });
  const said = (r.stdout + r.stderr).split('\n').find((l) => /AssertionError|check-omega-scars: ok|Error/.test(l)) ?? '?';
  const ok = plant === null ? r.status === 0 : r.status !== 0;
  if (!ok) wrong += 1;
  console.log(`${ok ? 'as it should' : 'WRONG'} | ${name}: exit ${r.status} | ${said.trim().slice(0, 300)}`);
}
console.log(wrong === 0 ? 'every plant caught' : `${wrong} wrong`);
if (wrong) process.exitCode = 1;
