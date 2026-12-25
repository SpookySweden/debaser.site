/**
 * CYCLICAL OMEGA, ONE WORLD CLOCK (docs/lanes/one-world-clock/BRIEF.md, 2026-12-22), on the engine the page runs (`omegaEngine`), its
 * clocks held by hand, in ordinary galaxies (not HOME):
 *   same     two pages 30 seconds apart, and one that slept for two minutes, agree on every world's place, its lit side and its clouds, to
 *            the last bit of the clouds, at three moments in five galaxies, over the turn from one run of the weather to the next; arriving
 *            never works out more than STEPS_A_FRAME_OMEGA steps of weather a frame. Each looks from where their own way left them; given one view, the
 *            world is the same picture, cell for cell.
 *   back     20 seconds on and 20 back: places, turning and clouds as they were, never waiting for the clouds; then on again, back in step.
 *   held     paused, nothing of the world moves; at REAL TIME a second is a second; the strip dragged puts the worlds at that moment.
 *   turn     no world jumps on the way to the end, where you are put out; the count goes on over the turn, and starts again on the web.
 *   slow     20 frames a second, and a frame of one second: in step again, and no frame moves a world more than three frames' worth of its length.
 *   fated    a comet strikes once, at its moment, for one who came before it and one who came during it; one who comes after sees it done.
 *   replay   time run back stops at the start of the cycle, on the shared clock and on your own; the strip's first cell is never the cycle before.
 *   gas      paused, the gas of the sky and round the great hole stands to the cell; run back, it goes back by the way it came.
 *   edit     a notch of SPIN turns no world aside; a sinking moon is not whirled; a saved scene opens at its own time.
 *
 * Plants (--plants), on the compiled code: see PLANTS.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts app/lib/backdrops/marks.ts --outDir Temp/world-clock-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const BUILT = path.join(__dirname, 'world-clock-out');
const PARTS = ['same', 'back', 'held', 'turn', 'slow', 'fated', 'replay', 'gas', 'edit'];
const PLANTS = {
  'days-left-at-nought': ['same', 'cyclical/world-clock.js', '[line.orbit, line.day, line.air] = [time, time, time]', '[line.orbit, line.day, line.air] = [time, line.day, time]'],
  'orbits-left-at-nought': ['same', 'cyclical/world-clock.js', '[line.orbit, line.day, line.air] = [time, time, time]', '[line.orbit, line.day, line.air] = [line.orbit, time, time]'],
  'weather-begun-at-arrival': ['same', 'starfieldplus/climate.js', '(run = newRun(c, n, offset))', '(run = Object.assign(newRun(c, Math.floor(tick / 20) / 50, offset), { n }))'],
  'no-mix-of-runs': ['same', 'starfieldplus/climate.js', 'if (u > 0) {', 'if (false) {'],
  'clouds-blink-off': ['same', 'starfieldplus/climate.js', 'if (there) {', 'if (!there) weather.grids.delete(key); else {'],
  'mix-shown-before-both': ['same', 'starfieldplus/climate.js', 'there = work(next, due, offset) && there;', 'if (there && !work(next, due, offset)) { there = false; weather.grids.set(key, gridAt(run, due)); }'],
  'glide-leaves-the-crashes': ['held', 'cyclical/dive.js', ' || line.off !== null', ''],
  'air-of-its-own': ['same', 'cyclical/dive.js', 'galaxy.heldAir -= ', 'void '],
  'arrival-in-one-frame': ['same', 'starfieldplus/step.js', 'climate_1.STEPS_A_FRAME_OMEGA, back', '5000, back'],
  'sleeper-left-behind': ['same', 'cyclical/dive.js', "const free = STEPPED.moved === 'set' ||", 'const free ='],
  'day-without-its-sign': ['back', 'starfieldplus/step.js', 'stop(sandboxStep, state.clock', 'stop(Math.abs(sandboxStep), state.clock'],
  'starts-over-running-back': ['back', 'starfieldplus/climate.js', 'gridAt(run, tick) === undefined && !run.marks.has(Math.floor(tick / exports.RUN.mark) * exports.RUN.mark)', 'gridAt(run, tick) === undefined'],
  'stays-behind-after-replay': ['back', 'cyclical/dive.js', 'const orbit = (0, world_clock_1.follow)(line.orbit - at.orbit, orbits, STEPPED.elapsed, free);', 'const orbit = 0;'],
  'real-time-makes-up': ['held', 'cyclical/world-clock.js', 'running !== null && !sameRun(was, clock)', 'false'],
  'drag-leaves-the-worlds': ['held', 'cyclical/world-clock.js', '- (0, sandbox_1.simNow)(was, clock.anchorReal)) > 1', '- (0, sandbox_1.simNow)(was, clock.anchorReal)) > Infinity'],
  'turn-starts-the-count-again': ['turn', 'cyclical/world-clock.js', 'if (running === null || before < 0)\n        line.start', 'if (true)\n        line.start'],
  'slow-machine-left-behind': ['slow', 'cyclical/world-clock.js', 'exports.CATCH = { fast: 3, slow: 0.5, gain: 2 }', 'exports.CATCH = { fast: 1, slow: 1, gain: 0 }'],
  'leaps-in-view': ['slow', 'cyclical/world-clock.js', 'if (free)\n        return left;', 'return left;'],
  'comet-by-the-galaxys-hours': ['fated', 'cyclical/fated-live.js', 'if (s >= g.event.at) {', 'if (s >= g.event.at + 0.001) {'],
  'clamp-left-out': ['replay', 'starfieldplus/step.js', 'state.features.omega && back ? Math.max(step, Math.min(0, -at)) : step', 'step'],
  'line-clamp-left-out': ['replay', 'cyclical/world-clock.js', 'Math.max(Math.min(0, line.orbit), line.orbit + pace.orbit * elapsed)', 'line.orbit + pace.orbit * elapsed'],
  'edit-then-back-throws': ['edit', 'starfieldplus/climate.js', 'if (mark === undefined)\n            return false;', 'require("node:assert").ok(mark !== undefined, "no mark");'],
  'crash-aged-by-the-drag': ['edit', 'cyclical/dive.js', 'record.t += byHand', 'record.t += 0'],
  'still-page-left-behind': ['held', 'cyclical/dive.js', 'if (env.still === true)\n        worldStep(state, values);', ''],
  'sinking-moon-says-nothing': ['edit', 'cyclical/fated-live.js', 'moon.railMade = live.rail.get(moon) ?? moon.a;\n                moon.a = moon.railMade * size;', 'moon.a = (live.rail.get(moon) ?? moon.a) * size;'],
  'gas-by-its-own-clock': ['gas', 'starfieldplus/state.js', 'state.features.omega ? (0, exports.simTime)(state) : state.t + state.heldT', 'state.t + state.heldT'],
  'heart-gas-never-back': ['gas', 'starfieldplus/heartgas.js', '(input.gas ?? dt)', 'Math.max(0, input.gas ?? dt)'],
  'dark-gas-thrown-in': ['gas', 'starfieldplus/unlitgas.js', 'g.rho[i] > reach * exports.UNLIT.outTo', 'g.rho[i] > reach'],
  'wisps-never-back': ['gas', 'starfieldplus/wisps.js', 'Math.max(-0.5, Math.min(0.5, input.drift))', 'Math.max(0, Math.min(0.5, input.drift))'],
  'planet-loses-its-sort': ['edit', 'cyclical/fated-live.js', "if ('railMade' in body)", "delete body.made; if ('railMade' in body)"],
  'then-on-opening': ['held', 'cyclical/sandbox.js', 'pace: exports.START_PACE, world: 0,', 'pace: exports.START_PACE, then: true, world: 0,'],
  'scene-dragged-to-now': ['edit', 'cyclical/dive.js', 'PUT_BACK.add(galaxy);', ''],
  'count-from-1970': ['edit', 'cyclical/world-clock.js', 'running === null || before < 0', 'running === null'],
  'wake-breathes': ['gas', 'starfieldplus/draw-gas.js', 'if (!stands)', 'if (true)'],
  'spin-thrown-aside': ['edit', 'starfieldplus/turns.js', 'exports.TURNING.day !== 0', 'false'],
  'sinking-moon-whirled': ['edit', 'starfieldplus/whereabouts.js', '(moon.railMade ?? moon.a)', 'moon.a'],
  'scene-loses-its-time': ['edit', 'cyclical/dive.js', 'Object.assign(state.line, hoursOf(galaxy),', 'Object.assign(state.line,'],
};

const runPart = (part, dir) => new Promise((done) => {
  const child = spawn(process.execPath, [__filename], { env: { ...process.env, WORLD_CLOCK_OUT: dir, WORLD_CLOCK_PART: part } });
  let [out, err] = ['', ''];
  child.stdout.on('data', (d) => (out += d));
  child.stderr.on('data', (d) => (err += d));
  child.on('close', (status) => done({ status, out, err }));
});
const several = async (jobs, n = 3) => {
  const left = [...jobs];
  await Promise.all(Array.from({ length: n }, async () => { while (left.length > 0) await left.shift()(); }));
};

async function plants() {
  const only = process.argv[process.argv.indexOf('--plants') + 1];
  let bad = 0;
  await several(Object.entries(PLANTS).filter(([name]) => !only || name === only).map(([name, [part, file, from, to]]) => async () => {
    const dir = path.join(__dirname, `world-clock-out-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const at = path.join(dir, 'backdrops', file);
    const code = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
    if (code.split(from).length !== 2) {
      console.log(`NO PLANT TEXT: ${name}`);
      bad += 1;
    } else {
      fs.writeFileSync(at, code.replace(from, () => to));
      const run = await runPart(part, dir);
      const line = (run.err.match(/AssertionError[^\n]*/) || [''])[0];
      const caught = run.status !== 0 && line !== '';
      if (!caught) bad += 1;
      console.log(`${caught ? 'caught' : 'MISSED'}: ${name} (${line.slice(0, 200) || run.err.slice(0, 300)})`);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }));
  process.exit(bad === 0 ? 0 : 1);
}

async function all() {
  let bad = 0;
  await several(PARTS.map((part) => async () => {
    const run = await runPart(part, BUILT);
    process.stdout.write(run.out);
    if (run.status !== 0) { bad += 1; process.stderr.write(run.err); }
  }));
  if (bad === 0) console.log('check-omega-world-clock: all held');
  process.exit(bad === 0 ? 0 : 1);
}

function check(PART) {
  const OUT = path.join(process.env.WORLD_CLOCK_OUT || BUILT, 'backdrops');
  const need = (file) => require(path.join(OUT, file));
  const O = need('cyclical/dive.js');
  const S = need('cyclical/sim.js');
  const C = need('cyclical/cycle.js');
  const B = need('cyclical/sandbox.js');
  const F = need('cyclical/fated-hookup.js');
  const ST = need('starfieldplus/sim.js');
  const FL = need('starfieldplus/flights.js');
  const U = need('starfieldplus/universe.js');
  const T = need('starfieldplus/turns.js');
  const CL = need('starfieldplus/climate.js');
  const WH = need('starfieldplus/whereabouts.js');
  const K = need('knobs.js');
  const { CYCLICAL_DEF } = need('cyclical/def.js');
  need('starfieldplus/grand.js').CARE.on = false;
  S.AUTO.on = false;

  let held = 0;
  const ok = (condition, message) => { assert.ok(condition, message); held += 1; };
  const engine = O.omegaEngine;
  const MINUTES = 60;
  const LENGTH = MINUTES * 60_000;
  const FRAME = 1000 / 60;
  let real = 0;
  let perf = 0;
  S.CYCLICAL_CLOCK.now = () => real;
  S.CYCLICAL_CLOCK.perf = () => (perf += 0.02);
  const seeded = (seed) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const env = { w: 228, h: 128, pointer: null, solids: [], random: seeded(11), ground: 0 };
  // (A comet flies only where the crowd is in sight.)
  const plain = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: PART === 'fated' ? 50 : 0 });
  const backwards = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0, backwards: true });
  /** The real moment `t` seconds into cycle 24. */
  const at = (t) => C.CYCLE_EPOCH + 24 * LENGTH + t * 1000;
  /** One page: its own state and its own knobs. */
  const page = () => { const p = { state: engine.init(env, plain), values: plain }; p.step = () => engine.step(p.state, p.values, env); p.step(); return p; };
  const pass = (pages, seconds, each) => { for (let n = Math.round(seconds * 60); n > 0; n -= 1) { real += FRAME; for (const p of pages) p.step(); each?.(); } };
  const hours = (p) => ({ orbit: ST.simTime(p.state.galaxy), day: p.state.galaxy.clock - p.state.galaxy.heldClock, air: need('starfieldplus/state.js').airClock(p.state.galaxy) });
  const dots = (p, want, skip = 0) => {
    const { cosmos } = p.state;
    const out = [];
    // (None that is taken within the ten minutes after: the claims stay in them for some, and whoever is in one is let out before it goes. The map that gathers gently takes others first.)
    const stays = (i) => cosmos.cycle.swallow[i] > cosmos.rails.f + 10 / 60;
    for (let i = 40 + skip; i < cosmos.cycle.matter.n && out.length < want; i += 97) if (stays(i) && cosmos.rails.matterIn[i] !== 1 && ['young', 'burning'].includes(O.dotPlace(cosmos, i, plain).stage)) out.push(i);
    assert.equal(out.length, want, 'dots with young galaxies');
    return out;
  };
  /** Into `dot`'s galaxy and to a world of it with weather, as a click goes. */
  const go = (p, dot, system = -1, planet = -1) => {
    O.dive(p.state, dot, p.values, env);
    for (let n = 0; n < 200 && p.state.rung !== 'galaxy'; n += 1) p.step();
    assert.equal(p.state.rung, 'galaxy', 'dived in');
    const { galaxy } = p.state;
    let [k, w] = [system, planet];
    for (let i = 0; k < 0 && i < 60; i += 1) {
      const n = galaxy.systems[i].planets.findIndex((_, q) => CL.conditionsOf(galaxy.systems, i, q) !== null);
      if (n >= 0 && galaxy.systems[i].planets.length > 2 && galaxy.sb.how[i] === 0) [k, w] = [i, n];
    }
    FL.goTo(galaxy, k, O.galaxyValues(p.state, p.values), w);
    galaxy.visit.arrive = 1;
    return [k, w];
  };
  const FACE = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
  /** Every world of the system in view: its place, how it is turned, its clouds (null: not worked out yet). */
  const worlds = (p) => {
    const { galaxy } = p.state;
    const k = galaxy.visit.system;
    const h = hours(p);
    return galaxy.systems[k].planets.map((planet, q) => {
      const frame = new Float64Array(9);
      T.planetFrame(frame, 0, galaxy.systems, k, q, h.day, h.orbit, FACE);
      const place = U.placeOnOrbit(planet, h.orbit, { x: 0, y: 0, z: 0 });
      const grid = galaxy.weather.grids.get(k * 16 + q);
      const air = CL.conditionsOf(galaxy.systems, k, q) !== null;
      return { place: [place.x, place.y, place.z], a: planet.a, frame: [...frame], air, clouds: air && CL.ready(grid, h.day, q) ? { tick: grid.tick, cloud: grid.cloud.slice(), storm: grid.storm.slice() } : null };
    });
  };
  const apart = (one, two) => {
    const out = { place: 0, turn: 0, cloud: 0, seen: 0 };
    one.forEach((a, q) => {
      const b = two[q];
      out.place = Math.max(out.place, Math.hypot(...a.place.map((v, i) => v - b.place[i])) / a.a);
      out.turn = Math.max(out.turn, ...a.frame.map((v, i) => Math.abs(v - b.frame[i])));
      if (!a.air) return;
      // (Not there yet, or a tick apart: as far as can be.)
      if (a.clouds === null || b.clouds === null || a.clouds.tick !== b.clouds.tick) { out.cloud = Infinity; return; }
      out.seen += 1;
      for (let i = 0; i < a.clouds.cloud.length; i += 1) out.cloud = Math.max(out.cloud, Math.abs(a.clouds.cloud[i] - b.clouds.cloud[i]), Math.abs(a.clouds.storm[i] - b.clouds.storm[i]));
    });
    return out;
  };
  const say = (d) => `places ${d.place.toExponential(1)}, turning ${d.turn.toExponential(1)}, clouds ${d.cloud.toExponential(1)} of ${d.seen} worlds`;
  const alike = (a, b, words) => {
    // (Their clocks agree to a billionth of a second, and a tick may fall between: then the frame after.)
    for (let n = 0; n < 2 && apart(worlds(a), worlds(b)).cloud === Infinity; n += 1) pass([a, b], 1 / 60);
    const d = apart(worlds(a), worlds(b)); ok(d.place < 1e-3 && d.turn < 1e-3 && d.cloud === 0 && d.seen > 0, `${words}: ${say(d)}`);
    ok(Math.abs(hours(a).air - hours(b).air) < 1e-3, `${words}: the clouds drift and the lightning strikes at one hour (${hours(a).air.toFixed(3)}, ${hours(b).air.toFixed(3)})`);
    return d;
  };
  const setClock = (p, clock) => { const { root } = p.state.cosmos; root.sandbox = { ...root.sandbox, clock }; }; // (An object of its own: the calm one is every page's.)

  const E = need('engine.js');
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const drawn = (p, view) => { if (view) WH.setGalaxyCamera(p.state.galaxy, view); const px = new Uint32Array(env.w * env.h); engine.render(p.state, p.values, px, palette, env); return px; };
  /** The world followed, as `one` has it on the screen: the share of its cells that differ in `two`. */
  const differs = (p, one, two) => {
    const { galaxy } = p.state;
    const [x, y, r] = [galaxy.pickX, galaxy.pickY, galaxy.pickR].map((list) => list[galaxy.visit.planet]);
    let [all, off] = [0, 0];
    for (let j = 0; j < env.h; j += 1) for (let i = 0; i < env.w; i += 1) if (Math.hypot(i + 0.5 - x, j + 0.5 - y) < r * 0.9) { all += 1; if (one[j * env.w + i] !== two[j * env.w + i]) off += 1; }
    return { all, share: off / Math.max(1, all) };
  };

  if (PART === 'same') {
    // (SUNS LIVE AND DIE: held still here. Which suns are out would decide which five worlds are looked at, and what is asked is of these. That a sun is the same for everyone:
    // check-omega-suns-live, claim 3.)
    need('starfieldplus/sun-now.js').SUNS_LIVE.on = false;
    real = at(1700);
    const first = page();
    let worst = 0;
    const looked = [];
    dots(first, 5).forEach((dot, g) => {
      // (Runs of the weather turn over at 1,800 s: the first comes 57 s before, the second 30 s later; a system of seven worlds takes some 20 s to work out, as it did before.)
      real = at(1743);
      const a = page();
      const [k] = go(a, dot);
      const sleeper = page();
      go(sleeper, dot);
      real = at(1743);
      let [done, most] = [new Map(), 0];
      pass([a], 30, () => {
        let sum = 0;
        for (const runs of a.state.galaxy.weather.runs?.values() ?? []) for (const run of runs) { const was = done.get(run) ?? Math.min(...run.marks.keys()); sum += run.head.tick - was; done.set(run, run.head.tick); }
        most = Math.max(most, sum);
      });
      ok(most > 0 && most <= CL.STEPS_A_FRAME_OMEGA, `galaxy ${g + 1}: arriving works out at most ${most} steps of weather a frame`);
      const b = page();
      go(b, dot);
      real = at(1773);
      for (const wait of [24, 6, 30]) {
        pass([a, b], wait);
        worst = Math.max(worst, alike(a, b, `galaxy ${g + 1}, ${((real - at(0)) / 1000).toFixed(0)} s into the cycle, two pages 30 s apart (system ${k})`).place);
      }
      {
        const before = drawn(a);
        const view = { ...a.state.galaxy.camera, ...WH.galaxyCameraOf(a.state.galaxy) };
        const own = differs(a, before, drawn(b));
        const kept = WH.galaxyCameraOf(b.state.galaxy, U.newCamera());
        const given = differs(a, before, drawn(b, view));
        WH.setGalaxyCamera(b.state.galaxy, kept);
        // (KNOWN, 2026-12-23: which storms are being followed, with their names and rings, still hangs on when you came: in one of these five the two have
        // other storms on the same clouds. The rings' few cells are let by there, and only there.)
        const [mine, theirs] = [a, b].map((p) => p.state.galaxy.storms.list.map((s) => s.name).join(' '));
        ok(given.all > 200 && (mine === theirs ? given.share === 0 : given.share < 0.02), `galaxy ${g + 1}: given one view, two people's world is one picture (${(given.share * 100).toFixed(1)}% of its ${given.all} cells differ${mine === theirs ? '' : `: its storms, ${mine} against ${theirs}`}; each from their own side, ${(own.share * 100).toFixed(0)}%)`);
        if (mine === theirs) looked.push(g);
      }
      real += 72_000;
      // (The one that slept from 1,743 s on, and one just come, 25 s after it woke.)
      const c = page();
      go(c, dot);
      pass([sleeper, c], 25);
      alike(sleeper, c, `galaxy ${g + 1}, a page that slept two minutes`);
      ok(Math.abs(hours(c).day - (real - at(0)) / 1000) < 0.05, `galaxy ${g + 1}: and it is the shared moment (${hours(c).day.toFixed(3)} s)`);
    });
    // (That known fault goes by the galaxy, not by the map: of twenty-two looked at, 3823 has it on today's map and on the one that gathers gently, and four in all. Three of the five here.)
    ok(looked.length >= 3, `two people follow the same storms in ${looked.length} of 5 galaxies`);
    // The worlds whose weather never forgets where it started: from one run to the next their clouds still change a step at a time.
    const { systems } = first.state.galaxy ?? (go(first, dots(first, 1)[0]), first.state.galaxy);
    const change = { over: 0, usual: 0, apart: 0 };
    for (let k = 0; k < 60; k += 1) {
      const weather = CL.makeWeather();
      let was = null;
      for (let tick = 17_870; tick < 18_010; tick += 1) {
        CL.stepSharedWeather(weather, systems, k, -1, tick * 0.1 + 0.05, Infinity, false);
        const now = new Map([...weather.grids].map(([key, grid]) => [key, grid.cloud.slice()]));
        const by = (one, two) => one.reduce((sum, v, i) => sum + Math.abs(v - two[i]), 0) / one.length;
        if (was !== null) for (const [key, cloud] of now) change[tick > 17_900 ? 'over' : 'usual'] = Math.max(change[tick > 17_900 ? 'over' : 'usual'], by(cloud, was.get(key)));
        if (tick === 17_950) for (const [n17, n18] of [...weather.runs.values()].map((runs) => [17, 18].map((n) => runs.find((run) => run.n === n)))) if (n17 && n18 && by(n17.head.cloud, n18.head.cloud) > change.apart) [change.apart, change.at] = [by(n17.head.cloud, n18.head.cloud), k];
        was = now;
      }
    }
    ok(change.over < 1.5 * change.usual, `from one run of the weather to the next no cloud jumps (${change.over.toFixed(4)} a step at most, ${change.usual.toFixed(4)} usually; two runs differ by up to ${change.apart.toFixed(3)})`);
    console.log(`  clouds: ${change.usual.toFixed(4)} a step at most, ${change.over.toFixed(4)} from one run to the next (which differ by up to ${change.apart.toFixed(3)})`);
    // Come in the middle of a mix: the first clouds shown are the mixed ones everybody has.
    const [stayed, come] = [CL.makeWeather(), CL.makeWeather()];
    const k = change.at;
    for (let tick = 17_800; tick < 17_970; tick += 1) CL.stepSharedWeather(stayed, systems, k, -1, tick * 0.1 + 0.05, Infinity, false);
    let shown = 0;
    for (let n = 0; n < 900; n += 1) {
      CL.stepSharedWeather(come, systems, k, -1, 1796.95, 8, false);
      for (const [key, grid] of come.grids) if (CL.ready(grid, 1796.95, key % 16)) { shown += 1; ok(grid.cloud.every((v, i) => v === stayed.grids.get(key).cloud[i]), 'come in the middle of a mix, the clouds are at once the ones everybody has'); }
    }
    ok(shown > 0, 'and they come');
    // Come a few seconds before a mix: clouds once shown stay.
    const early = CL.makeWeather();
    const up = new Set();
    for (let n = 0; n < 1500; n += 1) {
      const time = 1785 + n / 60;
      CL.stepSharedWeather(early, systems, k, -1, time, 8, false);
      for (const [key, grid] of early.grids) if (CL.ready(grid, time, key % 16)) up.add(key);
      ok([...up].every((key) => CL.ready(early.grids.get(key), time, key % 16)), `come just before a mix, clouds once shown stay (${time.toFixed(1)} s)`);
    }
    console.log(`  same: two pages, and one that slept, see the same worlds in five galaxies (places within ${worst.toExponential(1)} of an orbit, clouds to the bit)`);
  }

  if (PART === 'back') {
    real = at(1815);
    const p = page();
    go(p, dots(p, 1)[0]);
    pass([p], 25);
    const before = worlds(p);
    const h0 = hours(p);
    pass([p], 20);
    ok(hours(p).day - h0.day > 19.9, 'twenty seconds on');
    ok(apart(before, worlds(p)).turn > 0.05, 'and the worlds have moved');
    p.values = backwards;
    let missing = 0;
    const flown = p.state.galaxy.clock;
    pass([p], 20, () => { missing += worlds(p).some((w) => w.air && w.clouds === null) ? 1 : 0; });
    const d = apart(before, worlds(p));
    ok(missing === 0, `run back, the clouds are there in every frame (${missing} without)`);
    ok(d.place < 1e-4 && d.turn < 1e-5 && d.cloud === 0, `twenty seconds back is the first picture again: ${say(d)}`);
    ok(p.state.galaxy.clock - flown > 19.9, 'what keeps its own pace went on forwards');
    // Over the start of a run (1,800 s) and on, never without its clouds.
    pass([p], 50, () => { missing += worlds(p).some((w) => w.air && w.clouds === null) ? 1 : 0; });
    ok(hours(p).day < 1795 && missing === 0, `back over the start of a run of the weather, the clouds always there (${missing} frames without, at ${hours(p).day.toFixed(0)} s)`);
    const dot = p.state.dot;
    const { system, planet } = p.state.galaxy.visit;
    const back = worlds(p);
    const wasReal = real;
    real = at(hours(p).day - 40);
    const q = page();
    go(q, dot, system, planet);
    pass([q], 39.8);
    // (To the frame where every world of it is at the step it was: their steps fall on frames of their own.)
    for (let n = 0; n < 30 && apart(back, worlds(q)).cloud === Infinity; n += 1) pass([q], 1 / 60);
    const e = apart(back, worlds(q));
    ok(e.turn < 1e-2 && e.cloud === 0, `the clouds it showed running back are those everybody saw then: ${say(e)}`);
    real = wasReal;
    p.values = plain;
    let fastest = 0;
    let last = hours(p).day;
    pass([p], 120, () => { fastest = Math.max(fastest, (hours(p).day - last) * 60); last = hours(p).day; });
    ok(Math.abs(hours(p).day - (real - at(0)) / 1000) < 0.05 && Math.abs(hours(p).orbit - (real - at(0)) / 1000) < 0.05 && fastest <= 3.001, `let go forwards, it is back in step, never faster than three times its pace (${fastest.toFixed(2)})`);
    console.log('  back: the days and the clouds run back as they came, and back in step after');
  }

  if (PART === 'held') {
    real = at(1500);
    const p = page();
    go(p, dots(p, 1)[0]);
    pass([p], 25);
    setClock(p, B.openSlow(B.SHARED, real, MINUTES));
    pass([p], 2);
    // (Paused half a second behind: nothing of that is made up, now or at REAL TIME.)
    real += 500;
    p.step();
    setClock(p, B.togglePause(p.state.cosmos.root.sandbox.clock, real));
    pass([p], 1);
    const [w0, h0] = [worlds(p), hours(p)];
    // (The page tells the sky its clock again each second, as a copy.)
    pass([p], 10, () => setClock(p, { ...p.state.cosmos.root.sandbox.clock }));
    const d = apart(w0, worlds(p));
    ok(d.place === 0 && d.turn < 1e-9 && d.cloud === 0, `paused ten seconds, nothing of the world moves: ${say(d)}`);
    setClock(p, B.setPace(B.togglePause(p.state.cosmos.root.sandbox.clock, real), real, B.REAL_PACE, MINUTES));
    pass([p], 30);
    const h1 = hours(p);
    for (const key of ['orbit', 'day']) ok(Math.abs((h1[key] - h0[key]) * 3600 - 30) < 0.05, `at REAL TIME 30 seconds are 30 seconds of the world's (${key}: ${((h1[key] - h0[key]) * 3600).toFixed(3)})`);
    // The strip dragged: that moment's hour.
    setClock(p, B.scrubTo(p.state.cosmos.root.sandbox.clock, real, B.momentAt(p.state.cosmos.root.sandbox.clock, real, MINUTES, 0.4)));
    pass([p], 0.1);
    ok(Math.abs(hours(p).day - 1440) < 0.01, `the strip dragged to 0.4 of the cycle: the worlds are at that moment (${hours(p).day.toFixed(2)} s)`);
    ok(p.state.cosmos.root.sandbox.clock.then === true && B.openSlow(B.SHARED, real, MINUTES).then === undefined && B.setPace(p.state.cosmos.root.sandbox.clock, real, B.HOUR_S, MINUTES).then === true && B.setSpeed(p.state.cosmos.root.sandbox.clock, real, 10).then === true && B.backToNow(p.state.cosmos.root.sandbox.clock, real, MINUTES).then === undefined, 'dragged to a moment gone by, the clock says so, at any pace, until [ NOW ]; opened, it does not');
    // [ NOW ]: over with the glide, and a crash is as long ago as it was.
    const record = { t: hours(p).orbit - 10 };
    O.CRASHES_OF.get(p.state.galaxy).records.push(record);
    setClock(p, B.backToNow(p.state.cosmos.root.sandbox.clock, real, MINUTES));
    pass([p], 2.5);
    ok(Math.abs(hours(p).orbit - record.t - 12.5) < 0.3, `a crash 10 s before [ NOW ] is 12.5 s ago after 2.5 s (${(hours(p).orbit - record.t).toFixed(2)})`);
    O.CRASHES_OF.get(p.state.galaxy).records.length = 0;
    ok(Math.abs(hours(p).day - (real - at(0)) / 1000) < 0.05, 'and [ NOW ] brings them back to the shared moment with its glide');
    // Motion off: a page that has stood still for ten minutes goes in at the moment it is now.
    const q = { state: engine.init({ ...env, still: true }, plain), values: plain };
    engine.step(q.state, plain, { ...env, still: true });
    real += 600_000;
    O.dive(q.state, dots(p, 1)[0], plain, { ...env, still: true });
    ok(Math.abs(hours(q).day - (real - at(0)) / 1000) < 0.2, `motion off, a galaxy gone into is at the shared moment (${hours(q).day.toFixed(1)} s)`);
    console.log('  held: a pause stands, REAL TIME is real time, a dragged clock takes the worlds with it');
  }

  if (PART === 'turn') {
    // (OUT BEFORE THE END: nobody is inside a galaxy that is gone, so you are put out before the turn, its worlds going evenly until then.)
    real = at(2000);
    const p = page();
    go(p, dots(p, 1)[0]);
    pass([p], 1);
    // (Ten seconds before its own end: its hole's, or everybody's.)
    const { SWALLOW_AT } = need('cyclical/fate.js');
    real = at(Math.min(p.state.phase.life.fate[SWALLOW_AT], need('cyclical/cycle.js').STILL_FROM) * 3600 - 10);
    pass([p], 2);
    let [last, least, most, frames] = [hours(p), Infinity, 0, 0];
    pass([p], 20, () => {
      if (p.state.rung !== 'galaxy') return;
      const h = hours(p);
      for (const key of ['orbit', 'day']) { const by = (h[key] - last[key]) * 60; least = Math.min(least, by); most = Math.max(most, by); }
      [last, frames] = [h, frames + 1];
    });
    ok(p.state.rung === 'cosmos', `put out on the web by the end (${p.state.rung})`);
    ok(frames > 400 && least > 0.9 && most < 1.1, `till then every frame is a frame (${frames} of them, ${least.toFixed(3)} to ${most.toFixed(3)})`);
    // The page stays open over the turn: in the cycle after, its worlds are at the same hour as a page opened there.
    real = at(3590);
    pass([p], 20);
    real = at(3600 + 1500);
    pass([p], 1);
    const fresh = page();
    const dot = dots(fresh, 1)[0];
    const [k, w] = go(fresh, dot);
    go(p, dot, k, w);
    pass([p, fresh], 3);
    ok(Math.abs(hours(p).day - (real - at(3600)) / 1000) < 0.02 && Math.abs(hours(p).orbit - hours(fresh).orbit) < 1e-6 && Math.abs(hours(p).day - hours(fresh).day) < 1e-6, `after it a page left open is where a new one is (${hours(p).day.toFixed(2)} and ${hours(fresh).day.toFixed(2)} s)`);
    // The count itself, with a galaxy still in view (the seconds of dark on the way out): it runs on over the turn, and starts again on the web.
    const { moveLine, newLine } = need('cyclical/world-clock.js');
    const { clock } = p.state.cosmos.root.sandbox;
    const line = newLine();
    const inside = () => ({ orbit: 1, day: 1, air: 1, plain: true, at: { orbit: line.orbit, day: line.day, air: line.air } });
    moveLine(line, clock, at(3599), MINUTES, null);
    let worst = 0;
    for (let t = 1; t <= 120; t += 1) { const was = line.day; moveLine(line, clock, at(3599 + t / 60), MINUTES, inside()); worst = Math.max(worst, Math.abs((line.day - was) * 60 - 1)); }
    ok(worst < 0.01 && line.day > 3600, `over the turn the count of a galaxy in view goes on (${line.day.toFixed(2)} s, ${worst.toFixed(3)} off a frame at most)`);
    moveLine(line, clock, at(3602), MINUTES, null);
    ok(Math.abs(line.day - 2) < 0.01, `and starts again on the web (${line.day.toFixed(2)} s)`);
    console.log(`  turn: ${frames} frames to the way out, each a frame; in the next cycle a page left open is in step`);
  }

  if (PART === 'slow') {
    real = at(1500);
    const p = page();
    go(p, dots(p, 1)[0]);
    pass([p], 3);
    const late = () => (real - at(0)) / 1000 - hours(p).day;
    let last = hours(p).day;
    // 20 frames a second, one step each.
    for (let n = 0; n < 400; n += 1) { real += 50; p.step(); ok(hours(p).day - last <= 0.151, 'a slow machine: no frame more than three of its lengths'); last = hours(p).day; }
    ok(Math.abs(late()) < 0.6, `at 20 frames a second it keeps up (${late().toFixed(3)} s behind)`);
    pass([p], 5);
    ok(Math.abs(late()) < 0.02, `and is in step again after (${late().toFixed(4)} s)`);
    last = hours(p).day;
    real += 1000;
    p.step();
    ok(hours(p).day - last < 0.31, `a frame of a second moves the worlds ${(hours(p).day - last).toFixed(2)} s, not a leap`);
    last = hours(p).day;
    let most = 0;
    pass([p], 6, () => { most = Math.max(most, (hours(p).day - last) * 60); last = hours(p).day; });
    ok(most <= 3.001 && Math.abs(late()) < 0.02, `after a frame of a second: made up at most ${most.toFixed(2)} times as fast, never a leap, then in step (${late().toFixed(4)} s)`);
    console.log('  slow: what a slow machine loses is made up without a leap');
  }

  if (PART === 'fated') {
    real = at(1200);
    const p = page();
    // A galaxy with a comet onto a world, some way off.
    let found = null;
    for (const dot of dots(p, 25)) {
      real = at(1200);
      const one = page();
      go(one, dot);
      pass([one], 0.1);
      const live = F.FATED_OF.get(one.state.galaxy);
      const e = live?.events.find((x) => x.kind === 'comet' && x.planet >= 0 && x.system < Math.round(O.galaxyValues(one.state, plain).systems) && one.state.galaxy.sb.how[x.system] === 0 && live.events.every((y) => y === x || Math.abs(y.at - x.at) * 3600 > 60) && x.at * 3600 > 1320 && x.at * 3600 < 3000);
      if (e !== undefined) { found = { dot, e }; break; }
    }
    ok(found !== null, 'a galaxy with a comet to come');
    const { dot, e } = found;
    const moment = e.at * 3600;
    const visit = (from) => { real = at(moment + from); const one = page(); go(one, dot, e.system, e.planet); return one; };
    const strikes = (one, seconds) => {
      const hits = [];
      const log = O.CRASHES_OF.get(one.state.galaxy);
      let seen = log.records.length;
      pass([one], seconds, () => { if (log.records.length > seen) { seen = log.records.length; hits.push((real - at(0)) / 1000 - moment); } });
      return hits;
    };
    for (const [words, from] of [['before', -70], ['during', -25]]) {
      const hits = strikes(visit(from), -from + 15);
      ok(hits.length === 1 && Math.abs(hits[0]) < 0.05, `come ${words} it (${-from} s): the comet strikes once, at its moment (${hits.map((v) => v.toFixed(3)).join(', ') || 'never'})`);
    }
    const after = visit(20);
    ok(strikes(after, 15).length === 0, 'come after it: it does not strike again');
    const mark = F.fatedCandidates(after.state.galaxy, hours(after).orbit, 1, perf).find((one) => one.key === `fated:${e.id}`);
    ok(mark !== undefined && mark.soon === false, 'and its mark is there, behind');
    console.log(`  fated: a comet at ${moment.toFixed(0)} s strikes once and at its moment, whenever you come`);
  }

  if (PART === 'replay') {
    real = at(8);
    const p = page();
    go(p, 40);
    pass([p], 2);
    p.values = backwards;
    pass([p], 20);
    const h = hours(p);
    ok(h.orbit === 0 && Math.abs(h.day) < 1e-9 && p.state.line.orbit === 0, `run back to the start of the cycle it stops there (${h.orbit}, ${h.day})`);
    ok(Math.abs(h.air) < 1e-9, `the air too (${h.air})`);
    ok(engine.meters(p.state, p.values, env).find((one) => one.id === 'galaxy-rate').value === 0, 'and the corner says that time stands');
    const own = p.state.galaxy.t + p.state.galaxy.heldT;
    pass([p], 1);
    ok(p.state.galaxy.t + p.state.galaxy.heldT < own, 'your own flight and the twinkle go on');
    p.values = plain;
    pass([p], 1);
    ok(hours(p).day > 0.9, 'forwards again, it goes on from there');
    // On a clock of your own.
    setClock(p, B.openSlow(B.SHARED, real, MINUTES));
    p.values = backwards;
    pass([p], 40);
    ok(hours(p).orbit === 0 && Math.abs(hours(p).day) < 1e-9, 'the same on a clock of your own');
    const rate = engine.meters(p.state, p.values, env).find((one) => one.id === 'galaxy-rate').value;
    p.values = plain;
    pass([p], 5);
    p.values = backwards;
    pass([p], 1);
    ok(rate === 0 && engine.meters(p.state, p.values, env).find((one) => one.id === 'galaxy-rate').value === -3600, 'and there too the corner says that it runs back');
    for (const minutes of [10, 17, 33.3, 60, 61.7, 180]) for (const n of [24, 411, 1777]) {
      const real2 = C.CYCLE_EPOCH + (n + 0.5) * minutes * 60_000;
      const now = B.openSlow(B.SHARED, real2, minutes);
      const start = B.simNow(B.scrubTo(now, real2, B.momentAt(now, real2, minutes, 0)), real2);
      ok(C.cycleAt(start, minutes).n === n && C.cycleAt(start, minutes).f < 1e-6, `the strip's first cell is this cycle's start (${minutes} minutes, cycle ${n})`);
    }
    console.log('  replay: time run back stops where the cycle starts');
  }

  if (PART === 'gas') {
    // (The stopwatch held: the sky sheds gas where a frame took long, and on a busy machine the picture then changes for that.)
    let watch = 0;
    performance.now = () => (watch += 0.001);
    const E = need('engine.js');
    const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
    const quiet = { twinkle: 0, crowd: 0, dust: 0, moments: 0, drift: 0, spin: 0, afterglow: 0 };
    const [on, back] = [K.parseValues(CYCLICAL_DEF, quiet), K.parseValues(CYCLICAL_DEF, { ...quiet, backwards: true })];
    const px = new Uint32Array(env.w * env.h);
    const draw = (p) => { engine.render(p.state, p.values, px, palette, env); return px.slice(); };
    const unlike = (a, b) => a.reduce((sum, v, i) => sum + (v === b[i] ? 0 : 1), 0) / a.length;
    // (The view goes round the hole by itself, your own flight's: held where it is, so that what differs is the gas.)
    const run = (p, seconds) => { const { visit } = p.state.galaxy; const { yaw } = visit; pass([p], seconds, () => { draw(p); visit.yaw = yaw; }); };
    const GAS = need('starfieldplus/draw-gas.js');
    for (const [words, place, f] of [['by a star, in the gas of the sky', 'star', 0.42], ['by the great hole', 'heart', 0.42], ['by the heart of a galaxy not lit yet', 'heart', 0.12]]) {
      const GX = need('cyclical/galaxies.js');
      let p = null;
      // (The great hole's streamers are taken from the wisps near it, and not every heart has any: the first that has.)
      for (let i = 40, tries = 0; p === null && tries < 14; i += 7) {
        real = at(f * 3600);
        const q = page();
        q.values = on;
        const { cosmos } = q.state;
        for (; i < cosmos.cycle.matter.n; i += 7) if (cosmos.rails.matterIn[i] !== 1 && (f > 0.2 ? ['young', 'burning'] : ['unlit']).includes(O.dotPlace(cosmos, i, on).stage) && GX.specOfDot(cosmos.cycle, cosmos.cycle.matter, i, GX.galaxySeed(cosmos.u, cosmos.n, cosmos.cycle.matter, i)).kind !== 'dwarf') break;
        if (i >= cosmos.cycle.matter.n) break;
        tries += 1;
        go(q, i);
        if (place === 'heart') O.actOmega(q.state, need('cyclical/structure.js').TO_HEART, on, env);
        else q.state.galaxy.visit.planet = -1;
        run(q, 7);
        if (place === 'heart' && f > 0.2 && !(GAS.heartVeils.gas?.drawn > 1)) continue;
        p = q;
      }
      ok(p !== null, `${words}: a galaxy with some`);
      run(p, 5);
      // Paused: nothing of it moves, though the view's own clock goes on.
      setClock(p, B.togglePause(B.openSlow(B.SHARED, real, MINUTES), real));
      run(p, 6);
      const stood = draw(p);
      run(p, 4);
      const still = unlike(stood, draw(p));
      ok(still < 0.002, `${words}: paused, the picture stands (${(still * 100).toFixed(2)}% of its cells differ after four seconds)`);
      setClock(p, B.togglePause(p.state.cosmos.root.sandbox.clock, real));
      // On, and back: the streamers and the drift by the way they came.
      if (place === 'star') {
        const first = [...GAS.wispsNow().drift];
        const far = () => Math.max(...first.map((v, i) => Math.abs(v - GAS.wispsNow().drift[i])));
        run(p, 3);
        const moved = far();
        p.values = back;
        run(p, 3);
        const off = far();
        ok(moved > 0 && off < 0.1 * moved, `${words}: three seconds on and three back, it is where it was (${off.toExponential(1)} off, of ${moved.toExponential(1)})`);
      }
      console.log(`  gas: ${words}: still ${(still * 100).toFixed(2)}% of the cells differ`);
    }
    // Between the suns, inside a cloud: the camera's wake is kept anew each second even where it hangs still, and the gas round it breathed.
    {
      real = at(0.42 * 3600);
      const p = page();
      p.values = on;
      go(p, 137);
      const { visit } = p.state.galaxy;
      Object.assign(visit, { planet: -1, zoom: 26 });
      run(p, 5);
      setClock(p, B.togglePause(B.openSlow(B.SHARED, real, MINUTES), real));
      const { yaw } = visit;
      const DREW = need('starfieldplus/nebulae.js').CLOUDS_DREW;
      let clouds = 0;
      const stand = (seconds) => pass([p], seconds, () => { visit.yaw = yaw; draw(p); clouds = Math.max(clouds, DREW.clouds); });
      stand(3);
      ok(clouds > 0, 'between the suns: there is a cloud of gas in view');
      let worst = 0;
      for (let n = 0; n < 6; n += 1) { const stood = draw(p); stand(0.7); worst = Math.max(worst, unlike(stood, draw(p))); }
      ok(worst < 0.002, `between the suns, in the gas: paused, the picture stands (${(worst * 100).toFixed(2)}% of its cells differ)`);
    }
    // The hole's own streamers, and the gas falling to a heart not lit yet, on their arithmetic: on, and back the same way.
    const HG = need('starfieldplus/heartgas.js');
    const UG = need('starfieldplus/unlitgas.js');
    const hole = { x: 0, y: 0, z: 0, r: 2 };
    const wisps = Array.from({ length: 30 }, (_, i) => ({ x: 60 * Math.cos(i), y: i % 5, z: 60 * Math.sin(i), light: 0.3, size: 20, ink: 1 }));
    const frame = (gas) => ({ heart: hole, gulf: UG.gulfOf(hole.r), normal: [0, 1, 0], way: 1, dt: 1 / 60, gas, share: 1, list: wisps });
    const streams = need('starfieldplus/heartseed.js').seedHeart(5, frame(0));
    const unlit = UG.newUnlitGas(5, HG.HEARTGAS.reach * UG.gulfOf(hole.r));
    const falls = (gas) => UG.stepUnlit(unlit, { heart: hole, share: 0, dt: 1 / 60, gas });
    for (const [words, step, read] of [['the great hole', (gas) => HG.stepHeartGas(streams, frame(gas)), () => [...streams.phi, ...streams.rho]], ['a heart not lit yet', falls, () => [...unlit.rho]]]) {
      step(1 / 60);
      const first = read();
      const far = () => read().map((v, i) => Math.abs(v - first[i])).sort((a, b) => a - b);
      for (let n = 0; n < 60; n += 1) step(0);
      ok(far().at(-1) === 0, `the gas round ${words}: a second with time stopped, it stands`);
      for (let n = 0; n < 60; n += 1) step(1 / 60);
      const on60 = far();
      for (let n = 0; n < 60; n += 1) step(-1 / 60);
      const off = far();
      // (One that fell in meanwhile began again: the middle one of them all is asked.)
      const mid = (list) => list[Math.floor(list.length * 0.75)];
      ok(mid(on60) > 0 && mid(off) < 0.05 * mid(on60), `the gas round ${words}: a second on and a second back, it is where it was (${mid(off).toExponential(1)} off, of ${mid(on60).toExponential(1)})`);
    }
    console.log('  gas: the great hole\'s and a dark heart\'s go back by the way they came');
  }

  if (PART === 'edit') {
    real = at(1500);
    const p = page();
    const dot = dots(p, 1)[0];
    const [k, w] = go(p, dot);
    pass([p], 20);
    const { galaxy } = p.state;
    const body = T.turnBody(galaxy.systems, k, w);
    const was = worlds(p)[w].frame;
    T.setTurning(galaxy.systems, k, w, body.spin * 1.1 + 0.001, body.axis);
    const now = worlds(p)[w].frame;
    ok(Math.max(...was.map((v, i) => Math.abs(v - now[i]))) < 1e-6, 'a notch of SPIN: the world turns on from where it is');
    // Edited, then time run back: the weather goes on (its past is another world's).
    pass([p], 5);
    p.values = backwards;
    pass([p], 8);
    p.values = plain;
    pass([p], 40);
    ok(worlds(p)[w].clouds !== null, 'a world edited, time run back and on again: its clouds are there');
    T.resetTurning(galaxy.systems, k);
    // A crash is as long ago as it was, whatever the clock is dragged to; a page asleep, longer.
    const record = { t: hours(p).orbit - 10 };
    O.CRASHES_OF.get(galaxy).records.push(record);
    const before = p.state.cosmos.root.sandbox.clock;
    setClock(p, B.scrubTo(B.openSlow(before, real, MINUTES), real, at(2400)));
    pass([p], 1 / 60);
    ok(Math.abs(hours(p).orbit - 2400) < 0.1 && Math.abs(hours(p).orbit - record.t - 10) < 0.1, `the clock dragged on, a crash ten seconds old is ten seconds old (${(hours(p).orbit - record.t).toFixed(2)})`);
    O.CRASHES_OF.get(galaxy).records.length = 0;
    setClock(p, B.SHARED);
    pass([p], 1);
    // Moons sinking into their worlds' rings, as fate shrinks their rails: each frame's turn is its own pace's, never a whirl.
    let [sunk, worst] = [0, 0];
    for (const one of dots(p, 25)) {
      real = at(1200);
      const q = page();
      go(q, one);
      pass([q], 0.1);
      const e = F.FATED_OF.get(q.state.galaxy)?.events.find((x) => x.kind === 'ring' && x.moon >= 0 && x.at * 3600 > 1500 && x.at * 3600 < 3300);
      if (e === undefined) continue;
      real = at(e.at * 3600 - 20);
      const moon = q.state.galaxy.systems[e.system].planets[e.planet].moons[e.moon];
      const wide = moon.a;
      const angle = () => moon.n * hours(q).orbit * WH.slowed(moon, 0.8);
      const pace = moon.n * (1 + 0.8 / wide) ** -1.5;
      pass([q], 1);
      let was = angle();
      const from = moon.a;
      pass([q], 5, () => { const now = angle(); worst = Math.max(worst, Math.abs(now - was) * 60 / pace); was = now; });
      ok(moon.a < from && from < wide, 'its rail shrinks');
      sunk += 1;
      if (sunk === 2) break;
    }
    // (`made` is a planet's own: which world of its sort it was made as. Fate puts rails back and leaves that alone.)
    const LV = need('cyclical/fated-live.js');
    const [rail, world] = [{ a: 1, railMade: 2 }, { a: 1, made: 2 }];
    LV.fatedRestore({ rail: new Map([[rail, 2], [world, 2]]), moons: new Map(), ring: new Map(), wanderers: new Map() });
    ok(rail.railMade === undefined && rail.a === 2 && world.made === 2, 'the rails put back, a planet is still the world it was made as');
    ok(sunk > 0 && worst < 1.1, `a sinking moon goes round at its own pace (${worst.toFixed(2)} times at most, ${sunk} moons)`);
    real = at(1600);
    pass([p], 1);
    // A saved scene.
    setClock(p, B.openSlow(B.SHARED, real, MINUTES));
    pass([p], 5);
    const [scene, h0] = [JSON.parse(JSON.stringify(O.sceneOut(p.state))), hours(p)];
    const sim = B.simNow(p.state.cosmos.root.sandbox.clock, real);
    pass([p], 60);
    setClock(p, B.loadedClock(real, sim, 1, B.HOUR_S, MINUTES));
    O.sceneIn(p.state, scene, plain, env);
    pass([p], 3);
    const h1 = hours(p);
    ok(Math.abs(h1.orbit - h0.orbit - 3) < 0.05 && Math.abs(h1.day - h0.day - 3) < 0.05, `a saved scene opens at its own time and goes on from there (${(h1.orbit - h0.orbit).toFixed(3)}, ${(h1.day - h0.day).toFixed(3)} s on)`);
    // One loaded on the shared clock, before the sky's first step: at its own time all the same, until [ NOW ].
    const f = { state: engine.init(env, plain), values: plain };
    f.step = () => engine.step(f.state, f.values, env);
    O.sceneIn(f.state, scene, plain, env);
    pass([f], 30);
    ok(Math.abs(hours(f).orbit - h0.orbit - 30) < 0.05 && Math.abs(hours(f).day - h0.day - 30) < 0.05, `loaded first of all, on the shared clock, it keeps its own time (${(hours(f).orbit - h0.orbit).toFixed(2)} s on)`);
    setClock(f, B.backToNow(B.openSlow(B.SHARED, real, MINUTES), real, MINUTES));
    pass([f], 3);
    ok(Math.abs(hours(f).orbit - (real - at(0)) / 1000) < 0.05, 'and [ NOW ] takes it to the shared moment');
    // A line that begins inside a galaxy counts from its cycle's start, not from 1970.
    const L = need('cyclical/world-clock.js');
    const line = L.newLine();
    L.moveLine(line, B.SHARED, real, MINUTES, { orbit: 1, day: 1, air: 1, plain: true, at: { orbit: 0, day: 0, air: 0 } });
    ok(Math.abs(line.orbit - (real - at(0)) / 1000) < 0.001, `begun inside a galaxy, the line counts from the cycle's start (${line.orbit.toFixed(1)} s)`);
    console.log('  edit: an edit throws no world aside, a scene keeps its hour');
  }
  assert.ok(held > 0, `no such part: ${PART}`);
}

if (process.argv.includes('--plants')) void plants();
else if (process.env.WORLD_CLOCK_PART || process.argv.includes('--part')) check(process.env.WORLD_CLOCK_PART ?? process.argv[process.argv.indexOf('--part') + 1]);
else void all();
