// CYCLICAL OMEGA's cosmology clock and map (COSMOLOGY.md C1, 2026-12-12), shown red: each plant breaks one promise in a copy of
// the check's own compile (Temp/omega-cosmology-out: run Temp/check-omega-cosmology.cjs's compile line first), and the check
// must fail on it; with nothing broken it must pass.
//   node Temp/cyclical/mutate-cosmology.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const FROM = path.join(__dirname, '..', 'omega-cosmology-out');
const TO = path.join(__dirname, 'cosmology-plant-out');
const CHECK = path.join(__dirname, '..', 'check-omega-cosmology.cjs');
const K = 'cyclical/cosmology.js';
const PLANTS = [
  { name: 'nothing broken' },
  { name: 'the slow clock linear from the bounce', from: /if \(g <= exports\.AGES\[1\]\[0\]\)\s*return \(g \/ exports\.AGES\[1\]\[0\]\) \* exports\.AGES\[1\]\[1\];/, to: 'if (g < DAWN[0]) return (g / DAWN[0]) * DAWN[1];' },
  { name: 'the last light at 38,000 years', from: '[0.08, 380000]', to: '[0.08, 38000]' },
  { name: 'an act left out', from: /\{ id: 'dark-ages'[^}]*\},/, to: '' },
  { name: 'the slow clock ends past the first sun', from: /\[0\.25, 50e6\]/, to: '[0.28, 50e6]' },
  { name: 'the rate not the slope', from: 'return yearsAt(f) * slopeOf(f);', to: 'return yearsAt(f);' },
  { name: 'the clock runs on after POINT B', from: /if \(f >= cycle_1\.STILL_FROM\)\s*return 0;/, to: '' },
];
let bad = 0;
for (const p of PLANTS) {
  fs.rmSync(TO, { recursive: true, force: true });
  fs.cpSync(FROM, TO, { recursive: true });
  if (p.from) {
    const file = path.join(TO, K);
    const text = fs.readFileSync(file, 'utf8');
    const next = text.replace(p.from, p.to);
    if (next === text) throw new Error(`mutate-cosmology: nothing to break for "${p.name}"`);
    fs.writeFileSync(file, next);
  }
  const r = spawnSync(process.execPath, [CHECK], { env: { ...process.env, COSMOLOGY_OUT: TO }, encoding: 'utf8' });
  const said = r.stdout + r.stderr;
  const why = /AssertionError[^:]*: ([^\n]*)/.exec(said)?.[1] ?? (r.status === 0 ? 'passed' : said.slice(-300));
  const right = p.from ? r.status !== 0 && /AssertionError/.test(said) : r.status === 0;
  if (!right) bad += 1;
  console.log(`${right ? 'ok  ' : 'BAD '} ${p.name}: ${why}`);
}
fs.rmSync(TO, { recursive: true, force: true });
console.log(`mutate-cosmology: ${PLANTS.length - bad} of ${PLANTS.length} as they should be`);
process.exit(bad === 0 ? 0 : 1);
