/**
 * G1 THE STAR GULF, CYCLICAL's hooks (SCALE-STRETCH 17.2; STARFIELD's half: check-omega-stretch). With the gear on, a sun's visit
 * puts the camera in that system's ruler (its numbers the system's own, the rest of the galaxy STARS times as far), while every
 * sun, spot and the galaxy's middle stay in the galaxy's numbers. CYCLICAL's road (`cyclical/road.ts`) and dive (`dive.ts`)
 * measure the camera against those through `galaxyCameraOf`. Held, on a spiral dived into the way a visitor dives, each with the
 * gear off and on:
 *   1. THE PICK: out on the road, a press on another sun's cell follows that sun (the same one both ways), it stays on the cell
 *      it was pressed at while the road flies in, the roll (outer.p) does not jump at the pick, and its zoom is STARS times the
 *      gear off's (the same galaxy distance in the new system's ruler);
 *   2. THE VISITED SUN NEAR: just out of the system, a press on the visited sun's own cell keeps the visit on it (it is near in
 *      the galaxy's numbers, not in the camera's: the near test keeps its meaning);
 *   3. THE MIDDLE: the web's zoom and the cell of the galaxy's middle are the gear off's at the same galaxy distance;
 *   4. THE RULER: the RULER's width is the gear off's, between suns (light-years by the galaxy) and arrived (AU by the system);
 *   5. A CRASH FLIGHT: a mark clicked on a crash with a free body in it holds that system's ruler (attended) from the start, and
 *      any other key lets it go; one of two suns stays in the galaxy's numbers. With the gear off the ruler never changes.
 *   6. FATED's frame, and 7. A CRASH'S MARK (2026-12-22, TRUE BODIES): the mark of a crash beside a world is over where the picture draws that place.
 * G1_HOOKS_LIB names a planted copy of app/lib (Temp/cyclical/g1/mutate-g1.cjs).
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const LIB = process.env.G1_HOOKS_LIB || path.join(ROOT, 'app', 'lib');
const OUT_DIR = path.join(ROOT, 'Temp', 'g1-hooks-out' + (process.env.G1_HOOKS_LIB ? '-plant' : ''));
fs.rmSync(OUT_DIR, { recursive: true, force: true });
const files = ['cyclical/dive.ts', 'cyclical/def.ts', 'engine.ts', 'knobs.ts', 'marks.ts'].map((f) => path.join(LIB, 'backdrops', f));
const made = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...files, '--outDir', OUT_DIR, '--rootDir', LIB, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { encoding: 'utf8' });
assert.ok(fs.existsSync(path.join(OUT_DIR, 'backdrops', 'cyclical', 'road.js')), `the compile made nothing: ${(made.stdout || '') + (made.stderr || '')}`.slice(0, 900));
const OUT = path.join(OUT_DIR, 'backdrops');
const at = (f) => require(path.join(OUT, f));

const ST = at('starfieldplus/sim.js');
const SR = at('starfieldplus/stretch.js');
const U = at('starfieldplus/universe.js');
const PW = at('starfieldplus/powers.js');
const O = at('cyclical/dive.js');
const R = at('cyclical/road.js');
const GX = at('cyclical/galaxies.js');
const K = at('knobs.js');
const { GO_ACTION } = at('marks.js');
const { CYCLICAL_DEF } = at('cyclical/def.js');
const S = at('cyclical/sim.js');
const C = at('cyclical/cycle.js');
S.AUTO.on = false;
const LENGTH = 60 * 60_000;
S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.3 * LENGTH);
const G = SR.STARS_TRUE;

let passed = 0;
const ok = (yes, what) => {
  assert.ok(yes, what);
  passed += 1;
};
const say = (line) => process.stdout.write(`  ${line}\n`);

const w = 320;
const h = 180;
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0, still: true };
const live = { ...env, still: false };
const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0, minutes: 60 });
const engine = O.omegaEngine;
const state = engine.init(env, v);
const cosmos = state.cosmos;
const matter = cosmos.cycle.matter;

// The first spiral with a portrait, as a visitor dives (not HOME: its own islands).
let dot = -1;
for (let i = 0; i < matter.n && dot < 0; i += 7) {
  if (cosmos.rails.matterIn[i] === 1 || GX.galaxySeed(cosmos.u, cosmos.n, matter, i) === GX.HOME_SEED) continue;
  SR.gearStars(false);
  O.dive(state, i, v, env);
  const g = state.galaxy;
  if (g !== null && g.portrait !== null && g.systems.length > 40 && g.holes.some((hole) => hole.giant === true)) dot = i;
}
ok(dot >= 0, `a spiral with a portrait to dive into (dot ${dot})`);

const seen = { sx: 0, sy: 0, depth: 0 };
/** Where the galaxy draws a galaxy place (STARFIELD's own galaxy camera). */
const cellOf = (galaxy, p) => {
  U.project(ST.galaxyCameraOf(galaxy), p.x, p.y, p.z, galaxy.w, galaxy.h, seen);
  return { x: seen.sx, y: seen.sy, depth: seen.depth };
};
const sunOf = (galaxy, k) => ({ x: galaxy.systems[k].x + galaxy.sb.off[k * 3], y: galaxy.systems[k].y + galaxy.sb.off[k * 3 + 1], z: galaxy.systems[k].z + galaxy.sb.off[k * 3 + 2] });
const gv = () => O.galaxyValues(state, v);
const step = (n = 1) => {
  for (let i = 0; i < n; i += 1) engine.step(state, v, env, 1 / 60);
};

/**
 * Into the spiral with the gear as given, visiting sun `k`, arrived, then out at `p` of the gear off's roll (0: arrived, 1: the far
 * end): `same` 'galaxy', as far from the sun in the galaxy as the gear off is (STARS times the zoom in its ruler, as
 * check-omega-stretch claim 16); 'system', the same zoom, the system as it looks with the gear off.
 */
function visitAt(gear, k, p, same = 'galaxy') {
  SR.gearStars(gear);
  O.dive(state, dot, v, env);
  const galaxy = state.galaxy;
  ST.goTo(galaxy, k, gv());
  Object.assign(galaxy.visit, { arrive: 1, pitch: -0.32, yaw: 0.8 });
  step();
  const by = gear ? G : 1;
  const most = ST.zoomMost(galaxy, galaxy.visit, gv()) / by;
  const z = ST.ZOOM_SYSTEM * (most / ST.ZOOM_SYSTEM) ** p * (same === 'galaxy' ? by : 1);
  for (let i = 0; i < 40; i += 1) {
    Object.assign(galaxy.visit, { zoom: z, shown: z, swing: 0 });
    step();
  }
  return galaxy;
}
const K0 = (() => {
  SR.gearStars(false);
  O.dive(state, dot, v, env);
  const suns = state.galaxy.systems;
  return suns.findIndex((s, k) => k > 2 && s.planets.length >= 2);
})();
ok(K0 > 0, `a sun with worlds to visit (${K0})`);

/* ------------------------------------------------------------------ 1. the pick */
function pick(gear) {
  const galaxy = visitAt(gear, K0, 0.5);
  const ruled = galaxy.ruler.of;
  const shown = Math.min(galaxy.systems.length, Math.round(gv().systems));
  const cells = Array.from({ length: shown }, (_, k) => ({ k, ...cellOf(galaxy, sunOf(galaxy, k)) }));
  const inner = cells.filter((c) => c.k !== K0 && c.depth > 1 && c.x > w * 0.25 && c.x < w * 0.75 && c.y > h * 0.25 && c.y < h * 0.75);
  const alone = inner.filter((c) => cells.every((d) => d.k === c.k || d.depth <= 1 || Math.hypot(d.x - c.x, d.y - c.y) > 8));
  alone.sort((a, b) => Math.hypot(a.x - w / 2, a.y - h / 2) - Math.hypot(b.x - w / 2, b.y - h / 2));
  const to = alone[0];
  if (to === undefined) return { gear, ruled, none: true };
  const before = galaxy.outer.p;
  const where = { x: to.x, y: to.y };
  const took = R.roadIn(galaxy, gv(), { x: to.x, y: to.y }, 0);
  const followed = galaxy.visit?.system;
  step();
  const after = galaxy.outer.p;
  let drift = 0;
  for (let i = 0; i < 30; i += 1) {
    step();
    const c = cellOf(galaxy, sunOf(galaxy, to.k));
    drift = Math.max(drift, Math.hypot(c.x - to.x, c.y - to.y));
  }
  const shownThen = galaxy.visit.shown;
  const ofThen = galaxy.ruler.of;
  // 1c. On to the end of the road, then twenty frames with the turn kept.
  for (let i = 0; i < 1200 && !(galaxy.visit.arrive >= 1 && galaxy.visit.off !== undefined && galaxy.visit.shown > 1.5); i += 1) step();
  const arrived = { arrive: galaxy.visit.arrive, shown: galaxy.visit.shown, of: galaxy.ruler.of, off: galaxy.visit.off !== undefined };
  const landed = [];
  for (let i = 0; i < 20; i += 1) {
    step();
    const c = cellOf(galaxy, sunOf(galaxy, to.k));
    landed.push([c.x, c.y]);
  }
  const now = Array.from({ length: shown }, (_, k) => ({ k, ...cellOf(galaxy, sunOf(galaxy, k)) }));
  const next = now.filter((c) => c.k !== to.k && c.depth > 1 && c.x > w * 0.2 && c.x < w * 0.8 && c.y > h * 0.2 && c.y < h * 0.8 && now.every((d) => d.k === c.k || d.depth <= 1 || Math.hypot(d.x - c.x, d.y - c.y) > 8));
  next.sort((a, b) => a.k - b.k);
  const second = next[0];
  let trail = null;
  if (second !== undefined) {
    R.roadIn(galaxy, gv(), { x: second.x, y: second.y }, 0);
    trail = { k: galaxy.visit.system, trail: (galaxy.visit.trail ?? []).map((t) => ({ ...t })) };
  }
  // 1d. The road on to the second sun with the trail laid, then a third pick.
  const onward = [];
  let third = null;
  let trail3 = null;
  if (second !== undefined) {
    for (let i = 0; i < 90; i += 1) {
      step();
      const c = cellOf(galaxy, sunOf(galaxy, second.k));
      onward.push([c.x, c.y]);
    }
    const then = Array.from({ length: shown }, (_, k) => ({ k, ...cellOf(galaxy, sunOf(galaxy, k)) }));
    const more = then.filter((c) => c.k !== to.k && c.k !== second.k && c.depth > 1 && c.x > w * 0.2 && c.x < w * 0.8 && c.y > h * 0.2 && c.y < h * 0.8 && then.every((d) => d.k === c.k || d.depth <= 1 || Math.hypot(d.x - c.x, d.y - c.y) > 8));
    more.sort((a, b) => a.k - b.k);
    if (more[0] !== undefined) {
      third = more[0].k;
      R.roadIn(galaxy, gv(), { x: more[0].x, y: more[0].y }, 0);
      trail3 = { k: galaxy.visit.system, arrive: galaxy.visit.arrive, trail: (galaxy.visit.trail ?? []).map((t) => ({ ...t })) };
    }
  }
  return { gear, ruled, took, j: to.k, where, followed, before, after, drift, shown: shownThen, of: ofThen, arrived, landed, second: second?.k ?? null, trail, onward, third, trail3 };
}
const p0 = pick(false);
const p1 = pick(true);
const brief = (p) => JSON.stringify({ ...p, landed: p.landed?.slice(0, 2), onward: [p.onward?.[0], p.onward?.[30], p.onward?.[89]] });
say(`pick: off ${brief(p0)}`);
say(`pick: on  ${brief(p1)}`);
ok(p0.none !== true && p1.none !== true, '1. a sun alone near the middle to press on, both ways');
// (Moved, section 24: the true sun width is always on in OMEGA, so with the STARS gear off a sun's visit is still in its own ruler, SUN times as far
// (sim.ts `starsOf`); only with the true width off too is it in the galaxy's.)
const offRuled = SR.RATIOS.SUN !== 1 ? K0 : -1;
ok(p1.ruled === K0 && p0.ruled === offRuled, `1. the gear on puts the visit in its sun's ruler (${p1.ruled}), off in ${offRuled < 0 ? "the galaxy's" : "its sun's, at the true width"} (${p0.ruled})`);
ok(p0.took && p1.took && p0.followed === p0.j && p1.followed === p1.j && p0.j === p1.j, `1. THE PICK: the press follows the sun under it, the same one both ways (off ${p0.followed}/${p0.j}, on ${p1.followed}/${p1.j})`);
ok(p0.drift < 3 && p1.drift < 3, `1. it stays on the cell it was pressed at as the road flies in (off ${p0.drift.toFixed(2)}, on ${p1.drift.toFixed(2)} cells)`);
ok(p0.before > 0.05 && Math.abs(p1.before - p0.before) < 0.01 && Math.abs(p1.after - p0.after) < 0.01, `1. the roll before the pick and just after it is the gear off's (off ${p0.before.toFixed(4)} then ${p0.after.toFixed(4)}, on ${p1.before.toFixed(4)} then ${p1.after.toFixed(4)})`);
ok(Math.abs(p1.shown / (G * p0.shown) - 1) < 0.01 && p1.of === p1.j, `1. its zoom is STARS times the gear off's, in its own ruler (${(p1.shown / p0.shown).toFixed(2)} of ${G}; ruler ${p1.of})`);

ok(p0.arrived?.arrive >= 1 && p1.arrived?.arrive >= 1 && p0.arrived.off && p1.arrived.off && p1.arrived.of === p1.j, `1c. the road arrives at the picked sun, its turn kept, the gear on in its ruler (${JSON.stringify(p0.arrived)} / ${JSON.stringify(p1.arrived)})`);
{
  const worst = Math.max(...p0.landed.map((c, i) => Math.hypot(c[0] - p1.landed[i][0], c[1] - p1.landed[i][1])));
  ok(worst < 0.5, `1c. ARRIVED: the picked sun is drawn where the gear off draws it, frame for frame, as the turn is kept (worst ${worst.toFixed(3)} cells)`);
}
ok(p0.second !== null && p0.second === p1.second && p0.trail?.k === p0.second && p1.trail?.k === p1.second, `1c. a second sun to press, the same both ways (${p0.second} / ${p1.second})`);
ok(p0.trail.trail.length > 0 && p0.trail.trail.length === p1.trail.trail.length && p0.trail.trail.every((t, i) => { const u = p1.trail.trail[i]; return Math.hypot(t.x - u.x, t.y - u.y) < 0.05 && Math.abs(t.away / u.away - 1) < 0.01; }), `1c. THE SECOND PICK lays the gear off's trail: how far it was is the galaxy's (off ${JSON.stringify(p0.trail.trail)}, on ${JSON.stringify(p1.trail.trail)})`);
{
  const worst = Math.max(...p0.onward.map((c, i) => Math.hypot(c[0] - p1.onward[i][0], c[1] - p1.onward[i][1])));
  ok(p0.onward.length === 90 && worst < 0.5, `1d. ON TO THE SECOND SUN with the trail laid, it is drawn where the gear off draws it, frame for frame (worst ${worst.toFixed(3)} cells)`);
}
ok(p0.third !== null && p0.third === p1.third && p0.trail3?.k === p0.third && p1.trail3?.k === p1.third && p0.trail3.trail.length >= 2, `1d. a third sun to press, the same both ways, two marks on its trail (${p0.third} / ${p1.third}, ${p0.trail3?.trail.length})`);
ok(p0.trail3.trail.length === p1.trail3.trail.length && p0.trail3.trail.every((t, i) => { const u = p1.trail3.trail[i]; return Math.hypot(t.x - u.x, t.y - u.y) < 0.05 && Math.abs(t.away / u.away - 1) < 0.01; }), `1d. THE THIRD PICK lays the gear off's trail, the marks before it kept by how far the camera was in the galaxy (off ${JSON.stringify(p0.trail3.trail)}, on ${JSON.stringify(p1.trail3.trail)})`);

/** 1b. A press on the open disc, no sun under it: what is followed is the spot there, the gear off's (or the sun nearest it). */
function ground(gear) {
  const galaxy = visitAt(gear, K0, 0.5);
  const shown = Math.min(galaxy.systems.length, Math.round(gv().systems));
  const cells = Array.from({ length: shown }, (_, k) => cellOf(galaxy, sunOf(galaxy, k))).filter((c) => c.depth > 1);
  // (THE HOLE IS FAR: a press within `ROAD.far` cells of the heart goes to the heart. The open disc is away from it, as from every sun.)
  cells.push(...galaxy.holes.filter((hole) => hole.giant === true).map((hole) => cellOf(galaxy, hole)));
  let press = null;
  for (let y = Math.round(h * 0.3); y < h * 0.7 && press === null; y += 3)
    for (let x = Math.round(w * 0.3); x < w * 0.7 && press === null; x += 3) if (cells.every((c) => Math.hypot(c.x - x, c.y - y) > 16)) press = { x, y };
  if (press === null) return { gear, none: true };
  R.roadIn(galaxy, gv(), press, 0);
  return { gear, press, system: galaxy.visit.system, spot: galaxy.visit.spot === undefined ? null : { ...galaxy.visit.spot } };
}
const g0 = ground(false);
const g1 = ground(true);
say(`ground: off ${JSON.stringify(g0)}; on ${JSON.stringify(g1)}`);
ok(g0.none !== true && g0.spot !== null, '1b. a press on the open disc, no sun near it, follows a spot there (the gear off)');
ok(g1.spot !== null && g0.system === g1.system && Math.hypot(g1.spot.x - g0.spot.x, g1.spot.y - g0.spot.y, g1.spot.z - g0.spot.z) < 1e-6 * Math.max(1, Math.hypot(g0.spot.x, g0.spot.z)), `1b. THE GROUND: with the gear on it is the very spot (${JSON.stringify(g1.spot)})`);

/* ------------------------------------------------------------------ 2. the visited sun near */
function near(gear) {
  const galaxy = visitAt(gear, K0, 0.02, 'system');
  const c = cellOf(galaxy, sunOf(galaxy, K0));
  const away = Math.hypot(...['x', 'y', 'z'].map((a) => ST.galaxyCameraOf(galaxy)[a] - sunOf(galaxy, K0)[a]));
  const onRoad = R.onRoad(galaxy) !== null;
  R.roadIn(galaxy, gv(), { x: c.x, y: c.y }, 0);
  return { gear, away, onRoad, system: galaxy.visit?.system, spot: galaxy.visit?.spot !== undefined };
}
const n0 = near(false);
const n1 = near(true);
say(`near: off ${JSON.stringify(n0)}; on ${JSON.stringify(n1)}`);
ok(n0.onRoad && n1.onRoad && n1.away < 1, `2. just out of the system, on the road, the visited sun under a unit off in the galaxy's numbers with the gear on (${n1.away.toFixed(3)})`);
ok(n0.system === K0 && !n0.spot && n1.system === K0 && !n1.spot, `2. THE VISITED SUN NEAR: a press on its cell keeps the visit on it, no spot (off ${n0.system}${n0.spot ? ' spot' : ''}, on ${n1.system}${n1.spot ? ' spot' : ''})`);

/* ------------------------------------------------------------------ 3. the middle */
function middle(gear) {
  const galaxy = visitAt(gear, K0, 0.6);
  return { web: R.webZoom(galaxy, gv(), 1), cell: R.middleCell(galaxy) };
}
const m0 = middle(false);
const m1 = middle(true);
say(`middle: off ${JSON.stringify(m0)}; on ${JSON.stringify(m1)}`);
ok(Math.abs(m1.web / m0.web - 1) < 0.01, `3. THE MIDDLE: the web's zoom the gear off's at the same galaxy distance (${m0.web.toFixed(4)} / ${m1.web.toFixed(4)})`);
ok(Math.hypot(m1.cell.x - m0.cell.x, m1.cell.y - m0.cell.y) < 1, `3. and the middle's cell (${m0.cell.x.toFixed(1)},${m0.cell.y.toFixed(1)} / ${m1.cell.x.toFixed(1)},${m1.cell.y.toFixed(1)})`);

/* ------------------------------------------------------------------ 4. the ruler */
const rulerLy = () => engine.meters(state, v, env).find((m) => m.id === 'ruler-ly')?.value;
function ruler(gear, p) {
  visitAt(gear, K0, p, p === 0 ? 'system' : 'galaxy');
  return { ly: rulerLy(), scale: O.scaleOf(state) };
}
for (const p of [0, 0.5]) {
  const r0 = ruler(false, p);
  const r1 = ruler(true, p);
  say(`ruler at ${p}: off ${JSON.stringify(r0)}; on ${JSON.stringify(r1)}`);
  ok(r0.scale === r1.scale && Number.isFinite(r0.ly) && Math.abs(r1.ly / r0.ly - 1) < 0.01, `4. THE RULER at scale ${r0.scale}: ${r1.ly} LY, the gear off's ${r0.ly}`);
}
{
  // (TRUE BODIES, 2026-12-22: and it agrees with the orbits it is laid over: at the system's own view it is the view's width in AU as the system's own numbers have them.)
  // (`visitAt` stands ZOOM_SYSTEM times as far out as that view.)
  const across = (ruler(true, 0).ly * 63_241) / ST.ZOOM_SYSTEM;
  const reach = state.galaxy.systems[K0].reach * 0.25;
  ok(across > reach && across < reach * 12, `4. THE RULER agrees with the orbits (the view ${across.toFixed(1)} AU across, the system ${reach.toFixed(1)} AU each way)`);
}

/* ------------------------------------------------------------------ 5. a crash flight */
/** `held`: a system someone else (EDIT) attends to before the flight. */
function crash(gear, free, held = -1) {
  SR.gearStars(gear);
  // (2026-12-19: the true width is on as shipped and moves the ruler by itself (starsOf = STARS x SUN): the gear off is both off, as this claim meant.)
  SR.trueSun(gear);
  SR.trueMoons(gear);
  O.dive(state, dot, v, env);
  const galaxy = state.galaxy;
  // (A dive arrives following the middle: out in the drift is with no visit.)
  ST.leaveVisit(galaxy);
  step(10);
  if (held >= 0) ST.attendTo(galaxy, held);
  const k = K0;
  const s = sunOf(galaxy, k);
  const r = galaxy.systems[k].reach * 0.3;
  let who;
  let c;
  if (free) {
    const a = PW.addFree(galaxy.sb, PW.PLANET, { x: s.x + r, y: s.y + 0.2, z: s.z }, { x: 0, y: 0, z: 0 }, 1e-9, 0.2, 0.4, 0);
    const b = PW.addFree(galaxy.sb, PW.PLANET, { x: s.x + r + 0.8, y: s.y - 0.2, z: s.z + 0.3 }, { x: 0, y: 0, z: 0 }, 1e-9, 0.2, 0.6, 0);
    who = [`f${a.id}`, `f${b.id}`];
    c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
  } else {
    who = [`s${k}`, `s${k + 1}`];
    c = s;
  }
  state.cands = [{ key: 'c1', soon: false, weight: 1, ...c, system: k, who, made: [], t: 0, words: ['A', 'B'] }];
  const ruledBefore = galaxy.ruler.of;
  engine.action(state, GO_ACTION + 'c1', v, live);
  const going = state.go !== undefined;
  const during = { attend: galaxy.ruler.attend, of: galaxy.ruler.of };
  engine.action(state, 'left', v, live);
  step();
  const out = { gear, free, held, ruledBefore, going, during, after: { attend: galaxy.ruler.attend, of: galaxy.ruler.of, go: state.go !== undefined }, visit: galaxy.visit !== null };
  if (held >= 0) ST.attendTo(galaxy, -1);
  return out;
}
const c1 = crash(true, true);
const c0 = crash(false, true);
const cs = crash(true, false);
say(`crash: on ${JSON.stringify(c1)}; off ${JSON.stringify(c0)}; suns ${JSON.stringify(cs)}`);
ok(c1.going && !c1.visit && c1.ruledBefore === -1, '5. out in the drift (no visit, the galaxy\'s ruler), a mark clicked starts the flight');
ok(c1.during.attend === K0 && c1.during.of === K0, `5. A CRASH FLIGHT with free bodies holds their system's ruler from the start (attended ${c1.during.attend}, ruler ${c1.during.of})`);
ok(!c1.after.go && c1.after.attend === -1 && c1.after.of === -1, `5. any other key ends it and lets the ruler go (attended ${c1.after.attend}, ruler ${c1.after.of})`);
ok(c0.going && c0.during.of === -1 && c0.after.of === -1, `5. the gear off: the ruler never changes (${c0.during.of}, ${c0.after.of})`);
ok(cs.going && cs.during.attend === -1 && cs.during.of === -1, `5. a crash of two suns stays in the galaxy's numbers (attended ${cs.during.attend}, ruler ${cs.during.of})`);
// Someone else's attend (EDIT holding a system) is neither taken nor let go by a flight.
const OTHER = (K0 + 7) % 40;
const hs = crash(true, false, OTHER);
const ho = crash(true, true, OTHER);
const hk = crash(true, true, K0);
say(`crash with an attend held: suns ${JSON.stringify(hs)}; free elsewhere ${JSON.stringify(ho)}; free in it ${JSON.stringify(hk)}`);
ok(hs.going && hs.during.attend === OTHER && hs.after.attend === OTHER, `5. EDIT's attend: a crash of suns leaves it as it is (${hs.during.attend}, ${hs.after.attend} of ${OTHER})`);
ok(ho.going && ho.during.attend === OTHER && ho.after.attend === OTHER, `5. and a crash of free bodies in another system does not take it (${ho.during.attend}, ${ho.after.attend} of ${OTHER})`);
ok(hk.going && hk.during.attend === K0 && hk.after.attend === K0 && hk.after.of === K0, `5. and one in the very system it holds does not let it go when it ends (${hk.during.attend}, ${hk.after.attend}, ruler ${hk.after.of})`);

/* ------------------------------------------------------------------ 6. FATED's sky */
// (fated-hookup's sky: `frame` is inFrameDrawn, `geared` the gear; check-cyclical-g1-fated proves fated-live reads them.)
{
  const FH = at('cyclical/fated-hookup.js');
  // (`wide`: the true width, on with the gear as shipped; the gear off is both off, as in claim 5.)
  const read = (gear, ruled, wide = gear) => {
    SR.trueSun(wide);
    SR.trueMoons(wide);
    const galaxy = visitAt(gear, K0, ruled ? 0 : 0.5, ruled ? 'system' : 'galaxy');
    // (Out in the drift, no visit: the galaxy's ruler.)
    if (!ruled) {
      ST.leaveVisit(galaxy);
      for (let i = 0; i < 600 && galaxy.visit !== null; i += 1) step();
      step(5);
    }
    const sky = FH.fatedSky(galaxy);
    const k = (K0 + 1) % galaxy.systems.length;
    const sun = galaxy.systems[k];
    const p = { x: sun.x + 1.5, y: sun.y - 0.5, z: sun.z + 2 };
    const want = ST.inFrameDrawn(galaxy, p.x, p.y, p.z, k, { x: 0, y: 0, z: 0 });
    const got = { ...p };
    sky.frame?.(got, k);
    // A point of the ruler's own system: where its first world's orbit has it in today's space, against where the picture draws that world (`planetPlace`).
    const home = sunOf(galaxy, K0);
    const orbit = U.placeOnOrbit(galaxy.systems[K0].planets[0], ST.simTime(galaxy), { x: 0, y: 0, z: 0 }) ?? null;
    const spot = { x: 0, y: 0, z: 0 };
    U.placeOnOrbit(galaxy.systems[K0].planets[0], ST.simTime(galaxy), spot);
    const today = { x: home.x + spot.x, y: home.y + spot.y, z: home.z + spot.z };
    const drawn = ST.planetPlace(galaxy, K0, 0, { x: 0, y: 0, z: 0 });
    const mine = { ...today };
    sky.frame?.(mine, K0);
    const between = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    return { gear, ruled, of: galaxy.ruler.of, geared: sky.geared?.() ?? null, moved: Math.hypot(want.x - p.x, want.y - p.y, want.z - p.z), off: Math.hypot(got.x - want.x, got.y - want.y, got.z - want.z), own: between(mine, drawn), stayed: between(mine, today), out: between(mine, home) / between(today, home) };
  };
  const f1 = read(true, true);
  const f2 = read(true, false);
  const f0 = read(false, true);
  const fn = read(true, true, false);
  say(`fated sky: ${JSON.stringify([f1, f2, f0, fn])}`);
  ok(f1.geared === true && f2.geared === true && f0.geared === false, `6. FATED's sky says the gear is on only with it on (${f1.geared}, ${f2.geared}, ${f0.geared})`);
  ok(f1.moved > 1 && f1.off < 1e-9 && f2.moved > 1 && f2.off < 1e-9, `6. FATED's frame is inFrameDrawn (2026-12-19: the seam the picture moves a point by, the gear's ramp then the frame): another system's point moved as the picture moves it, in a sun's ruler and in the galaxy's (${f1.moved.toFixed(1)}, ${f2.moved.toFixed(1)} units; off by ${f1.off}, ${f2.off})`);
  ok(f2.of === -1, `6. (the second read out in the drift, in the galaxy's ruler: ${f2.of})`);
  // (Restated 2026-12-22: it "stays as it is" only with the true width off; with it on the world is drawn SUN times as far from its sun, and FATED's mark goes with it.)
  ok(f1.of === K0 && f1.own < 1e-9 && f1.out > 10, `6. and a point of the ruler's own system is where the picture draws it, widened (${f1.out.toFixed(1)} times as far from its sun; off by ${f1.own})`);
  ok(fn.of === K0 && fn.geared === true && fn.stayed < 1e-9 && fn.own < 1e-9, `6. with the true width off it stays as it is (${fn.stayed}, ${fn.own})`);
  ok(f0.moved === 0 && f0.off === 0, `6. GEAR OFF: FATED's frame moves nothing (${f0.off})`);
}

/* ------------------------------------------------------------------ 7. a crash's mark */
{
  SR.trueSun(true);
  SR.trueMoons(true);
  /** Into it, one of its worlds struck, and a second of marks. */
  const strike = () => {
  const galaxy = visitAt(true, K0, 0, 'system');
  state.crashes = 'all';
  const home = sunOf(galaxy, K0);
  const last = galaxy.systems[K0].planets.length - 1;
  const orbit = U.placeOnOrbit(galaxy.systems[K0].planets[last], ST.simTime(galaxy), { x: 0, y: 0, z: 0 });
  const met = { x: home.x + orbit.x, y: home.y + orbit.y, z: home.z + orbit.z };
  const body = PW.addFree(galaxy.sb, PW.PLANET, met, { x: 0, y: 0, z: 0 }, 1e-9, 0.1, 0.4, 0);
  ok(typeof galaxy.sb.onCrash === 'function', '7. (the galaxy writes its crashes down)');
  galaxy.sb.onCrash({ t: ST.simTime(galaxy), ...met, a: { kind: PW.PLANET, m: 1e-3, body: null, system: K0, planet: last }, b: { kind: PW.PLANET, m: 1e-9, body, system: -1, planet: -1 }, fast: true, outcome: 'shattered', lumps: [] });
  // (A mark comes up over a moment of the real clock: a second of it.)
  const perf = S.CYCLICAL_CLOCK.perf;
  let ms = perf();
  let marks = [];
  S.CYCLICAL_CLOCK.perf = () => ms;
  for (let n = 0; n < 20; n += 1) {
    ms += 50;
    marks = engine.marks(state, v, live)?.marks ?? marks;
  }
  S.CYCLICAL_CLOCK.perf = perf;
  const world = ST.planetPlace(galaxy, K0, last, { x: 0, y: 0, z: 0 });
  const drawn = U.project(galaxy.camera, world.x, world.y, world.z, galaxy.w, galaxy.h, { sx: 0, sy: 0, depth: 0 });
  const compact = U.project(galaxy.camera, met.x, met.y, met.z, galaxy.w, galaxy.h, { sx: 0, sy: 0, depth: 0 });
  const mark = marks.find((m) => !m.soon && m.key.startsWith('c'));
  return { marks, mark, drawn, compact, stage: state.phase.place.stage };
  };
  // (THE OPENING FROM INSIDE, 2026-12-24: a galaxy not lit yet has nothing in it to crash, and no marks. This spiral is not lit at 0.3, where the check stands: so there
  // the crash is held to show none, and its mark is asked for later in the same cycle, when it is lit.)
  const early = strike();
  ok(early.stage === 'unlit' && early.marks.length === 0, `7. before it lights (${early.stage}) a crash has no mark (${early.marks.length})`);
  S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * LENGTH + Math.round(0.45 * LENGTH);
  step(5);
  const { marks, mark, drawn, compact, stage } = strike();
  ok(stage !== 'unlit' && stage !== 'swallowed', `7. (and at 0.45 it is lit: ${stage})`);
  say(`crash mark: ${JSON.stringify(marks.map((m) => [m.key, m.x, m.y]))}; drawn ${JSON.stringify(drawn)}; compact ${JSON.stringify(compact)}`);
  ok(Math.hypot(drawn.sx - compact.sx, drawn.sy - compact.sy) > 10, '7. (the world is drawn well away from its compact place)');
  ok(mark !== undefined && Math.hypot(mark.x - drawn.sx, mark.y - drawn.sy) < 1, `7. A CRASH'S MARK is over the world it struck, where it is drawn (${mark?.x}, ${mark?.y}; the world at ${drawn.sx.toFixed(2)}, ${drawn.sy.toFixed(2)})`);
}

SR.gearStars(false);
process.stdout.write(`check-cyclical-g1-hooks: ${passed} claims passed\n`);
