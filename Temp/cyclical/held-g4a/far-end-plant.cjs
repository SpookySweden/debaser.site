// GRAND 4 (a)'s plant "portraitOf left at 48": run check-cyclical-far-end on the code as it is (must pass), then with
// structure.ts's ovalOf reading 48 instead of ZOOM.most (must fail), then put structure.ts back.
//   node Temp/cyclical/far-end-plant.cjs [--meter]   (--meter: also run the dive meter's hand-over scenarios on the plant)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const FILE = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'structure.ts');
const run = (label, args) => {
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  const out = `${r.stdout}${r.stderr}`.trim().split('\n');
  console.log(`${label}: exit ${r.status}`);
  console.log(out.filter((l) => /AssertionError|not ok|FAIL|JUMP|COLOUR|OK \(|meter/.test(l)).slice(0, 12).join('\n'));
  return r.status;
};
const was = fs.readFileSync(FILE, 'utf8');
const a = 'const r = smudgeRadius(ZOOM.most, KIND_IDS';
const b = "const long = kind === 'spiral' ? longOf(ZOOM.most) : 1;";
if (!was.includes(a) || !was.includes(b)) throw new Error('structure.ts has moved: the plant lines are not there');
const clean = run('as it is', ['Temp/check-cyclical-far-end.cjs']);
let planted = 0;
try {
  fs.writeFileSync(FILE, was.replace(a, 'const r = smudgeRadius(48, KIND_IDS').replace(b, "const long = kind === 'spiral' ? longOf(48) : 1;"));
  planted = run('portraitOf left at 48', ['Temp/check-cyclical-far-end.cjs']);
  if (process.argv.includes('--meter')) run('the meter on the plant', ['scripts/omega-dive-film.cjs', '--scenarios', 'glide,tab']);
} finally {
  fs.writeFileSync(FILE, was);
  console.log('structure.ts restored');
}
console.log(clean === 0 && planted !== 0 ? 'PLANT CAUGHT' : 'PLANT NOT CAUGHT');
