// BODY EDITOR B1+B2 proofs in one step (a plain `node Temp/...` script, so the lane can move it to a worker):
//   node Temp/cyclical/b12-proofs.cjs edit   the edit check, the moon-weight check, every mutate-edit plant
//   node Temp/cyclical/b12-proofs.cjs dive   the dive check (speed line off), the true-colour check, the BODY EDITOR B dive plants
const { execSync } = require('node:child_process');
const which = process.argv[2];
const run = (command, env = {}) => {
  console.log(`=== ${command}`);
  try {
    execSync(command, { stdio: 'inherit', env: { ...process.env, ...env } });
    console.log(`=== PASSED: ${command}`);
  } catch {
    console.log(`=== STEP FAILED: ${command}`);
  }
};
if (which === 'edit') {
  run('npm run checks -- --only check-cyclical-edit');
  run('npm run checks -- --only check-cyclical-moon-weight');
  run('node Temp/cyclical/mutate-edit.cjs');
} else if (which === 'dive') {
  run('npm run checks -- --only check-cyclical-dive', { CYCLICAL_SPEED: 'off' });
  run('npm run checks -- --only check-cyclical-true-colour');
  run('node Temp/cyclical/mutate-dive.cjs', { CYCLICAL_SPEED: 'off', MUTATE_ONLY: 'BODY EDITOR B' });
} else if (which === 'plants') {
  // The plants alone (the lane keeps a script that starts commands on SERVER; the checks themselves go to a worker as
  // `npm run checks -- --only` runs).
  run('node Temp/cyclical/mutate-edit.cjs');
  run('node Temp/cyclical/mutate-dive.cjs', { CYCLICAL_SPEED: 'off', MUTATE_ONLY: 'BODY EDITOR B' });
} else throw new Error('usage: node Temp/cyclical/b12-proofs.cjs edit|dive|plants');
