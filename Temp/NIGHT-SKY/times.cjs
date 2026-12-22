/*
 * NIGHT SKY, what a picture costs: the code from before, the same again (the control), and today's, in turns on one machine.
 *   node Temp/NIGHT-SKY/times.cjs <commit before> [rounds, 3]
 * At Luke's size (600 x 322 cells), HOME. Each place: 40 pictures to warm, then the middle and the ninetieth of 120. The sky's own
 * clock ticks the same in all, so none sheds work for being slow. A verdict needs the control to agree with itself.
 */
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const NAMES = ['galaxy', 'rolling in', 'a star', 'a world', 'ground, no air', 'ground, air', 'the hole'];
if (process.argv[2] === '--one') {
  process.env.NIGHT_SKY_TREE = process.argv[3];
  const P = require('./pictures.cjs'); const p = P.into(); const g = p.sky; const S = P.L.of('starfieldplus/sim.ts');
  const out = {};
  const time = (name, each = () => {}) => { const took = []; for (let n = 0; n < 160; n += 1) { each(n); p.skip(1); const t = process.hrtime.bigint(); p.draw(); if (n >= 40) took.push(Number(process.hrtime.bigint() - t) / 1e6); } took.sort((a, b) => a - b); out[name] = [took[60], took[108]]; };
  const k = P.near(g, 0.45); P.stand(p, k, { zoom: 1 });
  const at = (z) => { g.visit.zoom = g.visit.shown = z; };
  at(Math.min(S.zoomMost(g, g.visit, p.gv()), 1.25 ** 36)); time(NAMES[0]);
  time(NAMES[1], (n) => at(1.25 ** (28 - n * 0.15)));
  at(0.05); time(NAMES[2]);
  P.stand(p, k, { planet: P.worldOf(g.systems[k]), radii: 6 }); time(NAMES[3]);
  P.ground(p, k, 0); time(NAMES[4]);
  const a = P.airy(g); P.ground(p, a.k, 0, a.n); time(NAMES[5]);
  S.goToHeart(g, 0, p.gv()); p.skip(520); time(NAMES[6]);
  process.stdout.write('\n' + JSON.stringify(out));
} else {
  const commit = process.argv[2]; const rounds = Number(process.argv[3] ?? 3);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'night-times-'));
  execFileSync('git', ['archive', '-o', path.join(tmp, 'a.tar'), commit, 'app/lib'], { cwd: ROOT }); execFileSync('tar', ['-xf', 'a.tar'], { cwd: tmp });
  const trees = { old: tmp, again: tmp, now: ROOT }; const got = { old: [], again: [], now: [] };
  const turns = [['old', 'again', 'now'], ['now', 'old', 'again'], ['again', 'now', 'old']];
  for (let n = 0; n < rounds; n += 1) for (const which of turns[n % 3]) {
    const r = spawnSync(process.execPath, [__filename, '--one', trees[which]], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(r.stderr.slice(0, 900));
    got[which].push(JSON.parse(r.stdout.trim().split('\n').pop()));
  }
  const med = (v) => [...v].sort((x, y) => x - y)[v.length >> 1];
  console.log(`NIGHT SKY frame times on ${os.cpus()[0].model.trim()}, ${rounds} rounds; middle (ninetieth) of a picture, ms`);
  for (const name of NAMES) { const m = (w, i) => med(got[w].map((x) => x[name][i])); console.log(`${name.padEnd(16)} old ${m('old', 0).toFixed(1)} (${m('old', 1).toFixed(1)}) | old again ${m('again', 0).toFixed(1)} (${m('again', 1).toFixed(1)}) | now ${m('now', 0).toFixed(1)} (${m('now', 1).toFixed(1)}) | now/old ${(m('now', 0) / m('old', 0)).toFixed(2)}, control ${(m('again', 0) / m('old', 0)).toFixed(2)}`); }
  fs.rmSync(tmp, { recursive: true, force: true });
}
