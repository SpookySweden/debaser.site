// THE FOLLOW between rolls (replaces holdSpread, which only undid the spread's stretch): probe-drift.cjs measured that a galaxy
// rolled on slides by its OWN motion along its thread, which GL6b draws about 2.2x longer. Exact-once, CRLF kept.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const edit = (file, fn) => {
  const f = path.join(ROOT, file);
  const raw = fs.readFileSync(f, 'utf8');
  const crlf = raw.includes('\r\n');
  let s = raw.replace(/\r\n/g, '\n');
  const rep = (a, b) => {
    if (s.split(a).length !== 2) throw new Error(`${file}: no fit: ${a.slice(0, 80)}`);
    s = s.replace(a, () => b);
  };
  fn(rep, () => s);
  fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
};
edit('app/lib/backdrops/cyclical/sim.ts', (rep, now) => {
  rep('  aim: { dot: number; px: number; py: number; at: number; dx: number; dy: number } | null;', '  aim: { dot: number; px: number; py: number; at: number; dx: number; dy: number; follow?: boolean } | null;');
  rep('    const spreadWas = spreadOf(state);\n', '    const was = followed(state, env);\n');
  rep('    holdSpread(state, env, spreadWas, spreadOf(state));\n', '    if (was !== null) follow(state, was);\n');
  const s = now();
  const from = s.indexOf("/**\n * Space stretching (GL6b's spread");
  const end = s.indexOf('/** GL6b: never nearer out than the whole universe', from);
  if (from < 0 || end < 0) throw new Error('holdSpread not found');
  rep(s.slice(from, end), `type Followed = { dot: number; n: number; x: number; y: number; k: number };

/**
 * THE FOLLOW BETWEEN ROLLS: the galaxy rolled on, where it is before the web steps, while the pointer stays on it; null: none.
 * Each galaxy moves along its thread, and the spread (GL6b) draws that move up to 3 times longer, so one rolled on slid out from
 * under a still pointer. It is followed only while the camera is being sent to keep it there: a drag, a glide, a click's glide, an
 * arrow, a flight or home sends it elsewhere, and any of them lets go. Followed, the aim does not run out (\`AIM.hold\`), so rolling
 * back out keeps it too.
 */
function followed(state: CyclicalState, env: EngineEnv): Followed | null {
  const { root, rails } = state;
  const aim = root.aim;
  if (aim === null || aim.dot < 0) return null;
  const p = env.pointer;
  const now = CYCLICAL_CLOCK.now();
  const still = p !== null && !p.down && Math.hypot(p.x - aim.px, p.y - aim.py) <= AIM.moved && rails.matterIn[aim.dot] !== 1;
  // (Let go of, it runs out as before. Followed the step before, a tab left for a minute does not let go of it.)
  if (!still || root.glide !== null || (aim.follow !== true && now - aim.at > AIM.hold)) {
    aim.follow = false;
    return null;
  }
  const sent = dotAt(state, aim.dot, env, root.camTo);
  aim.follow = Math.hypot(sent.x - aim.px - aim.dx, sent.y - aim.py - aim.dy) <= AIM.moved;
  if (!aim.follow) return null;
  aim.at = now;
  return { dot: aim.dot, n: state.n, x: rails.matterX[aim.dot], y: rails.matterY[aim.dot], k: spreadOf(state) };
}

/** The camera, and where it eases to, moved with the galaxy followed (its own move and the spread's): it keeps its cell. */
function follow(state: CyclicalState, was: Followed): void {
  const { root, rails } = state;
  // (A new universe: none of its galaxies is the one followed.)
  if (state.n !== was.n || rails.matterIn[was.dot] === 1) return;
  const by = was.k / spreadOf(state);
  const moved = (cam: Cam): Cam => ({ ...cam, x: fold(rails.matterX[was.dot] - nearOn(was.x - cam.x, W) * by, W), y: fold(rails.matterY[was.dot] - nearOn(was.y - cam.y, H) * by, H) });
  root.cam = moved(root.cam);
  root.camTo = moved(root.camTo);
}

`);
});
edit('Temp/check-cyclical-spread.cjs', (rep) => {
  rep("pointer kept there, two minutes of the spread growing keep that galaxy under the pointer (space stretches about it).", "pointer kept there, it stays under the pointer for two minutes (it moves on its thread, drawn k times longer); an\n *      arrow key, a drag or the pointer moved off lets go of it.");
  rep("rolled on once (the aim) and the pointer kept there; the clock then goes on two minutes, two seconds a step (k grows by about\n// a twentieth, which about the middle would carry it some 6 cells), and the galaxy stays within a cell and a half of the\n// pointer. (GL6b first stretched about the middle: the dive meter's FOLLOW saw it slide up to 30 cells off.)", "rolled on once (the aim) and the pointer kept there; the clock then goes on two minutes, two seconds a step, and the galaxy\n// stays within a cell and a half of the pointer. (Unfollowed, its own motion took it 33 cells off: the dive meter's FOLLOW.)\n// Then each thing that lets go: after it the galaxy slides on its own again.");
  rep('    worst = Math.max(worst, Math.hypot(p.x - start.x, p.y - start.y));\n', '    worst = Math.max(worst, Math.hypot(p.x - start.x, p.y - start.y), Math.hypot(p.x - P.x, p.y - P.y));\n');
  rep("  console.log(`12. held while it stretches:", `  const slides = (what, go) => {
    const keep = { cam: { ...cosmos.root.cam }, camTo: { ...cosmos.root.camTo }, aim: { ...cosmos.root.aim } };
    go();
    const run = (n, ms) => {
      for (let q = 0; q < n; q += 1) {
        T += ms;
        e.step(s, v, env);
      }
    };
    run(90, 1000 / 60);
    const a = S.dotAt(cosmos, dot, env);
    run(30, 2000);
    const b = S.dotAt(cosmos, dot, env);
    const slid = Math.hypot(b.x - a.x, b.y - a.y);
    assert.ok(slid > 5, \`\${what} lets go of it (it slid \${slid.toFixed(2)} cells in a minute)\`);
    // Put back on it for the next.
    const back = S.camForDot(cosmos, dot, keep.cam.z, P.x, P.y, env);
    cosmos.root.cam = { ...back };
    cosmos.root.camTo = { ...back };
    cosmos.root.glide = null;
    env.pointer = { x: P.x, y: P.y, down: false };
    cosmos.root.aim = { ...keep.aim, at: T, follow: true };
    return slid.toFixed(1);
  };
  const gone = [
    slides('an arrow key', () => e.action(s, 'right', v, env)),
    slides('the pointer moved off', () => (env.pointer = { x: P.x + 12, y: P.y, down: false })),
    slides('the pointer gone', () => (env.pointer = null)),
    slides('a drag', () => {
      S.pressCyclical(cosmos, P.x, P.y, v, env);
      for (const x of [P.x, P.x + 6, P.x + 12]) {
        env.pointer = { x, y: P.y, down: true };
        T += 1000 / 60;
        e.step(s, v, env);
      }
      env.pointer = { x: P.x + 12, y: P.y, down: false };
    }),
  ];
  console.log(\`    let go of by an arrow, the pointer moved off or gone, a drag: it slides \${gone.join(', ')} cells in a minute\`);
  console.log(\`12. held while it stretches:`);
});
edit('Temp/cyclical/mutate-spread.cjs', (rep) => {
  rep("  'stretch about the middle (no hold for the galaxy rolled on)': ['backdrops/cyclical/sim.ts', '  const keep = 1 - was / now;', '  const keep = 0 * (1 - was / now);'],\n", `  'no follow between rolls': ['backdrops/cyclical/sim.ts', '    if (was !== null) follow(state, was);\\n', ''],
  'the follow leaves out the stretch': ['backdrops/cyclical/sim.ts', '  const by = was.k / spreadOf(state);', '  const by = 1;'],
  'the follow never lets go of where the camera is sent': ['backdrops/cyclical/sim.ts', 'sent.y - aim.py - aim.dy) <= AIM.moved;', 'sent.y - aim.py - aim.dy) <= Infinity;'],
  'the follow keeps on with the pointer moved off': ['backdrops/cyclical/sim.ts', '  if (!still || root.glide !== null ||', '  if (p === null || root.glide !== null ||'],
`);
});
console.log('ok');
