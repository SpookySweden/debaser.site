// drive-dock's load checks three ways, on GitHub's throwaway computer only: as main has the check (fails on a slow machine),
// as changed (passes), and as changed with a dock that shows before it has read the reader's own set (must fail).
const { spawnSync, execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');

if (!process.env.FLEET) throw new Error('for the fleet only');
const drive = () => {
  const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/drive-dock.cjs', '--load-only'], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 10 * 60 * 1000 });
  return { ok: run.status === 0, out: `${run.stdout}\n${run.stderr}` };
};
const lines = (out) => out.split('\n').filter((l) => /^\s*(ok|FAIL)|passed, /.test(l)).map((l) => l.slice(0, 220)).join('\n');
function changed(file, edit) {
  const was = readFileSync(file, 'utf8');
  try {
    writeFileSync(file, edit(was));
    return drive();
  } finally {
    writeFileSync(file, was);
  }
}
let bad = 0;
const say = (label, run, wanted) => {
  console.log(`=== ${label} (must ${wanted ? 'pass' : 'fail'})`);
  console.log(lines(run.out) || run.out.slice(-1500));
  if (run.ok !== wanted) bad += 1;
};
say('GREEN: the check as changed', drive(), true);
say('RED: the check as main has it', changed('scripts/drive-dock.cjs', () => execFileSync('git', ['show', '5a504635:scripts/drive-dock.cjs'], { encoding: 'utf8' })), false);
say('PLANT: the dock shows before it has read your set', changed('app/components/dock/Dock.tsx', (text) => {
  const from = "data-dock-settled={settled ? '' : undefined}";
  if (!text.includes(from)) throw new Error('nothing to plant in');
  return text.replace(from, "data-dock-settled=''");
}), false);
console.log(bad === 0 ? 'ok   green as changed, red as it was and with the plant' : `FAIL ${bad} went the wrong way`);
process.exit(bad === 0 ? 0 : 1);
