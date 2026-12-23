// One fleet job: the keyboard drive on the change (must pass), on main's files (must fail), and with a bug planted (must fail).
// It also holds the dock as drawn, signed in and not, against main's. Runs on GitHub's throwaway computer only.
const { spawnSync, execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');

if (!process.env.FLEET) throw new Error('for the fleet only');
const BASE = '2addc0d2';
const drive = () => {
  const run = spawnSync(process.execPath, ['Temp/run-mock-drive.cjs', 'scripts/drive-keyboard-order.cjs'], { encoding: 'utf8', maxBuffer: 1 << 27, timeout: 10 * 60 * 1000 });
  return { ok: run.status === 0, out: `${run.stdout}\n${run.stderr}` };
};
const lines = (out, only) => out.split('\n').filter((l) => only.test(l)).join('\n');
/** The dock as drawn, with the seconds-long things taken out: which key, where, how big, which classes. */
const looks = (out) => Object.fromEntries(out.split('\n').map((l) => l.match(/DOCK-LOOK (signed in|visitor): (.*)$/)).filter(Boolean).map((m) => [m[1], m[2].trim()]));
function changed(edits) {
  const was = Object.keys(edits).map((file) => [file, readFileSync(file, 'utf8')]);
  try {
    for (const [file, text] of was) writeFileSync(file, edits[file](text.replace(/\r\n/g, '\n')));
    return drive();
  } finally {
    for (const [file, text] of was) writeFileSync(file, text);
  }
}
const plant = (from, to) => (text) => {
  if (!text.includes(from)) throw new Error(`nothing to plant in: ${from}`);
  return text.replace(from, () => to);
};
const main = (file) => () => execFileSync('git', ['show', `${BASE}:${file}`], { encoding: 'utf8', maxBuffer: 1 << 26 });
let bad = 0;

console.log('=== GREEN: the change');
const green = drive();
console.log(lines(green.out, /^\s*(ok|FAIL|--|DOCK-LOOK)|passed, |^\d\./));
if (!green.ok) {
  bad += 1;
  console.log(green.out.slice(-2500));
}

console.log("=== RED: main's dock and helper (must fail)");
const red = changed({ 'app/components/dock/Dock.tsx': main('app/components/dock/Dock.tsx'), 'app/lib/ui/bar-roving.ts': main('app/lib/ui/bar-roving.ts') });
console.log(lines(red.out, /^\s*(FAIL|--)|passed, /));
if (red.ok) {
  bad += 1;
  console.log('FAIL the drive still passed on main');
}
const now = looks(green.out);
const before = looks(red.out);
for (const who of ['signed in', 'visitor']) {
  const same = now[who] !== undefined && now[who] === before[who];
  console.log(`${same ? 'ok  ' : 'FAIL'} the dock is drawn as on main, ${who}`);
  if (!same) {
    bad += 1;
    console.log(`     now:    ${now[who]}\n     before: ${before[who]}`);
  }
}

console.log('=== PLANT: a clicked key gives its arrows to the row (must fail)');
const planted = changed({ 'app/lib/ui/bar-roving.ts': plant('if (at === -1 || clicked(all[at])) return;', 'if (at === -1) return;') });
console.log(lines(planted.out, /^\s*(FAIL|--)|passed, /));
if (planted.ok) {
  bad += 1;
  console.log('FAIL the drive still passed with the plant');
}
console.log(bad === 0 ? "ok   green on the change, red on main and on the planted bug, the dock drawn as before" : `FAIL ${bad} went the wrong way`);
process.exit(bad === 0 ? 0 : 1);
