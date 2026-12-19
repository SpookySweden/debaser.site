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
// G1 probe 2: step until the sun is under a cell (from 467, or until arrived with 'arrive'), press it, and say what opens.
const k = sys.findIndex((s) => s.name === 'GAL MIREN');
ST.goTo(galaxy, k, O.galaxyValues(state, values));
for (let i = 0; i < 467; i += 1) engine.step(state, values, env);
const px = new Uint32Array(w * h);
let sunAt = null; let flown = 467;
const wait = process.argv[3] === 'arrive';
for (;;) {
  engine.render(state, values, px, palette, env);
  sunAt = null;
  for (let y = 0; y < h && sunAt === null; y += 1) for (let x = 0; x < w; x += 1) { const hit = ST.bodyUnder(galaxy, x, y); if (hit !== null && hit[0] === k && hit[1] < 0) { sunAt = { x, y }; break; } }
  if ((sunAt !== null && (!wait || galaxy.visit.arrive >= 1)) || flown >= 1000) break;
  engine.step(state, values, env); flown += 1;
}
const hits = []; for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const hit = ST.bodyUnder(galaxy, x, y); if (hit !== null && hit[0] === k && hit[1] < 0) hits.push(x + ',' + y); }
console.log('gear', process.argv[2], 'wait', wait, 'step', flown, 'arrive', galaxy.visit.arrive.toFixed(3), 'sun at', JSON.stringify(sunAt), 'sun cells', hits.length, hits.slice(0, 6).join(' '));
engine.press(state, sunAt.x, sunAt.y, values, env, false);
console.log('after press: rung', state.rung, 'edit', state.edit === null ? 'null' : state.edit === undefined ? 'undefined' : 'k ' + state.edit.k, 'due', JSON.stringify(state.due ?? null), 'visit sys', galaxy.visit && galaxy.visit.system);
const under = ST.bodyUnder(galaxy, sunAt.x, sunAt.y); console.log('bodyUnder at press', JSON.stringify(under));
