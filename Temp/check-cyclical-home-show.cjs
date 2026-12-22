// HOME's LIFE and ENTROPY keys (LIFE-LAYER.md §15.1 steps 3 and 4; home-show.ts, home-show-sky.ts and their hook lines in
// dive.ts), on HOME's own worlds and then in the sky itself, rolled into by the wheel:
//   1. LIFE follows life/where.ts at every age: nothing lives before 200 million years, the ignition rises, the winnowing thins
//      it, every breathing world is green by 300; suns not out are not counted; the home picked is always alive;
//   2. ENTROPY: none before 10 million years, rising to a world's own sunrise, running out to nothing at POINT B, none on a
//      world the winnowing lets go; its words say how much time is left and never that anything is written;
//   3. the LIFE scale: there and back, its marks in order, and many times wider to drag through than on the TIMELINE's;
//   4. in the sky: each key lights only round suns with something to show, where the picture has that sun (its true distance),
//      the clock's moment moves it, the counts reach the panel, OFF puts the picture back dot for dot, and the page's word is
//      no touch (HOME's drift goes on); away from HOME nothing is said.
//   node Temp/check-cyclical-home-show.cjs            (the check)
//   node Temp/check-cyclical-home-show.cjs --plants   (main's dive.ts first, then each planted fault: every one must be caught)
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const LIB = path.join(ROOT, 'app', 'lib');
const CYC = path.join(LIB, 'backdrops', 'cyclical');
/** Main as this was built from it: the sky with no LIFE or ENTROPY. */
const BEFORE = 'f3dbc642';

const PLANTS = [
  ["main's dive.ts: the keys light nothing", 'dive.ts', null],
  ['LIFE from the start of the cycle', 'home-show.ts', ['const life = lifeOfWorld(world, home, years);', 'const life = lifeOfWorld(world, home, Math.max(years, 1e9));']],
  ['the home picked left barren', 'home-show.ts', ['world.key === home ? { ...world.facts, home: true } : world.facts', 'world.facts']],
  ['a sun gone still lit', 'home-show-sky.ts', [' && sb.how[k] === WHOLE, ask.home', ', ask.home']],
  ['a sun blown apart still lit', 'home-show-sky.ts', ['sb.how[k] === WHOLE, ask.home', 'sb.how[k] !== 1, ask.home']],
  ["the sun's glow laid over the world it is behind", 'home-show-sky.ts', ['own !== undefined && scale === 2', 'own !== undefined']],
  ['suns not out counted', 'home-show.ts', ['    if (!shown(system)) continue;\n', '']],
  ['potential that never runs out', 'home-show.ts', ['return room * rise * timeLeft(years);', 'return room * rise;']],
  ['potential before there is any gas', 'home-show.ts', ['w.litAt === null || years < LIFE_YEARS.protoFrom', 'w.litAt === null']],
  ['potential on worlds the winnowing lets go', 'home-show.ts', ['  if (room < HABIT.line) return 0;\n', '']],
  ["the LIFE scale as wide as the cycle", 'home-show.ts', ['to: 470e6', 'to: 60e9']],
  ['an age made up where there is no scale', 'home-show.ts', ['const at = noScale ? NO_SCALE : age ?', 'const at = false ? NO_SCALE : true ?']],
  ['an unknown word shown as LIFE', 'home-show.ts', ["which === 'life' || which === 'entropy' ? which : 'off'", "which === 'entropy' ? which : 'life'"]],
  ["the lights put by the followed sun's ruler, not the galaxy's", 'home-show-sky.ts', ['const camera = galaxyCameraOf(galaxy, CAMERA);', 'const camera = galaxy.camera;']],
  ['stirring drawn as green', 'home-show-sky.ts', ['!life ? LIGHTS.entropy : sun.green > 0 ? LIGHTS.green : LIGHTS.stirring;', '!life ? LIGHTS.entropy : LIGHTS.green;']],
  ['lights that do not shrink with the galaxy', 'home-show-sky.ts', ['Math.min(kind.most, Math.max(kind.least, (kind.size * camera.focal) / WHERE.depth))', 'kind.most']],
  ['the glow with no edge', 'home-show-sky.ts', ['const a = u > 0 ? light * u : 0;', 'const a = light;']],
  ['glows that pile up where suns crowd', 'home-show-sky.ts', ['if (a > GLOW.strength[i]) {\n        if (GLOW.strength[i] === 0) GLOW.cells[GLOW.count++] = i;\n        GLOW.strength[i] = a;', 'if (a > 0) {\n        if (GLOW.strength[i] === 0) GLOW.cells[GLOW.count++] = i;\n        GLOW.strength[i] += a;']],
  ["a light that outshines the suns", 'home-show-sky.ts', ['part * (1 - SPARE * bright)', 'part']],
  ['a light on empty sky mixed from black', 'home-show-sky.ts', ['was === 0 ? ground : was', 'was']],
  ['the sun come up to left unmarked', 'home-show-sky.ts', ['    if (own !== undefined && scale === 2) lightSun(own, life, galaxy, galaxy.camera, true, palette, w, h, rings);\n', '']],
  ['OFF that stays on', 'home-show-sky.ts', ['  else kept.show = show;\n', "  else if (show !== 'off') kept.show = show;\n"]],
  ['the moment kept from the first picture', 'home-show-sky.ts', ['kept.years !== ask.years || ', 'Number.isNaN(kept.years) || ']],
  ["the page's word taken as a touch", 'dive.ts', ['  if (takeShow(state, action)) return;\n', '  if (takeShow(state, action)) {\n    if (state.drift !== undefined) state.drift.alone = 0;\n    return;\n  }\n']],
];

if (process.argv.includes('--plants')) {
  // Each in a process of its own, three at a time.
  const run = (k) =>
    new Promise((done) => {
      const child = spawn(process.execPath, [__filename, '--plant', String(k)], { cwd: ROOT });
      let out = '';
      child.stdout.on('data', (d) => (out += d));
      child.stderr.on('data', (d) => (out += d));
      child.on('close', (code) => done({ k, code, out }));
    });
  (async () => {
    const results = [];
    const left = PLANTS.map((_, k) => k);
    await Promise.all(Array.from({ length: 3 }, async () => { while (left.length > 0) results.push(await run(left.shift())); }));
    let missed = 0;
    for (const { k, code, out } of results.sort((a, b) => a.k - b.k)) {
      const why = out.split('\n').find((line) => line.startsWith('FAIL'));
      // Caught means one of the claims failed, not that the planted code fell over or its place has moved.
      const caught = code === 1 && why !== undefined;
      if (!caught) missed += 1;
      console.log(`${caught ? 'CAUGHT' : 'MISSED'} ${PLANTS[k][0]}: ${(why ?? out.trim().split('\n').pop() ?? '').slice(0, 190)}`);
    }
    console.log(missed === 0 ? `all ${PLANTS.length} caught` : `${missed} of ${PLANTS.length} MISSED`);
    process.exit(missed === 0 ? 0 : 1);
  })();
} else check();

function check() {
  const at = process.argv.indexOf('--plant');
  if (at > 0) {
    const [, file, swap] = PLANTS[Number(process.argv[at + 1])];
    const real = fs.readFileSync;
    const target = path.join(CYC, file);
    const before = swap === null ? execFileSync('git', ['show', `${BEFORE}:app/lib/backdrops/cyclical/${file}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1e8 }) : null;
    fs.readFileSync = (name, ...rest) => {
      const text = real(name, ...rest);
      if (path.resolve(String(name)) !== target) return text;
      if (before !== null) return before;
      const plain = String(text).replace(/\r\n/g, '\n');
      if (!plain.includes(swap[0])) throw new Error(`STALE plant: "${swap[0]}" is not in ${file}`);
      return plain.replace(swap[0], () => swap[1]);
    };
  }
  const { loadTs } = require('./cyclical/ts-load.cjs');
  const cyc = (name) => loadTs(path.join(CYC, `${name}.ts`));
  const SH = cyc('home-show'), SK = cyc('home-show-sky'), O = cyc('dive'), CO = cyc('cosmology'), LW = loadTs(path.join(LIB, 'life', 'where.ts'));
  const S = cyc('sim'), C = cyc('cycle'), G = cyc('galaxies'), B = cyc('sandbox'), E = loadTs(path.join(LIB, 'backdrops', 'engine.ts')), K = loadTs(path.join(LIB, 'backdrops', 'knobs.ts'));
  const SF = loadTs(path.join(LIB, 'backdrops', 'starfieldplus', 'sim.ts')), U = loadTs(path.join(LIB, 'backdrops', 'starfieldplus', 'universe.ts'));
  const PW = loadTs(path.join(LIB, 'backdrops', 'starfieldplus', 'powers.ts'));
  const { CYCLICAL_DEF } = cyc('def');
  const { OMEGA_DEFAULT } = cyc('looks');

  let passed = 0;
  let place = '';
  const fails = [];
  const ok = (cond, what) => (cond ? (passed += 1) : fails.push(`${what}${place}`));

  /* ---- HOME, rolled into by the wheel at a moment its dot is free (as check-omega-drift does) */
  S.AUTO.on = false;
  const [W, H] = [300, 162];
  let t = 0;
  S.CYCLICAL_CLOCK.now = () => t;
  S.CYCLICAL_CLOCK.perf = () => t;
  cyc('aim-path').AIM_CLOCK.now = () => t;
  loadTs(path.join(LIB, 'backdrops', 'starfieldplus', 'grand.ts')).CARE.now = () => t;
  const v = K.parseValues(CYCLICAL_DEF, { ...OMEGA_DEFAULT, minutes: 10, detail: 'high' });
  let seed = 4242;
  const random = () => (seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const e = O.omegaEngine;
  const homeDot = (ms) => {
    t = ms;
    const env = { w: W, h: H, pointer: null, solids: [], random, ground: 0 };
    const st = e.init(env, v);
    e.step(st, v, env);
    // (Since RED GLOW HOME is born like any other, in most hours after the 1 billion years asked about here: an hour when it is lit by then.)
    if (cyc('fate').stageOf(cyc('fate').fateOf(cyc('fate').fateAt(st.cosmos.cycle, S.homeDotOf(st.cosmos.cycle), cyc('fate').newFate())), CO.fOfYears(1e9)).stage !== 'young') return -1;
    const { matter } = st.cosmos.cycle;
    for (let i = 0; i < matter.n; i += 1) if (st.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(st.cosmos.u, st.cosmos.n, matter, i) === G.HOME_SEED) return i;
    return -1;
  };
  let [T0, DOT] = [-1, -1];
  for (let n = 1086; n < 1300 && T0 < 0; n += 1) {
    for (const share of [0.4, 0.5]) {
      if (T0 >= 0) break;
      const ms = C.CYCLE_EPOCH + (n + share) * 600000;
      const d = homeDot(ms);
      if (d >= 0) [T0, DOT] = [ms, d];
    }
  }
  t = T0;
  const env = { w: W, h: H, pointer: { x: W / 2, y: H / 2, down: false }, solids: [], random, ground: 0 };
  const s = e.init(env, v), px = new Uint32Array(W * H);
  cyc('darkmatter').pourOf(s.cosmos.cycle, 1e9);
  const frame = () => {
    t += 1000 / 60;
    e.step(s, v, env);
    e.render(s, v, px, palette, env);
  };
  const there = S.dotAt(s.cosmos, DOT, env);
  [env.pointer.x, env.pointer.y] = [there.x, there.y];
  for (let j = 0; j < 6; j += 1) frame();
  // Away from HOME the page's word is taken and nothing is said or lit.
  e.action(s, 'home-show life', v, env);
  ok(SH.shownCount(e.meters(s, v, env)) === null, '4: on the web, LIFE says nothing');
  e.action(s, 'home-show off', v, env);
  for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) {
    e.action(s, 'wheel-in', v, env);
    for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) frame();
  }
  if (s.rung !== 'galaxy' || s.seed !== G.HOME_SEED) throw new Error('the roll did not end in HOME');
  [env.pointer.x, env.pointer.y] = [W / 2, H / 2];
  const g = s.galaxy;
  frame();
  for (let j = 0; j < 1200 && (g.visit === null || g.visit.arrive < 1 || g.visit.behind === true); j += 1) frame();

  const { worlds: map, breathing } = O.homeWorlds(g);
  const worlds = [...map].map(([key, { facts }]) => ({ key, facts }));
  const all = () => true;
  const MYR = 1e6;

  /* ---- 1. LIFE, on HOME's own worlds */
  {
    const at = (myr) => SH.showAt(worlds, all, -1, myr * MYR).count;
    ok([1, 15, 30, 150, 199].every((myr) => at(myr).green + at(myr).stirring === 0), '1: nothing lives before 200 million years');
    const [a, b, c] = [at(205).stirring, at(215).stirring, at(240).stirring];
    ok(a > 0 && b > a && c > b, `1: the ignition is a wave (${a}, ${b}, ${c} worlds stirring at 205, 215, 240 million years)`);
    ok(at(300).green + at(300).stirring < c, `1: the winnowing thins it (${c} to ${at(300).green + at(300).stirring})`);
    ok(at(470).green === breathing.length && at(470).stirring === 0, `1: every breathing world is green by 470 (${at(470).green} of ${breathing.length}), nothing else left stirring`);
    let wrong = 0;
    for (const myr of [40, 210, 245, 270, 320, 400, 1000]) {
      const count = at(myr);
      const stages = worlds.map(({ facts }) => LW.lifeAt(facts, myr * MYR).stage);
      if (count.green !== stages.filter((x) => x === 'GREEN').length || count.stirring !== stages.filter((x) => x === 'STIRRING').length || count.worlds !== worlds.length) wrong += 1;
    }
    ok(wrong === 0, '1: the counts are life/where.ts\'s own, age by age');
    const half = SH.showAt(worlds, (k) => k < 100, -1, 1e9);
    ok(half.count.worlds === worlds.filter(({ key }) => key < 100 * 256).length && half.suns.every((sun) => sun.system < 100), '1: a sun not out is neither counted nor lit');
    const bare = worlds.find(({ facts }) => LW.lifeAt(facts, 1e9).stage === 'BARREN');
    ok([1e6, 1e9].every((years) => SH.showAt([bare], all, bare.key, years).count.green === 1), '1: the home picked is always alive');
    ok(SH.readShowAction('home-show life') === 'life' && SH.readShowAction('home-show junk') === 'off' && SH.readShowAction('home-pick none') === undefined, '1: the page\'s word is read, junk is OFF, another\'s is not taken');
  }

  /* ---- 2. ENTROPY */
  {
    const kept = worlds.filter(({ key }) => breathing.includes(key)).map(({ facts }) => facts);
    const lost = worlds.filter(({ key }) => !breathing.includes(key)).map(({ facts }) => facts);
    ok(kept.every((w) => SH.potential(w, 9e6) === 0), '2: nothing could be written before the gas gathers (10 million years)');
    ok(kept.every((w) => SH.potential(w, (10e6 + w.litAt) / 2) > 0 && SH.potential(w, (10e6 + w.litAt) / 2) < SH.potential(w, w.litAt)), '2: it rises to a world\'s own sunrise');
    ok(kept.every((w) => [1e9, 1e10, 3e10, 5.9e10].every((y, k, ys) => k === 0 || SH.potential(w, y) < SH.potential(w, ys[k - 1]))), '2: then it runs out with the time left');
    ok(kept.every((w) => SH.potential(w, SH.WRITE_ENDS) === 0) && SH.timeLeft(0) === 1, '2: none is left at POINT B');
    ok(lost.length > 0 && lost.every((w) => SH.potential(w, 1e9) === 0), '2: none on a world the winnowing lets go');
    const { count } = SH.showAt(worlds, all, -1, 1e10);
    const lines = SH.entropyLines(count, CO.fOfYears(1e10));
    ok(lines[0] === `MORE COULD BE WRITTEN ROUND ${count.room} OF ${count.suns} SUNS` && lines[1] === `${Math.round(100 * (1 - 1e10 / SH.WRITE_ENDS))}% OF THE TIME TO WRITE IT IS LEFT`, `2: its words are its counts (${lines.join(' / ')})`);
    ok(SH.entropyLines({ ...count, room: 0 }, 0.1)[0] === 'NOTHING COULD BE WRITTEN YET' && SH.entropyLines({ ...count, room: 0 }, 0.9)[0] === 'NOTHING MORE CAN BE WRITTEN', '2: before and after there is any');
  }

  /* ---- 3. the LIFE scale and the words */
  {
    const marks = SH.lifeMarks();
    ok(marks.every((m, k) => m.f >= 0 && m.f <= 1 && (k === 0 || m.f > marks[k - 1].f)), '3: its marks are on it, in order');
    ok([0, 0.1, 0.5, 0.93, 1].every((u) => Math.abs(SH.lifeScaleOf(SH.fOfLifeScale(u)) - u) < 1e-6), '3: a place on it is a moment, and back');
    const wide = marks[2].f - marks[1].f;
    const thin = CO.fOfYears(250e6) - CO.fOfYears(200e6);
    ok(wide > 0.1 && thin < wide / 5, `3: the ignition can be dragged through (${(wide * 100).toFixed(0)}% of this scale, ${(thin * 100).toFixed(2)}% of the TIMELINE)`);
    ok(SH.lifeMoment(CO.fOfYears(232e6), true) === `PREVIEW · ${CO.ageAt(CO.fOfYears(232e6))} IN · THE IGNITION` && SH.lifeMoment(CO.fOfYears(1e10), false) === 'NOW · 10.0 BILLION YEARS IN · COSMIC DAWN', '3: the moment in words');
    ok(/^NOW · NO SCALE · /.test(SH.lifeMoment(0.99, false)) && /^NOW · AGE — · /.test(SH.lifeMoment(0.95, false)), `3: where the panel gives no age, none is made up (${SH.lifeMoment(0.95, false)} / ${SH.lifeMoment(0.99, false)})`);
    const parts = SH.lifeParts({ green: 12, stirring: 1, worlds: 690, room: 0, suns: 0 });
    ok(parts.green === '12 WORLDS GREEN' && parts.stirring === '1 STIRRING' && parts.rest === 'OF 690', '3: LIFE\'s count in words');
    ok(SH.lifeParts({ green: 0, stirring: 0, worlds: 690, room: 0, suns: 0 }).rest === 'NOTHING LIVES YET', '3: and when nothing lives');
  }

  /* ---- 4. in the sky: as it is arrived at, then from a sun followed (where the camera is in that sun's own ruler, the galaxy 211 times as far) */
  const tried = (where) => {
    try {
      inSky(where);
    } catch (error) {
      fails.push(`4: the sky's half fell over [${where}]: ${String(error && error.message ? error.message : error).split('\n')[0]}`);
    }
  };
  tried('arrived');
  e.action(s, 'next', v, env);
  for (let j = 0; j < 1500 && (g.visit === null || g.visit.heart !== undefined || g.visit.spot !== undefined || g.visit.arrive < 1); j += 1) frame();
  for (let k = 0; k < 40 && O.scaleOf(s) !== 1; k += 1) {
    e.action(s, 'wheel-out', v, env);
    for (let j = 0; j < 20; j += 1) frame();
  }
  for (let j = 0; j < 60; j += 1) frame();
  ok(s.rung === 'galaxy' && O.scaleOf(s) === 1 && g.ruler.g > 1, `4: a sun followed, at GALAXY scale, in its own ruler (scale ${O.scaleOf(s)}, ${g.ruler.g})`);
  tried('a sun followed');

  /* ---- 4b. come up to a sun with life, to SYSTEM scale: its worlds are far off the screen at their true distances, so the sun keeps its own mark */
  {
    const lively = () => g.visit !== null && g.visit.system >= 0 && SH.showAt(worlds, all, -1, 1e9).suns.some((sun) => sun.system === g.visit.system && sun.green > 0 && sun.room > 0);
    for (let n = 0; n < 8 && !lively(); n += 1) {
      e.action(s, 'next', v, env);
      for (let j = 0; j < 1500 && (g.visit === null || g.visit.heart !== undefined || g.visit.spot !== undefined || g.visit.arrive < 1); j += 1) frame();
    }
    for (let k = 0; k < 120 && O.scaleOf(s) < 2; k += 1) {
      e.action(s, 'wheel-in', v, env);
      for (let j = 0; j < 12; j += 1) frame();
    }
    for (let j = 0; j < 120; j += 1) frame();
    ok(lively() && O.scaleOf(s) === 2, `4: up at a living sun, at SYSTEM scale (scale ${O.scaleOf(s)})`);
    const clock = s.cosmos.root.sandbox.clock;
    s.cosmos.root.sandbox.clock = B.setPace(B.scrubTo(clock, t, B.momentAt(clock, t, 10, CO.fOfYears(1e9))), t, B.HOUR_S, 10);
    const draw = (show) => {
      e.action(s, `home-show ${show}`, v, env);
      const out = new Uint32Array(W * H);
      e.render(s, v, out, palette, env);
      return out;
    };
    const bare = draw('off');
    const k = g.visit.system;
    const at = U.project(g.camera, g.systems[k].x + g.sb.off[k * 3], g.systems[k].y + g.sb.off[k * 3 + 1], g.systems[k].z + g.sb.off[k * 3 + 2], W, H, { sx: 0, sy: 0, depth: 0 });
    for (const show of ['life', 'entropy']) {
      const out = draw(show);
      const round = out.reduce((n, colour, i) => n + (colour !== bare[i] && Math.hypot((i % W) - at.sx, Math.floor(i / W) - at.sy) <= SK.SUN_GLOW_MOST ? 1 : 0), 0);
      ok(at.depth > 0 && at.sx > 0 && at.sx < W && at.sy > 0 && at.sy < H && round > 20, `4: ${show.toUpperCase()} still marks the sun come up to (${round} cells round it, at ${at.sx.toFixed(0)}, ${at.sy.toFixed(0)})`);
    }
    const back = draw('off');
    ok(back.every((colour, i) => colour === bare[i]), '4: OFF puts the SYSTEM picture back, dot for dot');
    // At a world (PLANET scale) the sun gets no glow: it may be behind the world. No world's ring asked for here, so nothing at all.
    for (const show of ['life', 'entropy']) {
      e.action(s, `home-show ${show}`, v, env);
      const out = bare.slice();
      SK.drawHomeShow(s, { galaxy: g, worlds: map, count: g.systems.length, home: -1, years: 1e9 }, 3, () => null, out, palette, W, H, 0);
      const laid = out.reduce((n, colour, i) => n + (colour === bare[i] ? 0 : 1), 0);
      ok(laid === 0, `4: ${show.toUpperCase()} lays no sun's glow over a world (${laid} cells)`);
    }
    e.action(s, 'home-show off', v, env);
  }

  function inSky(where) {
    place = ` [${where}]`;
    // The picture with neither key, at the moment last dragged to. It is taken again at every drag: the sky's own AFTERGLOW
    // keeps a trail of where things were, so two moments' pictures differ with the keys off.
    let off;
    const scrub = (years) => {
      const clock = s.cosmos.root.sandbox.clock;
      s.cosmos.root.sandbox.clock = B.setPace(B.scrubTo(clock, t, B.momentAt(clock, t, 10, CO.fOfYears(years))), t, B.HOUR_S, 10);
      off = draw('off');
    };
    /** The same moment of the same sky, drawn again. */
    const draw = (show) => {
      e.action(s, `home-show ${show}`, v, env);
      const out = new Uint32Array(W * H);
      e.render(s, v, out, palette, env);
      return out;
    };
    const differ = (a, b) => a.reduce((cells, colour, i) => (colour === b[i] ? cells : [...cells, i]), []);
    const reading = () => SH.shownCount(e.meters(s, v, env));
    const camera = SF.galaxyCameraOf(g);
    const placeOf = (k) => {
      const at = U.project(camera, g.systems[k].x + g.sb.off[k * 3], g.systems[k].y + g.sb.off[k * 3 + 1], g.systems[k].z + g.sb.off[k * 3 + 2], W, H, { sx: 0, sy: 0, depth: 0 });
      return at.depth > 0 ? { x: at.sx, y: at.sy, depth: at.depth } : null;
    };
    scrub(1e9);
    ok(differ(off, draw('off')).length === 0, '4: the same moment draws the same picture (so a difference is the key\'s)');
    ok(reading() === null, '4: OFF says nothing to the panel');
    const big = where !== 'arrived';
    for (const [show, years] of [['life', 350e6], ['life', 1e9], ['entropy', 1e9]]) {
      const reach = show === 'life' ? SK.LIGHTS.green.most : SK.LIGHTS.entropy.most;
      scrub(years);
      const lit = differ(off, draw(show));
      const count = reading();
      ok(count !== null && (show === 'life' ? count.green : count.room) > 50, `4: ${show.toUpperCase()}'s counts reach the panel (${JSON.stringify(count)})`);
      const live = SH.showAt(worlds, all, -1, years).suns.filter((sun) => (show === 'life' ? sun.glow : sun.room) > 0).map((sun) => placeOf(sun.system)).filter((p) => p !== null);
      const on = live.filter((p) => p.x >= 0 && p.x < W && p.y >= 0 && p.y < H);
      const stray = lit.filter((i) => !live.some((p) => Math.hypot((i % W) - p.x, Math.floor(i / W) - p.y) <= reach + 1.5)).length;
      ok(lit.length > (big ? 200 : 10) && stray === 0, `4: ${show.toUpperCase()} lights only round suns with something to show (${lit.length} cells, ${stray} astray)`);
      const unlit = on.filter((p) => !lit.some((i) => Math.hypot((i % W) - p.x, Math.floor(i / W) - p.y) <= 2)).length;
      ok(on.length > (big ? 20 : 5) && unlit <= on.length * (big ? 0.02 : 0.2), `4: ${show.toUpperCase()} lights every one on the screen (${on.length - unlit} of ${on.length})`);
    }
    // ENTROPY's glow (no dots) is never more than its own strength, less over a bright cell: a crowd does not pile up and a sun keeps its colour.
    {
      scrub(1e9);
      const lit = draw('entropy');
      const over = differ(off, lit).filter((i) => {
        const bright = Math.max(off[i] & 255, (off[i] >>> 8) & 255, (off[i] >>> 16) & 255) / 255;
        return partOf(lit[i], palette[SK.LIGHTS.entropy.dye], off[i]) > SK.LIGHTS.entropy.light * (1 - 0.75 * bright) + 0.02;
      }).length;
      ok(over === 0, `4: no cell has more of the light than it may (${over} cells over)`);
      // Over empty sky it starts from the theme's ground, which is painted in after: never a dark spot.
      const ground = E.pixel(70, 70, 70);
      env.ground = ground;
      const [bare, shone] = [draw('off'), draw('entropy')];
      env.ground = 0;
      const empty = differ(bare, shone).filter((i) => bare[i] === 0);
      const dark = empty.filter((i) => partOf(shone[i], palette[SK.LIGHTS.entropy.dye], ground) < -0.02 || aside(shone[i], palette[SK.LIGHTS.entropy.dye], ground) > 3).length;
      ok(empty.length > 5 && dark === 0, `4: on empty sky the light starts from the ground (${dark} of ${empty.length} cells do not)`);
    }
    // The picture has that sun there: what is under a light is named by the sky's own hover.
    const some = SH.showAt(worlds, all, -1, 1e9).suns.filter((sun) => sun.glow > 0).map((sun) => [sun.system, placeOf(sun.system)]).filter(([, p]) => p !== null && p.x >= 0 && p.x < W && p.y >= 0 && p.y < H);
    const named = some.filter(([k, p]) => (SF.bodyUnder(g, p.x, p.y) ?? [-1])[0] === k).length;
    // (From afar the suns lie on top of one another, and the hover names the nearer.)
    ok(some.length > (big ? 10 : 3) && named >= Math.max(1, some.length * (big ? 0.4 : 0.1)), `4: the lights are on the suns the sky has there (${named} of ${some.length} named by the hover, the rest behind another)`);
    // Seen small, the lights are small: the green ones cover no more of the suns' own patch than keeps them apart.
    {
      const lit = differ(off, draw('life')).length;
      const xs = some.map(([, p]) => p.x), ys = some.map(([, p]) => p.y);
      const patch = (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...ys) - Math.min(...ys) + 1);
      // (From afar the suns are closer than a light is wide, so there the strength claim above is the one that holds it.)
      if (big) {
        ok(lit < patch * 0.6, `4: the lights do not run together (${lit} cells of a patch of ${Math.round(patch)})`);
        // Near suns' lights are bigger than far ones': the cells lit round the five nearest against the five farthest.
        const pixels = draw('life');
        const lightAt = (p) => differ(off, pixels).filter((i) => Math.hypot((i % W) - p.x, Math.floor(i / W) - p.y) <= SK.LIGHTS.green.most + 1).length;
        const byDepth = some.map(([, p]) => p).sort((a, b) => a.depth - b.depth);
        const mean = (list) => list.reduce((sum, p) => sum + lightAt(p), 0) / Math.max(1, list.length);
        const [near, far] = [mean(byDepth.slice(0, 5)), mean(byDepth.slice(-5))];
        ok(byDepth.length >= 10 && near > far * 1.5, `4: a near sun's light is bigger than a far one's (${near.toFixed(0)} cells round the nearest, ${far.toFixed(0)} round the farthest)`);
      }
    }
    // A sun swallowed or blown apart is not lit, though the clock stands still.
    for (const [state, said] of [[PW.GONE, 'gone'], [PW.DWARF, 'blown apart']]) {
      scrub(1e9);
      draw('life');
      const was = reading();
      const dead = SH.showAt(worlds, all, -1, 1e9).suns.filter((sun) => sun.green > 0).map((sun) => sun.system).slice(0, 40);
      const how = dead.map((k) => g.sb.how[k]);
      for (const k of dead) g.sb.how[k] = state;
      draw('life');
      const now = reading();
      dead.forEach((k, n) => (g.sb.how[k] = how[n]));
      ok(dead.length === 40 && now.worlds < was.worlds && now.green < was.green, `4: a sun ${said} is neither lit nor counted (${was.worlds} worlds, then ${now.worlds})`);
    }
    // Stirring and green are two lights.
    scrub(240e6);
    const [stirring, early] = [draw('life'), off];
    scrub(1e9);
    const green = draw('life');
    const ink = (pixels, bare, name) => differ(bare, pixels).filter((i) => near(pixels[i], palette[name], bare[i])).length;
    if (big) ok(ink(stirring, early, 'light-blue') > 100 && ink(stirring, early, 'emerald') === 0 && ink(green, off, 'emerald') > 100 && ink(green, off, 'light-blue') === 0, '4: stirring is blue, green is green');
    // The clock's moment moves it; the hover says it.
    scrub(20e6);
    ok(differ(off, draw('life')).length === 0 && reading().green === 0, '4: dragged back before the ignition, no sun is lit');
    scrub(1e9);
    draw('life');
    const say = some.map(([, p]) => e.probe(s, p.x, p.y, v, env)).find((words) => words !== null && / · LIFE: /.test(words));
    ok(say !== undefined && /LIFE: \d+ WORLDS? GREEN/.test(say), `4: a living sun's hover says so (${say})`);
    ok(differ(off, draw('off')).length === 0 && reading() === null, '4: OFF puts the picture back, dot for dot');
    // No touch.
    for (let j = 0; j < 5; j += 1) frame();
    const alone = s.drift.alone;
    e.action(s, 'home-show life', v, env);
    ok(alone > 0 && s.drift.alone === alone, `4: the page's word is no touch (${alone} frames alone, then ${s.drift.alone})`);
    e.action(s, 'home-show off', v, env);
    place = '';
  }

  if (fails.length > 0) {
    for (const what of fails) console.error(`FAIL ${what}`);
    console.error(`check-cyclical-home-show: ${fails.length} FAILED, ${passed} passed`);
    process.exit(1);
  }
  console.log(`check-cyclical-home-show: ok (${passed} claims)`);

  /** Whether `now` is `was` with some of `ink` mixed in (the whole way, or part of it), and more than a rounding. */
  function near(now, inkOf, was) {
    return partOf(now, inkOf, was) > 0.1 && aside(now, inkOf, was) <= 3;
  }

  /** How far `now` is along the way from `was` to `ink`, 0 to 1. */
  function partOf(now, inkOf, was) {
    const part = (p, k) => (p >>> (8 * k)) & 255;
    let [along, whole] = [0, 0];
    for (let k = 0; k < 3; k += 1) {
      along += (part(now, k) - part(was, k)) * (part(inkOf, k) - part(was, k));
      whole += (part(inkOf, k) - part(was, k)) ** 2;
    }
    return along / Math.max(1, whole);
  }

  /** How far `now` lies off that way, in the furthest channel. */
  function aside(now, inkOf, was) {
    const part = (p, k) => (p >>> (8 * k)) & 255;
    const u = partOf(now, inkOf, was);
    return Math.max(...[0, 1, 2].map((k) => Math.abs(part(now, k) - part(was, k) - u * (part(inkOf, k) - part(was, k)))));
  }
}
