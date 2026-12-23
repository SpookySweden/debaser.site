/* This lane's own checks, one after another, and (`plants`) each planted fault: node Temp/NEBULAE/checks.cjs [plants] */
const { spawnSync } = require('node:child_process'), path = require('node:path');
const run = (...a) => { const r = spawnSync(process.execPath, a, { cwd: path.join(__dirname, '..', '..'), encoding: 'utf8' }); console.log(`${a.join(' ')}: ${r.status}\n${r.stdout}${r.stderr.slice(0, 1500)}`); return r.status === 0 ? 0 : 1; };
let bad = 0;
for (const c of ['nebulae', 'nebula-live', 'never-darker']) bad += run(`Temp/check-omega-${c}.cjs`);
if (process.argv[2] === 'plants') bad += run('Temp/NEBULAE/plants.cjs') + run('Temp/check-omega-never-darker.cjs', '--plants', '5,6,7');
process.exit(bad === 0 ? 0 : 1);
