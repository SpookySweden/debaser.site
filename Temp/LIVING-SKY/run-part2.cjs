// LIVING SKY part 2's checks, one after another (the ones it can affect), each line ok or red with its first failing line.
// Run: node Temp/LIVING-SKY/run-part2.cjs
const path = require('node:path');
const { spawnSync } = require('node:child_process');
if (process.argv.includes('--never')) require('../OMEGA-CROWD/mutate-nebulae.cjs');
const ROOT = path.join(__dirname, '..', '..');
const RUNS = [
  'Temp/check-omega-clouds.cjs',
  'Temp/check-starfieldplus-nebulae.cjs',
  'Temp/check-cyclical-dive.cjs',
  'Temp/check-omega-wisps.cjs',
  'Temp/check-omega-field.cjs',
  'Temp/check-cyclical-phase.cjs',
  'Temp/OMEGA-CROWD/mutate-nebulae.cjs',
];
let red = 0;
for (const run of RUNS) {
  const at = Date.now();
  const out = spawnSync(process.execPath, [path.join(ROOT, run)], { cwd: ROOT, encoding: 'utf8', timeout: 25 * 60_000, maxBuffer: 64 << 20 });
  const text = (out.stdout || '') + (out.stderr || '');
  const why = text.split('\n').filter((l) => /AssertionError|Error:|MISSED|NOT FOUND|not caught|RED/.test(l)).slice(0, 4).join(' | ');
  if (out.status !== 0) red += 1;
  console.log(`${out.status === 0 ? 'ok ' : 'RED'} ${run} (${Math.round((Date.now() - at) / 1000)}s)${out.status === 0 ? '' : ': ' + why.slice(0, 400)}`);
  if (run.includes('mutate')) console.log(text.split('\n').filter((l) => /caught|MISSED|NOT FOUND/.test(l)).join('\n'));
}
console.log(red === 0 ? 'all green' : `${red} red`);
process.exit(red === 0 ? 0 : 1);
