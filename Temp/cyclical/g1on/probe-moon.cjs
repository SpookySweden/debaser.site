const assert = require("node:assert/strict"); const path = require("node:path"); const BUILT = path.join(__dirname, "..", "..", "cyclical-moon-weight-out");
const OUT = path.join(process.env.MOON_WEIGHT_OUT || BUILT, 'backdrops');
require(path.join(OUT, "starfieldplus/stretch.js")).gearStars(process.argv[2] === "on"); const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const K = require(path.join(OUT, 'knobs.js'));
require(path.join(OUT, 'starfieldplus/grand.js')).CARE.on = false;
const E = require(path.join(OUT, 'engine.js'));
const EW = require(path.join(OUT, 'cyclical/edit-words.js'));
const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
require(path.join(OUT, 'cyclical/structure.js')).HOME_ISLANDS.on = false;

let passed = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  passed += 1;
  if (process.env.MOON_SAY === '1') console.log(`ok: ${message}`);
};
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const engine = O.omegaEngine;
S.AUTO.on = false;
// The cosmos at the dive check's moment (Temp/check-cyclical-dive.cjs), so the galaxy is the one its section 13 dives into.
const LENGTH = 60 * 60_000;
const REAL = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
S.CYCLICAL_CLOCK.now = () => REAL;
const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
const w = 228;
const h = 128;
const centre = { x: Math.floor(w / 2), y: Math.floor(h / 2), down: false };
const env = { w, h, pointer: centre, solids: [], random: Math.random, ground: 0 };

const state = engine.init(env, values);
engine.step(state, values, env);
const n = state.cosmos.cycle.matter.n;
let dot = -1;
for (let i = Math.floor(n / 5); i < n && dot < 0; i += 1) if (state.cosmos.rails.matterIn[i] !== 1) dot = i;
S.centreOnDot(state.cosmos, dot, S.ZOOM.most);
engine.action(state, 'wheel-in', values, env);
for (let i = 0; i < 900 && (state.rung === 'in' || (state.due ?? null) !== null); i += 1) engine.step(state, values, env);
ok(state.rung === 'galaxy', 'dived into a galaxy');
const galaxy = state.galaxy;
const sys = galaxy.systems;
// G1 probe: does the visit to the watched system arrive, and its sun get drawn, with the gear on? When?
const k = sys.findIndex((s) => s.name === 'GAL MIREN');
ST.goTo(galaxy, k, O.galaxyValues(state, values));
const RS = require(path.join(OUT, 'starfieldplus/stretch.js')).RATIOS;
console.log(`gear ${process.argv[2]}: RATIOS.STARS ${RS.STARS}, system ${k}`);
const px = new Uint32Array(w * h);
for (let i = 1; i <= 6000; i += 1) {
  engine.step(state, values, env);
  if (i === 467 || i % 500 === 0) {
    engine.render(state, values, px, palette, env);
    let sun = null;
    for (let y = 0; y < h && sun === null; y += 1) for (let x = 0; x < w; x += 1) { const hit = ST.bodyUnder(galaxy, x, y); if (hit !== null && hit[0] === k && hit[1] < 0) { sun = [x, y]; break; } }
    const v = galaxy.visit;
    console.log(`step ${i}: visit ${v === null ? 'none' : `arrive ${v.arrive?.toFixed?.(3)} zoom ${v.zoom?.toFixed?.(1)} shown ${v.shown?.toFixed?.(1)} k ${v.k ?? v.system}`}; sun drawn ${sun === null ? 'NO' : sun.join(',')}`);
  }
}
