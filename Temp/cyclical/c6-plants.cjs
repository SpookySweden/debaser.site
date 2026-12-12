// C6's plants: each breaks one thing COSMOLOGY.md C6 promises, in a copy of the compiled code; check-omega-seeds must go red on
// every one (and green on the copy unplanted). Run after c6-same.cjs (it compiles Temp/cyclical/c6-same/after).
//   node Temp/cyclical/c6-plants.cjs
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const from = path.resolve('Temp/cyclical/c6-same/after/backdrops');
const PLANTS = [
  ['none (green)', null],
  ['a carried hole born at 0.27 (after the first sun)', ['rails.js', 'born: age > 0 ? 0.2126 + 0.0374 * draw', 'born: age > 0 ? 0.27 + 0 * draw']],
  ['a heavy seed of 5 million suns', ['cosmology.js', 'suns: [4, 6]', 'suns: [6.7, 6.7]']],
  ['its full mass the frame it is born', ['cosmology.js', 'grown: 0.3, after: 0.05', 'grown: 0, after: 0']],
  ['a well locking at 8 million years', ['cosmology.js', 'rush: [3e6, 5e6], lockLeast: 10e6', 'rush: [7e6, 9e6], lockLeast: 8e6']],
  ['what a hole pulls in falling from its new born (swallows moved)', ['rails.js', 'fall: age > 0 ? 0.22 + 0.06 * draw', 'fall: age > 0 ? 0.2126 + 0.0374 * draw']],
  // C8.
  ['the full-size heart before its well locks', ['cosmology.js', (s) => s.replace(/(function heartShareAt[\s\S]*?)return 0;/, '$1return 1;')]],
  ['HOME made starless', ['phase-layer.js', 'values: { ...(own ?? {}) }, age: undefined', 'values: { ...(own ?? {}), starless: true }, age: undefined']],
  ['a lit stage said starless', ['phase-layer.js', "values[exports.KEY_STARLESS] = at.stage === 'unlit';", "values[exports.KEY_STARLESS] = at.stage !== 'burning';"]],
];
let wrong = 0;
for (const [name, plant] of PLANTS) {
  const dir = path.resolve('Temp/cyclical/c6-plant');
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(from, dir, { recursive: true });
  if (plant !== null) {
    const file = path.join(dir, 'cyclical', plant[0]);
    const s = fs.readFileSync(file, 'utf8');
    const planted = typeof plant[1] === 'function' ? plant[1](s) : s.split(plant[1]).length === 2 ? s.replace(plant[1], plant[2]) : null;
    if (planted === null || planted === s) throw new Error(`plant not made: ${name}`);
    fs.writeFileSync(file, planted);
  }
  const r = spawnSync(process.execPath, ['Temp/check-omega-seeds.cjs'], { encoding: 'utf8', env: { ...process.env, SEEDS_OUT: dir } });
  const said = (r.stdout + r.stderr).split('\n').find((l) => /AssertionError|check-omega-seeds: ok/.test(l)) ?? '?';
  const ok = plant === null ? r.status === 0 : r.status !== 0;
  if (!ok) wrong += 1;
  console.log(`${ok ? 'as it should' : 'WRONG'} | ${name}: exit ${r.status} | ${said.trim().slice(0, 200)}`);
}
console.log(wrong === 0 ? 'every plant caught' : `${wrong} wrong`);
process.exit(wrong === 0 ? 0 : 1);
