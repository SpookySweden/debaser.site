// node mk-heart-film.cjs <repo> <out.cjs> [plant]
// Writes <out.cjs> (put it one folder below the repo: Temp/ or scripts/, so its REPO is the repo): a copy of CYCLICAL's dive film
// (scripts/omega-dive-film.cjs) with a HEART scenario. STARFIELD, 2026-12-12, for coordinator-1211: "does the heart-knot step-out
// also keep the pointer's sun (rule 2)? Check it with the film."
//   The scenario: into the galaxy (40 rolls, the pointer not held), [ TO THE HEART ], the pointer put on the giant hole, 20 in, a
//   rest, then a steady roll out (8 a second) till the web and 6 rolls more. FOLLOW measures the giant hole against the pointer
//   while the visit is the heart's, then the film's own galaxy middle / web dot.
//   Left out of FOLLOW, by the coordinator's word (2026-12-12): (a) GRAND's sunk view: near the hole the view tips so its top edge
//   stays on the screen (grand.ts `sunk`; Luke chose it), so its middle leaves the pointer by design: frames where `sunk` moves
//   it more than half a cell locate nothing. (b) rolling on past the web's widest view, where no dot can stay put: the roll out
//   stops 6 rolls after the web.
//   The engine filmed is a temp copy of app/lib with three read-only lines in starfieldplus/sim.ts: where the giant hole was
//   drawn (`heartAt`). The --commit option is gone (its tar), so a worker can run it: node <out.cjs> --nostrip --scenarios heart
//   A galaxy with no giant hole (a dwarf) says so and is not filmed.
//   FOLLOW holds the giant hole to the film's own 2 cells (not a galaxy dot's drawn size). Not judged here, as other films and
//   checks cover them: JUMP on the way in and the flight to the heart (the dive's own scenarios), STEP while the visit is the
//   heart's (its wheel is its own, slower close in: `heartStep`, check-starfieldplus-grand section 8).
//   [plant]: the hole read 6 cells off where it is drawn; FOLLOW must fail (proved 2026-12-12).
const fs = require('fs');
const path = require('path');
const [repo, outFile, mode] = process.argv.slice(2);
let t = fs.readFileSync(path.join(repo, 'scripts', 'omega-dive-film.cjs'), 'utf8').replace(/\r\n/g, '\n');
{
  const a = t.indexOf('function sourceRoot() {'), b = t.indexOf('const ROOT = sourceRoot();');
  if (a < 0 || b < a) throw new Error('no sourceRoot');
  t = t.slice(0, a) + t.slice(b);
}
function r(a, b) {
  if (t.split(a).length !== 2) throw new Error('not once: ' + a.slice(0, 80));
  t = t.replace(a, () => b);
}
r('const ROOT = sourceRoot();\n',
  `// (HEART film: a temp copy of app/lib, with where the giant hole was drawn read out of starfieldplus/sim.ts.)
const ROOT = (() => {
  const dir = path.join(os.tmpdir(), 'omega-heart-film-' + Date.now());
  fs.cpSync(path.join(REPO, 'app', 'lib'), path.join(dir, 'app', 'lib'), { recursive: true });
  const f = path.join(dir, 'app/lib/backdrops/starfieldplus/sim.ts');
  let s = fs.readFileSync(f, 'utf8').replace(/\\r\\n/g, '\\n');
  const put = (a, b) => { if (s.split(a).length !== 2) throw new Error('sim.ts: not once: ' + a); s = s.replace(a, () => b); };
  put('  let heartsSeen = 0;\\n', '  let heartsSeen = 0;\\n  heartAt.x = NaN;\\n  heartAt.y = NaN;\\n');
  put('      grand.drawn = true;\\n', '      grand.drawn = true;\\n      heartAt.x = g.hx;\\n      heartAt.y = g.hy;\\n');
  put('export const FAR_PICK = 3;\\n', 'export const FAR_PICK = 3;\\nexport const heartAt = { x: NaN, y: NaN };\\n');
  fs.writeFileSync(f, s);
  return dir;
})();
const HEART_PLANT = ${mode === 'plant' ? 6 : 0};
`);
r('  const cosmos = state.cosmos;\n  if (run.pickDot < 0) return out;\n',
  `  const cosmos = state.cosmos;
  if (run.pickDot < 0) return out;
  // (HEART: the giant hole, while the visit is the heart's and it is drawn; not while GRAND's sunk view moves it, (a) above.)
  if (run.heart && state.rung === 'galaxy' && state.galaxy?.visit?.heart !== undefined) {
    if (Number.isFinite(SP.heartAt.x) && heartSunk(state.galaxy) <= 0.5) out.push({ kind: 'giant hole', x: SP.heartAt.x + HEART_PLANT, y: SP.heartAt.y });
    return out;
  }
`);
r('const SCENARIOS = {\n',
  `const GR = loadTs(path.join(OUT, 'starfieldplus/grand.ts'));
const STRUCT = loadTs(path.join(OUT, 'cyclical/structure.ts'));
/** How far GRAND's sunk view moves the giant hole down the screen now, in cells (grand.ts \`sunk\`, as sim.ts aims with it). */
function heartSunk(galaxy) {
  const hole = galaxy.visit.heart, cam = galaxy.camera;
  return GR.sunk(GR.grandRadius(hole.r), Math.hypot(hole.x - cam.x, hole.y - cam.y, hole.z - cam.z), cam.focal, galaxy.h);
}
const SCENARIOS = {
  // HEART: into the galaxy, TO THE HEART, the pointer on the giant hole; 20 in, a rest, out steadily till the web and 6 more.
  heart(run) {
    run.holdPointer = false;
    run.preHeart = true;
    for (let k = 0; k < 40; k += 1) roll(run, 'wheel-in', 7);
    steps(run, 90);
    engine.action(run.state, STRUCT.TO_HEART, values, run.env);
    let n = 0;
    for (; n < 1200 && !(run.state.galaxy?.visit?.heart !== undefined && run.state.galaxy.visit.arrive >= 1); n += 1) steps(run, 1);
    steps(run, 60);
    const v = run.state.galaxy?.visit;
    if (!(v?.heart !== undefined && v.arrive >= 1) || !Number.isFinite(SP.heartAt.x)) {
      console.log(\`  heart \${run.tag}: no giant hole to go to (a dwarf, or none drawn): not filmed\`);
      return;
    }
    movePointer(run, SP.heartAt.x, SP.heartAt.y);
    run.heart = true;
    run.preHeart = false;
    run.holdPointer = true;
    steps(run, 2);
    for (let k = 0; k < 20; k += 1) roll(run, 'wheel-in', 7);
    steps(run, 90);
    let past = -1;
    for (let k = 0; k < 120 && (past < 0 || k - past < 6); k += 1) {
      roll(run, 'wheel-out', 7);
      if (past < 0 && run.state.rung === 'cosmos') past = k;
      if (k % 5 === 4 || k === past) {
        const w = locate(run)[0];
        const vv = run.state.galaxy?.visit;
        const sunkBy = vv?.heart !== undefined && run.state.rung === 'galaxy' ? heartSunk(run.state.galaxy) : 0;
        console.log(\`  heart \${run.tag} out \${k + 1}: \${run.state.rung}\${vv?.heart !== undefined ? \`, the heart's zoom \${vv.zoom.toFixed(2)}, sunk \${sunkBy.toFixed(1)}\` : ''}; \${w ? \`\${w.kind} \${Math.hypot(w.x - run.env.pointer.x, w.y - run.env.pointer.y).toFixed(1)} cells off\` : 'nothing located'}\`);
      }
    }
    steps(run, 60);
  },
`);
r("    if (rec.held && !rec.dragging && !rec.first) for (const w of rec.where) if (w.dist > limit) {",
  "    // (HEART: the giant hole is held to the film's own 2 cells.)\n    if (rec.held && !rec.dragging && !rec.first) for (const w of rec.where) if (w.dist > (w.kind === 'giant hole' ? TOL.follow : limit)) {");
r("    skipJump: extra.skipJump === true || run.skipNext === true,", "    skipJump: extra.skipJump === true || run.skipNext === true || run.preHeart === true,");
r("dropped: false, why: '', ratio: null,", "dropped: false, why: '', heartWheel: state.rung === 'galaxy' && state.galaxy?.visit?.heart !== undefined, ratio: null,");
r("    if (r.ratio !== null && Math.abs(r.ratio - r.expected)", "    if (r.ratio !== null && !r.heartWheel && Math.abs(r.ratio - r.expected)");
r("limit ${limit.toFixed(1)}`", "limit ${(w.kind === 'giant hole' ? TOL.follow : limit).toFixed(1)}`");
fs.writeFileSync(outFile, t);
console.log('written ' + outFile);
