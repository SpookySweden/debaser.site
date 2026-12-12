// CYCLICAL OMEGA's cosmology clock and map (COSMOLOGY.md C1, 2026-12-12), shown red: each plant breaks one promise in a copy of
// the check's own compile (Temp/omega-cosmology-out: run Temp/check-omega-cosmology.cjs's compile line first), and the check
// must fail on it; with nothing broken it must pass. The C2 plants (the naming line) with `readout` break the corner readout's
// own compile (Temp/cyclical-readout: run Temp/check-cyclical-readout.cjs's compile line first) and run that check.
//   node Temp/cyclical/mutate-cosmology.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const FROM = path.join(__dirname, '..', 'omega-cosmology-out');
const TO = path.join(__dirname, 'cosmology-plant-out');
const CHECK = path.join(__dirname, '..', 'check-omega-cosmology.cjs');
const K = 'cyclical/cosmology.js';
const RO = 'cyclical/readout.js';
// The corner readout's compile and check (C2's "a line shown with READOUT off").
const READOUT = { from: path.join(__dirname, '..', 'cyclical-readout'), to: path.join(__dirname, 'readout-plant-out'), check: path.join(__dirname, '..', 'check-cyclical-readout.cjs'), env: 'CYCLICAL_READOUT_OUT', file: 'components/backdrops/CyclicalReadout.js' };
const PLANTS = [
  { name: 'nothing broken' },
  { name: 'the slow clock linear from the bounce', from: /if \(g <= exports\.AGES\[1\]\[0\]\)\s*return \(g \/ exports\.AGES\[1\]\[0\]\) \* exports\.AGES\[1\]\[1\];/, to: 'if (g < DAWN[0]) return (g / DAWN[0]) * DAWN[1];' },
  { name: 'the last light at 38,000 years', from: '[0.08, 380000]', to: '[0.08, 38000]' },
  { name: 'an act left out', from: /\{ id: 'dark-ages'[^}]*\},/, to: '' },
  { name: 'the slow clock ends past the first sun', from: /\[0\.25, 50e6\]/, to: '[0.28, 50e6]' },
  { name: 'the rate not the slope', from: 'return yearsAt(f) * slopeOf(f);', to: 'return yearsAt(f);' },
  { name: 'the clock runs on after POINT B', from: /if \(f >= cycle_1\.STILL_FROM\)\s*return 0;/, to: '' },
  // C2, the naming line (2026-12-12).
  { name: 'a line fired on reload', from: /if \(before === null\)\s*return null;/, to: 'if (before === null) return actAt(after.f).line;' },
  { name: 'a line fired on a scrub', from: 'step >= exports.LINES.jump', to: 'false' },
  { name: 'the title still reading the old phase word', file: RO, from: '(0, cosmology_1.actAt)(f).name', to: '(0, cycle_1.phaseAt)(f).word' },
  { name: 'no age on the clock line', file: RO, from: 'status: `${clock} · ${age} · ', to: 'status: `${clock} · ' },
  { name: 'a gap between the strip\'s acts', from: /to: k \+ 1 < exports\.ACTS\.length \? exports\.ACTS\[k \+ 1\]\.from : 1/, to: 'to: k + 1 < exports.ACTS.length ? exports.ACTS[k + 1].from - 0.001 : 1' },
  { name: 'a line shown with READOUT off', readout: true, from: /if \(!shown \|\| now === null\)\s*return extras;/, to: 'if (!shown || now === null) return [extras, said === undefined ? null : said.line];' },
];
let bad = 0;
for (const p of PLANTS) {
  const at = p.readout ? READOUT : { from: FROM, to: TO, check: CHECK, env: 'COSMOLOGY_OUT', file: p.file ?? K };
  fs.rmSync(at.to, { recursive: true, force: true });
  fs.cpSync(at.from, at.to, { recursive: true });
  if (p.from) {
    const file = path.join(at.to, at.file);
    const text = fs.readFileSync(file, 'utf8');
    const next = text.replace(p.from, p.to);
    if (next === text) throw new Error(`mutate-cosmology: nothing to break for "${p.name}"`);
    fs.writeFileSync(file, next);
  }
  const r = spawnSync(process.execPath, [at.check], { env: { ...process.env, [at.env]: at.to }, encoding: 'utf8' });
  fs.rmSync(at.to, { recursive: true, force: true });
  const said = r.stdout + r.stderr;
  const why = /AssertionError[^:]*: ([^\n]*)/.exec(said)?.[1] ?? (r.status === 0 ? 'passed' : said.slice(-300));
  const right = p.from ? r.status !== 0 && /AssertionError/.test(said) : r.status === 0;
  if (!right) bad += 1;
  console.log(`${right ? 'ok  ' : 'BAD '} ${p.name}: ${why}`);
}
fs.rmSync(TO, { recursive: true, force: true });
console.log(`mutate-cosmology: ${PLANTS.length - bad} of ${PLANTS.length} as they should be`);
process.exit(bad === 0 ? 0 : 1);
