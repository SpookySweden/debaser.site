// GRAND BODY's fault (coordinator-1211, 2026-12-12): the = key at the deepest zoom never dives in a real browser. This plays
// drive-cyclical-edit's `dive()` on the real engine with no browser: 1366 x 768 at GRID 4, the clock 30% into a cycle, 14 presses
// 80 ms apart, 1.5 s, then up to 10 rounds of ArrowLeft, =, 1.8 s; each round says what the = key found.
//   node Temp/cyclical/eq-repro.cjs [--solid] [--pointer x,y]
const path = require('node:path');
const { loadTs } = require('./ts-load.cjs');
const root = path.resolve(__dirname, '../../app/lib/backdrops');
const O = loadTs(path.join(root, 'cyclical/dive.ts'));
const S = loadTs(path.join(root, 'cyclical/sim.ts'));
const C = loadTs(path.join(root, 'cyclical/cycle.ts'));
const K = loadTs(path.join(root, 'knobs.ts'));
const { CYCLICAL_DEF } = loadTs(path.join(root, 'cyclical/def.ts'));

const LENGTH = 60 * 60_000;
let now = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
S.CYCLICAL_CLOCK.now = () => now;
const arg = (n) => process.argv.indexOf(n);
const w = 342;
const h = 192;
const solids = arg('--solid') >= 0 ? [{ x0: Math.round(w * 0.2), y0: 6, x1: Math.round(w * 0.8), y1: h - 4 }] : [];
const pAt = arg('--pointer');
const pointer = pAt >= 0 ? (([x, y]) => ({ x, y, down: false }))(process.argv[pAt + 1].split(',').map(Number)) : null;
const env = { w, h, pointer, solids, random: Math.random, ground: 0 };
const v = K.parseValues(CYCLICAL_DEF, {});
const state = O.omegaEngine.init(env, v);
const frames = (ms) => {
  for (let n = 0; n < Math.round(ms / (1000 / 60)); n += 1) {
    now += 1000 / 60;
    O.omegaEngine.step(state, v, env);
  }
};
const WHEEL = arg('--wheel') >= 0;
const key = (a) => O.omegaEngine.action(state, WHEEL && a === 'zoom-in' ? 'wheel-in' : a, v, env);
const say = (what) => {
  const r = state.cosmos.root;
  const mid = state.rung === 'cosmos' ? S.dotUnder(state.cosmos, w / 2, h / 2, env, Math.min(w, h) / 2, true) : -2;
  console.log(`${what}: rung ${state.rung} camTo.z ${r.camTo.z.toFixed(2)} cam.z ${r.cam.z.toFixed(2)} lift ${(r.camTo.lift ?? 0).toFixed(3)} panes ${S.panesShown(state.cosmos)} f ${state.cosmos.rails.f.toFixed(3)} scale ${C.scaleAt(state.cosmos.rails.f).toFixed(3)} middle dot ${mid} hint ${state.hint ? state.hint.dot : '-'} due ${JSON.stringify(state.due ?? null)}`);
};
frames(3000);
say('loaded');
for (let n = 0; n < 14; n += 1) {
  key('zoom-in');
  if (arg('--trace') >= 0) say('press');
  frames(80);
}
frames(1500);
say('14 presses');
const ROUNDS = arg("--rounds") >= 0 ? Number(process.argv[arg("--rounds") + 1]) : 10;
for (let n = 0; n < ROUNDS && state.rung === 'cosmos'; n += 1) {
  if (arg('--nopan') < 0) key('left');
  frames(300);
  key('zoom-in');
  if (arg('--trace') >= 0) say('press');
  say(`round ${n + 1} at the press`);
  frames(1800);
}
say('end');
