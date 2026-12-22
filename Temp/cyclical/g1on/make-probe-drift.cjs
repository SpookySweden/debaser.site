// Builds probe-drift.cjs from check-cyclical-spread's own head (it compiles the engine itself): claim 12's scene, the drift of the
// held galaxy split a step at a time into its own motion on its thread, the stretch, and the camera's move; spread on and off.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const src = fs.readFileSync(path.join(ROOT, 'Temp', 'check-cyclical-spread.cjs'), 'utf8').replace(/\r\n/g, '\n');
let head = src.slice(0, src.indexOf('// 1. The number.'));
head = head.replace("const ROOT = path.join(__dirname, '..');", `const ROOT = path.join(__dirname, '..', '..', '..');`).replace("'cyclical-spread-out'", "'cyclical-drift-out'");
const body = `
const near = (d) => d - Math.round(d); // replaced below by the universe's own size
const RL = require(OUT + '/cyclical/rails.js');
const LEN = 60 * 60_000;
for (const on of [true, false]) for (const [name, stepMs, steps] of [['two minutes', 2000, 60], ['twenty seconds', 1000 / 60, 1200]]) for (const want of [5000, 5822, 6389]) for (const zoom of [4, 35]) {
  Y.SPREAD.on = on;
  const [w, h] = [320, 180];
  let T = C.CYCLE_EPOCH + 24 * LEN + Math.round((18 / 60) * LEN);
  S.CYCLICAL_CLOCK.now = () => T;
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const P = { x: 48, y: 36 };
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const e = O.omegaEngine;
  const s = e.init(env, v);
  e.step(s, v, env);
  const c = s.cosmos;
  let dot = want;
  while (c.rails.matterIn[dot] === 1) dot += 1;
  const cam = S.camForDot(c, dot, zoom, P.x, P.y, env);
  c.root.cam = { ...cam };
  c.root.camTo = { ...cam };
  env.pointer = { x: P.x, y: P.y, down: false };
  e.action(s, 'wheel-in', v, env);
  for (let n = 0; n < 60; n += 1) { T += 1000 / 60; e.step(s, v, env); }
  const read = () => ({ p: S.dotAt(c, dot, env), x: c.rails.matterX[dot], y: c.rails.matterY[dot], cam: { ...c.root.cam }, s: Math.max(env.w / RL.W, env.h / RL.H) * S.dotZoom(c, dot) * Y.spreadAt(c.rails.f), k: Y.spreadAt(c.rails.f) });
  const first = read();
  let was = first;
  const sum = { own: [0, 0], all: [0, 0] };
  for (let n = 0; n < steps && s.rung === 'cosmos'; n += 1) {
    T += stepMs;
    e.step(s, v, env);
    const now = read();
    const wrap = (d, size) => d - size * Math.round(d / size);
    sum.own[0] += wrap(now.x - was.x, RL.W) * now.s;
    sum.own[1] += wrap(now.y - was.y, RL.H) * now.s;
    was = now;
  }
  const off = Math.hypot(was.p.x - first.p.x, was.p.y - first.p.y);
  console.log('DRIFT spread ' + (on ? 'on ' : 'off') + ' ' + name + ' dot ' + dot + ' aim ' + (c.root.aim ? c.root.aim.dot : null) + ': moved ' + off.toFixed(2) + ' cells; its own motion alone ' + Math.hypot(...sum.own).toFixed(2) + '; k ' + first.k.toFixed(3) + ' to ' + was.k.toFixed(3) + ', zoom ' + first.cam.z.toFixed(2) + ', rung ' + s.rung);
}
`.replace(/^const near = .*\n/m, '');
if (!/export const \[?W\b|export const W\b/.test(fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical/cycle.ts'), 'utf8'))) console.log('note: W is not exported by cycle.ts');
fs.writeFileSync(path.join(__dirname, 'probe-drift.cjs'), head + body);
console.log('written');
