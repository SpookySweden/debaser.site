// The in-page half of Temp/cyclical/bench-scale.cjs: Temp/cyclical/bench-omega-frame.cjs's whole OMEGA galaxy frame (step +
// drawing, 455 x 256) with N live bodies, in Chrome, for each way the free bodies' pull is worked out; then card-forces.ts's
// own cost per call against allPairs. Measures only (asserts nothing). Leaves window.__bench = { done, lines }.
import * as O from '/out/cyclical/dive.js';
import * as S from '/out/cyclical/sim.js';
import * as C from '/out/cyclical/cycle.js';
import * as K from '/out/knobs.js';
import * as E from '/out/engine.js';
import * as PW from '/out/starfieldplus/powers.js';
import * as ST from '/out/starfieldplus/sim.js';
import { CYCLICAL_DEF } from '/out/cyclical/def.js';
import * as N from '/out/cyclical/nbody.js';
import { pairsOrOctree } from '/out/cyclical/octree.js';
import { makeLiveStepper } from '/out/cyclical/live-step.js';
import { cardForces } from '/out/cyclical/card-forces.js';

const lines = [];
window.__bench = { done: false, lines, booted: true };
const say = (line) => lines.push(line);
const params = new URLSearchParams(location.search);
const COUNTS = (params.get('counts') || '100,200,400,800,1600').split(',').map(Number);
const BODIES = (params.get('bodies') || '512,1000,4000').split(',').map(Number);

S.AUTO.on = false;
const LENGTH = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0 });
const W = 455;
const H = 256;
const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0 };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const pixels = new Uint32Array(W * H);
let seed = 7;
const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const stats = (t) => {
  t.sort((a, b) => a - b);
  return `median ${t[60].toFixed(2)} ms, 95th ${t[114].toFixed(2)} ms, worst ${t[119].toFixed(2)} ms`;
};
const median = (t) => {
  t.sort((a, b) => a - b);
  return t[t.length >> 1];
};

/** How the free bodies' pull is worked out: [name, () => stepper]. The card one keeps its canvas in the page's main thread. */
const VARIANTS = [
  ['base (no grid, allPairs)', () => ({ stepper: makeLiveStepper({ grid: false }) })],
  ['A (grid, allPairs)', () => ({ stepper: makeLiveStepper() })],
  ['A + octree (pairsOrOctree)', () => ({ stepper: makeLiveStepper({ forces: pairsOrOctree() }) })],
  [
    'A + B (grid, cardForces)',
    () => {
      const cf = cardForces({ least: 0 });
      return { stepper: makeLiveStepper({ forces: cf }), cf };
    },
  ],
];

function one(n, make) {
  seed = 7;
  const engine = O.omegaEngine;
  const state = engine.init(env, v);
  engine.step(state, v, env);
  const m = state.cosmos.cycle.matter;
  let dot = -1;
  for (let i = Math.floor(m.n / 5); i < m.n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
  S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
  engine.action(state, 'wheel-in', v, env);
  for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) engine.step(state, v, env);
  const sb = state.galaxy.sb;
  const made = make();
  sb.stepper = made.stepper;
  sb.mostFree = Math.max(sb.mostFree, n);
  const gv = O.galaxyValues(state, v);
  const sys = state.galaxy.systems;
  let k0 = 0;
  for (let k = 1; k < Math.min(sys.length, 200); k += 1) if (Math.hypot(sys[k].x, sys[k].y, sys[k].z) < Math.hypot(sys[k0].x, sys[k0].y, sys[k0].z)) k0 = k;
  ST.goTo(state.galaxy, k0, gv);
  for (let k = 0; k < 400; k += 1) engine.step(state, v, env);
  sb.stepper = made.stepper; // a visit may have swapped it: ours again
  const c0 = sys[k0];
  for (let k = 0; k < n; k += 1) {
    const r = 15 + 60 * rand();
    const a = rand() * 2 * Math.PI;
    PW.addFree(sb, PW.PLANET, { x: c0.x + r * Math.cos(a), y: c0.y + (rand() - 0.5) * 6, z: c0.z + r * Math.sin(a) }, { x: -Math.sin(a) * 2, y: 0, z: Math.cos(a) * 2 }, 0.2, 0.3, rand(), 0);
  }
  PW.addFree(sb, PW.SUN, { x: c0.x + 90, y: c0.y, z: c0.z }, { x: 0, y: 0, z: 0 }, 30, 1.5, 0.5, 0.5);
  say(`   ...built ${n} bodies, ${made.cf ? 'card' : 'cpu'} variant`);
  const frame = () => {
    const t0 = performance.now();
    engine.step(state, v, env);
    engine.render(state, v, pixels, palette, env);
    return performance.now() - t0;
  };
  for (let k = 0; k < 30; k += 1) frame();
  const loose = [];
  for (let k = 0; k < 120; k += 1) loose.push(frame());
  const alive = sb.free.length;
  const path = made.cf ? ` [forces on the ${made.cf.path}${made.cf.reason ? `: ${made.cf.reason}` : ''}]` : '';
  made.cf?.dispose();
  return { text: `${stats(loose)}${path}`, alive };
}

async function main() {
  say('page started');
  const gl = document.createElement('canvas').getContext('webgl2');
  const info = gl && gl.getExtension('WEBGL_debug_renderer_info');
  say(`renderer: ${info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl ? gl.getParameter(gl.RENDERER) : 'none'}; ${navigator.hardwareConcurrency} threads`);
  say('--- whole OMEGA galaxy frame (step + drawing), 455 x 256, bodies loose in a visit ---');
  for (const n of COUNTS) {
    for (const [name, make] of VARIANTS) {
      try {
        const r = one(n, make);
        say(`${String(n).padStart(5)} bodies (${r.alive} alive)  ${name.padEnd(28)} ${r.text}`);
      } catch (error) {
        say(`${String(n).padStart(5)} bodies  ${name}: threw ${error && error.message}`);
      }
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  say('--- the free bodies\' pull alone, ms per call (median of 40 samples of 8 calls, after 10 warm-up calls) ---');
  const cf = cardForces({ least: 0 });
  say(`card path: ${cf.path}${cf.reason ? ` (${cf.reason})` : ''}`);
  for (const n of BODIES) {
    seed = 99 + n;
    const w = N.newWorld({ soft: 0.05, cap: n });
    for (let i = 0; i < n; i += 1) N.addBody(w, { kind: N.PLANET, x: (rand() - 0.5) * 200, y: (rand() - 0.5) * 40, z: (rand() - 0.5) * 200, m: 0.1 + rand(), r: 0.1 });
    const time = (fn) => {
      for (let k = 0; k < 10; k += 1) fn(w);
      const t = [];
      // 8 calls to a sample (the browser's clock ticks in 0.1 ms), 40 samples.
      for (let k = 0; k < 40; k += 1) {
        const t0 = performance.now();
        for (let j = 0; j < 8; j += 1) fn(w);
        t.push((performance.now() - t0) / 8);
      }
      return median(t);
    };
    const cpu = time(N.allPairs);
    const oct = time(pairsOrOctree());
    const card = time(cf);
    say(`${String(n).padStart(5)} bodies: allPairs ${cpu.toFixed(3)} ms, pairsOrOctree ${oct.toFixed(3)} ms, cardForces ${card.toFixed(3)} ms  -> card ${card < cpu ? 'BEATS' : 'LOSES TO'} allPairs (${(cpu / card).toFixed(2)}x), ${card < oct ? 'beats' : 'loses to'} pairsOrOctree (${(oct / card).toFixed(2)}x)`);
  }
  cf.dispose();
}

main()
  .catch((error) => say(`the page threw: ${error && error.stack ? error.stack : error}`))
  .finally(() => {
    window.__bench = { done: true, lines };
  });
