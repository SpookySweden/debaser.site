// The keyboard drive on the fix (must pass) and with main's helper (must fail). GitHub's throwaway computer only.
const { spawnSync, execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');

if (!process.env.FLEET) throw new Error('for the fleet only');
const FILE = 'app/lib/ui/bar-roving.ts';
const drive = () => {
  const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/drive-keyboard-order.cjs'], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 10 * 60 * 1000 });
  return { ok: run.status === 0, out: `${run.stdout}\n${run.stderr}` };
};
const lines = (out, only) => out.split('\n').filter((l) => only.test(l)).join('\n');

console.log('=== GREEN: the fix');
const green = drive();
console.log(lines(green.out, /after a click|passed, |^\s*FAIL/));
if (!green.ok) console.log(green.out.slice(-2500));

console.log("=== RED: main's helper (must fail)");
const fixed = readFileSync(FILE, 'utf8');
let red;
try {
  writeFileSync(FILE, execFileSync('git', ['show', `2addc0d2:${FILE}`], { encoding: 'utf8' }));
  red = drive();
} finally {
  writeFileSync(FILE, fixed);
}
console.log(lines(red.out, /after a click|passed, |^\s*FAIL/));
const good = green.ok && !red.ok;
console.log(good ? "ok   green on the fix, red on main's helper" : 'FAIL one of the two went the wrong way');
process.exit(good ? 0 : 1);
