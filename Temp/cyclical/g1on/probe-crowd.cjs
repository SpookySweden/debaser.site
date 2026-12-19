// CROWD's hook-up (OMEGA-STRUCTURE CROWD.md, C8) and the heart's pull (part 9), in a whole OMEGA galaxy visit: the engine
// itself stepped and drawn, with no browser. What each system in view is full of, what wakes it, what a crash leaves, that
// it keeps what was done to it, and that CROWD at 0 is the galaxy as it was. Plants: Temp/cyclical/mutate-crowd-hookup.cjs.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { loadTs } = require('../ts-load.cjs');

const ROOT = path.join(__dirname, '..', '..', '..', 'app', 'lib', 'backdrops');
const load = (file) => loadTs(path.join(ROOT, file));
const O = load('cyclical/dive.ts');
const S = load('cyclical/sim.ts');
const C = load('cyclical/cycle.ts');
const K = load('knobs.ts');
const ST = load('starfieldplus/sim.ts');
const PW = load('starfieldplus/powers.ts');
const HOOK = load('cyclical/crowd/hookup.ts');
const HEARTS = load('cyclical/hearts.ts');
const AP = load('cyclical/aim-path.ts');
const LC = load('cyclical/live-cap.ts');
const { CYCLICAL_DEF } = load('cyclical/def.ts');
const { HOME_SEED } = load('cyclical/galaxies.ts');
const E = load('engine.ts');
const RW = load('cyclical/sandbox-rewind.ts');
const RD = load('cyclical/readout.ts');

const engine = O.omegaEngine;
S.AUTO.on = false;
const HOUR = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * HOUR + Math.round(0.3 * HOUR);
// No frame here is ever late: the rooms hold still, whatever else this machine is doing.
S.CYCLICAL_CLOCK.perf = () => 0;

let claims = 0;
const ok = (yes, words) => {
  claims += 1;
  assert.ok(yes, words);
};

const W = 455;
const H = 256;
const palette = new Proxy({}, { get: (_, name) => E.pixelFromHex(`#${(([...String(name)].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0) & 0xffffff | 0x404040).toString(16).padStart(6, '0')}`) });
const values = (more = {}) => K.parseValues(CYCLICAL_DEF, { twinkle: 0, ...more });

/**
 * A visit to the HOME galaxy, at the system with the most planets near its middle (or `k`), settled in: flown to its end, then
 * `SETTLE` frames (a flight takes as long as the way is since 30a3593c, 4 s and up to 9; the 420 fixed frames this had were a
 * 3.8 s flight and 192 frames in, and read the crowd mid-flight once HOME's system was an 8.5 s flight away). `frames`: that many
 * frames from the start instead, arrived or not.
 */
const SETTLE = 200;
function visit(v, { still = false, frames = null, cosmos = null } = {}) {
  const env = { w: W, h: H, pointer: { x: W >> 1, y: H >> 1, down: false }, solids: [], random: Math.random, ground: 0, still };
  const state = engine.init(env, v);
  engine.step(state, v, env);
  state.galaxy = O.galaxyOf(cosmos ?? HOME_SEED, env);
  state.rung = 'galaxy';
  state.rewind = RW.newRewind();
  const galaxy = state.galaxy;
  let k = -1;
  for (let j = 0; j < galaxy.systems.length; j += 1) {
    const s = galaxy.systems[j];
    if (s.planets.length < 5) continue;
    if (k < 0 || Math.hypot(s.x, s.y, s.z) < Math.hypot(galaxy.systems[k].x, galaxy.systems[k].y, galaxy.systems[k].z)) k = j;
  }
  ST.goTo(galaxy, k, O.galaxyValues(state, v));
  const pixels = new Uint32Array(W * H);
  const it = {
    state,
    galaxy,
    env,
    k,
    v,
    system: galaxy.systems[k],
    pixels,
    crowd: HOOK.CROWD_OF.get(galaxy),
    step(n = 1) {
      for (let i = 0; i < n; i += 1) engine.step(state, v, env);
    },
    draw() {
      pixels.fill(0);
      engine.render(state, v, pixels, palette, env);
      return pixels;
    },
    home() {
      return it.crowd.light.homes.get(k);
    },
    throwSun(speed = 0.5, at = 1.6) {
      const s = it.system;
      return PW.addFree(galaxy.sb, PW.SUN, { x: s.x - s.reach * at, y: s.y, z: s.z + s.reach * 0.4 }, { x: s.reach * speed, y: 0, z: 0 }, 1.2, 0.8, 0.8, 0.4);
    },
  };
  if (frames !== null) it.step(frames);
  else {
    for (let n = 0; n < 900 && galaxy.visit !== null && galaxy.visit.arrive < 1; n += 1) it.step();
    it.step(SETTLE);
  }
  return it;
}
const differing = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
};

// 2. CROWD at 0: the galaxy as it is with no crowd at all, dot for dot, also with things thrown about in it.
{
  const pictures = (bare) => {
    let seed = 9;
    const was = Math.random;
    Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    const it = visit(values({ crowd: 0 }), { frames: 30 });
    if (bare) {
      HOOK.CROWD_OF.delete(it.galaxy);
      it.galaxy.sb.crash = null;
    }
    it.throwSun();
    const out = [];
    for (let n = 0; n < 4; n += 1) {
      it.step(25);
      out.push(...it.draw());
    }
    Math.random = was;
    return out;
  };

  const b0 = pictures(true), a = pictures(false), b = pictures(true), c = pictures(true), d = pictures(false); console.log('FIRST none vs later none', differing(b0, b), '| 1st vs 4th', differing(b0, c)); const box = (p, q) => { for (let f = 0; f < 4; f += 1) { let x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, n = 0; const hex = new Map(); for (let i = 0; i < W * H; i += 1) { const u = p[f * W * H + i], v = q[f * W * H + i]; if (u === v) continue; n += 1; const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); const key = (u >>> 0).toString(16) + '>' + (v >>> 0).toString(16); hex.set(key, (hex.get(key) || 0) + 1); } console.log('   frame', f, n, 'cells, box', x0, y0, x1, y1, [...hex].sort((a, b) => b[1] - a[1]).slice(0, 4).join(' ')); } }; box(b0, b);
  console.log('crowd 0 vs none', differing(a, b), '| none vs none', differing(b, c), '| crowd 0 vs crowd 0', differing(a, d), '| cells', a.length);
  for (let f = 0; f < 4; f += 1) console.log('  frame', f, 'crowd0 vs none', differing(a.slice(f * W * H, (f + 1) * W * H), b.slice(f * W * H, (f + 1) * W * H)));
}
