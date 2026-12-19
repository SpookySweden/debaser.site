// GL6b's spread stretched space about the screen's middle, so a galaxy rolled toward slid out from under the pointer as it grew
// (the dive meter's FOLLOW, 851 breaks, worst 30 cells; PASS with SPREAD.on false). Now, while the pointer stays where it rolled
// on a galaxy (the aim), space stretches about that galaxy: the camera moves by the stretch, so the galaxy keeps its cell and the
// rest drift apart round it. With no aim (or the pointer gone or moved) it stretches about the middle as before.
const fs = require('fs');
const path = require('path');
const f = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'sim.ts');
const raw = fs.readFileSync(f, 'utf8');
const crlf = raw.includes('\r\n');
let s = raw.replace(/\r\n/g, '\n');
const rep = (a, b) => {
  if (s.split(a).length !== 2) throw new Error(`no fit: ${a.slice(0, 80)}`);
  s = s.replace(a, () => b);
};
rep(
  '  if (k === 1) {\n    stepPane(state, values, env, 0, now, lowView(env.w, env.h, viewAt(env.w, env.h, camOf(state, 1), spreadOf(state))));\n    // (After the step: the spread of the moment it moved to.)\n    floorCam(root, spreadOf(state));\n',
  '  if (k === 1) {\n    const spreadWas = spreadOf(state);\n    stepPane(state, values, env, 0, now, lowView(env.w, env.h, viewAt(env.w, env.h, camOf(state, 1), spreadOf(state))));\n    // (After the step: the spread of the moment it moved to.)\n    holdSpread(state, env, spreadWas, spreadOf(state));\n    floorCam(root, spreadOf(state));\n',
);
rep(
  'function floorCam(root: Root, k: number): void {\n',
  `/**
 * Space stretching (GL6b's spread, \`was\` to \`now\`) about the galaxy the pointer rolled on, while the pointer stays there (the aim):
 * the camera, and where it eases to, move by the stretch, so that galaxy keeps its cell and the others drift apart round it (the
 * dive's FOLLOW: what is rolled toward stays under the pointer). With no aim, or the pointer gone or moved, it stretches about
 * the middle.
 */
function holdSpread(state: CyclicalState, env: EngineEnv, was: number, now: number): void {
  const root = state.root;
  const aim = root.aim;
  const p = env.pointer;
  if (was === now || aim === null || aim.dot < 0 || p === null || Math.hypot(p.x - aim.px, p.y - aim.py) > AIM.moved) return;
  if (state.rails.matterIn[aim.dot] === 1) return;
  const x = state.rails.matterX[aim.dot];
  const y = state.rails.matterY[aim.dot];
  const keep = 1 - was / now;
  const moved = (cam: Cam): Cam => ({ ...cam, x: fold(cam.x + nearOn(x - cam.x, W) * keep, W), y: fold(cam.y + nearOn(y - cam.y, H) * keep, H) });
  root.cam = moved(root.cam);
  root.camTo = moved(root.camTo);
}

function floorCam(root: Root, k: number): void {
`,
);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
