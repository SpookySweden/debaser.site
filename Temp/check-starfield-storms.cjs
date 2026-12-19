/**
 * STORMS YOU CAN FOLLOW (R1205-20, Luke, 2026-12-05, brought forward): a storm on the planet followed gets a faint dotted ring,
 * where its own clouds are drawn, and a short name; its name, its ring or FOLLOW rides it: the view comes to stand over it and
 * down into the air under it, with no jump, and keeps over it. When it dies the view is let go where it is; a drag, ESC or the
 * next FOLLOW let go at once, the wheel only changes the height. Going back over weather already watched, the same storm has the
 * same name. In STARFIELDPLUS and with the features CYCLICAL OMEGA's galaxies switch on.
 *
 *   npx tsc app/lib/backdrops/starfieldplus/bodies.ts app/lib/backdrops/starfieldplus/layers.ts app/lib/backdrops/starfieldplus/air.ts app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfield-storms-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *
 * Alone (the red-first proof): `node Temp/check-starfield-storms.cjs [out]`, `out` a compiled copy's folder.
 */
const fs = require('node:fs');
const path = require('node:path');

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'starfield-storms-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops', 'starfieldplus', 'sim.js')) ? path.join(given, 'backdrops') : given;
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const CL = require(path.join(OUT, 'starfieldplus/climate.js'));
const CU = require(path.join(OUT, 'starfieldplus/closeup.js'));
const SK = require(path.join(OUT, 'starfieldplus/sky.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const DEF = require(path.join(OUT, 'starfieldplus/def.js')).STARFIELD_PLUS_DEF;
const SM = fs.existsSync(path.join(OUT, 'starfieldplus/storms.js')) ? require(path.join(OUT, 'starfieldplus/storms.js')) : { STORMS: { on: true } };

let passed = 0;
const faults = [];
const ok = (condition, message) => {
  if (condition) passed += 1;
  else faults.push(message);
};

// Luke's own grid (the Edge app at 80%, DETAIL HIGH).
const [W, H] = [600, 323];
const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, name === 'white' ? E.pixel(255, 255, 255) : E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const values = K.parseValues(DEF, { ...DEF.defaults, twinkle: 0, moments: 0, afterglow: 0, stars: 0 });
const engine = ST.starfieldplusEngine;
const px = new Uint32Array(W * H);
const draw = (s, v = values) => {
  ST.renderStars(s, v, px, palette, env);
  return Uint32Array.from(px);
};
const run = (s, frames, v = values, each = () => {}) => {
  for (let n = 0; n < frames; n += 1) {
    engine.step(s, v, env);
    each(n);
  }
};
const OMEGA = { terrain: true, skySound: true, omega: true };
const follow = (features, k, p) => {
  const s = ST.newStars(W, H, { features });
  engine.step(s, values, env);
  ST.goTo(s, k, values, p);
  run(s, 700);
  for (let n = 0; n < 3; n += 1) {
    engine.action(s, 'zoom-in', values, env);
    run(s, 20);
  }
  draw(s);
  return s;
};
const storms = (s) => s.storms ?? { list: [], tags: [], rings: [], ride: null };
const named = (s) => storms(s).list.filter((one) => one.light > 0 && !one.over);
/** Where the camera is from the planet followed: the way out to it (unit) and how far (its radii). */
const at = { x: 0, y: 0, z: 0 };
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
function over(s) {
  const { system, planet } = s.visit;
  const sys = s.systems[system];
  U.placeOnOrbit(sys.planets[planet], ST.simTime(s), at);
  const off = s.sb.off;
  const v = [s.camera.x - sys.x - off[system * 3] - at.x - s.visit.ox, s.camera.y - sys.y - off[system * 3 + 1] - at.y - s.visit.oy, s.camera.z - sys.z - off[system * 3 + 2] - at.z - s.visit.oz];
  const length = Math.hypot(...v);
  const size = 0.5 + 0.5 * Number(values.size);
  return { way: v.map((c) => c / length), away: length / (sys.planets[planet].radius * size) };
}
/** How much of the ground round the spot under TERRAIN's camera, and of the whole world, has storm drawn over it (as `cloudAt` lays the weather on the globe). */
const GL = require(path.join(OUT, 'starfieldplus/terrain/globe.js'));
const TU = require(path.join(OUT, 'starfieldplus/turns.js'));
function stormOver(s, k, p) {
  const grid = s.weather.grids.get(k * 16 + p);
  const M = new Float64Array(9);
  const clock = s.clock - s.heldClock;
  TU.planetFrame(M, 0, s.systems, k, p, clock, ST.simTime(s), { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 });
  U.placeOnOrbit(s.systems[k].planets[p], ST.simTime(s), at);
  const sun = [-at.x, at.y, -at.z];
  const sunLon = Math.atan2(M[6] * sun[0] + M[7] * sun[1] + M[8] * sun[2], M[0] * sun[0] + M[1] * sun[1] + M[2] * sun[2]);
  // Solid cloud where the storm is strong, none elsewhere; no detail map (its bends are a world's own).
  const top = Math.max(...grid.storm);
  const weather = { cloud: Float32Array.from(grid.storm, (v) => (v > top * 0.45 ? 1 : 0)), storm: grid.storm, rows: CL.LAT, cols: CL.LON, sunAt: grid.sunAt };
  const flat = new Float32Array(512 * 256).fill(0.5);
  const g = s.visit.terrain.c.g;
  const n = [0, 0, 0, 0];
  for (let i = 0; i < 6000; i += 1) {
    // Spots spread evenly over the world.
    const y = 1 - (2 * (i + 0.5)) / 6000;
    const turn = i * 2.399963;
    const q = [Math.sqrt(1 - y * y) * Math.cos(turn), y, Math.sqrt(1 - y * y) * Math.sin(turn)];
    const stormy = GL.cloudAt(weather, flat, ...q, sunLon, 0) > -0.1 ? 1 : 0;
    const inside = angle(q, g) < 0.2 ? 0 : 2;
    n[inside] += 1;
    n[inside + 1] += stormy;
  }
  return [n[1] / n[0], n[3] / n[2]];
}
const angle = (a, b) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));

// The same three worlds in each: a gas world's disc, a rocky world's disc (STARFIELDPLUS) and TERRAIN's globe (OMEGA).
for (const [word, features, k, p] of [['STARFIELDPLUS, a gas world', {}, 3, 2], ['OMEGA, a gas world', OMEGA, 3, 2], ['OMEGA, a rocky world', OMEGA, 3, 1]]) {
  const s = follow(features, k, p);
  // ------------------------------------------------------------------ a ring and a name
  ok(named(s).length > 0 && named(s).every((one) => /^[A-Z]{4,6}$/.test(one.name)), `${word}: its storms are found and named (${named(s).map((one) => one.name)})`);
  ok(storms(s).tags.length > 0 && storms(s).tags.every((tag) => Number.isFinite(tag.x) && Number.isFinite(tag.y)), `${word}: at least one name is on the screen (${storms(s).tags.map((tag) => tag.name)})`);
  const sent = engine.marks?.(s, values, env);
  ok(sent !== undefined && sent.storms.length === storms(s).tags.length && Array.isArray(sent.marks) && typeof sent.rate === 'number', `${word}: the page is sent them`);
  // ------------------------------------------------------------------ FOLLOW rides the strongest
  engine.action(s, 'follow', values, env);
  ok(s.visit.planet === p && storms(s).ride !== null, `${word}: FOLLOW rides its strongest storm, it does not go to the next planet (planet ${s.visit.planet})`);
  if (storms(s).ride === null) continue;
  const ridden = storms(s).ride.storm;
  let was = over(s);
  let [turned, rose] = [0, 0];
  run(s, 1000, values, () => {
    const now = over(s);
    turned = Math.max(turned, angle(now.way, was.way));
    rose = Math.max(rose, Math.abs(Math.log((now.away - 1) / (was.away - 1))));
    was = now;
  });
  const ring = () => {
    draw(s);
    return storms(s).rings.find((one) => one.storm === storms(s).ride?.storm);
  };
  ok(storms(s).ride !== null && storms(s).ride.over > 0.8, `${word}: the view has come to stand over it (${storms(s).ride?.over.toFixed(2)})`);
  ok(word.endsWith('rocky world') ? was.away < 1.022 : was.away < 1.075 && was.away > 1.03, `${word}: down in the air under it (${was.away.toFixed(3)} radii)`);
  ok(turned < 0.03 && rose < 0.05, `${word}: with no jump on the way (at most ${turned.toFixed(3)} radians round and ${(rose * 100).toFixed(1)}% of its height a frame)`);
  if (s.visit.terrain) {
    const [here, elsewhere] = stormOver(s, k, p);
    ok(here > 0.3 && here > 4 * elsewhere, `${word}: the ground under you is the ground the globe draws the storm over (${here.toFixed(2)} of it, ${elsewhere.toFixed(3)} elsewhere)`);
  } else ok(!word.endsWith('rocky world'), `${word}: through TERRAIN's camera`);
  ring();
  ok(storms(s).tags.some((tag) => tag.name === ridden.name && tag.riding), `${word}: its name stays with you`);
  // ------------------------------------------------------------------ the wheel changes the height, and it still holds
  for (let n = 0; n < 6; n += 1) engine.action(s, 'wheel-out', values, env);
  run(s, 240);
  ok(storms(s).ride !== null && over(s).away > was.away + 0.005, `${word}: the wheel takes you up and the ride goes on (${over(s).away.toFixed(3)} radii)`);
  // ------------------------------------------------------------------ it dies: let go, gently, right here
  if (storms(s).ride === null) continue;
  const [before, dying] = [over(s), storms(s).ride.storm];
  dying.over = true;
  turned = 0;
  was = before;
  let said = false;
  let left = -1;
  run(s, 150, values, (n) => {
    const now = over(s);
    turned = Math.max(turned, angle(now.way, was.way));
    was = now;
    if (n === 60) {
      draw(s);
      said = storms(s).tags.some((tag) => tag.name === dying.name && tag.over);
    }
    if (left < 0 && storms(s).ride === null) left = n;
  });
  ok(left > 30 && left < 130, `${word}: its storm over, the hold eases off and goes (after ${left} frames)`);
  ok(s.visit !== null && s.visit.planet === p && turned < 0.01 && Math.abs(Math.log((was.away - 1) / (before.away - 1))) < 0.6, `${word}: and leaves you where you are, still on the planet, with no lurch (${turned.toFixed(4)} radians a frame, ${before.away.toFixed(3)} to ${was.away.toFixed(3)} radii)`);
  ok(said, `${word}: its name says it is over`);
}

{
  // ------------------------------------------------------------------ the ring is where the storm is drawn
  const s = follow({}, 3, 2);
  const kept = CU.cloudDisc;
  let args = null;
  CU.cloudDisc = (...a) => {
    if (Math.abs(a[5] - s.pickR[2]) < 2) args = a;
    kept(...a);
  };
  try {
    draw(s);
  } finally {
    CU.cloudDisc = kept;
  }
  const paint = (storm) => {
    const out = new Uint32Array(W * H);
    const a = [...args];
    [a[0], a[14], a[15]] = [out, new Float32Array(CL.CELLS).fill(1), storm];
    kept(...a);
    return out;
  };
  const [stormy, calm] = [paint(s.weather.grids.get(3 * 16 + 2).storm), paint(new Float32Array(CL.CELLS))];
  const shares = storms(s).rings.map((ring) => {
    const n = [0, 0, 0, 0];
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      if (Math.hypot(x - args[3], y - args[4]) > args[5]) continue;
      const inside = Math.hypot(x - ring.x, y - ring.y) < ring.r * 0.8 ? 0 : 2;
      n[inside] += 1;
      if (stormy[y * W + x] !== calm[y * W + x]) n[inside + 1] += 1;
    }
    return [n[1] / n[0], n[3] / n[2]];
  });
  const mean = (n) => shares.reduce((sum, two) => sum + two[n], 0) / shares.length;
  ok(shares.length > 0 && shares.every(([inside, outside]) => inside > outside) && mean(0) > 3 * mean(1), `its ring is round the storm as drawn: far more storm cloud inside it than out (${shares.map((two) => two.map((n) => n.toFixed(2)).join(' against '))})`);
  // Faint and dotted: a few dozen single cells, and only on the planet.
  const withRings = draw(s);
  SM.STORMS.on = false;
  engine.step(s, values, env);
  engine.step(s, values, env);
  const off = draw(s);
  ok(storms(s).tags.length === 0 && off !== withRings, 'the gate off: no ring and no name');
  SM.STORMS.on = true;
}

{
  // ------------------------------------------------------------------ a click, a drag, ESC, the next FOLLOW
  const ride = () => {
    const s = follow({}, 3, 2);
    engine.action(s, `storm:${storms(s).tags[0]?.name}`, values, env);
    run(s, 60);
    return s;
  };
  const clicked = ride();
  ok(storms(clicked).ride !== null, 'its name clicked rides it');
  const pointer = (x, y, down) => ({ ...env, pointer: { x, y, down } });
  const drag = ride();
  engine.press(drag, 300, 160, values, env);
  for (let n = 0; n < 10; n += 1) engine.step(drag, values, pointer(300 + n * 4, 160, true));
  engine.step(drag, values, env);
  ok(storms(drag).ride === null && drag.visit?.planet === 2, 'a drag lets go, and stays on the planet');
  const esc = ride();
  engine.action(esc, 'wide', values, env);
  ok(storms(esc).ride === null, 'ESC lets go');
  const on = ride();
  engine.action(on, 'follow', values, env);
  ok(storms(on).ride === null && on.visit.planet === 3, `FOLLOW again goes on to the next planet (${on.visit.planet})`);
  const ring = follow({}, 3, 2);
  const target = storms(ring).rings[0];
  if (target !== undefined) {
    engine.press(ring, target.x, target.y, values, env);
    engine.step(ring, values, pointer(target.x, target.y, true));
    engine.step(ring, values, env);
  }
  ok(storms(ring).ride?.storm === target?.storm && target !== undefined, 'its ring clicked rides it');
}

{
  // ------------------------------------------------------------------ inside it: its lightning all round you
  const s = follow({}, 3, 2);
  engine.action(s, 'follow', values, env);
  run(s, 1000);
  const kept = SK.skyLights;
  let ground = null;
  SK.skyLights = (...args) => {
    ground = args[12];
    return kept(...args);
  };
  try {
    draw(s);
  } finally {
    SK.skyLights = kept;
  }
  const field = ground === null ? [] : [...ground.grid.storm];
  ok(field.length === CL.CELLS && Math.min(...field) > 0.1, `riding one, the sky's lightning is the storm's own, on every side of you (${field.length === 0 ? 'no sky' : Math.min(...field).toFixed(2)})`);
}

{
  // ------------------------------------------------------------------ BACKWARDS: the same storm, the same name
  const s = follow({}, 3, 2);
  const names = new Map();
  run(s, 1200, values, () => {
    for (const one of named(s)) names.set(`${one.name}@${s.storms.tick}`, [one.x, one.y, one.z]);
  });
  const back = { ...values, backwards: true };
  let [met, same] = [0, 0];
  run(s, 900, back, () => {
    for (const one of named(s)) {
      const near = [...names].filter(([key, spot]) => key.endsWith(`@${s.storms.tick}`) && angle(spot, [one.x, one.y, one.z]) < 0.35);
      if (near.length === 0) continue;
      met += 1;
      if (near.some(([key]) => key.startsWith(`${one.name}@`))) same += 1;
    }
  });
  ok(met > 200 && same > met * 0.75, `gone back over, a storm met again has its name (${same} of ${met})`);
}

{
  // ------------------------------------------------------------------ its air taken away (EDIT): its storms go, and the ride with them
  const gone = follow({}, 3, 2);
  engine.action(gone, 'follow', values, env);
  run(gone, 60);
  CL.WEATHER.on = false;
  gone.weather.grids.clear();
  run(gone, 300);
  CL.WEATHER.on = true;
  ok(storms(gone).list.length === 0 && storms(gone).ride === null && gone.visit?.planet === 2, 'its weather gone, its storms go, the ride lets go and the planet stays');
  // ------------------------------------------------------------------ no air, no storm: FOLLOW as ever
  const systems = U.makeUniverse();
  let found = null;
  for (let k = 0; k < 60 && found === null; k += 1) for (const q of systems[k].planets.keys()) if (found === null && q + 1 < systems[k].planets.length && CL.conditionsOf(systems, k, q) === null) found = [k, q];
  const s = follow({}, ...found);
  ok(storms(s).tags.length === 0 && named(s).length === 0, 'a world with no air: no ring, no name');
  engine.action(s, 'follow', values, env);
  ok(s.visit.planet !== found[1], 'and FOLLOW goes on to the next planet from it');
}

if (faults.length > 0) {
  console.error(`${faults.length} of ${passed + faults.length} failed:\n- ${faults.join('\n- ')}`);
  process.exit(1);
}
console.log(`ok: ${passed} assertions (STORMS YOU CAN FOLLOW, STARFIELDPLUS and OMEGA)`);
