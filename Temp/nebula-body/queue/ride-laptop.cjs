#!/usr/bin/env node
/*
 * GALAXIES MEET, ridden from end to end, for the laptop: MEET.on against off IN THE SAME TREE, DOT SIZE 5 (384 x 216), at CYCLE 10's pace, sixty pictures a second.
 *   node Temp/galaxies-meet-map/ride-laptop.cjs [--cell 5] [--hour 414] [--pick 5]
 * Four parts: the map at rest with the meeting's mark on it; the click and the flight there; the ride to its end; the way out by ESC (the first lets go, the second goes home).
 * The two take turns, 30 pictures each, at the same moments, and the switched-off one looks through the very camera the ride has (it has no lens, so it sees the two smaller).
 * The engine alone, in Node, one step and one picture a sixtieth of a second: a browser adds its own copying. Middle, one in twenty, the worst single one, and how many over 16.7 ms.
 */
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : Number(argv[i + 1]); };
const cell = opt('--cell', 5), hour = opt('--hour', 414), pick = opt('--pick', 5), W = Math.ceil(1920 / cell), H = Math.ceil(1080 / cell), LEN = 600_000;
const ts = require('typescript');
function loader() {
  const cache = new Map();
  const load = (file) => {
    if (cache.has(file)) return cache.get(file).exports;
    const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, mod = { exports: {} };
    cache.set(file, mod);
    const req = (spec) => { if (!spec.startsWith('.')) return require(spec); const base = path.resolve(path.dirname(file), spec); return load([`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((f) => fs.existsSync(f))); };
    new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
    return mod.exports;
  };
  return (rel) => load(path.join(ROOT, 'app', 'lib', 'backdrops', ...rel.split('/')));
}
function side(on) {
  const L = loader(), [E, S, O, C, M] = ['engine.ts', 'cyclical/sim.ts', 'cyclical/dive.ts', 'cyclical/cycle.ts', 'cyclical/pair-map.ts'].map(L);
  M.MEET.on = on;
  S.AUTO.on = false;
  const start = C.CYCLE_EPOCH + hour * LEN, me = { S, O, M, start, now: start };
  S.CYCLICAL_CLOCK.now = () => me.now;
  const v = L('knobs.ts').parseValues(L('cyclical/def.ts').CYCLICAL_DEF, { cell, detail: 'high', readout: 'off', minutes: 10 });
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5, ground: E.pixel(26, 21, 37), still: false };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)])), px = new Uint32Array(W * H);
  me.now = start + 0.85 * LEN;
  const state = O.omegaEngine.init(env, v), c = state.cosmos;
  O.omegaEngine.step(state, v, env);
  me.meets = on ? M.pairsAt(c).list : null;
  me.look = (cam) => { c.root.cam = { ...cam }; c.root.camTo = { ...cam }; c.root.lag = 0; };
  me.camFor = (dot, z, x, y) => S.camForDot(c, dot, z, x, y, env);
  me.step = () => O.omegaEngine.step(state, v, env);
  me.picture = (now, cam) => { me.now = now; const t = performance.now(); me.step(); if (cam) me.look(cam); O.omegaEngine.render(state, v, px, palette, env); return performance.now() - t; };
  return Object.assign(me, { c, state, v, env, act: (a) => O.omegaEngine.action(state, a, v, env) });
}
const at = (a, q) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * q))]; };
const on = side(true), off = side(false), meet = on.meets[pick], { pass1, pass2, meet: one } = meet.plan.swing.moments, secs = (meet.m.len * LEN) / 1000;
console.log(`${os.cpus()[0].model}; ${W} x ${H}; hour ${hour}, meeting ${pick}: ${secs.toFixed(0)} s from first touch to one galaxy at CYCLE 10; first pass ${pass1.toFixed(2)}, second ${pass2.toFixed(2)}, one ${one.toFixed(2)}`);
const parts = new Map(), worst = new Map();
let now = on.start + (meet.m.start + 0.01 * meet.m.len) * LEN;
const share = () => ((now - on.start) / LEN - meet.m.start) / meet.m.len;
/** Pictures of a part, in turns of 30; `name` may change as the event goes on; ends when `enough` says so. */
function run(name, count, enough = () => false) {
  for (let k = 0; k < count && !enough(); ) {
    const n = Math.min(30, count - k), from = now, cams = [], names = [];
    for (let q = 0; q < n; q += 1) {
      now += 1000 / 60;
      const part = typeof name === 'function' ? name() : name, took = on.picture(now);
      cams.push({ ...on.c.root.cam });
      names.push(part);
      if (part === null) continue;
      const p = parts.get(part) ?? parts.set(part, { on: [], off: [] }).get(part);
      p.on.push(took);
      if (took > (worst.get(part)?.took ?? 0)) worst.set(part, { took, f: share(), grains: meet.pair !== null });
    }
    for (let q = 0; q < n; q += 1) { const took = off.picture(from + ((q + 1) * 1000) / 60, cams[q]); if (names[q] !== null) parts.get(names[q]).off.push(took); }
    k += n;
  }
}
// The map as one looks at it, the mark a little aside of the middle; first some pictures to get warm, which are not counted.
on.now = now;
on.step();
const rest = on.camFor(meet.host, 3.4, W * 0.62, H * 0.35);
on.look(rest);
run(() => null, 240);
run('1 map at rest, its mark on it', 240);
const mark = on.M.marksShown(on.c).find((m) => m.meet === meet);
if (mark === undefined) throw new Error('no mark on the map: nothing to click');
const p = { x: mark.x + mark.r * 0.7, y: mark.y + mark.r * 0.5 };
on.env.pointer = { ...p, down: true };
on.O.omegaEngine.press(on.state, p.x, p.y, on.v, on.env, false);
run('2 the flight there', 3);
on.env.pointer = { ...p, down: false };
run('2 the flight there', 2);
if (on.M.riding(on.c) !== meet) throw new Error('the click did not start the ride');
run('2 the flight there', 300);
on.env.pointer = null;
if (meet.pair === null) console.log('(its grains were not made yet when the flight was over)');
const rideOver = () => on.M.riding(on.c) !== meet;
const stage = () => { const f = share(); return f < pass1 - 0.04 ? '3a ride: the approach' : f < pass2 - 0.04 ? '3b ride: first pass, and out again' : f < 0.79 ? '3c ride: SECOND PASS AND FUSION' : '3d ride: one galaxy, tails come home'; };
run(stage, 60 * 200, () => rideOver() || share() > 1.27);
const lens = on.M.lensOf(on.c);
if (rideOver()) console.log(`(the ride ended by itself at ${share().toFixed(2)})`);
on.act('wide');
run('4 out by ESC: let go', 120);
on.act('wide');
run('4 out by ESC: home', 180);
console.log(`the lens as ESC came: ${lens.toFixed(2)}; after: ${on.M.lensOf(on.c).toFixed(2)}; the ride is ${on.M.riding(on.c) === null ? 'over' : 'STILL ON'}`);
const said = (a) => ({ 'middle': at(a, 0.5).toFixed(1), 'one in 20': at(a, 0.95).toFixed(1), worst: at(a, 1).toFixed(1), 'over 16.7': `${a.filter((x) => x > 16.7).length} of ${a.length}` });
for (const [name, q] of parts) { const a = said(q.on), b = said(q.off), w = worst.get(name); console.log(`GOT ${name.padEnd(38)} ON ${a.middle} / ${a['one in 20']} / worst ${a.worst} (over: ${a['over 16.7']})   OFF ${b.middle} / ${b['one in 20']} / worst ${b.worst} (over: ${b['over 16.7']})   worst at ${w.f.toFixed(2)}${w.grains ? '' : ', grains not made'}`); }
process.exit(0);
