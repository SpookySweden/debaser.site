/**
 * FATED CRASHES, F2: the marks (app/lib/backdrops/cyclical/fated-live.ts `fatedMarks`, `redOn`, `fatedWeight`; the words in
 * app/lib/backdrops/marks.ts `fatedWords`), on a seeded giant galaxy of this check's own (FATED-CRASHES.md, F2):
 *   - at a share with more than 8 behind it, the purple marks are exactly the latest 8 events behind it, and the red ones
 *     exactly those within 10 minutes of the clock (none farther ahead), whether any system is in sight or not;
 *   - each mark sits on its body where it is now (a world that has fallen, on its sun), within 2 px on the screen;
 *   - dragging the clock back past an event takes its purple mark away;
 *   - one this reader stopped has no red mark, and its purple one says so; a comet that struck here is left to the galaxy's
 *     own crash record (no second mark);
 *   - the clock at x1 keeps the red marks; x20 (SANDBOX) or dragged back takes them away, until a second after;
 *   - the weights (comet 0.3, fast 0.45, ring 0.6, fall 0.8) and the words `FATED · IN 4:12 (252 DAYS)`, ticking on.
 * Plants (FATED_MARKS_PLANT=name, or --plants): each must fail.
 * Run: node Temp/check-omega-fated-marks.cjs [--plants]
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ts = require('typescript');

const OUT = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const LIVE_TS = path.join(OUT, 'cyclical/fated-live.ts');
const MARKS_TS = path.join(OUT, 'marks.ts');
const PLANTS = {
  'all-past': [LIVE_TS, 'behind.slice(Math.max(0, behind.length - MARKS_PAST))', 'behind'],
  'red-far-ahead': [LIVE_TS, 'const ahead = MARKS_AHEAD / Math.max(1, minutes);', 'const ahead = (MARKS_AHEAD * 3) / Math.max(1, minutes);'],
  'red-while-stopped': [LIVE_TS, 'e.at - s <= ahead && !live.stopped.has(e.id)) chosen.push(e);', 'e.at - s <= ahead) chosen.push(e);'],
  'struck-marked-twice': [LIVE_TS, '.filter((e) => !live.struck.has(e.id));', ';'],
  'fallen-mark-lost': [LIVE_TS, '    if (targetOf(sky, e, target) < 0) centreOf(sky.sb, system, e.system, target);', '    if (targetOf(sky, e, target) < 0) continue;'],
  'mark-at-old-place': [LIVE_TS, 'placeOnOrbit(planet, sky.time(), at);\n  [out.x, out.y, out.z] = [out.x + at.x', 'placeOnOrbit(planet, 0, at);\n  [out.x, out.y, out.z] = [out.x + at.x'],
  'red-at-any-speed': [LIVE_TS, '  return real >= clock.off;', '  return true;'],
  'marks-only-in-sight': [LIVE_TS, '  for (const e of chosen) {\n    const system = sky.systems[e.system];', '  for (const e of chosen.filter((x) => live.flown.has(x.id))) {\n    const system = sky.systems[e.system];'],
  'words-not-ticking': [MARKS_TS, '  const left = f.left - since;', '  const left = f.left;'],
  'no-cap': [path.join(OUT, 'cyclical/fated.ts'), 'if (out.length === 0 || e.at - out[out.length - 1].at >= gap) out.push(e);', 'out.push(e);'],
  'cap-not-renewed': [LIVE_TS, 'if (minutes !== live.cappedFor) [live.events', 'if (Number.isNaN(live.cappedFor)) [live.events'],
  'no-lasting-weight': [LIVE_TS, ": e.kind === 'ring' ? 0.6 : 0.8);", ": e.kind === 'ring' ? 0.3 : 0.5);"],
  'red-by-table-weight': [LIVE_TS, '(coming ? FATED_COMING_WEIGHT : fatedWeight(e))', 'fatedWeight(e)'],
};
const plant = process.env.FATED_MARKS_PLANT;

if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, FATED_MARKS_PLANT: name }, encoding: 'utf8' });
    const caught = run.status !== 0;
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 170)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const cache = new Map();
function resolveTs(from, spec) {
  const base = path.resolve(path.dirname(from), spec);
  for (const f of [base + '.ts', path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f;
  throw new Error(`cannot resolve ${spec} from ${from}`);
}
function loadTs(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (plant !== undefined && PLANTS[plant][0] === file) {
    const [, from, to] = PLANTS[plant];
    assert.ok(code.includes(from), `plant text found: ${plant}`);
    code = code.replace(from, to);
  }
  const js = ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const req = (spec) => (spec.startsWith('.') ? loadTs(resolveTs(file, spec)) : require(spec));
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const P = loadTs(path.join(OUT, 'starfieldplus/powers.ts'));
const U = loadTs(path.join(OUT, 'starfieldplus/universe.ts'));
const F = loadTs(path.join(OUT, 'cyclical/fated.ts'));
const L = loadTs(LIVE_TS);
const M = loadTs(MARKS_TS);

let claims = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  claims += 1;
};

const MINUTES = 60;
const W = 320;
const H = 200;
const FATE = { ignite: 0, tau: 0.9, swallow: Number.NaN };
// The cycle: the first from 3 whose list (as it plays at CYCLE 60) is full and has a fall (each event its own stream since
// 2026-12-12, so the list for a cycle is not the one it was).
const CYCLE_N = (() => {
  const systems = U.makeUniverse(4242).slice(0, 320);
  for (let n = 3; n < 60; n += 1) {
    const played = F.cappedOf(F.fatedOf(4242, n, 'giant', systems, FATE), MINUTES);
    if (played.length > 12 && played.some((e) => e.kind === 'fall')) return n;
  }
  return 3;
})();
const memoryStore = (list = []) => ({ list, load: (done) => done([...list]), save: (more) => list.push(...more) });

/** A giant galaxy of 320 systems with its fate, its clock at share `s` (the galaxy's own time `t`), stepped once with nobody in sight. */
function galaxyAt(s, { t = 500, store = memoryStore(), before } = {}) {
  const systems = U.makeUniverse(4242).slice(0, 320);
  const sb = P.newSandbox();
  const sky = { systems, sb, time: () => t };
  const events = F.fatedOf(4242, CYCLE_N, 'giant', systems, FATE);
  const live = L.newFatedLive(4242, CYCLE_N, events, systems, store);
  before?.(live);
  L.fatedStep(live, sky, s, MINUTES, { near: () => false, pointer: null, camera: U.newCamera(), w: W, h: H, random: U.seeded(3) });
  return { systems, sb, sky, events, live, t };
}
const ids = (list) => list.map((m) => m.event.id).sort().join(',');
const events0 = galaxyAt(0).live.events;
const lasting = events0.filter((e) => e.kind === 'fall');
ok(events0.length > 12 && lasting.length >= 1, `the seeded giant galaxy has a full list and a fall (${events0.length} events, ${lasting.length} falls)`);
// A share with more than 8 behind it, and one coming within 10 minutes.
const k = events0.findIndex((e, i) => i >= 9 && events0[i + 1] !== undefined && events0[i + 1].at - e.at > 2 / MINUTES);
const S = events0[k].at + 1 / MINUTES;
const next = events0.filter((e) => e.at > S);
{
  const g = galaxyAt(S);
  const marks = L.fatedMarks(g.live, g.sky, S, MINUTES, true);
  const past = marks.filter((m) => m.left <= 0);
  const red = marks.filter((m) => m.left > 0);
  const behind = g.live.events.filter((e) => e.at <= S);
  // (SECOND SUNS: one that is still there keeps its mark, however many have come since.)
  const still = past.filter((m) => m.there).map((m) => m.event);
  const want = [...new Set([...behind.slice(-8), ...still])].map((e) => e.id).sort().join(',');
  ok(behind.length > 8 && still.length <= 3 && ids(past) === want, `purple: exactly the latest 8 of the ${behind.length} behind the clock${still.length > 0 ? ' and the second suns still there' : ''}, though nothing is in sight`);
  const within = g.live.events.filter((e) => e.at > S && e.at - S <= 10 / MINUTES);
  ok(ids(red) === within.map((e) => e.id).sort().join(','), `red: exactly the ${within.length} within 10 minutes of the clock`);
  ok(red.every((m) => m.left > 0 && m.left <= 600), 'none farther ahead');
  // The place: on its body now, within 2 px, from a camera looking at each.
  let worst = 0;
  for (const m of marks) {
    const e = m.event;
    const c = P.centreOf(g.sb, g.systems[e.system], e.system, { x: 0, y: 0, z: 0 });
    const planet = g.systems[e.system].planets[e.planet];
    const body = e.planet >= 0 && planet.gone !== true ? U.placeOnOrbit(planet, g.t, { x: 0, y: 0, z: 0 }) : { x: 0, y: 0, z: 0 };
    const at = { x: c.x + body.x, y: c.y + body.y, z: c.z + body.z };
    // (V4c: a SPIKE's comet is aimed at its moon, so its mark is on that moon.)
    const moon = e.kind === 'spike' && e.planet >= 0 && planet.gone !== true ? planet.moons[e.moon] : undefined;
    if (moon !== undefined) {
      const m = U.placeOnOrbit(moon, g.t, { x: 0, y: 0, z: 0 });
      [at.x, at.y, at.z] = [at.x + m.x, at.y + m.y, at.z + m.z];
    }
    // (SECOND SUNS: one that is there has its mark on it: where its system's last sun is.)
    if (m.there) {
      const sun = U.placeOnOrbit(g.systems[e.system].companions.at(-1).orbit, g.t, { x: 0, y: 0, z: 0 });
      [at.x, at.y, at.z] = [c.x + sun.x, c.y + sun.y, c.z + sun.z];
    }
    const camera = { ...U.newCamera(), x: at.x, y: at.y + 2, z: at.z - 40 };
    U.aimCamera(camera);
    const [p, q] = [U.project(camera, m.x, m.y, m.z, W, H, { sx: 0, sy: 0, depth: 0 }), U.project(camera, at.x, at.y, at.z, W, H, { sx: 0, sy: 0, depth: 0 })];
    worst = Math.max(worst, Math.hypot(p.sx - q.sx, p.sy - q.sy));
  }
  ok(worst <= 2, `each mark sits on its body as it is now (a fallen world's on its sun), within 2 px (worst ${worst.toFixed(3)})`);
  // Dragged back past the latest one behind: its purple mark goes.
  const last = behind[behind.length - 1];
  const back = L.fatedMarks(g.live, g.sky, last.at - 1 / (MINUTES * 60), MINUTES, true);
  ok(!back.some((m) => m.event.id === last.id && m.left <= 0), 'dragged back past an event, its purple mark is gone');
  // A red one with the clock going fast: none.
  ok(L.fatedMarks(g.live, g.sky, S, MINUTES, false).every((m) => m.left <= 0), 'with the clock going fast, no red marks');
}
// A world that has fallen: its mark on its sun.
{
  const fall = lasting[0];
  const g = galaxyAt(fall.at + 0.5 / MINUTES);
  const m = L.fatedMarks(g.live, g.sky, fall.at + 0.5 / MINUTES, MINUTES, true).find((x) => x.event.id === fall.id);
  const sun = P.centreOf(g.sb, g.systems[fall.system], fall.system, { x: 0, y: 0, z: 0 });
  ok(m !== undefined && Math.hypot(m.x - sun.x, m.y - sun.y, m.z - sun.z) < 1e-9 && g.systems[fall.system].planets[fall.planet].gone === true, 'a world gone into its sun: its purple mark on the sun');
}
// Stopped and struck.
{
  const coming = next[0];
  const store = memoryStore([Number(coming.id.split('.')[2]) * 4 + L.STOPPED.stopped]);
  const g = galaxyAt(S, { store });
  const marks = L.fatedMarks(g.live, g.sky, S, MINUTES, true);
  ok(coming.at - S <= 10 / MINUTES && !marks.some((m) => m.event.id === coming.id), 'one this reader stopped has no red mark');
  const after = L.fatedMarks(g.live, g.sky, coming.at + 1 / MINUTES, MINUTES, true).find((m) => m.event.id === coming.id);
  ok(after !== undefined && after.stopped === L.STOPPED.stopped, 'and its purple one knows it was stopped');
  const words = M.fatedWords({ what: F.whatWords(coming, g.systems, true), left: after.left, stopped: after.stopped }, 0);
  ok(words.includes('YOU STOPPED IT'), `its words say YOU STOPPED IT (${words.join(' / ')})`);
  const comet = g.live.events.filter((e) => e.at <= S && e.kind === 'comet').pop();
  const struck = galaxyAt(S, { before: (live) => live.struck.add(comet.id) });
  ok(!L.fatedMarks(struck.live, struck.sky, S, MINUTES, true).some((m) => m.event.id === comet.id), 'a comet that struck here is left to the crash record: no second mark');
}
// The red marks and the clock's speed.
{
  const clock = { s: 0.2, real: 0, off: 0 };
  const sec = 1 / (MINUTES * 60);
  let on = true;
  for (let i = 1; i <= 60; i += 1) on = on && L.redOn(clock, 0.2 + i * sec / 60, MINUTES, (i * 1000) / 60);
  ok(on, 'the clock at x1: red marks');
  ok(!L.redOn(clock, clock.s + 20 * sec / 60, MINUTES, clock.real + 1000 / 60), 'at x20 (SANDBOX): none');
  let back = clock.real;
  for (let i = 1; i < 55; i += 1) L.redOn(clock, clock.s + sec / 60, MINUTES, (back += 1000 / 60));
  ok(!L.redOn(clock, clock.s + sec / 60, MINUTES, (back += 1000 / 60)), 'and none for a second after it slows');
  for (let i = 1; i < 10; i += 1) L.redOn(clock, clock.s + sec / 60, MINUTES, (back += 1000 / 60));
  ok(L.redOn(clock, clock.s + sec / 60, MINUTES, (back += 1000 / 60)), 'then back');
  ok(!L.redOn(clock, clock.s - 30 * sec, MINUTES, (back += 1000 / 60)), 'dragged back: none');
}
// Weights and words.
{
  const e = (kind, fast) => ({ kind, fast });
  ok(L.fatedWeight(e('comet', false)) === 0.3 && Math.abs(L.fatedWeight(e('comet', true)) - 0.45) < 1e-12 && L.fatedWeight(e('ring', false)) === 0.6 && L.fatedWeight(e('fall', false)) === 0.8, 'weights: a comet 0.3 (fast 0.45), a ring 0.6, a fall 0.8 (a lasting change 0.3 more)');
  // Every red one shows under X7 SMART, however busy its place (drive 28: a slow comet 43 s off in a system crowded 0.39 had
  // none); a past one in the busiest place gives way, as X7's own do.
  const X = loadTs(path.join(OUT, 'cyclical/crash-log.ts'));
  const cand = (key, kind, soon, system) => ({ key, soon, weight: L.fatedMarkWeight(e(kind, false), soon), x: 0, y: 0, z: 0, system, who: [key, `s${system}`], made: [], t: 0, words: ['FATED', 'X'], fast: false, outcome: 'merged', n: 0 });
  const cands = [cand('fated:a', 'comet', true, 0), cand('fated:b', 'ring', true, 1), cand('fated:c', 'comet', false, 2)]; // (X7 keeps its room of one a system in the busiest places)
  for (const crowd of [0, 0.39, 1]) {
    const shown = X.showOf(cands, { mode: 'smart', now: 0, dt: 1, real: 0, crowd: () => crowd, looked: [], memory: new Map() }).map((m) => m.key);
    ok(shown.includes('fated:a') && shown.includes('fated:b'), `SMART, a place crowded ${crowd}: every red FATED mark shows (${shown.join(', ') || 'none'})`);
    if (crowd === 1) ok(!shown.includes('fated:c'), 'and a past slow comet there gives way');
  }
  const f = { what: 'A COMET INTO TOVUM-29 III', left: 252, stopped: -1 };
  ok(M.fatedWords(f, 0).join(' / ') === 'FATED · IN 4:12 (252 DAYS) / A COMET INTO TOVUM-29 III', `words: ${M.fatedWords(f, 0).join(' / ')}`);
  ok(M.fatedWords(f, 2)[0] === 'FATED · IN 4:10 (250 DAYS)', `ticking on: ${M.fatedWords(f, 2)[0]}`);
  ok(M.fatedWords({ ...f, left: -3725 }, 0)[0] === 'FATED · 1:02:05 AGO (3725 DAYS)', `past: ${M.fatedWords({ ...f, left: -3725 }, 0)[0]}`);
  ok(M.fatedWords({ ...f, stopped: 1 }, 0)[2] === 'SPARED, IT WAS ALREADY YOURS', 'spared');
  // SANDBOX slower than 1 HOUR/S: the world time until it, in words, never the shared clock's countdown or a wall of digits.
  const year = 365.25 * 86_400;
  ok(M.fatedWords({ ...f, world: 340e6 * year }, 0)[0] === 'FATED · IN 340 MILLION YEARS', `slow: ${M.fatedWords({ ...f, world: 340e6 * year }, 0)[0]}`);
  ok(M.fatedWords({ ...f, left: -3, world: -5 * 3600 }, 0)[0] === 'FATED · 5 H 0 MIN AGO', `slow, past: ${M.fatedWords({ ...f, left: -3, world: -5 * 3600 }, 0)[0]}`);
  const web = { left: 60, years: 1.2e9, knot: 'THE KNOT', kind: 'SPIRAL' };
  ok(M.webWords(web, 0, true)[0] === 'IN 1 BILLION YEARS' && M.webWords(web, 0)[0].startsWith('IN 1:00'), `slow, on the web: ${M.webWords(web, 0, true)[0]}`);
}

// The cap: never nearer than two minutes of the clock apart, at any CYCLE; the same for every reader at that CYCLE.
{
  const all = F.fatedOf(4242, CYCLE_N, 'giant', U.makeUniverse(4242).slice(0, 320), FATE);
  for (const minutes of [10, 20, 60]) {
    const kept = F.cappedOf(all, minutes);
    const gaps = kept.slice(1).map((e, i) => (e.at - kept[i].at) * minutes);
    ok(gaps.every((g) => g >= 2 - 1e-9), `CYCLE ${minutes}: the ${kept.length} of ${all.length} that play are at least 2 minutes of the clock apart (least ${Math.min(...gaps).toFixed(2)})`);
    ok(JSON.stringify(F.cappedOf(all, minutes)) === JSON.stringify(kept) && kept.every((e) => all.includes(e)), `CYCLE ${minutes}: the same list every time, taken from the whole`);
  }
  ok(F.cappedOf(all, 10).length < F.cappedOf(all, 60).length, 'a short cycle plays fewer');
  const g = galaxyAt(0.5);
  ok(g.live.events.length === F.cappedOf(all, MINUTES).length, 'the live galaxy plays the capped list');
  L.fatedStep(g.live, g.sky, 0.5, 10, { near: () => false, pointer: null, camera: U.newCamera(), w: W, h: H, random: U.seeded(3) });
  ok(g.live.events.length === F.cappedOf(all, 10).length, 'and the CYCLE turned to 10, the list for 10');
}

console.log(`FATED F2 marks: ${claims} claims held`);
