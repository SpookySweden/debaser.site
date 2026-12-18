/**
 * Does check-cyclical's "nothing else is drawn" rule still bite now that it allows stream grains? A stray cell is planted in a COPY of the compiled sim
 * (no recompile: Temp/cyclical-out must already hold the build), at every moment; the check must go red, at a moment with no stream due (it names dark, 0.15). Run: node Temp/OMEGA-ISLANDS/mutate-check-cyclical-other.cjs
 */
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawnSync } = require('node:child_process');
const SRC = path.join(__dirname, '..', 'cyclical-out');
const STRAY = 'pixels.set(state.gooLayer);';
const plants = [
  ['a stray cell at every moment', STRAY + ' pixels[7] = 0xff3366cc;', true],
];
let bad = 0;
for (const [name, to, expectRed] of plants) {
  const dir = path.join(os.tmpdir(), `check-cyclical-other-${process.pid}`);
  fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync(SRC, dir, { recursive: true });
  const f = path.join(dir, 'cyclical', 'sim.js'); const t = fs.readFileSync(f, 'utf8');
  if (!t.includes(STRAY)) { console.log('PLANT DID NOT APPLY:', name); bad += 1; continue; }
  fs.writeFileSync(f, t.replace(STRAY, to));
  const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-cyclical.cjs')], { env: { ...process.env, CYCLICAL_OUT: dir }, encoding: 'utf8' });
  const msg = (run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 140);
  console.log(run.status !== 0 ? 'red   ' : 'GREEN ', name, '|', msg);
  if (expectRed === true && run.status === 0) bad += 1;
  fs.rmSync(dir, { recursive: true, force: true });
}
if (bad > 0) { console.log(bad + ' plant(s) not caught'); process.exit(1); }
console.log('THE OTHER-CELLS RULE STILL BITES');
