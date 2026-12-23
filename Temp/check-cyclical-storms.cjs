/**
 * STORMS YOU CAN FOLLOW, the ride inside CYCLICAL OMEGA from end to end (R1205-20; Luke, 2026-12-05: "Storms you can follow"), on
 * the engine the page and its thread run (`omegaEngine`), in places chosen by `Temp/weather/place.cjs`: a gas world and a rocky
 * one whose storm lasts. (Finding, naming and the ride itself: check-starfield-storms.cjs, on the galaxy's own engine. The key's
 * way through the page, past the windows: Temp/weather/drive-storms.cjs, in a real browser.)
 *
 * Held, on both worlds:
 *   1. ESC (and BACK OUT) lets go of a ride and does nothing else: the planet stays followed, the view where it was, OMEGA in its
 *      galaxy; the next one climbs. The page's own word for it (`storm:` with no name) does the same, and nothing with no ride;
 *   2. the page is told the ride has the view (`held`) for as long as it has, its name written or not (zoomed far out);
 *   3. TIME stopped: the ride holds still. TIME 3, forward and BACKWARDS: it falls behind only for a moment, and catches up;
 *      A height chosen with the wheel is yours: when it has to climb to keep up, it comes back down to that;
 *   4. BACKWARDS through the storm's birth: the ride lets go, the planet stays, no picture breaks; forward again, the storm comes
 *      again with the same name;
 *   5. zoomed out during a ride: it holds all the way, and ends when the view steps out from the planet to its sun;
 *   6. EDIT under a ride: another SIZE, the ride goes on; its AIR taken, it lets go and stays on the planet. The planet destroyed
 *      (made a black hole, its sun gone nova): the ride ends, no name is left, nothing breaks;
 *   7. a press on a storm's ring rides it and opens no EDIT card; a press on the planet beside every ring opens it as ever;
 *   8. no name lies over a window, by any part of it, the ridden one's too; and none is left on a nearer world that has come
 *      over its storm's ring (a brush of a few pictures does not flicker it), and it is back when the ring is.
 *   9. SANDBOX's PAUSE (at a pace of your own, slow or fast, and at a multiple of LIVE) stops a storm's pictures: riding one, the
 *      whole picture stands (its cloud, its lightning, a gas world's own ovals), and beside one its ring stands on the weather;
 *      REAL TIME slows them; let go on, they go on.
 *
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/cyclical-storms-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *
 * Alone (the red-first proof): `node Temp/check-cyclical-storms.cjs [out]`, `out` a compiled copy's folder.
 */
const fs = require('node:fs');
const path = require('node:path');
const { loadOf, sky, stormyPlace } = require('./weather/place.cjs');

// (The stopwatch held: how finely the ground is drawn, and AUTO's watch over slow frames, go by the milliseconds a machine took, and on a busy one the
// ground went on getting finer for a minute into a pause. In part 9 every tile is baked at once, so what is measured is the sky's own time.)
const hands = performance.now.bind(performance);
let watch = 0;
const stopwatch = (held) => (performance.now = held ? () => (watch += 0.001) : hands);

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'cyclical-storms-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops')) ? path.join(given, 'backdrops') : given;
const E = require(path.join(OUT, 'engine.js'));
const SM = require(path.join(OUT, 'starfieldplus/storms.js'));
const EDIT = require(path.join(OUT, 'cyclical/edit-words.js'));
const { engine, values, env } = sky(OUT);
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const B = require(path.join(OUT, 'cyclical/sandbox.js'));
const GIANTS = require(path.join(OUT, 'starfieldplus/giants.js'));
const ST = require(path.join(OUT, 'starfieldplus/state.js'));
const { CYCLICAL_CLOCK } = require(path.join(OUT, 'cyclical/sim.js'));
const pixels = new Uint32Array(env.w * env.h);

let passed = 0;
const faults = [];
const ok = (condition, message) => {
  if (condition) passed += 1;
  else faults.push(message);
};

const run = (s, steps, v = values, each = () => {}) => {
  for (let n = 0; n < steps; n += 1) {
    engine.step(s, v, env);
    each(n);
  }
};
/** A picture drawn, and the storms the page is then sent (none sent: none). */
const show = (s, v = values, e = env) => {
  engine.render(s, v, pixels, palette, e);
  return engine.marks(s, v, e)?.storms ?? [];
};
const at = (place) => {
  const s = engine.init(env, values);
  engine.action(s, loadOf(place.scene), values, env);
  run(s, 600);
  show(s);
  return s;
};
const riding = (place, settle = 900) => {
  const s = at(place);
  engine.action(s, `storm:${place.name}`, values, env);
  run(s, settle);
  return s;
};
const rideOf = (s) => s.galaxy?.storms.ride ?? null;
/** How high the view stands: the orbit's zoom, or over TERRAIN's ground. */
const height = (s) => (s.galaxy.visit === null ? Infinity : s.galaxy.visit.terrain ? Math.exp(s.galaxy.visit.terrain.c.lhAim) : s.galaxy.visit.zoom);
const sound = (s) => s.galaxy !== null && [s.galaxy.camera.x, s.galaxy.camera.y, s.galaxy.camera.z, s.galaxy.camera.yaw, s.galaxy.camera.pitch].every(Number.isFinite);

/** The two worlds side by side, each in a process of its own (`STORMS_WORLD`), and one count at the end. */
const WORLDS = [['a gas world', false], ['a rocky world', true]];
const mine = process.env.STORMS_WORLD;
const both = async () => {
  const { spawn } = require('node:child_process');
  const runs = await Promise.all(WORLDS.map(([word]) => new Promise((done) => {
    const child = spawn(process.execPath, [__filename, ...process.argv.slice(2)], { env: { ...process.env, STORMS_WORLD: word }, stdio: ['ignore', 'pipe', 'pipe'] });
    const said = { out: '', err: '' };
    child.stdout.on('data', (part) => (said.out += part));
    child.stderr.on('data', (part) => (said.err += part));
    child.on('close', (code) => done({ word, code, ...said }));
  })));
  for (const run of runs) process.stderr.write(run.err);
  const counts = runs.map((run) => Number(/^ok: (\d+) assertions/m.exec(run.out)?.[1] ?? 0));
  if (runs.some((run) => run.code !== 0) || counts.some((count) => count === 0)) process.exit(1);
  console.log(`ok: ${counts[0] + counts[1]} assertions (a storm's ride in OMEGA: ESC, TIME, BACKWARDS, zooming out, EDIT, rings and names)`);
};
if (mine === undefined) void both();

for (const [word, rocky] of WORLDS.filter(([each]) => each === mine)) {
  const place = stormyPlace(OUT, rocky);
  const on = (s) => s.rung === 'galaxy' && s.galaxy?.visit?.system === place.system && s.galaxy.visit.planet === place.planet;

  // ------------------------------------------------------------------ 1, 2. ESC, one press
  for (const [key, name] of [['wide', 'ESC'], ['storm:', "the page's own word"]]) {
    const s = riding(place);
    const told = show(s).filter((tag) => tag.held);
    ok(rideOf(s) !== null && told.length === 1 && told[0].name === place.name, `${word}: ridden, and the page told the view is the ride's (${told.map((tag) => tag.name)})`);
    const was = height(s);
    // (Its galaxy going dark, `cyclical/way-out.ts`: no name stands bright over it, and ESC is nobody's but the way out's.)
    s.dark = 0.5;
    ok(show(s).length === 0, `${word}: as the picture goes dark no storm's name is left on it`);
    s.dark = 0;
    show(s);
    engine.action(s, key, values, env);
    ok(rideOf(s) === null, `${word}: ${name} lets go at the first press`);
    ok(!show(s).some((tag) => tag.held), `${word}: and the page is told so with the next picture`);
    run(s, 240);
    ok(on(s) && Math.abs(Math.log(height(s) / was)) < 0.02, `${word}: ${name} does only that: the planet still followed, the view where it was (${was.toFixed(4)} to ${height(s).toFixed(4)})`);
    engine.action(s, key, values, env);
    run(s, 240);
    if (key === 'wide') ok(height(s) > was * 1.3 || s.galaxy.visit === null, `${word}: the next ESC climbs, as ever (${was.toFixed(4)} to ${s.galaxy.visit === null ? 'out' : height(s).toFixed(4)})`);
    else ok(on(s) && Math.abs(Math.log(height(s) / was)) < 0.02, `${word}: with no ride, ${name} does nothing`);
  }

  // ------------------------------------------------------------------ 3. TIME stopped, and TIME at its fastest
  {
    const s = riding(place);
    let least = 1;
    run(s, 600, { ...values, time: 0 }, () => (least = Math.min(least, rideOf(s)?.over ?? 0)));
    ok(least > 0.8, `${word}: TIME stopped, the ride holds (${least.toFixed(2)} over it at the least)`);
  }
  for (const [said, changes] of [['TIME 3', { time: 3 }], ['TIME 3 BACKWARDS', { time: 3, backwards: true }]]) {
    const s = riding(place);
    let [steps, lost, longest, now] = [0, 0, 0, 0];
    run(s, 1500, { ...values, ...changes }, () => {
      const ride = rideOf(s);
      if (ride === null) return;
      steps += 1;
      now = ride.over < 0.3 ? now + 1 : 0;
      if (now > 0) lost += 1;
      longest = Math.max(longest, now);
    });
    ok(steps > 600 && lost < steps * 0.3 && longest < 420 && sound(s) && on(s), `${word}: ${said}, the ride keeps up with its storm (lost for ${lost} of ${steps} steps, ${longest} on end)`);
  }

  {
    // The wheel rolled up a little: that height is kept. Then the view thrown off the storm (as one that outran it is): it climbs, and comes back.
    const s = riding(place);
    engine.action(s, 'wheel-out', values, env);
    run(s, 300);
    const chosen = height(s);
    const { ride } = s.galaxy.storms;
    const spot = { ...ride.storm };
    let most = chosen;
    // (Its storm carried off a quarter of the way round, then back where it was.)
    run(s, 240, { ...values, time: 0 }, () => {
      Object.assign(ride.storm, { x: -spot.z, y: spot.y, z: spot.x });
      most = Math.max(most, height(s));
    });
    Object.assign(ride.storm, { x: spot.x, y: spot.y, z: spot.z });
    run(s, 1200, { ...values, time: 0 }, () => (most = Math.max(most, height(s))));
    ok(rideOf(s) === ride && most > chosen * 1.1 && Math.abs(Math.log(height(s) / chosen)) < 0.03, `${word}: losing its storm it climbs, and comes back down to the height the wheel chose (${chosen.toFixed(4)}, up to ${most.toFixed(4)}, then ${height(s).toFixed(4)})`);
  }

  // ------------------------------------------------------------------ 4. BACKWARDS through its birth
  // (On the rocky world: a gas world's storms outlast any watch.)
  if (rocky) {
    // The first storm noticed after the start, ridden once it is named, then gone back over to before it was.
    const s = at(place);
    const old = new Set(s.galaxy.storms.list);
    const fast = { ...values, time: 3 };
    let young = null;
    for (let n = 0; n < 6000 && young === null; n += 1) {
      run(s, 1, fast);
      young = s.galaxy.storms.list.find((one) => !old.has(one) && !one.over && one.light >= 1) ?? null;
    }
    engine.action(s, `storm:${young?.name}`, values, env);
    run(s, 120);
    ok(young !== null && rideOf(s)?.storm === young, `${word}: a storm born while it is watched is ridden (${young?.name})`);
    let ended = -1;
    let broke = false;
    run(s, 3600, { ...fast, backwards: true }, (n) => {
      if (ended < 0 && rideOf(s) === null) ended = n;
      broke ||= !sound(s);
      if (n % 60 === 0) show(s, fast);
    });
    ok(ended > 0 && on(s) && !broke, `${word}: BACKWARDS through its birth: the ride lets go, the planet stays, nothing breaks (after ${ended} steps)`);
    ok(!s.galaxy.storms.list.some((one) => one.name === young?.name) && !show(s).some((tag) => tag.held), `${word}: and before its birth it is not there`);
    let again = -1;
    run(s, 4500, fast, (n) => {
      if (again < 0 && s.galaxy.storms.list.some((one) => one.name === young?.name && one.light > 0)) again = n;
    });
    ok(again > 0 && sound(s), `${word}: forward again it is born again, with its own name (after ${again} steps)`);
  }

  // ------------------------------------------------------------------ 5. zoomed out during a ride
  {
    const s = riding(place);
    let [held, far, stepped] = [true, 0, -1];
    for (let n = 0; n < 60 && stepped < 0; n += 1) {
      engine.action(s, 'wheel-out', values, env);
      run(s, 45);
      const tags = show(s);
      if (!on(s)) stepped = n;
      else {
        far = Math.max(far, s.galaxy.visit.zoom);
        if (rideOf(s) === null || tags.filter((tag) => tag.held).length !== 1) held = false;
      }
    }
    ok(held && far > 2, `${word}: zoomed out, the ride holds all the way, and the page is told so with its name written or not (to zoom ${far.toFixed(1)})`);
    ok(stepped > 0 && rideOf(s) === null && show(s).length === 0 && sound(s), `${word}: stepped out to the sun, the ride is over and no name is left`);
  }

  // ------------------------------------------------------------------ 6. EDIT under it, and the planet destroyed
  {
    const card = (s) => {
      // (The card opened as a press opens it, then its row set.)
      engine.press(s, s.galaxy.pickX[place.planet], s.galaxy.pickY[place.planet], values, env);
      return s.edit?.id;
    };
    for (const [said, key, value, stays] of [['another SIZE', 'size', 1.4, true], ['its AIR taken', 'air', 0, false], ['made a black hole', 'type', 'hole', false]]) {
      const s = riding(place);
      const id = card(s);
      ok(id === `s${place.system}p${place.planet}`, `${word}: the planet's EDIT card opens under a ride (${id})`);
      engine.action(s, EDIT.editAction(id, key, value), values, env);
      run(s, 300);
      const tags = show(s);
      if (stays) ok(rideOf(s) !== null && on(s) && sound(s), `${word}: ${said}: the ride goes on (${rideOf(s)?.storm.name})`);
      else ok(rideOf(s) === null && tags.length === 0 && sound(s), `${word}: ${said}: the ride is over, no name is left, nothing breaks (${tags.map((tag) => tag.name)})`);
      if (key === 'air') ok(on(s), `${word}: ${said}: the planet is still followed`);
      engine.action(s, EDIT.EDIT_RESET, values, env);
      run(s, 5);
    }
    const s = riding(place);
    engine.action(s, 'nova', values, env);
    run(s, 300);
    ok(rideOf(s) === null && show(s).length === 0 && sound(s), `${word}: its sun gone nova: the ride is over, no name is left, nothing breaks`);
  }

  // ------------------------------------------------------------------ 7. a ring pressed, and EDIT
  if (!rocky) {
    const s = at(place);
    const ring = s.galaxy.storms.rings[0];
    s.edit = null;
    engine.press(s, ring.x, ring.y, values, env);
    engine.step(s, values, env);
    ok(rideOf(s)?.storm === ring.storm && (s.edit ?? null) === null, `${word}: a press on a storm's ring rides it, and opens no EDIT card (${rideOf(s)?.storm.name}, ${s.edit?.id ?? 'no card'})`);
    const t = at(place);
    const [cx, cy, r] = [t.galaxy.pickX[place.planet], t.galaxy.pickY[place.planet], t.galaxy.pickR[place.planet]];
    let bare = null;
    for (let n = 0; n < 400 && bare === null; n += 1) {
      const [x, y] = [cx + r * 0.9 * Math.sqrt(n / 400) * Math.cos(n * 2.4), cy + r * 0.9 * Math.sqrt(n / 400) * Math.sin(n * 2.4)];
      if (t.galaxy.storms.rings.every((one) => Math.hypot(one.x - x, one.y - y) > one.r + 4)) bare = [x, y];
    }
    engine.press(t, ...bare, values, env);
    engine.step(t, values, env);
    ok(t.edit?.id === `s${place.system}p${place.planet}` && rideOf(t) === null, `${word}: beside the rings a press opens the planet's EDIT card, as ever (${t.edit?.id})`);
  }

  // ------------------------------------------------------------------ 8. names under a nearer world, and windows
  {
    // (On from the start, where the gas world does have a neighbour passing before it.)
    const s = at(place);
    run(s, 240);
    for (let n = 0; n < 10; n += 1) show(s);
    const name = show(s)[0]?.name;
    /** The picture drawn, then something drawn over all of it, as a nearer world is; and what the page is sent. */
    const hidden = () => {
      engine.render(s, values, pixels, palette, env);
      pixels.fill(1);
      return (engine.marks(s, values, env)?.storms ?? []).some((tag) => tag.name === name);
    };
    const seen = Array.from({ length: 12 }, hidden);
    ok(name !== undefined && seen[0] && seen[4] && !seen[11], `${word}: a nearer world over a storm's ring takes its name too, not at a mere brush (${seen.map(Number).join('')})`);
    ok(show(s).some((tag) => tag.name === name), `${word}: and the name is back with the ring`);
  }
  {
    // A window whose foot is just over a name's: only the top of the name would lie on it. Then all but a corner of the sky covered.
    const cell = engine.cell(values);
    /** The room a name takes on the page (20 px letters, and 16 px ones under the ridden one's): drive-storms.cjs measures the real one against this. */
    const room = (tag) => {
      const wide = (Math.max(`STORM ${tag.name}${tag.over ? ' IS OVER' : ''}`.length * 12, tag.riding && !tag.over ? 20 * 9.6 : 0) + 8) / cell;
      const left = tag.riding ? tag.x - wide / 2 : tag.x;
      return { x0: left, x1: left + wide, y0: tag.y - (36 + (tag.riding && !tag.over ? 22 : 0)) / cell, y1: tag.y };
    };
    const over = (tag, box, r = room(tag)) => tag.light > 0 && r.x0 < box.x1 && r.x1 > box.x0 && r.y0 < box.y1 && r.y1 > box.y0;
    // Turned all the way round its planet, no name is ever written over another.
    {
      const s = at(place);
      let [met, together, cut] = [0, 0, 0];
      for (let n = 0; n < 48; n += 1) {
        s.galaxy.visit.yaw += Math.PI / 24;
        run(s, 1);
        const tags = show(s).filter((one) => one.light > 0);
        if (tags.length > 1) together += 1;
        for (const r of tags.filter((one) => !one.riding).map(room)) if (r.x1 > env.w + 0.01 || r.x0 < 0 || r.y0 < 0) cut += 1;
        for (const a of tags) for (const b of tags) if (a !== b && over(a, room(b))) met += 1;
      }
      ok(met === 0 && (rocky || together > 0), `${word}: turned all round it, no storm's name lies over another's (${met} times; ${together} views with two or more)`);
      ok(cut === 0, `${word}: and none is cut by the screen's edge (${cut})`);
      // On a narrow screen, a plain ball moved across it toward its right edge: while the storm's middle is in sight, its name is whole.
      const g = s.galaxy;
      const w = 160;
      /** Any name out of a `wide` x 200 screen, by any part. */
      const out = (tags, wide) => tags.filter((one) => one.light > 0).map(room).filter((r) => r.x0 < -0.01 || r.y0 < -0.01 || r.x1 > wide + 0.01 || r.y1 > 200.01).length;
      const thin = Object.assign(SM.makeStorms(), { key: g.storms.key, cell, list: g.storms.list.filter((one) => !one.over && one.light > 0.9).slice(0, 1) });
      let [most, seen] = [0, 0];
      for (let cx = 20; cx <= w; cx += 5) {
        SM.stormRings(thin, g.weather, new Uint32Array(w * 200), w, 200, 0xffffffff, { cx, cy: 100, r: 60, cap: Math.PI / 2, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], lx: 0, ly: 0, lz: -1, globe: rocky, camera: null, fovHalf: 1, aim: { x: 80, y: 100, r: 80 }, solids: [] });
        if (!thin.rings.some((ring) => ring.x < w - 1)) continue;
        for (const one of thin.tags) if (one.light > 0.9) [most, seen] = [Math.max(most, room(one).x1), seen + 1];
      }
      // Everywhere on it and off it, ridden or not, near side or far, a bar along the top or none: no name is ever out of the screen or under the bar.
      let [lost, under, written] = [0, 0, 0];
      for (const ridden of [false, true]) for (const bar of [[], [{ x0: 0, y0: 0, x1: w, y1: 14 }]]) for (const way of [1, -1]) {
        thin.ride = ridden ? { storm: thin.list[0], grip: 1, down: true, low: null, over: 0 } : null;
        for (let cx = -20; cx <= w + 20; cx += 12) for (let cy = -20; cy <= 220; cy += 12) {
          SM.stormRings(thin, g.weather, new Uint32Array(w * 200), w, 200, 0xffffffff, { cx, cy, r: 60, cap: Math.PI / 2, frame: [way, 0, 0, 0, 1, 0, 0, 0, way], lx: 0, ly: 0, lz: -way, globe: rocky, camera: null, fovHalf: 1, aim: { x: 80, y: 100, r: 80 }, solids: bar });
          written += thin.tags.length;
          lost += out(thin.tags, w);
          for (const box of bar) for (const tag of thin.tags) if (over(tag, box)) under += 1;
        }
      }
      ok(written > 500 && lost === 0 && under === 0, `${word}: wherever its planet is on the screen, ridden or not, a name is whole and under no bar (${written} names, ${lost} cut, ${under} under it)`);
      ok(seen > 3 && most <= w, `${word}: a name by the screen's right edge is pulled in whole (${seen} names, to ${most.toFixed(1)} of ${w})`);
    }
    for (const s of [at(place), riding(place)]) {
      const tag = show(s).find((one) => one.light > 0);
      const window = { x0: tag.x - 40, y0: 0, x1: tag.x + 60, y1: tag.y - 3 };
      const [near, all] = [window, { x0: 0, y0: 0, x1: env.w, y1: env.h }].map((box) => show(s, values, { ...env, solids: [box] }).filter((one) => over(one, box)));
      ok(near.length === 0 && all.length === 0, `${word}: ${rideOf(s) === null ? 'a name' : "the ridden one's name"} is not written over a window (${near.map((one) => one.name)}; ${all.map((one) => one.name)})`);
      ok(rideOf(s) === null || show(s, values, { ...env, solids: [{ x0: 0, y0: 0, x1: env.w, y1: env.h }] }).some((one) => one.held), `${word}: and with no room for it the page still knows of the ride`);
    }
  }

  // ------------------------------------------------------------------ 9. SANDBOX's PAUSE and REAL TIME
  {
    // (No twinkle, glints or afterglow: those are the sky's own, and go on when paused.)
    const bare = { ...values, twinkle: 0, moments: 0, afterglow: 0 };
    // (ONE WORLD CLOCK: the real clock ticks with every step, `place.cjs`; a second one held by hand here would leave the worlds ahead of it.)
    const go = (s, steps) => run(s, steps, bare, (n) => {
      if (n % 10 === 0 || steps - n < 20) show(s, bare);
    });
    const pace = (each) => B.setPace(B.openSlow(B.SHARED, CYCLICAL_CLOCK.now(), 60), CYCLICAL_CLOCK.now(), each, 60);
    const clocks = [
      ['running at 1 HOUR/S', () => pace(B.HOUR_S), 'runs'],
      ['paused at 1 HOUR/S', () => B.togglePause(pace(B.HOUR_S), CYCLICAL_CLOCK.now()), 'stands'],
      ['paused at REAL TIME', () => B.togglePause(pace(1), CYCLICAL_CLOCK.now()), 'stands'],
      ['paused at ten times LIVE', () => B.togglePause(B.setSpeed(B.openSlow(B.SHARED, CYCLICAL_CLOCK.now(), 60), CYCLICAL_CLOCK.now(), 10), CYCLICAL_CLOCK.now()), 'stands'],
      ['at REAL TIME', () => pace(1), 'slow'],
      // (From the clock it is on, as its key does it: a clock opened anew would be another moment, and take the worlds there.)
      ['running again', () => B.setPace(s.cosmos.root.sandbox.clock, CYCLICAL_CLOCK.now(), B.HOUR_S, 60), 'runs'],
    ];
    stopwatch(true);
    const airOf = (one) => ST.airClock(one.galaxy);
    let s = null;
    for (const [said, clock, wants] of clocks) {
      // (A rocky world's storm is a short one: each pause begins with it fresh. Going on again is after the slow one.)
      if (said !== 'running again') s = riding(place, 600);
      s.cosmos.root.sandbox.clock = clock();
      // (Long enough for the ride's own flight to come to rest over it: that is yours, and goes on when paused.)
      go(s, wants === 'runs' ? 60 : 900);
      show(s, bare);
      const was = Uint32Array.from(pixels);
      const air = airOf(s);
      const day = ST.worldClock(s.galaxy);
      go(s, 240);
      show(s, bare);
      const changed = was.reduce((sum, each, n) => sum + (each === pixels[n] ? 0 : 1), 0) / was.length;
      const right = wants === 'runs' ? changed > 0.05 : wants === 'slow' ? rocky || changed < 0.02 : changed < 0.002; // (Ripples on water go on when paused, as `docs/lanes/storms.md` says: up to 0.15% on this rocky world, none with their clock held.)
      ok(right && rideOf(s) !== null, `${word}: riding, ${said}: the picture ${wants === 'stands' ? 'stands still' : wants === 'slow' ? 'goes slowly' : 'goes on'} (${(changed * 100).toFixed(3)}% of it changed in 4 seconds; ${rideOf(s) === null ? 'the ride over' : 'ridden'})`);
      // (4 seconds of the air's own clock: as many hours' worth as the clock asked for says, down here too, where the ground slows time.)
      const went = (airOf(s) - air) / 4;
      const due = wants === 'runs' ? 1 : wants === 'slow' ? 1 / 3600 : 0;
      ok(Math.abs(went - due) < 1e-5, `${word}: riding, ${said}: the air's lightning goes at ${due.toFixed(5)} of its pace (${went.toFixed(5)}, time slowed to ${s.galaxy.ease.toFixed(4)} by the ground)`);
      // (So near a ground the land goes by under you even at REAL TIME, and how much of the picture that changes is the land's own: held on the same spot,
      // `main` before ONE WORLD CLOCK and this change as much. So the rocky world is held to its clock: a second is a second.)
      const turned = (ST.worldClock(s.galaxy) - day) / 4;
      if (wants !== 'runs') ok(Math.abs(turned - due) < 1e-5, `${word}: riding, ${said}: the world turns and its weather goes at ${due.toFixed(5)} of its pace (${turned.toFixed(5)})`);
      if (said !== 'at REAL TIME') s.cosmos.root.sandbox.clock = B.SHARED;
    }
    // Lower than a ride goes, among a gas world's own belts and ovals (`giants.ts`): the clock they are drawn by.
    if (!rocky) {
      const drawn = [];
      const tops = GIANTS.cloudTops;
      GIANTS.cloudTops = (...args) => {
        drawn.push(args[7].clock);
        return tops(...args);
      };
      try {
        const g = at(place);
        for (let n = 0; n < 90; n += 1) {
          engine.action(g, 'zoom-in', bare, env);
          go(g, 4);
        }
        /** How far the ovals go in a second of steps. */
        const second = () => {
          show(g, bare);
          const was = drawn[drawn.length - 1];
          run(g, 60, bare);
          show(g, bare);
          return drawn[drawn.length - 1] - was;
        };
        const running = second();
        g.cosmos.root.sandbox.clock = B.togglePause(pace(B.HOUR_S), CYCLICAL_CLOCK.now());
        const paused = second();
        g.cosmos.root.sandbox.clock = B.setPace(B.togglePause(g.cosmos.root.sandbox.clock, CYCLICAL_CLOCK.now()), CYCLICAL_CLOCK.now(), 1, 60);
        const slow = second();
        g.cosmos.root.sandbox.clock = B.SHARED;
        ok(Math.abs(running - 1) < 1e-5 && Math.abs(paused) < 1e-9 && Math.abs(slow - 1 / 3600) < 1e-6, `${word}: low among its belts, its own storms go (${running?.toFixed(3)} s a second), stand when paused (${paused?.toFixed(3)}) and crawl at REAL TIME (${slow?.toFixed(5)})`);
      } finally {
        GIANTS.cloudTops = tops;
      }
    }
    // From beside it, where the view turns by itself: the storms stay where they are on the weather, and none is named or gone.
    const t = at(place);
    t.cosmos.root.sandbox.clock = B.togglePause(pace(B.HOUR_S), CYCLICAL_CLOCK.now());
    go(t, 300);
    const spots = () => JSON.stringify(t.galaxy.storms.list.map((one) => [one.name, one.x, one.y, one.z, one.size, one.light, one.over]));
    const stood = spots();
    go(t, 240);
    ok(t.galaxy.storms.list.length > 0 && spots() === stood, `${word}: paused, every storm's ring and name stands on its weather`);
    // (One universe behind every sky here: its clock is everyone's again.)
    t.cosmos.root.sandbox.clock = B.SHARED;
    stopwatch(false);
  }
}

if (mine !== undefined && faults.length > 0) {
  console.error(`${faults.length} of ${passed + faults.length} failed:\n- ${faults.join('\n- ')}`);
  process.exit(1);
}
if (mine !== undefined) console.log(`ok: ${passed} assertions (a storm's ride in OMEGA: ESC, TIME, BACKWARDS, zooming out, EDIT, rings and names)`);
