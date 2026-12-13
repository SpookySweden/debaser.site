// TIMELINE MOTION harness (prototype in Temp/, never shipped): consecutive real renders of the universe view at a given speed.
// Usage as a module: const H = require('./motion-harness.cjs')(dir); H.at(f) ; H.frame(f, dtGameMs) -> Uint8Array rgb (320x180).
// `dir` is a compiled copy of app/lib (Temp/unlit-gas-out for today's code; a patched copy for a prototype).
const fs = require('node:fs');
const path = require('node:path');
module.exports = function harness(dir, cycleNo = 1169, size = [320, 180]) {
  const REPO = process.cwd();
  const OUT = path.join(REPO, dir, 'backdrops');
  const TOKENS = fs.readFileSync(path.join(REPO, 'app/theme/tokens.css'), 'utf8');
  const dye = (name) => { const m = TOKENS.match(new RegExp(`--dye-${name}:\\s*#([0-9a-fA-F]{6})`)); return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : [255, 255, 255]; };
  const C = require(OUT + '/cyclical/cycle.js'), S = require(OUT + '/cyclical/sim.js'), O = require(OUT + '/cyclical/dive.js');
  const K = require(OUT + '/knobs.js'), E = require(OUT + '/engine.js');
  const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
  S.AUTO.on = false;
  const [W, H] = size;
  const palette = {};
  for (const name of E.DYES) { const c = dye(name); palette[name] = E.pixel(c[0], c[1], c[2]); }
  const v = K.parseValues(CYCLICAL_DEF, { theme: false, twinkle: 0, dust: 0 });
  const LEN = (v.minutes ?? 60) * 60000;
  let t = C.CYCLE_EPOCH + cycleNo * LEN;
  S.CYCLICAL_CLOCK.now = () => t;
  S.CYCLICAL_CLOCK.perf = () => t;
  let seed = 7919;
  const random = () => { seed = (seed + 0x6d2b79f5) | 0; let r = Math.imul(seed ^ (seed >>> 15), 1 | seed); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
  const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random, ground: 0 };
  const e = O.omegaEngine, s = e.init(env, v);
  const px = new Uint32Array(W * H);
  const grab = () => { const rgb = new Uint8Array(W * H * 3); for (let i = 0; i < W * H; i += 1) { rgb[i * 3] = px[i] & 255; rgb[i * 3 + 1] = (px[i] >>> 8) & 255; rgb[i * 3 + 2] = (px[i] >>> 16) & 255; } return rgb; };
  return {
    W, H, LEN, dye, mods: { C, S, O, K, E },
    /** jump to share f of the cycle and draw eight settling frames */
    at(f) { t = C.CYCLE_EPOCH + cycleNo * LEN + Math.round(f * LEN); for (let j = 0; j < 8; j += 1) { t += 16; e.step(s, v, env); e.render(s, v, px, palette, env); } return grab(); },
    /** jump to an exact clock time (ms) and draw eight settling frames */
    atMs(ms) { t = ms; for (let j = 0; j < 8; j += 1) { t += 16; e.step(s, v, env); e.render(s, v, px, palette, env); } return grab(); },
    clock: () => t,
    state: s,
    /** SANDBOX's own clock: the universe runs `speed` times as fast, the wall clock (`now`, which the realm's pulse keeps) as it was. Call after at(). */
    speed(sp) {
      const SB = require(OUT + '/cyclical/sandbox.js');
      const root = s.cosmos.root;
      root.sandbox = { ...SB.CALM, on: true, clock: { ...SB.loadedClock(t, t, 1), speed: sp } };
    },
    /** advance the clock by `ms` of game time and draw one frame (a frame at 60 per second and speed x10 is 167 ms) */
    frame(ms) { t += ms; e.step(s, v, env); e.render(s, v, px, palette, env); return grab(); },
    now: () => {
      const sb = s.cosmos.root.sandbox;
      const sim = sb.on ? require(OUT + '/cyclical/sandbox.js').simNow(sb.clock, t) : t;
      return (sim - C.CYCLE_EPOCH - cycleNo * LEN) / LEN;
    },
  };
};
