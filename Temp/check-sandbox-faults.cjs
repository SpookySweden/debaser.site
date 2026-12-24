/**
 * CYCLICAL OMEGA's SANDBOX: three faults with time and RESET (docs/lanes/sandbox-faults/BRIEF.md, 2026-12-22), on the engine the
 * page runs (`omegaEngine`), its clocks held by hand, inside an ordinary galaxy (not HOME):
 *   1. PAUSE at every rung of the ladder and at two of LIVE's multiples: the orbits, a moon, the planets' spin, a thrown body and
 *      the climate stand for 10 seconds of frames while your own flight and the twinkle go on; pressed again all goes on from
 *      there, a frame as long as the last before the pause. RATE reads 0. A galaxy made ahead behind the web the same. A clock that
 *      isn't your own never pauses. A paused fast clock is not a slow one (`slowShare`).
 *   2. RESET after a sun of 1,000 suns has swallowed two of its planets or more: a whole sun and a WHITE DWARF, one that had
 *      grown before too, weigh and measure to the last bit what they did, and the card reads so. RESET twice, or with nothing
 *      swallowed, changes nothing. (The fault seen, 0.226 SUNS come back as 0.376, was a dwarf come back as a whole sun: 1/0.6.)
 *   3. THE COUNTDOWN on your own clock (1 HOUR/S, 1,000 YEARS/S, 1 MYR/S, LIVE x5): a FATED mark and one on the web say a span of
 *      world time, and when your clock has run it, in that frame, it happens; a crash of the galaxy's own at 1 HOUR/S, 1 DAY/S and
 *      LIVE's multiples too. Paused, the words stand still, however long the page waits,
 *      and the mark is there on every frame of a pause of over a minute. On the shared clock not a letter changes.
 *
 * Plants (--plants), on the compiled code, each fault put back: see PLANTS.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts app/lib/backdrops/marks.ts --outDir Temp/sandbox-faults-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const BUILT = path.join(__dirname, 'sandbox-faults-out');
const PLANTS = {
  // Fault 1: only the slow steps hold a galaxy when paused.
  'pause-only-slow': ['cyclical/sandbox.js', 'clock.own && clock.paused ? 0 : slowShare(clock)', 'slowShare(clock)'],
  'pause-anybody': ['cyclical/sandbox.js', 'clock.own && clock.paused ? 0', 'clock.paused ? 0'],
  'pause-changes-flight': ['cyclical/dive.js', 'if (!clock.own || !(clock.pace > 0))\n        return undefined;\n    return Math.max(1', 'if (!clock.own || !(clock.pace > 0) || clock.paused)\n        return undefined;\n    return Math.max(1'],
  // Fault 2: the sun put back whole, whatever it was; what it grew by while loose kept.
  'reset-whole': ['cyclical/edit-live.js', 'if (was.aged)', 'if (false)'],
  'reset-keeps-growth': ['cyclical/edit-live.js', 'sb.grown[live.k] = was.grown;', ''],
  // Fault 3: the shared clock's seconds; the bodies' hours, not your clock's; the page counting on through a pause.
  'fated-shared-clock': ['cyclical/dive.js', 'said === undefined || !clock.own ? said', 'said === undefined || (0, sandbox_1.slowShare)(clock) === undefined ? said'],
  'web-shared-clock': ['cyclical/dive.js', 'world: own ? (0, sandbox_1.worldUntil)', 'world: false ? (0, sandbox_1.worldUntil)'],
  'crash-bodies-hours': ['cyclical/dive.js', 'ago * (soon ? time : sandbox_1.HOUR_S)', 'ago * sandbox_1.HOUR_S'],
  'foresight-starts-again': ['cyclical/foresee.js', 'if (L.held !== true)', 'if (true)'],
  'foresight-flies-on': ['cyclical/foresee.js', 'if (L.held === true && fs.k >= fs.real + exports.LEAD)', 'if (false)'],
  'crash-counts-on': ['marks.js', 'm.world ?? m.ago + rate * since', 'm.ago + rate * since'],
  'pause-fills-rewind': ['cyclical/dive.js', "state.rung === 'galaxy' && (0, sandbox_1.heldShare)(state.cosmos.root.sandbox.clock) !== 0 &&", "state.rung === 'galaxy' &&"],
  'counts-through-pause': ['marks.js', 'f.world === undefined ? null : f.world > 0 ? `IN ${spanWords(f.world)}`', 'f.world === undefined ? null : f.world > 0 ? `IN ${spanWords(f.world - since * 1e12)}`'],
};

async function plants() {
  const names = Object.keys(PLANTS);
  let bad = 0;
  const one = async (name) => {
    const [file, from, to] = PLANTS[name];
    const dir = path.join(__dirname, `sandbox-faults-out-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const at = path.join(dir, 'backdrops', file);
    const code = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
    if (code.split(from).length !== 2) {
      console.log(`NO PLANT TEXT: ${name}`);
      bad += 1;
    } else {
      fs.writeFileSync(at, code.replace(from, () => to));
      const run = await new Promise((done) => {
        const child = spawn(process.execPath, [__filename], { env: { ...process.env, SANDBOX_FAULTS_OUT: dir, SANDBOX_FAULTS_PART: /^pause/.test(name) ? '1' : /^reset/.test(name) ? '2' : '3' } });
        let err = '';
        child.stderr.on('data', (d) => (err += d));
        child.on('close', (status) => done({ status, err }));
      });
      const line = (run.err.match(/AssertionError[^\n]*/) || [''])[0];
      if (run.status === 0 || line === '') bad += 1;
      console.log(`${run.status !== 0 && line !== '' ? 'caught' : 'MISSED'}: ${name} (${line.slice(0, 220) || run.err.slice(0, 300)})`);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  };
  await Promise.all([0, 1, 2].map(async () => {
    while (names.length > 0) await one(names.shift());
  }));
  process.exit(bad === 0 ? 0 : 1);
}

function check() {
  const OUT = path.join(process.env.SANDBOX_FAULTS_OUT || BUILT, 'backdrops');
  const need = (file) => require(path.join(OUT, file));
  // (A second sun takes a crash's place in the list, and strikes nothing: this wants a moon or a world lost, so none is dealt here.)
  Object.assign(need('cyclical/fated.js').BRIEF, { pass: false, caught: false });
  const O = need('cyclical/dive.js');
  const S = need('cyclical/sim.js');
  const C = need('cyclical/cycle.js');
  const COS = need('cyclical/cosmology.js');
  const B = need('cyclical/sandbox.js');
  const EW = need('cyclical/edit-words.js');
  const EM = need('cyclical/edit-model.js');
  const ST = need('starfieldplus/sim.js');
  const FL = need('starfieldplus/flights.js');
  const PW = need('starfieldplus/powers.js');
  const U = need('starfieldplus/universe.js');
  const LY = need('starfieldplus/layers.js');
  const CL = need('starfieldplus/climate.js');
  const M = need('marks.js');
  const K = need('knobs.js');
  const { CYCLICAL_DEF } = need('cyclical/def.js');
  const { YEAR_S } = need('shared/time-scale.js');
  need('starfieldplus/grand.js').CARE.on = false;
  S.AUTO.on = false;

  // (A plant runs the part it is about.)
  const part = (n) => (process.env.SANDBOX_FAULTS_PART ?? String(n)) === String(n);
  let held = 0;
  const ok = (condition, message) => {
    assert.ok(condition, message);
    held += 1;
  };
  const engine = O.omegaEngine;
  const MINUTES = 60;
  const LENGTH = MINUTES * 60_000;
  const FRAME = 1000 / 60;
  let real = 0;
  let perf = 0;
  S.CYCLICAL_CLOCK.now = () => real;
  // (Each look at the work clock is 20 microseconds on, so work with a budget of its own stops, the same way every run.)
  S.CYCLICAL_CLOCK.perf = () => (perf += 0.02);
  const seeded = (seed) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const w = 228;
  const h = 128;
  const env = { w, h, pointer: null, solids: [], random: seeded(11), ground: 0 };
  const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const at = (f, n = 24) => C.CYCLE_EPOCH + (n + f) * LENGTH;

  /** A fresh OMEGA in cycle 24 at share `f`, its web made. */
  const open = (f) => {
    real = at(f);
    // (On the shared clock: a new sky's SANDBOX is one object with the last part's, whose own clock stood at its hour.)
    need('cyclical/sandbox.js').CALM.clock = B.SHARED;
    const state = engine.init(env, values);
    engine.step(state, values, env);
    return state;
  };
  const frames = (state, n) => {
    for (let i = 0; i < n; i += 1) {
      real += FRAME;
      perf += FRAME;
      engine.step(state, values, env);
      // (As the page asks, every frame: red marks come back a second after the clock is dragged.)
      engine.marks(state, values, env);
    }
  };
  const into = (state, dot) => {
    O.dive(state, dot, values, env);
    for (let n = 0; n < 200 && state.rung !== 'galaxy'; n += 1) frames(state, 1);
    assert.equal(state.rung, 'galaxy', 'dived in');
  };
  const clockOf = (state) => state.cosmos.root.sandbox.clock;
  const setClock = (state, clock) => (state.cosmos.root.sandbox.clock = clock);
  const pause = (state) => setClock(state, B.togglePause(clockOf(state), real));
  const paceClock = (pace) => B.setPace(B.openSlow(B.SHARED, real, MINUTES), real, pace, MINUTES);
  const multiple = (speed) => B.setSpeed(B.openSlow(B.SHARED, real, MINUTES), real, speed);
  const dotOf = (state, stages, from = 0, stays = 0.1) => {
    for (let i = from; i < state.cosmos.cycle.matter.n; i += 1) {
      // (One that lasts the part out: you are put out of a galaxy as its hole takes it, `way-out.ts`.)
      if (state.cosmos.rails.matterIn[i] === 1 || state.cosmos.cycle.swallow[i] < state.cosmos.rails.f + stays) continue;
      if (stages.includes(O.dotPlace(state.cosmos, i, values).stage)) return i;
    }
    return -1;
  };

  /* ------------------------------------------------------------------ 1. PAUSE */
  if (part(1)) {
    const state = open(0.45);
    // (LIVE x1K takes it a quarter of a cycle on: on the map that gathers gently the first there is was gone by then.)
    into(state, dotOf(state, ['young', 'burning'], 0, 0.3));
    const galaxy = state.galaxy;
    const k = galaxy.systems.findIndex((s, i) => galaxy.sb.how[i] === PW.WHOLE && i < 60 && s.planets.length > 1 && s.planets.some((p) => p.moons.length > 0));
    ok(k >= 0, 'a system with a moon');
    const system = galaxy.systems[k];
    const p = system.planets.findIndex((one) => one.moons.length > 0);
    // Followed: a planet on the screen, its own climate stepping.
    FL.goTo(galaxy, k, O.galaxyValues(state, values), p);
    setClock(state, paceClock(B.HOUR_S));
    frames(state, 200);
    const thrown = PW.addFree(galaxy.sb, PW.PLANET, { x: system.x + system.reach * 6, y: system.y + 5, z: system.z }, { x: 0.3, y: 0.1, z: 0.2 }, 0.02, 0.1, 0.5, 0);
    const spot = (orbit) => ({ ...U.placeOnOrbit(orbit, ST.simTime(galaxy), { x: 0, y: 0, z: 0 }) });
    const climate = () => [...galaxy.weather.grids].map(([key, grid]) => `${key}:${grid.tick}:${grid.heat.reduce((sum, v, n) => sum + v * (n + 1), 0)}`).join(' ');
    // (Its grids are first worked up to the clock, a few steps a frame.)
    const airy = system.planets.filter((_, q) => CL.conditionsOf(galaxy.systems, k, q) !== null).length;
    const clear = () => galaxy.weather.grids.size === airy && [...galaxy.weather.grids].every(([key, grid]) => CL.ready(grid, galaxy.clock - galaxy.heldClock, key % 16) && grid.tick <= CL.tickAt(galaxy.clock - galaxy.heldClock, CL.offsetOf(key % 16)) && (grid.tick % 1000 < 900 || grid !== galaxy.weather.runs.get(key).find((run) => run.n === Math.floor(grid.tick / 1000)).head));
    for (let n = 0; n < 100 && !clear(); n += 1) frames(state, 20);
    ok(clear(), 'its climate up to the clock');
    const look = () => ({ time: ST.simTime(galaxy), spin: galaxy.clock - galaxy.heldClock, planet: spot(system.planets[p]), moon: spot(system.planets[p].moons[0]), thrown: [thrown.x, thrown.y, thrown.z, thrown.vx, thrown.vy, thrown.vz], climate: climate(), own: galaxy.t + galaxy.heldT, frames: galaxy.clock });
    const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    const thrownBy = (a, b) => Math.hypot(a.thrown[0] - b.thrown[0], a.thrown[1] - b.thrown[1], a.thrown[2] - b.thrown[2]);
    const steps = [...B.PACES.map((one) => [one.word, () => paceClock(one.pace)]), ['LIVE x10', () => multiple(10)], ['LIVE x1K', () => multiple(1000)]];
    for (const [word, make] of steps) {
      setClock(state, make());
      frames(state, 20);
      // (Each clock here begins at the shared moment again, and the worlds go there with it: their climate caught up first, and with the clock paused:
      // running, at LIVE x1K, that wait is half an hour, and you are put out of a galaxy its hole has taken meanwhile.)
      pause(state);
      for (let n = 0; n < 100 && !clear(); n += 1) frames(state, 20);
      ok(clear() && state.galaxy === galaxy, `${word}: its climate up to the clock, and still in its galaxy`);
      pause(state);
      frames(state, 1);
      const a = look();
      frames(state, 1);
      const b = look();
      ok(b.time > a.time && b.spin > a.spin && apart(a.moon, b.moon) > 0 && thrownBy(a, b) > 0, `${word}: running, all moves`);
      pause(state);
      const s0 = B.simNow(clockOf(state), real);
      const kept = state.liveS;
      // (The weather's last step of all its worlds may be worked out over two frames.)
      frames(state, 2);
      const stood = climate();
      frames(state, 598);
      const c = look();
      ok(c.time === b.time && apart(c.planet, b.planet) === 0 && apart(c.moon, b.moon) === 0, `${word}: paused 10 s, the planet and its moon stand (${(c.time - b.time).toFixed(3)} s of the sky's time went by)`);
      ok(Math.abs(c.spin - b.spin) < 1e-9, `${word}: paused, the spin stands (${(c.spin - b.spin).toExponential(1)} s)`);
      assert.deepEqual(c.thrown, b.thrown, `${word}: paused, a thrown body stands, its speed kept`);
      ok(c.climate === stood, `${word}: paused, the climate stands`);
      ok(B.simNow(clockOf(state), real) === s0, `${word}: and the clock itself`);
      ok(state.liveS === kept, `${word}: and [ < ] keeps what there was to go back to`);
      ok(Math.abs((c.own - b.own) / (b.own - a.own) - 600) < 0.01 && Math.abs(c.frames - b.frames - 10) < 1e-6, `${word}: your own flight and the twinkle go on as they went (${((c.own - b.own) / (b.own - a.own)).toFixed(2)} frames' worth in 600)`);
      ok(engine.meters(state, values, env).find((one) => one.id === 'galaxy-rate')?.value === 0, `${word}: paused, RATE reads 0`);
      pause(state);
      frames(state, 1);
      const d = look();
      // (Its worlds follow the real clock, whose own steps here are 15 millionths of a frame: ONE WORLD CLOCK.)
      ok(Math.abs((d.time - c.time) / (b.time - a.time) - 1) < 1e-4, `${word}: pressed again, on from there at the speed it had (a frame of ${(d.time - c.time).toExponential(3)} against ${(b.time - a.time).toExponential(3)})`);
      ok(Math.abs((d.spin - c.spin) / (b.spin - a.spin) - 1) < 1e-4, `${word}: the spin too`);
      ok(thrownBy(c, d) > 0 && thrownBy(c, d) < 2 * thrownBy(a, b) + 1e-12, `${word}: the thrown body goes on with no jump`);
    }
    // (The climate does step when time runs: else standing would say nothing.)
    setClock(state, paceClock(B.WEEK_S));
    const calm = climate();
    frames(state, 600);
    ok(calm !== climate(), 'running, the climate goes on');
    // Not your own: never paused, whatever it carries.
    setClock(state, { ...B.SHARED, paused: true });
    const t0 = ST.simTime(galaxy);
    frames(state, 10);
    ok(ST.simTime(galaxy) > t0, 'a clock that is not your own never pauses');
    ok(B.slowShare(B.togglePause(paceClock(B.DAY_S), real)) === undefined && B.heldShare(B.togglePause(paceClock(B.DAY_S), real)) === 0, 'a paused fast clock is held, and not a slow one');
    console.log(`  1. PAUSE at ${steps.length} speeds holds a galaxy still, and it goes on from there`);
  }
  // A galaxy made ahead behind the web.
  if (part(1)) {
    const state = open(0.45);
    const dot = dotOf(state, ['young', 'burning']);
    const cam = S.camForDot(state.cosmos, dot, O.STAND.full, w / 2, h / 2, env);
    setClock(state, paceClock(B.DAY_S));
    for (let n = 0; n < 600 && (state.stand ?? null) === null; n += 1) {
      Object.assign(state.cosmos.root, { cam: { ...cam }, camTo: { ...cam }, aim: null });
      frames(state, 1);
    }
    ok((state.stand ?? null) !== null, 'a galaxy made ahead behind the web');
    const stood = state.stand.galaxy;
    frames(state, 5);
    pause(state);
    const [t, spin] = [ST.simTime(stood), stood.clock - stood.heldClock];
    frames(state, 60);
    ok(state.stand?.galaxy === stood && ST.simTime(stood) === t && Math.abs(stood.clock - stood.heldClock - spin) < 1e-9, 'paused, it stands too');
    pause(state);
    frames(state, 5);
    ok(ST.simTime(stood) > t, 'and goes on');
    console.log('  1b. so does one made ahead behind the web');
  }

  /* ------------------------------------------------------------------ 2. RESET */
  // (With every sun as it was, a galaxy's age putting some out; and with each living its own life by its galaxy's book.)
  if (part(2)) for (const lives of [false, true]) {
    need('starfieldplus/sun-now.js').SUNS_LIVE.on = lives;
    const state = open(0.72);
    into(state, dotOf(state, ['fading', 'spent', 'burning']));
    frames(state, 60); // (SUNS LIVE AND DIE: its book is read a little a step; which suns are out is told by that.)
    const galaxy = state.galaxy;
    const { sb, systems } = galaxy;
    setClock(state, paceClock(B.HOUR_S));
    const dwarfs = [];
    const whole = [];
    systems.forEach((s, k) => {
      if (k < 80 && s.planets.length > 1 && s.twin !== true) (sb.how[k] === PW.DWARF ? dwarfs : sb.how[k] === PW.WHOLE ? whole : []).push(k);
    });
    ok(dwarfs.length > 1 && whole.length > 1, `white dwarfs and whole suns with planets (${dwarfs.length}, ${whole.length})`);
    const weigh = (k) => ({ mass: PW.massOf(sb, systems[k], k), size: PW.sunRadiusOf(sb, systems[k], k), grown: sb.grown[k], how: sb.how[k], planets: systems[k].planets.map((p) => [p.a, p.radius]) });
    const openCard = (k) => {
      engine.action(state, EW.EDIT_CLOSE, values, env);
      engine.card(state);
      // (As a press on the sun makes it: `openEdit`.)
      const grow = { m: PW.massOf(sb, systems[k], k) / systems[k].mass, r: PW.sunRadiusOf(sb, systems[k], k) / systems[k].radius };
      state.edit = { k, id: `s${k}`, es: EM.makeEditState(systems, LY.bodiesOf(systems), k, ST.simTime(galaxy), grow), taken: false, bound: new Map(), was: null, version: 1, sent: 0, since: 0 };
    };
    const reads = () => {
      state.edit.version += 1;
      const { card } = engine.card(state);
      const said = (key) => card.rows.find((row) => row.key === key)?.text;
      return [said('mass'), said('radius')];
    };
    const cases = [['a whole sun', whole[0], 1], ['a whole sun that had grown', whole[1], 1.5], ['a white dwarf', dwarfs[0], 1], ['a white dwarf that had grown', dwarfs[1], 1.75]];
    for (const [what, k, grown] of cases) {
      sb.grown[k] = grown;
      FL.goTo(galaxy, k, O.galaxyValues(state, values), -1);
      frames(state, 60);
      openCard(k);
      const before = weigh(k);
      const said = reads();
      engine.action(state, EW.EDIT_RESET, values, env);
      assert.deepEqual(weigh(k), before, `${what}: RESET with nothing changed changes nothing`);
      engine.action(state, EW.editAction(`s${k}`, 'mass', 1000), values, env);
      ok(state.edit.taken && sb.how[k] === PW.GONE, `${what}: 1,000 suns takes the system off its rails`);
      const planets = [...state.edit.bound].filter(([id]) => /p\d+$/.test(id)).map(([, body]) => body);
      let n = 0;
      while (n < 900 && planets.filter((body) => !body.alive).length < 2) {
        frames(state, 10);
        n += 10;
      }
      ok(planets.filter((body) => !body.alive).length >= 2, `${what}: it swallowed two planets (${(n / 60).toFixed(1)} s)`);
      // (What anything gave the sun while its system was loose is not its own.)
      sb.grown[k] += 0.25;
      engine.action(state, EW.EDIT_RESET, values, env);
      const now = weigh(k);
      ok(now.mass === before.mass && now.size === before.size, `${what}: after RESET it weighs ${now.mass.toFixed(4)} and is ${now.size.toFixed(4)} across, as before (${before.mass.toFixed(4)}, ${before.size.toFixed(4)})`);
      assert.deepEqual(now, before, `${what}: its growth, its state and its planets too`);
      assert.deepEqual(reads(), said, `${what}: the card reads as it did`);
      engine.action(state, EW.EDIT_RESET, values, env);
      frames(state, 120);
      assert.deepEqual(weigh(k), before, `${what}: RESET twice, and two seconds on, the same`);
      sb.grown[k] = 1;
    }
    if (lives) { console.log(`  2. RESET, suns living by their book: ${cases.map(([what]) => what).join(', ')}: the same`); continue; }
    // A dwarf its galaxy's age no longer makes one (time dragged back while it was loose) comes back whole.
    const k = dwarfs[0];
    openCard(k);
    engine.action(state, EW.editAction(`s${k}`, 'mass', 1000), values, env);
    const age = galaxy.age;
    ST.ageStars(galaxy, 0);
    engine.action(state, EW.EDIT_RESET, values, env);
    ok(sb.how[k] === PW.WHOLE, 'a dwarf of a galaxy grown younger since comes back a whole sun');
    ST.ageStars(galaxy, age);
    ok(sb.how[k] === PW.DWARF, 'and dies again with its galaxy');
    // Younger and back again while it is loose: the dwarf it was.
    openCard(k);
    engine.action(state, EW.editAction(`s${k}`, 'mass', 1000), values, env);
    ST.ageStars(galaxy, 0);
    ST.ageStars(galaxy, age);
    engine.action(state, EW.EDIT_RESET, values, env);
    ok(sb.how[k] === PW.DWARF, 'younger and back while loose, it comes back a dwarf');
    console.log(`  2. RESET: ${cases.map(([what]) => what).join(', ')}: mass, size and growth to the last bit`);
  }

  /* ------------------------------------------------------------------ 3. THE COUNTDOWN */
  /** The universe's years at the moment your clock shows. */
  const yearsNow = (state) => {
    const t = (B.simNow(clockOf(state), real) - C.CYCLE_EPOCH) / LENGTH;
    return COS.yearsAt(t - Math.floor(t));
  };
  const paces = [['1 HOUR/S', () => paceClock(B.HOUR_S)], ['1,000 YEARS/S', () => paceClock(1000 * YEAR_S)], ['1 MYR/S', () => paceClock(1e6 * YEAR_S)], ['LIVE x5', () => ({ ...multiple(1), speed: 5 })]];
  /**
   * The words `read()` gives, on each clock, against when it happens: read from a little before, then the clock run on to two
   * seconds before that moment (as reckoned from the words) and stepped frame by frame until `happened()`.
   */
  const against = (what, state, start, read, happened) => {
    for (const [word, make] of paces) {
      real = at(start);
      setClock(state, { ...B.SHARED });
      frames(state, 90);
      setClock(state, make());
      frames(state, 90);
      const said = read();
      ok(said !== undefined && said.world > 0, `${what}, ${word}: a coming mark with the world time until it`);
      ok(said.words.includes(`IN ${M.spanWords(said.world)}`) && !/\d:\d\d/.test(said.words), `${what}, ${word}: said so (${said.words})`);
      // Paused: the words stand, for the sky and for a page left waiting.
      pause(state);
      frames(state, 30);
      const stood = read();
      frames(state, 120);
      const later = read(500);
      ok(stood.words === later.words && stood.world === later.world, `${what}, ${word}: paused, the words stand still (${stood.words}, then ${later.words})`);
      pause(state);
      frames(state, 1);
      const from = read();
      const [years, was] = [yearsNow(state), real];
      const clock = clockOf(state);
      // The real moment the words come to: a pace runs so many world seconds a second; a multiple, the cycle's own share.
      const due = clock.pace > 0 ? real + (from.world / clock.pace) * 1000 : (() => {
        const want = years + from.world / YEAR_S;
        let [lo, hi] = [real, real + LENGTH / 50]; // (well inside this cycle)
        for (let i = 0; i < 60; i += 1) {
          real = (lo + hi) / 2;
          if (yearsNow(state) < want) lo = real;
          else hi = real;
        }
        real = was;
        return hi;
      })();
      // (A step of the cycle's own clock, a double of today's milliseconds, is up to a couple of years: more than a frame at 1 HOUR/S.)
      const frame = Math.max(FRAME, clock.pace > 0 ? ((6 * YEAR_S) / clock.pace) * 1000 : 0);
      ok(!happened(), `${what}, ${word}: not yet`);
      real = Math.max(real, due - 60 * frame);
      let n = 0;
      while (n < 200 && !happened()) {
        real += frame;
        perf += FRAME;
        engine.step(state, values, env);
        n += 1;
      }
      ok(happened() && Math.abs(real - due) <= frame * 1.01, `${what}, ${word}: it happens in the frame the words run out (${((real - due) / frame).toFixed(2)} frames off)`);
    }
  };
  // The web: a galaxy a great hole takes.
  if (part(3)) {
    const state = open(0.3);
    const { cosmos } = state;
    const column = cosmos.cycle.swallow;
    const taken = [];
    for (let i = 0; i < cosmos.cycle.matter.n; i += 1) if (column[i] > 0.4 && column[i] < 0.75) taken.push(i);
    taken.sort((a, b) => column[a] - column[b]);
    const target = taken[Math.floor(taken.length / 2)];
    const share = column[target];
    const aim = () => {
      const cam = S.camForDot(cosmos, target, 8, Math.round(w / 2), Math.round(h / 2), env);
      Object.assign(cosmos.root, { cam: { ...cam }, camTo: { ...cam }, aim: null });
    };
    const mark = () => {
      aim();
      engine.step(state, values, env);
      aim();
      return engine.marks(state, values, env)?.marks.find((one) => one.key === `w${target}`);
    };
    const read = (since = 0) => {
      const m = mark();
      return m === undefined ? undefined : { world: m.web.world, words: M.webWords(m.web, since)[0] };
    };
    const start = share - 40 / (MINUTES * 60);
    against('the web', state, start, read, () => cosmos.rails.f >= share);
    real = at(start);
    setClock(state, { ...B.SHARED });
    frames(state, 3);
    const { web } = mark();
    const s = Math.floor(web.left - 2);
    ok(web.world === undefined && M.webWords(web, 2)[0] === `IN 0:${String(s).padStart(2, '0')} (${M.yearsWords(web.years * ((web.left - 2) / web.left))})`, `on the shared clock the web's words are as they were (${M.webWords(web, 2)[0]})`);
  }
  // Inside a galaxy: a FATED crash, and one of the galaxy's own.
  if (part(3)) {
    const seen = (globalThis.__debaserFatedSeen = {});
    let state = null;
    let event = null;
    let from = 0;
    let tries = 0;
    // (Since RED GLOW 2 a fated crash plays only while its galaxy has suns: fewer are still ahead, so look earlier in the hour and further.)
    const LOOK = 0.4;
    for (; tries < 120 && event === null; tries += 1) {
      state = open(LOOK);
      from = dotOf(state, ['young', 'burning', 'fading'], from);
      into(state, from);
      from += 1;
      setClock(state, { ...B.SHARED });
      frames(state, 2);
      const gap = 1 / MINUTES;
      const list = (seen.list ?? []).filter((e) => e.at > LOOK && e.at < 0.8);
      event = list.find((e, i) => (e.kind === 'fall' || e.kind === 'ring') && state.galaxy.sb.how[e.system] === PW.WHOLE && (i === 0 || e.at - list[i - 1].at > gap)) ?? null;
    }
    ok(event !== null, `a galaxy with a crash of its own fate, found at try ${tries} (${event?.kind}, ${event?.target})`);
    console.log(`  (a galaxy with a fated crash ahead: try ${tries}, a ${event.kind} at ${event.at.toFixed(3)})`);
    state.crashes = 'all';
    // There, looking at it.
    FL.goTo(state.galaxy, event.system, O.galaxyValues(state, values), -1);
    frames(state, 420);
    const mark = () => engine.marks(state, values, env)?.marks.find((one) => one.key === `fated:${event.id}`);
    const read = (since = 0) => {
      const m = mark();
      return m === undefined ? undefined : { world: m.fated.world, words: M.fatedWords(m.fated, since)[0], soon: m.soon };
    };
    const start = event.at - 40 / (MINUTES * 60);
    // (A sinking moon breaks up, a falling world is gone.)
    const world = state.galaxy.systems[event.system].planets[event.planet];
    real = at(start);
    frames(state, 1);
    const moons = world.moons.length;
    against('FATED', state, start, read, () => (event.kind === 'fall' ? world.gone === true : world.moons.length < moons));
    real = at(start);
    setClock(state, { ...B.SHARED });
    frames(state, 90);
    const { fated } = mark();
    const s = Math.floor(fated.left - 2);
    ok(fated.world === undefined && M.fatedWords(fated, 2)[0] === `FATED · IN 0:${String(s).padStart(2, '0')} (${s} DAYS)`, `on the shared clock a FATED mark's words are as they were (${M.fatedWords(fated, 2)[0]})`);

    delete globalThis.__debaserFatedSeen;
  }
  // One of the galaxy's own: a body let go toward a sun, foreseen.
  if (part(3)) {
    const state = open(0.45);
    into(state, dotOf(state, ['young', 'burning']));
    state.crashes = 'all';
    const { galaxy } = state;
    const { sb, systems } = galaxy;
    const k = systems.findIndex((one, i) => i > 20 && sb.how[i] === PW.WHOLE && one.planets.length < 2);
    FL.goTo(galaxy, k, O.galaxyValues(state, values), -1);
    frames(state, 700); // (there, and settled)
    const sun = PW.centreOf(sb, systems[k], k, { x: 0, y: 0, z: 0 });
    for (const [word, make] of [['the shared clock', () => ({ ...B.SHARED })], ['1 HOUR/S', () => paceClock(B.HOUR_S)], ['1 DAY/S', () => paceClock(B.DAY_S)], ['LIVE x10', () => multiple(10)]]) {
      setClock(state, make());
      for (const body of sb.free) body.alive = false;
      frames(state, 3);
      const gap = systems[k].reach * 1.2 + 6;
      const body = PW.addFree(sb, PW.PLANET, { x: sun.x, y: sun.y + gap, z: sun.z }, { x: 0, y: -gap / 6, z: 0 }, 0.02, 0.1, 0.5, 0);
      sb.touched = true;
      frames(state, 30);
      const own = () => engine.marks(state, values, env)?.marks.find((one) => one.soon && one.fated === undefined && one.key !== 'xaim');
      const m = own();
      ok(m !== undefined, `${word}: a crash of the galaxy's own foreseen`);
      const rate = engine.marks(state, values, env).rate;
      const words = M.crashWhen(m, rate, 0);
      if (word === 'the shared clock') {
        ok(m.world === undefined && words === `CRASH IN ${m.about ? 'ABOUT ' : ''}${M.spanWords(-m.ago)}` && M.crashWhen(m, rate, 1) !== words, `on the shared clock its words are as they were (${words})`);
        continue;
      }
      pause(state);
      frames(state, 60);
      const still = own();
      ok(still !== undefined && M.crashWhen(still, rate, 500) === `CRASH IN ${still.about ? 'ABOUT ' : ''}${M.spanWords(-still.world)}`, `${word}: paused, its words stand still`);
      const said = -still.world;
      if (word === 'LIVE x10') {
        // (In the last round: after so long a pause the look-ahead starts again once, and the next crash's mark comes 3 frames later than the 30 above.) Longer than the foresight's memory (4,096 steps): the copy waits at its lead, and the mark never drops out.
        let gone = 0;
        for (let i = 0; i < 4300; i += 1) {
          frames(state, 1);
          if (own()?.world !== still.world) gone += 1;
        }
        ok(gone === 0, `${word}: paused for over a minute, the mark and its words stand on every frame (${gone} of 4300 without)`);
      }
      pause(state);
      const was = { world: B.worldSince(clockOf(state), real), years: yearsNow(state) };
      let n = 0;
      while (body.alive && n < 1200) {
        frames(state, 1);
        n += 1;
      }
      const ran = clockOf(state).pace > 0 ? B.worldSince(clockOf(state), real) - was.world : (yearsNow(state) - was.years) * YEAR_S;
      ok(!body.alive && Math.abs(ran / said - 1) < 0.08, `${word}: your clock ran ${M.spanWords(ran)} until it, and the words said ${M.spanWords(said)}`);
    }
  }
  if (part(3)) console.log('  3. the countdown is on the clock you see, and stands when it is paused');
  console.log(`check-sandbox-faults: OK (${held} claims)`);
}

if (process.argv.includes('--plants')) void plants();
else check();
