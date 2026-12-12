// LIVING SKY parts 2, 4, 6 and 7 as wired on living-sky-2: the typecheck, then every check they can affect, then the planted
// bugs, one after another; each line ok or red with its first failing line. Run: node Temp/LIVING-SKY/run-all.cjs [--no-tsc]
const path = require('node:path');
const { spawnSync } = require('node:child_process');
if (process.argv.includes('--never')) {
  require('../OMEGA-CROWD/mutate-nebulae.cjs');
  require('./mutate-clouds.cjs');
  require('./mutate-gaslight-real.cjs');
  require('./mutate-gasflow-real.cjs');
  require('./mutate-gasflow.cjs');
  require('./mutate-wisps.cjs');
  require('./gaslight-scene.cjs');
}
const ROOT = path.join(__dirname, '..', '..');
const RUNS = [
  ...(process.argv.includes('--no-tsc') ? [] : [['tsc', 'node_modules/typescript/bin/tsc', '--noEmit', '-p', 'tsconfig.json']]),
  ['Temp/check-omega-clouds.cjs'],
  ['Temp/check-omega-gaslight-real.cjs'],
  ['Temp/check-omega-gasflow-real.cjs'],
  ['Temp/check-omega-gaslight.cjs'],
  ['Temp/check-omega-gasflow.cjs'],
  ['Temp/check-starfieldplus-nebulae.cjs'],
  ['scripts/run-checks.cjs', '--only', 'check-cyclical-dive'],
  ['Temp/check-omega-wisps.cjs'],
  ['Temp/check-omega-field.cjs'],
  ['Temp/check-cyclical-phase.cjs'],
  ['Temp/OMEGA-CROWD/mutate-nebulae.cjs'],
  ['Temp/LIVING-SKY/mutate-clouds.cjs'],
  ['Temp/LIVING-SKY/mutate-gaslight-real.cjs'],
  ['Temp/LIVING-SKY/mutate-gasflow-real.cjs'],
  ['Temp/LIVING-SKY/mutate-gasflow.cjs'],
  ['Temp/LIVING-SKY/mutate-wisps.cjs'],
];
let red = 0;
for (const [first, ...rest] of RUNS) {
  const name = first === 'tsc' ? 'tsc --noEmit' : [first, ...rest].join(' ');
  const args = first === 'tsc' ? rest.map((a, n) => (n === 0 ? path.join(ROOT, a) : a)) : [path.join(ROOT, first), ...rest];
  const at = Date.now();
  const out = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', timeout: 45 * 60_000, maxBuffer: 64 << 20 });
  const text = (out.stdout || '') + (out.stderr || '');
  const why = text.split('\n').filter((l) => /AssertionError|Error:|error TS|MISSED|NOT FOUND|not caught|RED/.test(l)).slice(0, 6).join(' | ');
  if (out.status !== 0) red += 1;
  console.log(`${out.status === 0 ? 'ok ' : 'RED'} ${name} (${Math.round((Date.now() - at) / 1000)}s)${out.status === 0 ? '' : ': ' + why.slice(0, 900)}`);
  if (first.includes('mutate')) console.log(text.split('\n').filter((l) => /caught|MISSED|NOT FOUND|MISSING|STILL GREEN|unplanted/.test(l)).join('\n'));
  else if (out.status === 0) console.log(text.split('\n').filter((l) => /^ {2}\S/.test(l)).slice(0, 14).join('\n'));
}
console.log(red === 0 ? 'all green' : `${red} red`);
process.exit(red === 0 ? 0 : 1);
