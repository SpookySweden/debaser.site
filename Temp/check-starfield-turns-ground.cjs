// TURNS T6, ON THE GROUND (TERRAIN; OMEGA-STRUCTURE's TURNS-AND-CRASHES.md T6; Luke, 2026-12-11: "3 in 10 odd
// (Recommended)"; coordinator-1211, 2026-12-12: "the world's own day and seasons on the ground"): a slow world's day is long
// and a fast one's short, on a backwards world the sun comes up on the other side, near a tipped world's pole in summer it
// circles without setting; and the weather keeps the very sun the ground is drawn under (climate.ts: its day, its season and
// which way it goes, from turns.ts's frame, not one turn for every world and a season of its own).
//   node Temp/check-starfield-turns-ground.cjs [--quick: no drive to the floor]
// Its plants (each must turn it red): T6_PLANT=spin (PLANET_SPIN in `slowing`), turn (the weather's sun at one turn for
// every world), season (the weather's season from the year alone), way (the rule's dawn and afternoon one way round).
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const assert = require('node:assert');
const ts = require('typescript');

const APP = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus');
// (Or --plant=<name>: heavy-step carries no env var to the gaming PC, where T6_PLANT would run unplanted and pass.)
const PLANT = process.argv.find((a) => a.startsWith('--plant='))?.slice(8) || process.env.T6_PLANT || '';
const QUICK = process.argv.includes('--quick');
// The plants, as changes to the sources read.
const PLANTS = {
  spin: ['sim.ts', 'const rate = body === undefined ? PLANET_SPIN : body.locked === true ? planet.n : Math.abs(body.spin);', 'const rate = PLANET_SPIN;'],
  turn: ['climate.ts', 'const at = Math.atan2(z, x);', 'const at = DAY_TURN * time;'],
  season: ['climate.ts', 'const north = Math.asin(y < -1 ? -1 : y > 1 ? 1 : y) * (c.own === true ? -1 : 1);', 'const north = c.axis * Math.sin(c.orbit.m0 + c.orbit.n * time);'],
  way: ['climate.ts', 'const fromSun = way * Math.atan2(', 'const fromSun = Math.atan2('],
};
for (const p of Object.values(PLANTS)) require('./omega-sim.cjs').moved(APP, p); // (sim.ts's lines: in the piece that holds them now)
const cache = new Map();
function load(file) {
  if (cache.has(file)) return cache.get(file).exports;
  let source = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const plant = PLANTS[PLANT];
  if (plant !== undefined && path.resolve(file) === path.join(APP, plant[0])) {
    assert.ok(source.includes(plant[1]), `the plant ${PLANT} finds its place`);
    source = source.replace(plant[1], plant[2]);
  }
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText;
  const mod = { exports: {} };
  cache.set(file, mod);
  const near = Module.createRequire(file);
  const req = (spec) => {
    if (!spec.startsWith('.')) return near(spec);
    const base = path.resolve(path.dirname(file), spec);
    for (const f of [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base]) if (fs.existsSync(f) && fs.statSync(f).isFile()) return f.endsWith('.json') ? near(f) : load(f);
    throw new Error(`cannot resolve ${spec} from ${file}`);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
}
const of = (name) => load(path.join(APP, name));
const U = of('universe.ts');
const T = of('turns.ts');
const CL = of('climate.ts');
const L = of('layers.ts');

let held = 0;
const failed = [];
const ok = (condition, message) => {
  if (condition) held += 1;
  else failed.push(message);
};
const lines = [];
// AIMED: every plant still finds its place, once, in today's source (a plant whose text was rewritten under it would test
// nothing, and only a planted run would say so).
for (const [name, [file, from]] of Object.entries(PLANTS)) {
  const found = fs.readFileSync(path.join(APP, file), 'utf8').replace(/\r\n/g, '\n').split(from).length - 1;
  ok(found === 1, `AIMED: the plant ${name} finds its place in ${file} once (found ${found})`);
}
const DEG = 180 / Math.PI;
const TAU = Math.PI * 2;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => {
  const l = Math.hypot(...a);
  return a.map((v) => v / l);
};
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** A camera looking along `f` with `u` up (made square to it), as the sky's frames are given. */
const facingOf = (f, u) => {
  f = unit(f);
  u = unit(u.map((v, i) => v - f[i] * dot(u, f)));
  const r = cross(u, f);
  return { rx: r[0], ry: r[1], rz: r[2], ux: u[0], uy: u[1], uz: u[2], fx: f[0], fy: f[1], fz: f[2] };
};
/**
 * The sun as the globe draws it (terrain/globe.ts: the light in the camera's frame, x right, y down, z away, turned by the
 * planet's frame): its longitude and latitude in the planet's own frame, at clock `t`, from camera `face`.
 */
function drawnSun(systems, k, p, t, face) {
  const pl = systems[k].planets[p];
  const m = new Float64Array(9);
  T.planetFrame(m, 0, systems, k, p, t, t, face);
  const at = U.placeOnOrbit(pl, t, { x: 0, y: 0, z: 0 });
  const sun = unit([-at.x, -at.y, -at.z]);
  const L3 = [dot(sun, [face.rx, face.ry, face.rz]), -dot(sun, [face.ux, face.uy, face.uz]), dot(sun, [face.fx, face.fy, face.fz])];
  const P = [0, 1, 2].map((r) => m[r * 3] * L3[0] + m[r * 3 + 1] * L3[1] + m[r * 3 + 2] * L3[2]);
  return { lon: Math.atan2(P[2], P[0]), lat: Math.asin(Math.max(-1, Math.min(1, P[1]))), P };
}
const FACES = [facingOf([0.3, -0.5, 0.8], [0, 1, 0]), facingOf([-0.9, 0.2, -0.1], [0.2, 0.3, 1]), facingOf([0, 0, 1], [0, 1, 0])];

const systems = U.makeUniverse();
const bodies = L.bodiesOf(systems);
// Every world with air in the first 80 systems, its turning's kind.
const worlds = [];
for (let k = 0; k < 80; k += 1) {
  for (const p of systems[k].planets.keys()) {
    const c = CL.conditionsOf(systems, k, p);
    const body = T.turnBody(systems, k, p);
    if (c !== null && body !== undefined) worlds.push({ k, p, c, body, kind: T.turnKindOf(body) });
  }
}
const kinds = {};
for (const w of worlds) kinds[w.kind] = (kinds[w.kind] ?? 0) + 1;
ok(worlds.length > 60 && ['plain', 'leaned', 'side', 'backwards'].every((kind) => kinds[kind] > 0), `worlds with air of every kind to try (${worlds.length}: ${JSON.stringify(kinds)})`);

{
  // 1. The weather's sun is the sun its ground is drawn under, from any camera: its longitude (where the warm side and the
  // dawn sit) and its latitude (the season: where the warm belt sits), all year.
  let worstLon = 0;
  let worstLat = 0;
  let where = '';
  for (const w of worlds) {
    const year = TAU / w.c.orbit.n;
    for (let n = 0; n < 6; n += 1) {
      const t = 1234.5 + (n / 6) * year;
      const g = CL.ruleGrid(w.c, t);
      for (const face of FACES) {
        const s = drawnSun(systems, w.k, w.p, t, face);
        const dLon = Math.abs(wrap(g.sunAt - s.lon));
        const dLat = Math.abs(g.sunNorth - s.lat);
        if (dLon > worstLon) [worstLon, where] = [dLon, `s${w.k}p${w.p} ${w.kind}`];
        worstLat = Math.max(worstLat, dLat);
      }
    }
  }
  ok(worstLon < 1e-4, `the weather's sun stands over the longitude the ground is drawn lit at, every world, all year, from any camera (at most ${(worstLon * DEG).toFixed(4)} degrees apart; ${where})`);
  ok(worstLat < 1e-4, `the weather's season is the drawn sun's: its warm belt under the sun's own latitude, all year (at most ${(worstLat * DEG).toFixed(4)} degrees apart)`);
  // The leaned worlds' sun goes as far north and south as they lean.
  const leaned = worlds.filter((w) => w.kind === 'leaned' || w.kind === 'side');
  let worstReach = 0;
  for (const w of leaned) {
    let most = 0;
    const year = TAU / w.c.orbit.n;
    for (let n = 0; n < 96; n += 1) most = Math.max(most, Math.abs(CL.ruleGrid(w.c, (n / 96) * year).sunNorth));
    worstReach = Math.max(worstReach, Math.abs(most - Math.abs(w.body.axis)));
  }
  ok(leaned.length > 0 && worstReach < 4 / DEG, `over its year a leaned world's weather sun reaches as far north and south as it leans (${leaned.length} worlds, within ${(worstReach * DEG).toFixed(1)} degrees)`);
}

{
  // 2. Its weather's day is its own: the sun's round of the weather's ground, timed over ten of its days.
  let worst = 0;
  let where = '';
  let backOk = 0;
  let backAll = 0;
  let lockedMost = 0;
  let lockedAll = 0;
  for (const w of worlds) {
    if (w.kind === 'locked') {
      lockedAll += 1;
      const year = TAU / w.c.orbit.n;
      const a = CL.ruleGrid(w.c, 0).sunAt;
      for (let n = 1; n <= 12; n += 1) lockedMost = Math.max(lockedMost, Math.abs(wrap(CL.ruleGrid(w.c, (n / 12) * year).sunAt - a)));
      continue;
    }
    const own = T.dayOf(w.body, w.c.orbit.n);
    // The sun's round, unwrapped: steps of a twentieth of its day over ten days.
    let turned = 0;
    let last = CL.ruleGrid(w.c, 500).sunAt;
    for (let n = 1; n <= 200; n += 1) {
      const now = CL.ruleGrid(w.c, 500 + (n / 20) * own).sunAt;
      turned += wrap(now - last);
      last = now;
    }
    const day = (10 * own) / (Math.abs(turned) / TAU);
    const off = Math.abs(day / own - 1);
    if (off * (w.kind === 'side' ? 0.3 : 1) > worst) [worst, where] = [off, `s${w.k}p${w.p} ${w.kind} own ${own.toFixed(0)} s, weather ${day.toFixed(0)} s`];
    // (The ground turning past its sun carries the sun the other way over it: a world turning faster than it goes round sees
    // its sun go toward smaller longitudes, one turning backwards toward greater.)
    if (w.body.spin < 0) {
      backAll += 1;
      if (turned > 0) backOk += 1;
    } else if (w.body.spin > w.c.orbit.n && turned > 0) [worst, where] = [Infinity, `s${w.k}p${w.p} turns the usual way and its weather's sun goes backwards`];
  }
  ok(worst < 0.03, `each world's weather keeps its own day (within ${(worst * 100).toFixed(1)}%: ${where})`);
  ok(backAll > 0 && backOk === backAll, `on a world turning backwards the weather's sun goes round the other way (${backOk} of ${backAll})`);
  ok(lockedAll === 0 || lockedMost < 0.01, `a world keeping one face to its sun keeps its weather's sun where it is all year (${lockedAll} worlds, moves at most ${(lockedMost * DEG).toFixed(2)} degrees)`);
  lines.push(`days within ${(worst * 100).toFixed(1)}%`);
}

{
  // 3. The rule's dawn and afternoon (night-cooled air before sunrise, the warm belt's towers after noon) on the right sides:
  // a world and the same world set turning backwards have the same cloud ahead of their sun and behind it.
  const fresh = U.makeUniverse();
  const w = worlds.find((x) => x.kind === 'plain' && !x.c.gas && x.c.thick > 0.3);
  const c = CL.conditionsOf(fresh, w.k, w.p);
  const body = T.turnBody(fresh, w.k, w.p);
  /** The equator's cloud by how far ahead of the sun (the way it goes) a cell is, from -pi to pi. */
  const profile = (t) => {
    const g = CL.ruleGrid(c, t);
    const way = Math.sign(wrap(CL.ruleGrid(c, t + 0.002).sunAt - g.sunAt)) || 1;
    const out = [];
    // (The two rows either side of the equator, averaged: each column read once.)
    for (let i = 0; i < CL.LON; i += 1) out.push([wrap(((i + 0.5) * TAU) / CL.LON - g.sunAt) * way, (g.cloud[(CL.LAT / 2 - 1) * CL.LON + i] + g.cloud[(CL.LAT / 2) * CL.LON + i]) / 2]);
    return out.sort((a, b) => a[0] - b[0]);
  };
  const read = (prof, d) => {
    let best = prof[0];
    for (const x of prof) if (Math.abs(wrap(x[0] - d)) < Math.abs(wrap(best[0] - d))) best = x;
    return best[1];
  };
  const fast = 30 * c.orbit.n;
  T.setTurning(fresh, w.k, w.p, fast, body.axis);
  const usual = profile(800);
  const lopsided = Math.max(...usual.map(([d, v]) => Math.abs(v - read(usual, -d))));
  T.setTurning(fresh, w.k, w.p, -fast, body.axis);
  const back = profile(800);
  T.resetTurning(fresh, w.k);
  const apart = Math.max(...usual.map(([d, v]) => Math.abs(v - read(back, d))));
  ok(lopsided > 0.15 && apart < lopsided / 3, `turned backwards, a world's dawn cloud is still before its sunrise and its afternoon's after noon (ahead and behind its sun differ by ${lopsided.toFixed(2)}; it and its backwards self by ${apart.toFixed(2)})`);
}

{
  // 4. The sky from the ground, geometry (turns.ts's fixed axis): leaned 60 degrees, at latitude 80 on its summer side at
  // midsummer, the sun circles without setting; at its equator it sets. And on a backwards world it rises on the other side.
  const fresh = U.makeUniverse();
  const w = worlds.find((x) => x.kind === 'plain' && !x.c.gas);
  const pl = fresh[w.k].planets[w.p];
  const body = T.turnBody(fresh, w.k, w.p);
  const face = FACES[0];
  const fast = 40 * pl.n;
  T.setTurning(fresh, w.k, w.p, fast, 60 / DEG);
  const year = TAU / pl.n;
  let summer = 0;
  let most = -2;
  for (let n = 0; n < 360; n += 1) {
    const t = (n / 360) * year;
    const lat = drawnSun(fresh, w.k, w.p, t, face).lat;
    if (lat > most) [most, summer] = [lat, t];
  }
  const own = T.dayOf(T.turnBody(fresh, w.k, w.p), pl.n);
  const heightAt = (t, lat, lon) => {
    const P = drawnSun(fresh, w.k, w.p, t, face).P;
    return dot(P, [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)]);
  };
  let polar = 2;
  let equator = 2;
  for (let n = 0; n < 96; n += 1) {
    const t = summer + (n / 96) * own;
    polar = Math.min(polar, heightAt(t, 80 / DEG, 0.7));
    equator = Math.min(equator, heightAt(t, 0, 0.7));
  }
  ok(polar > 0 && equator < 0 && Math.abs(most * DEG - 60) < 2, `leaned 60 degrees, at midsummer (sun ${(most * DEG).toFixed(1)} degrees north) at latitude 80 the sun never sets (lowest ${(Math.asin(polar) * DEG).toFixed(1)} degrees up); at the equator it does`);
  // Where the sun comes up: its bearing along the ground's east (the way longitudes run) as it crosses the horizon.
  const rising = (spin) => {
    T.setTurning(fresh, w.k, w.p, spin, 0.1);
    const day = T.dayOf(T.turnBody(fresh, w.k, w.p), pl.n);
    let was = heightAt(0, 0, 0.7);
    for (let n = 1; n <= 400; n += 1) {
      const t = (n / 200) * day;
      const now = heightAt(t, 0, 0.7);
      if (was < 0 && now >= 0) {
        const P = drawnSun(fresh, w.k, w.p, t, face).P;
        return dot(P, [-Math.sin(0.7), 0, Math.cos(0.7)]);
      }
      was = now;
    }
    return 0;
  };
  const forward = rising(fast);
  const backward = rising(-fast);
  T.resetTurning(fresh, w.k);
  ok(forward !== 0 && backward !== 0 && Math.sign(forward) === -Math.sign(backward), `on a world turning backwards the sun comes up on the other side (along the ground's east at sunrise: ${forward.toFixed(2)}, backwards ${backward.toFixed(2)})`);
}

if (!QUICK) {
  // 5. On the ground the world's own day: at the floor, the sun's round of the sky takes longer on a slow world (sim.ts
  // `slowing`: 600 s for the middle day of its kind, times its own day over that, held between half and two and a half).
  const ST = of('sim.ts');
  const TI = of(path.join('terrain', 'index.ts'));
  const C = of('closeup.ts');
  const K = load(path.join(APP, '..', 'knobs.ts'));
  const DEF = of('def.ts').STARFIELD_PLUS_DEF;
  const values = K.parseValues(DEF, { ...DEF.defaults });
  const env = { w: 456, h: 256, pointer: null, solids: [], random: () => 0.5 };
  const engine = ST.starfieldplusEngine;
  const s = engine.init(env, values);
  s.features.terrain = true;
  // (The ground's slow time runs in OMEGA's galaxies only: sim.ts's step slows the world's clock there.)
  s.features.omega = true;
  const step = () => engine.step(s, values, env);
  for (let n = 0; n < 30; n += 1) step();
  // Plain rocky worlds with air the ground can be drawn on, by their own day against their sun.
  const ts0 = TI.makeTerrainState();
  const rocky = [];
  for (let k = 0; k < s.systems.length && rocky.length < 400; k += 1) {
    s.systems[k].planets.forEach((planet, p) => {
      if (p >= Math.round(values.planets) || planet.radius > 0.36 || C.airOf(planet.radius, planet.tone) <= 0) return;
      const body = T.turnBody(s.systems, k, p);
      if (body === undefined || T.turnKindOf(body) !== 'plain' || TI.terrainWorld(ts0, s.systems, k, p) === null) return;
      rocky.push({ k, p, day: T.dayOf(body, planet.n) });
    });
  }
  rocky.sort((a, b) => a.day - b.day);
  const quick = rocky.find((x) => x.day > 40);
  const slow = rocky.find((x) => x.day >= 3 * quick.day && x.day <= 4 * quick.day);
  /** At the floor of `w`: how long (real seconds) the sun takes round its sky, from how far the drawn sun moves in 10 s. */
  const atFloor = (w) => {
    ST.goTo(s, w.k, values, w.p);
    for (let m = 0; m < 300; m += 1) step();
    for (let m = 0; m < 24 && s.visit.planet !== w.p; m += 1) {
      engine.action(s, 'follow', values, env);
      for (let j = 0; j < 5; j += 1) step();
    }
    for (let m = 0; m < 300; m += 1) step();
    for (let m = 0; m < 400 && ST.terrainAway(s) === null; m += 1) {
      engine.action(s, 'wheel-in', values, env);
      for (let j = 0; j < 12; j += 1) step();
    }
    if (ST.terrainAway(s) === null || s.visit.planet !== w.p) return null;
    const c = s.visit.terrain.c;
    const hold = () => {
      for (const key of Object.keys(c)) if (/^lh/.test(key)) c[key] = /V$|Vel$/.test(key) ? 0 : Math.log(ST.TERRAIN_FLOOR);
    };
    for (let m = 0; m < 240; m += 1) {
      hold();
      step();
    }
    const clock = () => s.clock - s.heldClock;
    const t0 = clock();
    const sunAt = (t) => drawnSun(s.systems, w.k, w.p, t, FACES[0]).lon;
    const a = sunAt(t0);
    for (let m = 0; m < 600; m += 1) {
      hold();
      step();
    }
    const moved = Math.abs(wrap(sunAt(clock()) - a));
    // Its day as it is there (OMEGA's galaxy may have made its systems again on the way), and the floor's rule for it.
    const pl = s.systems[w.k].planets[w.p];
    const day = T.dayOf(T.turnBody(s.systems, w.k, w.p), pl.n);
    const rule = 600 * Math.min(2.5, Math.max(0.5, day / (TAU / 0.09)));
    return { round: (TAU * 10) / Math.max(1e-9, moved), away: ST.terrainAway(s), slowing: s.visit.terrain?.slowing, rate: (clock() - t0) / 10, day, rule };
  };
  const q = quick === undefined ? null : atFloor(quick);
  const sl = slow === undefined ? null : atFloor(slow);
  // A day on the ground in real seconds: its day over how fast its clock runs there. (The drawn sun's pace at any one moment
  // swings with a stretched orbit, fastest nearest its sun, so the claims read the clock; the sun is the clock's: claim 1.)
  const mean = (x) => (x === null ? 0 : x.day / Math.max(1e-9, x.rate));
  const ratio = q !== null && sl !== null ? mean(sl) / mean(q) : 0;
  const near = (x) => x !== null && Math.abs(mean(x) / x.rule - 1) < 0.05;
  const said = (x) => (x === null ? 'never reached' : `day ${x.day.toFixed(1)} s, clock x${x.rate.toFixed(4)} at ${x.away.toFixed(4)} (power ${x.slowing?.toFixed(3)}): ${mean(x).toFixed(0)} s a day, the rule ${x.rule.toFixed(0)} s; the sun this moment ${x.round.toFixed(0)} s a round`);
  ok(q !== null && sl !== null && ratio >= 2, `at the floor a world with a 3 to 4 times longer day has days at least twice as long (${ratio.toFixed(2)} times: ${quick ? `s${quick.k}p${quick.p}` : 'none'} ${said(q)}; ${slow ? `s${slow.k}p${slow.p}` : 'none'} ${said(sl)})`);
  ok(near(q) && near(sl), `and each takes its own floor day, 600 s times its day over the middle rocky day (held between half and two and a half), within 5%`);
  lines.push(`floor days ${mean(q).toFixed(0)} s / ${mean(sl).toFixed(0)} s`);
}

if (failed.length > 0) throw new assert.AssertionError({ message: `${failed.length} of ${held + failed.length} failed:\n${failed.join('\n')}` });
console.log(`check-starfield-turns-ground: ok (${held} held; ${lines.join('; ')})${PLANT ? `, with the plant ${PLANT} in (it should not be)` : ''}`);
