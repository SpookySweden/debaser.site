// Measures (asserts nothing): push 6 SCALE. Where the room for live bodies (dive.ts `roomWatch`) settles on this machine: an
// OMEGA galaxy visited, kept full (a body laid round the visited system whenever there is room), for N seconds of frames.
//   node Temp/cyclical/bench-omega-cap.cjs [seconds] [untouched | <how many bodies>]   (CROWD: the crowd's room beside it; `untouched` then runs itself again at 100 and bench-heart-ab.cjs; compiles its own copy, Temp/cyclical/cap-out)
const path = require('node:path');
const os = require('node:os');
os.setPriority(0, os.constants.priority.PRIORITY_ABOVE_NORMAL);
const CAP_OUT = path.join(__dirname, 'cap-out');
const made = require('node:child_process').spawnSync(process.execPath, [path.join(__dirname, 'compile-dive.cjs')], { stdio: 'inherit', env: { ...process.env, CYCLICAL_DIVE_OUT: CAP_OUT } });
if (made.status !== 0) process.exit(2);
const OUT = path.join(CAP_OUT, 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
const SECONDS = Number(process.argv[2] ?? 60);
const KEEP = process.argv[3] === 'untouched' ? 0 : Number(process.argv[3] ?? Infinity);
const HOOK = require(path.join(OUT, 'cyclical/crowd/hookup.js'));
const crowdNow = () => { const c = HOOK.CROWD_OF.get(state.galaxy); return `crowd room ${state.cap?.dots}, ${c?.shown} dots, ${c?.light.count} awake`; };
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const W = 455;
const H = 256;
const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const pixels = new Uint32Array(W * H);
let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const engine = O.omegaEngine;
const state = engine.init(env, v);
engine.step(state, v, env);
const m = state.cosmos.cycle.matter;
let dot = -1;
for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
engine.action(state, 'wheel-in', v, env);
for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) engine.step(state, v, env);
const galaxy = state.galaxy;
const sb = galaxy.sb;
const sys = galaxy.systems;
let k0 = 0;
for (let k = 1; k < Math.min(sys.length, 200); k += 1) if (Math.hypot(sys[k].x, sys[k].y, sys[k].z) < Math.hypot(sys[k0].x, sys[k0].y, sys[k0].z)) k0 = k;
ST.goTo(galaxy, k0, O.galaxyValues(state, v));
for (let k = 0; k < 400; k += 1) engine.step(state, v, env);
const c0 = sys[k0];
const lay = () => {
  const r = 15 + 60 * rand();
  const a = rand() * 2 * Math.PI;
  PW.addFree(sb, PW.PLANET, { x: c0.x + r * Math.cos(a), y: c0.y + (rand() - 0.5) * 30, z: c0.z + r * Math.sin(a) }, { x: -Math.sin(a) * 2, y: 0, z: Math.cos(a) * 2 }, 0.05, 0.15, rand(), 0);
};
console.log(`${os.hostname()} ${os.cpus()[0].model}, ${SECONDS} s of frames, 455 x 256`);
const t0 = performance.now();
let shown = -1;
let slice = [];
let at = 0;
while (performance.now() - t0 < SECONDS * 1000) {
  for (let n = 0; n < 4 && sb.free.length < Math.min(KEEP, sb.mostFree); n += 1) lay();
  const f0 = performance.now();
  engine.step(state, v, env);
  engine.render(state, v, pixels, palette, env);
  slice.push(performance.now() - f0);
  const room = state.cap?.room ?? 0;
  if (room !== shown || performance.now() - at > 15_000) {
    slice.sort((a, b) => a - b);
    console.log(`${((performance.now() - t0) / 1000).toFixed(1).padStart(6)} s  room ${String(room).padStart(4)}, ${String(sb.free.length).padStart(4)} live, ${crowdNow()}, frames since: median ${(slice[slice.length >> 1] ?? 0).toFixed(2)} ms, 95th ${(slice[Math.floor(slice.length * 0.95)] ?? 0).toFixed(2)} ms`);
    shown = room;
    slice = [];
    at = performance.now();
  }
}
if (process.argv[3] === 'untouched') for (const args of [[__filename, String(SECONDS), '100'], [path.join(__dirname, 'bench-heart-ab.cjs')]]) require('node:child_process').spawnSync(process.execPath, args, { stdio: 'inherit' });
