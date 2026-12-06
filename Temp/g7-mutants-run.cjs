// Runs the descent check on each of g7-mutants' copies: each must be red. node Temp/g7-mutants-run.cjs
const { spawnSync } = require('child_process');
const path = require('path');
let green = 0;
for (const name of ['notexture', 'flat', 'nogate', 'citysea', 'noripple', 'smear', 'opensky']) {
  const run = spawnSync(process.execPath, [path.join(__dirname, 'check-starfieldplus-descent.cjs'), path.join(__dirname, `g7-mut-${name}`)], { encoding: 'utf8' });
  const said = `${run.stdout}${run.stderr}`.split('\n').find((line) => /AssertionError|^ok:/.test(line)) ?? '(nothing said)';
  if (run.status === 0) green += 1;
  console.log(`${name} => ${run.status === 0 ? 'GREEN (not caught)' : 'red'}: ${said.slice(0, 220)}`);
}
console.log(green === 0 ? 'all red' : `${green} not caught`);
process.exit(green === 0 ? 0 : 1);
