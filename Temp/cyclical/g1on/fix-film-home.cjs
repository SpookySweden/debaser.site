// 1. The dive meter: rolled all the way out the view goes home, and since GL6b (the spread) home draws the picked galaxy elsewhere than the view
// the film starts from (probe-home.cjs: 0.00 cells off at frame 783, then home, which has it 30 off, as it had at frame 0). From
// there on the pointer is not on it, so FOLLOW asks nothing more. Only then: home by the engine's own camera, AND the galaxy drawn
// off the pointer there. 2. The freeze plant is judged by claim 12 alone (an older claim caught it first). Exact-once.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const edit = (file, pairs) => {
  const f = path.join(ROOT, file);
  const raw = fs.readFileSync(f, 'utf8');
  let s = raw.replace(/\r\n/g, '\n');
  for (const [a, b] of pairs) {
    if (s.split(a).length !== 2) throw new Error(`${file}: no fit: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  }
  fs.writeFileSync(f, raw.includes('\r\n') ? s.replace(/\n/g, '\r\n') : s);
};
edit('scripts/omega-dive-film.cjs', [
  ['  const p = env.pointer;\n  const rec = {\n', `  const p = env.pointer;
  if (run.holdPointer && sentHome(run)) run.holdPointer = false;
  const rec = {
`],
  ['function roll(run, how, gap) {\n', `/**
 * Rolled all the way out, the web goes home (\`zoomAbout\`). While space is spread (GL6b) home draws the picked galaxy elsewhere than the
 * view the pointer was put on it in, so from then on the pointer is not on it. (Home with it still under the pointer: held on.)
 */
function sentHome(run) {
  if (run.state.rung !== 'cosmos' || run.pickDot < 0) return false;
  const cosmos = run.state.cosmos;
  const t = cosmos.root.camTo;
  const k = spreadAt ? spreadAt(cosmos.rails.f) : 1;
  if (t.x !== S.HOME_CAM.x || t.y !== S.HOME_CAM.y || t.z * k > 1 + 1e-6) return false;
  const at = S.dotAt(cosmos, run.pickDot, run.env, t);
  return Math.hypot(at.x - run.env.pointer.x, at.y - run.env.pointer.y) > TOL.follow;
}
function roll(run, how, gap) {
`],
  ['S.CYCLICAL_CLOCK.perf = perf;\n', `S.CYCLICAL_CLOCK.perf = perf;
// (Undefined on trees before GL6b: nothing is spread there.)
const { spreadAt } = loadTs(path.join(OUT, 'cyclical/cosmology.ts'));
`],
]);
edit('Temp/cyclical/mutate-spread.cjs', [
  ["  const run = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-cyclical-spread.cjs')],", `  // (Judged by claim 12 alone: an older claim would go red first, and say nothing of this one.)
  let check = path.join(ROOT, 'Temp', 'check-cyclical-spread.cjs');
  if (name.startsWith('the follow freezes')) {
    const text = fs.readFileSync(check, 'utf8').replace(/\\r\\n/g, '\\n');
    const part = (a, b) => {
      if (text.split(a).length !== 2 || text.indexOf(b, text.indexOf(a)) < 0) throw new Error(\`the check has no "\${a}"\`);
      return text.slice(text.indexOf(a), text.indexOf(b, text.indexOf(a)));
    };
    check = path.join(ROOT, 'Temp', 'spread-claim12-only.cjs');
    fs.writeFileSync(check, text.slice(0, text.indexOf('// 1. The number.')) + part('const withSpread = ', '// 2. The places') + part('// 12. HELD WHILE IT STRETCHES', "console.log('SPREAD: all claims held');"));
  }
  const run = spawnSync(process.execPath, [check],`],
  ["fs.rmSync(path.join(ROOT, 'Temp', 'spread-plant-lib'), { recursive: true, force: true });\nconsole", "fs.rmSync(path.join(ROOT, 'Temp', 'spread-plant-lib'), { recursive: true, force: true });\nfs.rmSync(path.join(ROOT, 'Temp', 'spread-claim12-only.cjs'), { force: true });\nconsole"],
]);
console.log('ok');
