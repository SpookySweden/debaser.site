/**
 * CRASH MARKS X4, THE WEB (TURNS-AND-CRASHES.md X4; `app/lib/backdrops/cyclical/web-crash-marks.ts`), on the engine the page runs
 * (`omegaEngine.marks`), a seeded cycle at 0.7 of a 60-minute cycle's own length chosen so a hole takes a galaxy half a minute on:
 *   1. every dot marked red is swallowed within 120 s of the real clock, and none of the 8 soonest on the screen (nearest the
 *      middle) is left unmarked; the one swallowed 30 s on says so within a second and a half, in the cycle's own years;
 *   2. just after it went in it wears a purple one (marked past, read as ago), and a click on a mark dives toward it;
 *   3. nothing below zoom 3, none in POINT B (the cycle's still end), and none with the marks OFF;
 *   4. at most 8 of each colour.
 * Plants (--plants), on the compiled web-crash-marks.js: `swallow` read as cycles and not shares, the zoom floor left out, no
 * limit of 8, the lead window made twenty times longer.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/omega-marks-web-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const BUILT = path.join(__dirname, 'omega-marks-web-out');
const PLANTS = {
  'swallow-as-cycles': ['const left = (share - f) * cycleS;', 'const left = share - f;'],
  'no-zoom-floor': ['if (state.root.cam.z < exports.WEB_ZOOM_FROM)', 'if (false)'],
  'no-most': ['.slice(0, exports.WEB_MOST);', '.slice(0, 1e9);'],
  'long-lead': ['exports.WEB_LEAD_S = 120;', 'exports.WEB_LEAD_S = 2400;'],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const [name, [from, to]] of Object.entries(PLANTS)) {
    const dir = path.join(__dirname, `omega-marks-web-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const file = path.join(dir, 'backdrops/cyclical/web-crash-marks.js');
    const code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (!code.includes(from)) {
      console.log(`NO PLANT TEXT: ${name}`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(file, code.replace(from, to));
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, MARKS_WEB_OUT: dir }, encoding: 'utf8' });
    fs.rmSync(dir, { recursive: true, force: true });
    const caught = run.status !== 0 && /AssertionError/.test(run.stderr);
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 200)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const OUT = path.join(process.env.MARKS_WEB_OUT || BUILT, 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const WM = require(path.join(OUT, 'cyclical/web-crash-marks.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
require(path.join(OUT, 'starfieldplus/grand.js')).CARE.on = false;
require(path.join(OUT, 'cyclical/structure.js')).HOME_ISLANDS.on = false;

let held = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  held += 1;
};
const engine = O.omegaEngine;
S.AUTO.on = false;
const MINUTES = 60;
const LENGTH = MINUTES * 60_000;
const CYCLE_S = MINUTES * 60;
let real = C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
S.CYCLICAL_CLOCK.now = () => real;
const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
const w = 228;
const h = 128;
const env = { w, h, pointer: null, solids: [], random: Math.random, ground: 0 };
const state = engine.init(env, values);
engine.step(state, values, env);
const cosmos = state.cosmos;
const m = cosmos.cycle.matter;
const column = cosmos.cycle.swallow;

// A dot the holes take well inside the cycle, from the middle of those that are.
const finite = [];
for (let i = 0; i < m.n; i += 1) if (column[i] > 0.3 && column[i] < 0.8) finite.push(i);
finite.sort((a, b) => column[a] - column[b]);
ok(finite.length > 20, `the cycle has galaxies a hole takes (${finite.length})`);
const target = finite[Math.floor(finite.length / 2)];
const share = column[target];

const at = (f) => {
  real = C.CYCLE_EPOCH + (24 + f) * LENGTH;
  for (let n = 0; n < 3; n += 1) engine.step(state, values, env);
};
function look(z, dot = target) {
  const cam = S.camForDot(cosmos, dot, z, Math.round(w / 2), Math.round(h / 2), env);
  cosmos.root.cam = { ...cam };
  cosmos.root.camTo = { ...cam };
  cosmos.root.aim = null;
  for (let n = 0; n < 2; n += 1) engine.step(state, values, env);
  cosmos.root.cam = { ...cam };
  cosmos.root.camTo = { ...cam };
}
const marksNow = () => {
  engine.marks(state, values, env); // the first call may be the "nothing new" one; read what the second sends
  const sent = engine.marks(state, values, env);
  return sent === undefined ? [] : sent.marks;
};
const leftOf = (i) => (column[i] - cosmos.rails.f) * CYCLE_S;
/** The dots a hole takes (or took) within two minutes of the real clock, on the screen, and the 8 nearest the middle of each colour. */
function expected(soon) {
  const list = [];
  for (let i = 0; i < m.n; i += 1) {
    if (!(column[i] <= 1)) continue;
    const left = leftOf(i);
    if (soon ? !(left > 0 && left <= 120) : !(left <= 0 && left >= -120)) continue;
    const p = S.dotAt(cosmos, i, env);
    if (p.x < 0 || p.x >= w || p.y < 0 || p.y >= h) continue;
    list.push({ i, d: Math.hypot(p.x - w / 2, p.y - h / 2) });
  }
  return list.sort((a, b) => a.d - b.d).slice(0, 8).map((e) => e.i);
}

// 1. thirty seconds before.
at(share - 30 / CYCLE_S);
look(8);
let marks = marksNow();
const red = marks.filter((x) => x.soon);
ok(red.length > 0 && red.length <= 8, `red marks on the web, at most 8 (${red.length})`);
ok(red.every((x) => x.web !== undefined && x.web.left > 0 && x.web.left <= 120 && Math.abs(leftOf(Number(x.key.slice(1))) - x.web.left) < 0.5), 'every red one is swallowed within 120 s of the clock');
const want = expected(true);
const missing = want.filter((i) => !marks.some((x) => x.key === 'w' + i));
ok(missing.length === 0, `none of the ${want.length} soonest red on the screen is left unmarked (${missing.length} missing)`);
const mine = marks.find((x) => x.key === 'w' + target);
ok(mine !== undefined && Math.abs(mine.web.left - 30) <= 1.5, `the galaxy a hole takes in 30 s says ${mine?.web.left.toFixed(1)} s`);
ok(mine !== undefined && mine.web.years > 1e6 && /^KNOT \d+'S HOLE$/.test(mine.web.knot) && mine.web.kind.length > 2, `it carries its years (${mine?.web.years.toExponential(2)}), ${mine?.web.knot}, ${mine?.web.kind}`);
ok(marks.every((x) => x.x >= 0 && x.x < w && x.y >= 0 && x.y < h), 'every mark is on the screen');

// A galaxy a hole takes 3 to 6 minutes on, at the middle of the view, is not marked (the window is two minutes).
const later = finite.find((i) => (column[i] - share) * CYCLE_S > 180 && (column[i] - share) * CYCLE_S < 360);
ok(later !== undefined, 'there is a galaxy taken 3 to 6 minutes later');
look(8, later);
ok(!marksNow().some((x) => x.key === 'w' + later), 'a galaxy a hole takes in 3 minutes at the middle of the view is not marked');
look(8);

// 2. just after: purple, at the hole it went into.
at(share + 0.5 / CYCLE_S);
look(8);
marks = marksNow();
const past = marks.find((x) => x.key === 'w' + target);
ok(past !== undefined && past.soon === false && past.web.left < 0 && Math.abs(past.web.left + 0.5) <= 1.5, `just after it went in it wears a purple one (${past?.web.left.toFixed(1)} s)`);
ok(marks.filter((x) => !x.soon).length <= 8, 'at most 8 purple');
const goDot = Number(past.key.slice(1));
const zBefore = cosmos.root.camTo.z;
engine.action(state, 'crashgo:' + past.key, values, env);
ok(cosmos.root.camTo.z > zBefore && cosmos.root.camTo.z >= 40, `a click on it glides the camera in over its galaxy (zoom ${zBefore.toFixed(1)} to ${cosmos.root.camTo.z.toFixed(1)})`);
ok(Math.abs(cosmos.root.camTo.x - cosmos.rails.matterX[goDot]) < 1e-6, 'and centres it');

// 3. not below zoom 3, not in POINT B, not with the marks off.
at(share - 30 / CYCLE_S);
look(1.5);
ok(marksNow().length === 0, 'below zoom 3: none');
look(8);
ok(marksNow().length > 0, 'at zoom 8 they come back');
engine.action(state, 'crashes', values, env);
engine.action(state, 'crashes', values, env);
ok(state.crashes === 'off', 'the key takes the marks to OFF');
ok(marksNow().length === 0, 'with the marks OFF: none');
engine.action(state, 'crashes', values, env);
look(8);
at(0.9);
ok(cosmos.rails.f >= C.STILL_FROM && marksNow().length === 0, `in POINT B (f ${cosmos.rails.f.toFixed(2)}): none`);

console.log(`ok: ${held} things held`);
