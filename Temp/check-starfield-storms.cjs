/**
 * STORMS YOU CAN FOLLOW (R1205-20, Luke, 2026-12-05, brought forward): a storm on the planet followed gets a faint dotted ring,
 * where its own clouds are drawn, and a short name; its name, its ring or FOLLOW rides it: the view comes to stand over it and
 * down into the air under it, with no jump, and keeps over it. When it dies the view is let go where it is; a drag, ESC or the
 * next FOLLOW let go at once, the wheel only changes the height. Going back over weather already watched, the same storm has the
 * same name. A new sky, or OMEGA off its galaxy's rung, says once that it has no names, so none is left over the open sky.
 * Inside CYCLICAL OMEGA's galaxies only (`features.omega`): STARFIELDPLUS is frozen (Luke, 2026-12-06, docs/decisions.md, tag
 * starfieldplus-1), and its block here holds that none of it reaches it, its pictures pinned to main's from before the storms.
 *
 *   npx tsc app/lib/backdrops/starfieldplus/bodies.ts app/lib/backdrops/starfieldplus/layers.ts app/lib/backdrops/starfieldplus/air.ts app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfield-storms-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *
 * Alone (the red-first proof): `node Temp/check-starfield-storms.cjs [out]`, `out` a compiled copy's folder.
 */
const crypto = require('node:crypto');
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
  const to = { x: sys.x + off[system * 3] + at.x, y: sys.y + off[system * 3 + 1] + at.y, z: sys.z + off[system * 3 + 2] + at.z };
  // (TRUE BODIES, once it is in: OMEGA draws a system's orbits wider than their numbers and its worlds at their own size.)
  ST.planetPlace?.(s, system, planet, to);
  const v = [s.camera.x - to.x - s.visit.ox, s.camera.y - to.y - s.visit.oy, s.camera.z - to.z - s.visit.oz];
  const length = Math.hypot(...v);
  return { way: v.map((c) => c / length), away: length / (sys.planets[planet].radius * s.drawnSize) };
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
const hash = (pixels) => crypto.createHash('sha1').update(Buffer.from(pixels.buffer)).digest('hex').slice(0, 16);
/** What the page is sent of the storms (OMEGA's `marks` hands its galaxy's to this: cyclical/dive.ts); none: nothing new. */
const sendOf = (s, base, shown, memory) => SM.stormMarks?.(s.storms, base, 'smart', shown, memory);

// ------------------------------------------------------------------ STARFIELDPLUS, frozen
// Main's own pictures of the planet below at TIME 1, then after five seconds each of TIME 2, BACKWARDS and both, taken from the
// code before the storms and their clock came (a990e87b; its STARFIELDPLUS is held to the tag by check-starfieldplus's pins).
const FROZEN = ['a6a04df20aebfcdf', '2d254ba52ca4c809', 'cdbec17eef9a8feb', 'a263e7835fd4ac7e']; // origin/main bfad5bba's own code (Temp/weather/prove.cjs print)
{
  // First here, so nothing another sky left behind (a cache, a baked tile) can touch its pictures. A gas world with storms in its
  // weather followed close: its world's clock is held back by nothing, no storm is watched, ringed, named or ridden (by a name,
  // a click on it or FOLLOW), and the page is sent nothing at all.
  const s = follow({}, 3, 2);
  const prints = [hash(draw(s))];
  let held = 0;
  for (const changes of [{ time: 2 }, { backwards: true }, { time: 2, backwards: true }]) {
    const v = { ...values, ...changes };
    run(s, 300, v, () => (held = Math.max(held, Math.abs(s.heldClock))));
    prints.push(hash(draw(s, v)));
  }
  if (process.env.FROZEN_PRINT) {
    console.log('FROZEN', JSON.stringify(prints));
    process.exit(0);
  }
  ok(held === 0, `STARFIELDPLUS, frozen: at TIME 2 and BACKWARDS its world's clock is the sky's own, held back by nothing (at most ${held})`);
  ok(prints.join(' ') === FROZEN.join(' '), `STARFIELDPLUS, frozen: each picture is main's from before the storms, dot for dot (${prints.join(' ')})`);
  ok(engine.marks === undefined, 'STARFIELDPLUS, frozen: it sends the page nothing (no marks of its own, as before)');
  const quiet = () => storms(s).list.length === 0 && storms(s).tags.length === 0 && storms(s).rings.length === 0 && storms(s).ride === null;
  ok(quiet(), `STARFIELDPLUS, frozen: no storm watched, ringed or named (${storms(s).list.length} watched, ${storms(s).tags.length} named)`);
  // A storm's name as the page would send it, a click where a ring is (else the planet's middle), then FOLLOW: never a ride.
  engine.action(s, `storm:${storms(s).tags[0]?.name ?? 'KARA'}`, values, env);
  run(s, 30);
  const spot = storms(s).rings[0] ?? { x: s.pickX[2], y: s.pickY[2] };
  engine.press(s, spot.x, spot.y, values, env);
  engine.step(s, values, { ...env, pointer: { x: spot.x, y: spot.y, down: true } });
  engine.step(s, values, env);
  ok(storms(s).ride === null && s.visit?.planet === 2, `STARFIELDPLUS, frozen: a storm's name sent, or a click on the planet, rides nothing (${storms(s).ride?.storm.name ?? 'no ride'})`);
  engine.action(s, 'follow', values, env);
  ok(storms(s).ride === null && s.visit?.planet === 3, `STARFIELDPLUS, frozen: FOLLOW goes on to the next planet, as ever (planet ${s.visit?.planet})`);
}

// ------------------------------------------------------------------ a new sky, and OMEGA off its galaxy's rung
{
  // (A sky begun again, a GRID or zoom change or another galaxy: the names an old one left go at its first word, then quiet.)
  const fresh = ST.newStars(W, H, { features: OMEGA });
  const [first, then] = [sendOf(fresh), sendOf(fresh)];
  ok(first !== undefined && Array.isArray(first.storms) && first.storms.length === 0 && Array.isArray(first.marks) && then === undefined, `a new sky says once that it has no storms' names, then nothing (${JSON.stringify(first?.storms)}, then ${JSON.stringify(then)})`);
}

// The same worlds in each: a gas world's disc and a rocky one's through TERRAIN's globe, as OMEGA's galaxies draw them.
for (const [word, features, k, p] of [['OMEGA, a gas world', OMEGA, 3, 2], ['OMEGA, a rocky world', OMEGA, 3, 1]]) {
  const s = follow(features, k, p);
  // ------------------------------------------------------------------ a ring and a name
  ok(named(s).length > 0 && named(s).every((one) => /^[A-Z]{4,6}$/.test(one.name)), `${word}: its storms are found and named (${named(s).map((one) => one.name)})`);
  ok(storms(s).tags.length > 0 && storms(s).tags.every((tag) => Number.isFinite(tag.x) && Number.isFinite(tag.y)), `${word}: at least one name is on the screen (${storms(s).tags.map((tag) => tag.name)})`);
  const sent = sendOf(s);
  ok(sent !== undefined && sent.storms.length === storms(s).tags.length && Array.isArray(sent.marks) && typeof sent.rate === 'number', `${word}: the page is sent them`);
  // Off the galaxy's rung (OMEGA out at the cosmos, a scene of another rung), its names are said gone, once.
  const [away, still] = [sendOf(s, undefined, false), sendOf(s, undefined, false)];
  ok(away !== undefined && Array.isArray(away.storms) && away.storms.length === 0 && still === undefined, `${word}: off the galaxy's rung its names are said gone once (${JSON.stringify(away?.storms?.map((tag) => tag.name))}, then ${JSON.stringify(still)})`);
  ok(sendOf(s)?.storms?.length === storms(s).tags.length, `${word}: and back on it, said again`);
  // The galaxy dropped (OMEGA has none: no storms at all) or a sky replaced while names show: one empty list, then nothing.
  {
    const memory = { named: false };
    const showing = sendOf(s, undefined, true, memory);
    const dropped = SM.stormMarks?.(undefined, undefined, 'smart', true, memory);
    const again = SM.stormMarks?.(undefined, undefined, 'smart', true, memory);
    const crash = { mode: 'smart', now: 1, rate: 1, marks: [{ key: 'c' }] };
    ok(showing?.storms?.length > 0 && dropped !== undefined && Array.isArray(dropped.storms) && dropped.storms.length === 0 && again === undefined, `${word}: names showing, the galaxy dropped: one empty list is sent, then nothing (${JSON.stringify(dropped?.storms)}, then ${JSON.stringify(again)})`);
    ok(SM.stormMarks?.(s.storms, crash, 'smart', true, memory)?.marks?.length === 1, `${word}: crash marks sent with the names are kept`);
  }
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
  const s = follow(OMEGA, 3, 2);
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
}

{
  // ------------------------------------------------------------------ faint and dotted; the gate off, none
  // Three skies alike to the dot (a drawing is not idempotent in OMEGA: its eye adjusts each time, so each is drawn once): one
  // with the gate off, one with its rings let fade to nothing, one as it is. The rings are a few dozen single cells, only on the
  // planet; with the gate off the picture is the one with no rings, dot for dot, and no name is said.
  const [off, faded, ringed] = [follow(OMEGA, 3, 2), follow(OMEGA, 3, 2), follow(OMEGA, 3, 2)];
  SM.STORMS.on = false;
  run(off, 2);
  SM.STORMS.on = true;
  run(faded, 2);
  run(ringed, 2);
  const lights = storms(faded).list.map((one) => one.light);
  for (const one of storms(faded).list) one.light = 0;
  const [none, gate] = [draw(faded), draw(off)];
  storms(faded).list.forEach((one, n) => (one.light = lights[n]));
  const rings = draw(ringed);
  const dots = [];
  for (let i = 0; i < rings.length; i += 1) if (rings[i] !== none[i]) dots.push(i);
  const r = ringed.pickR[2];
  const onPlanet = dots.every((i) => Math.hypot((i % W) - ringed.pickX[2], Math.floor(i / W) - ringed.pickY[2]) <= r + 2);
  const same = gate.every((v, i) => v === none[i]);
  ok(storms(ringed).rings.length > 0 && dots.length >= 12 && dots.length < 600 && onPlanet, `its rings are faint dots, only on the planet (${dots.length} cells, ${onPlanet ? 'all on it' : 'some off it'})`);
  // Read on night side and bright cloud alike: each dot is a light cell with a dark one at its foot, far apart in light, whatever lay there (a few, seen edge-on, crowd each other).
  const lum = (c) => ((c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11) / 255;
  const pairs = storms(ringed).list.flatMap((one) => (storms(ringed).marked.get(one.name) ?? []).filter((_, n) => n % 2 === 0)).filter((i) => i % W < W - 1 && i + W + 1 < rings.length);
  const reads = pairs.filter((i) => lum(rings[i]) > 0.8 && lum(rings[i]) - lum(rings[i + W + 1]) > 0.5).length;
  const ground = pairs.map((i) => lum(none[i])).sort((a, b) => a - b);
  ok(pairs.length >= 12 && reads >= pairs.length * 0.75, `each dot of a ring is light on dark, on ground from ${ground[0]?.toFixed(2)} to ${ground[ground.length - 1]?.toFixed(2)} bright (${reads} of ${pairs.length})`);
  // And no black speck on a bright cloud, where the light dots are lost among the white: there the dark one is a dark shade of what lies under it.
  // (Not where the next dot's light one or dark one fell on it too; and right at the planet's edge there is none.)
  const lightDots = new Set(pairs);
  const feet = pairs.map((i) => i + W + 1).filter((i, n, all) => !lightDots.has(i) && all.indexOf(i) === n && all.lastIndexOf(i) === n);
  const bright = feet.filter((i) => lum(none[i]) > 0.7);
  const [black, unlit] = [bright.filter((i) => lum(rings[i]) < 0.2), feet.filter((i) => rings[i] !== none[i] && lum(none[i]) < 0.3 && lum(rings[i]) > 0.1)];
  ok(bright.length >= 3 && black.length === 0 && unlit.length === 0, `on bright cloud its dark dots are no black specks (${black.length} of ${bright.length} are), and on the dark they stay dark (${unlit.length} do not)`);
  ok(storms(off).tags.length === 0 && storms(off).rings.length === 0 && same, `the gate off: no ring and no name, the picture dot for dot the one with none (${gate.filter((v, i) => v !== none[i]).length} cells apart)`);
}

{
  // ------------------------------------------------------------------ an EYE world: its storms are over its living ring, where they are drawn
  const EY = require(path.join(OUT, 'starfieldplus/terrain/eye.js'));
  const s = ST.newStars(W, H, { features: OMEGA });
  let [worlds, met, off] = [0, 0, 0];
  for (let k = 0; k < s.systems.length && worlds < 6; k += 1) for (let p = 0; p < s.systems[k].planets.length; p += 1) {
    const c = CL.conditionsOf(s.systems, k, p);
    if (c === null || !EY.isEyeBody(TU.turnBody(s.systems, k, p))) continue;
    worlds += 1;
    const offset = CL.offsetOf(p);
    const g = CL.startClimate(c, 1000, offset);
    while (g.tick < 1000) CL.stepClimate(g, c, offset);
    const kept = SM.makeStorms();
    for (let n = 0; n < 300; n += 1) {
      CL.stepClimate(g, c, offset);
      SM.stepStorms(kept, { system: k, grids: new Map([[k * 16 + p, g]]), past: new Map() }, { system: k, planet: p, arrive: 1 }, g.tick * CL.CLIMATE_DT - offset + 0.01, s.systems);
      if (n % 10 === 0) for (const one of kept.list) if (!one.over && one.seen >= 25) {
        met += 1;
        if (EY.eyeRing(one.x * Math.cos(g.sunAt) + one.z * Math.sin(g.sunAt)) < 0.2) off += 1;
      }
    }
  }
  ok(worlds > 0 && met > 0 && off === 0, `an EYE world's storms are over its ring, not under its sun or on its ice (${worlds} worlds, ${met} looks, ${off} off it)`);
}

{
  // ------------------------------------------------------------------ why there is a storm: heat, then wind, then wet air pushed up
  // On three worlds: the winds stilled, there is no storm at the next step (and it is back as the heat pulls them again); the heat
  // made even all over, so nothing pulls the wind, it dies down over some seconds, not at once; in air with no water, none.
  const s = ST.newStars(W, H, { features: OMEGA });
  const total = (g) => g.storm.reduce((sum, v) => sum + v, 0);
  for (const [k, p] of [[3, 2], [4, 2], [2, 2]]) {
    const c = CL.conditionsOf(s.systems, k, p);
    const offset = CL.offsetOf(p);
    const grown = () => {
      const g = CL.startClimate(c, 1000, offset);
      while (g.tick < 1000) CL.stepClimate(g, c, offset);
      return g;
    };
    const still = grown();
    const was = total(still);
    still.east.fill(0);
    still.north.fill(0);
    CL.stepClimate(still, c, offset);
    const stilled = total(still);
    for (let n = 0; n < 100; n += 1) CL.stepClimate(still, c, offset);
    const even = grown();
    const after = [];
    for (let n = 0; n < 200; n += 1) {
      even.heat.fill(even.heat.reduce((sum, v) => sum + v, 0) / CL.CELLS);
      CL.stepClimate(even, c, offset);
      after.push(total(even) / was);
    }
    const dry = grown();
    dry.wet.fill(0);
    CL.stepClimate(dry, c, offset);
    ok(was > 1 && stilled < was * 0.05 && total(still) > was * 0.5, `world ${k}/${p}: its winds stilled, its storms are gone, and back as the heat pulls new winds (${was.toFixed(1)}, ${stilled.toFixed(1)}, ${total(still).toFixed(1)})`);
    ok(after[4] > 0.5 && after[199] < 0.25, `world ${k}/${p}: no place warmer than another, its storms die down, not at once (${after[4].toFixed(2)} of them after half a second, ${after[199].toFixed(2)} after twenty)`);
    ok(total(dry) < was * 0.05, `world ${k}/${p}: no water in its air, no storm (${total(dry).toFixed(2)})`);
  }
}

{
  // ------------------------------------------------------------------ a click, a drag, ESC, the next FOLLOW
  const ride = () => {
    const s = follow(OMEGA, 3, 2);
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
  const ring = follow(OMEGA, 3, 2);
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
  const s = follow(OMEGA, 3, 2);
  engine.action(s, 'follow', values, env);
  run(s, 1000);
  const kept = SK.skyLights;
  let ground = null;
  // (INSIDE A STORM has a storm's lightning for its own since 2026-12-23, and the sky's lights have none of it then: check-omega-inside-storm. This is the sky's, with that off.)
  const { INSIDE } = require(path.join(OUT, 'starfieldplus/inside.js'));
  const inside = INSIDE.on;
  INSIDE.on = false;
  SK.skyLights = (...args) => {
    ground = args[12];
    return kept(...args);
  };
  try {
    draw(s);
  } finally {
    SK.skyLights = kept;
    INSIDE.on = inside;
  }
  const field = ground === null ? [] : [...ground.grid.storm];
  ok(field.length === CL.CELLS && Math.min(...field) > 0.1, `riding one, the sky's lightning is the storm's own, on every side of you (${field.length === 0 ? 'no sky' : Math.min(...field).toFixed(2)})`);
}

{
  // ------------------------------------------------------------------ BACKWARDS: the same storm, the same name
  const s = follow(OMEGA, 3, 2);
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
  const gone = follow(OMEGA, 3, 2);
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
  const s = follow(OMEGA, ...found);
  ok(storms(s).tags.length === 0 && named(s).length === 0, 'a world with no air: no ring, no name');
  engine.action(s, 'follow', values, env);
  ok(s.visit.planet !== found[1], 'and FOLLOW goes on to the next planet from it');
}

if (faults.length > 0) {
  console.error(`${faults.length} of ${passed + faults.length} failed:\n- ${faults.join('\n- ')}`);
  process.exit(1);
}
console.log(`ok: ${passed} assertions (STORMS YOU CAN FOLLOW in OMEGA; STARFIELDPLUS, frozen, without them)`);
