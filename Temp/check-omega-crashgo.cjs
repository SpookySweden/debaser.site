/**
 * CYCLICAL OMEGA's click on a crash mark, X3 (app/lib/backdrops/cyclical/crash-go.ts; TURNS-AND-CRASHES.md), held on a real
 * sandbox stepped by the real code:
 *   1. after a red click both bodies are on the screen in every picture from the flight's end until the hit;
 *   2. at TIME 1000 the hit is seen at TIME 1, the speed is back (the follow ends) 2 s after, and a press on TIME cancels the easing;
 *   3. a replay changes no number of the real sandbox, nor of the snapshot it was copied from (to the bit);
 *   4. the ghost's two bodies meet within a unit of the mark, at the middle of its six seconds;
 *   5. at 130 s old a click replays nothing (`young` is false) and flies.
 * Plants (CRASHGO_PLANT=name, or --plants): the snapshot restored in place of copied (3), the view's share of the picture
 * blown up (1), the easing left out (2).
 * Run: node Temp/check-omega-crashgo.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const PLANTS = {
  restored: ['for (const f of snap.free) sb.free.push({ ...f });', 'for (const f of snap.free) sb.free.push(f);'],
  'in-view': ['export const IN_VIEW = 0.6;', 'export const IN_VIEW = 6;'],
  'ease-off': ['  if (!go.easing) return time;\n  const left', '  return time;\n  const left'],
};
const plant = process.env.CRASHGO_PLANT;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, CRASHGO_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*\n?[^\n]*/) || [''])[0].replace(/\s+/g, ' ').slice(0, 140)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const cache = new Map();
function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
function loadTs(file, edit) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (edit) {
    assert.ok(code.includes(edit[0]), `plant text found: ${edit[0]}`);
    code = code.replace(edit[0], edit[1]);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const P = loadTs(path.join(OUT, 'starfieldplus/powers.ts'));
const ST = loadTs(path.join(OUT, 'starfieldplus/sim.ts'));
const UV = loadTs(path.join(OUT, 'starfieldplus/universe.ts'));
const LS = loadTs(path.join(OUT, 'cyclical/live-step.ts'));
const CL = loadTs(path.join(OUT, 'cyclical/crash-log.ts'));
const SR = loadTs(path.join(OUT, 'cyclical/sandbox-rewind.ts'));
const G = loadTs(path.join(OUT, 'cyclical/crash-go.ts'), plant ? PLANTS[plant] : undefined);

let held = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  held += 1;
};

const sky = ST.newStars(200, 120);
const systems = sky.systems;
const COUNT = 10;
const SHOWN = 4;
const DT = 1 / 60;
const PULL = 50;
const BASE = { x: 600, y: 600, z: 600 };
const still = { x: 0, y: 0, z: 0 };
const at = (x, y, z) => ({ x: BASE.x + x, y: BASE.y + y, z: BASE.z + z });
const rand = () => 0.5;

/** A real world: two planets on a course to meet about six seconds on, the log, the rewind ring. */
function world() {
  const sb = P.newSandbox();
  sb.stepper = LS.makeLiveStepper({ hearts: [] });
  sb.mostFree = 400;
  const log = CL.newCrashLog();
  const w = { sb, log, rw: SR.newRewind(1, 120), t: 100, frame: 0 };
  CL.watchCrashes(log, sb, systems, () => w.t);
  const a = P.addFree(sb, P.PLANET, at(0, 0, 0), still, 1, 0.3, 0.5, 0);
  const b = P.addFree(sb, P.PLANET, at(20, 2, 0), { x: -3, y: -0.3, z: 0 }, 0.2, 0.2, 0.5, 0);
  // A few bystanders far off, so the dots are more than the two.
  for (let i = 0; i < 6; i += 1) P.addFree(sb, P.PLANET, at(-40 + i * 3, 30, 10), still, 0.1, 0.1, 0.5, 0);
  sb.touched = true;
  w.a = a;
  w.b = b;
  return w;
}
function frame(w) {
  w.t += DT;
  w.frame += 1;
  w.log.ls = w.frame * DT;
  P.stepSandbox(w.sb, systems, COUNT, SHOWN, w.t, DT, PULL, rand);
  SR.rewindTick(w.rw, w.sb, w.frame * DT);
}
const hash = (sb) => JSON.stringify([sb.free.map((f) => [f.id, f.alive, f.x, f.y, f.z, f.vx, f.vy, f.vz, f.m]), Array.from(sb.off), Array.from(sb.vel), sb.nextId]);
const snapHash = (s) => JSON.stringify([s.free.map((f) => [f.id, f.alive, f.x, f.y, f.z, f.vx, f.vy, f.vz, f.m]), Array.from(s.off), Array.from(s.vel)]);
const make = () => ({ systems, count: COUNT, shown: SHOWN, pull: PULL, dt: DT, t: 0, edge: undefined, mostFree: 400, nextId: 0, hearts: [], stepper: LS.makeLiveStepper({ hearts: [], quiet: true }), random: rand });

// ---- 3, 4, 5: the ghost ----
const w = world();
for (let i = 0; i < 700 && w.log.records.length === 0; i += 1) frame(w);
console.log(w.log.records.map((r) => [r.light.key, r.heavy.key, r.ls.toFixed(2), r.outcome].join(" ")));
ok(w.log.records.length >= 1, `3a the two met (${w.log.records.length} crashes)`);
for (let i = 0; i < 60; i += 1) frame(w);
const rec = w.log.records[0];
ok(w.log.ls - rec.ls > 0.5 && w.log.ls - rec.ls < 3, `3b the crash is a second old (${(w.log.ls - rec.ls).toFixed(2)} s)`);
ok(G.young(w.log, rec), '5a a young crash is replayed');
const snap = G.snapshotFor(w.rw.snaps, w.rw.last, w.rw.every, rec.ls, 3);
ok(snap !== null, '3c the ring reaches back three seconds before the crash');
const realBefore = hash(w.sb);
const snapBefore = snapHash(snap);
const ghost = G.newGhost(snap, rec, make());
let made = 0;
while (ghost.state === 'making' && made < 5000) {
  G.stepGhostMaking(ghost, make(), 1, () => 0);
  made += 1;
}
ok(ghost.state === 'playing', `4a the crash was found again in the copy (${ghost.state}, met at step ${ghost.met})`);
ok(hash(w.sb) === realBefore, '3d the real sandbox is the same to the bit after the replay was made');
ok(snapHash(snap) === snapBefore, '3e the snapshot it was copied from is the same to the bit');
// The two that met, at the step of the meeting: within a unit of the mark.
const idOf = (key) => ghost.ids.indexOf(Number(key.slice(1)));
const [i0, i1] = [idOf(rec.light.key), idOf(rec.heavy.key)];
ok(i0 >= 0 && i1 >= 0, '4b the two are among the dots');
const at0 = (i, f) => [ghost.pos[(f * ghost.bodies + i) * 3], ghost.pos[(f * ghost.bodies + i) * 3 + 1], ghost.pos[(f * ghost.bodies + i) * 3 + 2]];
const dist = (p) => Math.hypot(p[0] - rec.x, p[1] - rec.y, p[2] - rec.z);
const meet = ghost.met;
ok(dist(at0(i0, meet)) < 1 && dist(at0(i1, meet)) < 1, `4c at the meeting both are within a unit of the mark (${dist(at0(i0, meet)).toFixed(2)}, ${dist(at0(i1, meet)).toFixed(2)})`);
ok(ghost.to - ghost.from >= 300 && ghost.from <= meet && ghost.to >= meet, `4d the six seconds hold the meeting (${ghost.from}..${ghost.to}, met ${meet})`);
ghost.clock = 3;
const mid = G.ghostFrame(ghost);
ok(Math.abs(mid - meet) <= 2, `4e three seconds in is the meeting (${mid} of ${meet})`);
ok(G.ghostStrength(ghost) <= 0.45 + 1e-9, '4f no stronger than 0.45');
const old = { ...rec, ls: rec.ls - 130 };
ok(!G.young({ ...w.log, ls: w.log.ls }, old), '5b at 130 s old a click replays nothing');

// ---- 1 and 2: the follow ----
const w2 = world();
const camera = UV.newCamera();
camera.focal = 300;
camera.x = BASE.x - 90;
camera.y = BASE.y + 20;
camera.z = BASE.z - 150;
camera.yaw = 0.2;
camera.pitch = -0.1;
UV.aimCamera(camera);
const W = 640;
const H = 360;
// What the foresight will have said: the crash's place and time (the real one is read ahead in a copy).
const probe = world();
for (let i = 0; i < 700 && probe.log.records.length === 0; i += 1) frame(probe);
const hit = probe.log.records[0];
const cand = { key: 'xh.l', soon: true, weight: 0.5, x: hit.x, y: hit.y, z: hit.z, system: 0, who: [`f${w2.b.id}`, `f${w2.a.id}`], made: [], t: hit.t, words: ['A', 'B'], fast: false, outcome: 'merge', n: 0 };
const go = G.startGo(cand, camera, 1000, 1000);
ok(go.easing === true, '2a at TIME 1000 the follow eases time');
let seen = 0;
let off = 0;
let now = w2.t;
let time = 1000;
let hitSpeed = -1;
let ended = -1;
let frames = 0;
const pr = { sx: 0, sy: 0, depth: 0 };
for (let i = 0; i < 4000; i += 1) {
  // The world's own clock is the galaxy's time (`now`); what the sky is given for TIME is read each frame.
  const eased = G.easedTime(go, now, time);
  const vals = G.goValues(go, now, { time });
  ok(vals.time === eased, '2b the sky is given the eased value');
  if (now >= hit.t && hitSpeed < 0) hitSpeed = eased;
  frames += 1;
  // (the two bodies' world: stepped at the sim's own step, the real positions)
  const alive = G.stepGo(go, w2.sb, systems, camera, now, 1 / 60, time, W);
  UV.aimCamera(camera);
  if (go.age >= G.FLY_S && now < hit.t) {
    for (const key of go.who) {
      const body = G.bodyAt(w2.sb, systems, key);
      if (body === null) continue;
      UV.project(camera, body.x, body.y, body.z, W, H, pr);
      seen += 1;
      if (pr.depth < UV.NEAR_PLANE || pr.sx < 0 || pr.sx > W || pr.sy < 0 || pr.sy > H) off += 1;
    }
  }
  // The real world's two bodies go on their way, one sim-step a frame (the follow only reads them).
  frame(w2);
  now = w2.t;
  if (!alive) {
    ended = go.after;
    break;
  }
}
ok(seen > 20, `1a the bodies were looked for after the flight (${seen} looks)`);
ok(off === 0, `1b both bodies are on the screen in every picture from the flight's end to the hit (${off} of ${seen} off)`);
ok(hitSpeed === 1, `2c the hit is seen at TIME 1 (${hitSpeed})`);
ok(ended >= G.AFTER_S - 1 / 30 && ended < G.AFTER_S + 1 / 30, `2d the follow ends ${G.AFTER_S} s after the hit (${ended.toFixed(2)} s)`);
ok(G.easedTime(go, hit.t - 5000, 1000) === 1000 && G.easedTime(go, hit.t - 60, 1000) === 30 && G.easedTime(go, hit.t - 1, 1000) === 1, '2g far off the knob is left alone, then it comes down to 1 as the hit nears');
// A press on TIME takes the easing off.
const go2 = G.startGo(cand, camera, 1000, 1000);
G.stepGo(go2, w2.sb, systems, camera, 100, 1 / 60, 500, W);
ok(go2.easing === false && G.goValues(go2, 100, { time: 500 }).time === 500, '2e a press on TIME cancels the easing');
// A slow sky is not eased at all.
ok(G.startGo(cand, camera, 1, 1).easing === false, '2f at TIME 1 nothing is eased');

console.log(`ok: ${held} things held (${frames} frames of follow, ghost ${ghost.frames} steps)`);
