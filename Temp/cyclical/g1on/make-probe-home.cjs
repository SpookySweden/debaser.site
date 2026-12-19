// Builds probe-home.cjs: the dive meter, saying of every frame on the web where the camera is being sent (home: all the way out),
// and how far the picked galaxy is from the pointer, so the FOLLOW breaks split into before home and after it.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', '..', '..', 'scripts');
let s = fs.readFileSync(path.join(DIR, 'omega-dive-film.cjs'), 'utf8').replace(/\r\n/g, '\n').replace(/__dirname/g, JSON.stringify(DIR));
const a = '  run.frames.push(rec);\n';
if (s.split(a).length !== 2) throw new Error('no fit');
s = s.replace(a, () => `${a}  if (state.rung === 'cosmos' && run.pickDot >= 0) {
    const { root, rails } = state.cosmos;
    const k = CO.spreadAt(rails.f);
    const d = (cam) => { const q = S.dotAt(state.cosmos, run.pickDot, env, cam); return Math.hypot(q.x - p.x, q.y - p.y); };
    HOMES.push({ i: run.frame, roll: run.rollCount, home: root.camTo.z * k <= 1 + 1e-6, z: root.cam.z, to: root.camTo.z, k, dist: d(root.cam), atHome: d({ ...S.HOME_CAM, z: 1 / k, lift: root.camTo.lift }), follow: root.aim?.follow === true, roamed: root.roamed === true });
  }
`);
const cut = s.indexOf('/* ------------------------------------------------------------------ picking the galaxy');
s = s.slice(0, cut) + `const HOMES = [];
const CO = loadTs(path.join(OUT, 'cyclical/cosmology.ts'));
process.on('exit', () => {
  const say = (h) => 'frame ' + h.i + ' roll ' + h.roll + ' zoom ' + h.z.toFixed(3) + ' sent ' + h.to.toFixed(3) + ' k ' + h.k.toFixed(3) + (h.home ? ' HOME' : '') + ' off ' + h.dist.toFixed(2) + ' (the home view has it ' + h.atHome.toFixed(2) + ' off) follow ' + h.follow + ' roamed ' + h.roamed;
  for (const home of [false, true]) {
    const g = HOMES.filter((h) => h.home === home);
    const bad = g.filter((h) => h.dist > 2);
    const worst = g.reduce((m, h) => (m === null || h.dist > m.dist ? h : m), null);
    console.log('SPLIT ' + (home ? 'sent home' : 'not home') + ': ' + g.length + ' frames, ' + bad.length + ' over 2 cells; worst ' + (worst ? say(worst) : '-') + '; follow on in ' + g.filter((h) => h.follow).length);
  }
  const first = HOMES.findIndex((h, n) => n > 0 && h.home && !HOMES[n - 1].home);
  for (const n of [0, 1, first - 1, first, first + 5, first + 20, first + 60, HOMES.length - 1]) if (HOMES[n]) console.log('AT ' + say(HOMES[n]));
});
` + s.slice(cut);
fs.writeFileSync(path.join(__dirname, 'probe-home.cjs'), s);
fs.writeFileSync(path.join(__dirname, 'run-probe-home.cjs'), `const { spawnSync } = require('child_process');
const path = require('path');
const r = spawnSync(process.execPath, [path.join(__dirname, 'probe-home.cjs'), '--web', '--dots', '1', '--scenarios', 'steady', '--rest', '0.15', '--jump', '0.6', '--nostrip'], { encoding: 'utf8', maxBuffer: 1 << 28 });
console.log(r.stdout + r.stderr + '\\nPROBE exit ' + r.status);
`);
console.log('written');
