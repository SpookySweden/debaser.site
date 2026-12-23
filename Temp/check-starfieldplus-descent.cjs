/*
 * R1204-02 STARFIELD DESCENT push 1, the groundwork (SPEC-starfield-descent.md; Luke, 2026-12-04: "Groundwork only",
 * "Data + odd systems and then a system editor.", "Five, more variety", "Plan is right"): every body of the 320 systems gets
 * its data (kind, what it goes round, its orbit layer, air, rings, spin, axis, distance from its sun), from a seed stream of
 * its own, and five hand-set odd systems sit among the first 220 (the default shown). Nothing on screen changes: the sky
 * never reads it yet, and Temp/check-starfieldplus.cjs's pinned prints hold it to that.
 *
 * Push 3, the orbit layers (Luke, 2026-12-04: "Faint, visited only (Recommended)", "One MAN-MADE switch (Recommended)",
 * "Lights and trails only (Recommended)"), held below: faint dotted rings for each layer that goes round a planet, only on
 * the system visited, fading in by their size on the screen; satellites and stations, each a light on its ring, only with
 * MAN-MADE on (off by default); their rails the same every time from a seed of their own; the groundwork's print unchanged.
 *
 * Push 4, into the air (Luke, 2026-12-04: "Keep scrolling (Recommended)", "Gradual, dithered (Recommended)"), held at the end:
 * the wheel goes on past SKYLINE to AIR_LOW, the height over the ground following it notch by notch; the view tips to look
 * across the planet; the sky over the horizon fills with its air in dithered bands of its colours (thinner by night, none on
 * a world with no air), gaining its bands as a rung; nothing changes at SKYLINE or farther; ESC climbs back to SKYLINE first.
 *
 * Push 5, climate and weather (Luke, 2026-12-04: "Weather needs to be emergent and understandable from the environment",
 * "Combination of 1 and 3 similar to universe simulator 2"), held after it: a climate grid per planet with air in the system
 * visited, stepped on the sky's clock from the planet's own conditions; the same clock the same weather, moving, not a loop of
 * the day; none for a world with no air; the clouds drawn only over a planet with air; the older pinned pictures with it off.
 *
 * Push 6, the sky (Luke, 2026-12-04: "Same + lightning", "Lights and trails only (Recommended)"), held after that: down in the
 * air, lightning only where the planet's own storm grid is high (more often the stronger), none on a calm world or without air
 * or weather; meteors that burn out above the horizon, more by night; with MAN-MADE on, glints, crossing lights whose dotted
 * contrails drift with the climate's wind, and a rare missile arcing up from the horizon; all from the clock and the planet
 * alone; nothing of it at SKYLINE or farther, and SKY.on off leaves the air as push 5 left it.
 *
 * Push 7a, the ground (Luke, 2026-12-04: "Low, across the ground", "Lights and trails only (Recommended)"; R1202-08: "Fold into
 * DESCENT (Recommended)"), held after that: a planet close up keeps its patches or bands on its night side, very dim, the same
 * map as its day side (not one flat colour); at the bottom of the descent onto a rocky world its ground, seen across, ripples
 * in from the middle out (a rung of its own), finer than from orbit (shaded hills, surf, haze), its night side dim; with
 * MAN-MADE on, single warm city lights on land and boat lights with dotted wakes at sea, turning with the planet; none of it
 * out in the open, the ground gone again back up at SKYLINE.
 *
 *   npx tsc app/lib/backdrops/starfieldplus/bodies.ts app/lib/backdrops/starfieldplus/layers.ts app/lib/backdrops/starfieldplus/air.ts app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-descent-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *
 * Alone (`node Temp/check-starfieldplus-descent.cjs [out]`, the mutation proofs): `out` is a compiled copy's folder (its
 * backdrops/ under it, or the backdrops folder itself).
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'starfieldplus-descent-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops', 'starfieldplus', 'bodies.js')) ? path.join(given, 'backdrops') : given;
const B = require(path.join(OUT, 'starfieldplus/bodies.js'));
const T = require(path.join(OUT, 'starfieldplus/turns.js'));
// (The same, by a name the weather's block can see past its own `T`, the clock.)
const TU = T;
const U = require(path.join(OUT, 'starfieldplus/universe.js'));
const C = require(path.join(OUT, 'starfieldplus/closeup.js'));
const D = require(path.join(OUT, 'starfieldplus/def.js'));

let passed = 0;
const ok = (condition, message) => {
  assert.ok(condition, message);
  passed += 1;
};

const systems = U.makeUniverse();
const all = B.makeBodies(systems);

// ------------------------------------------------------------------ every body, once, with what it goes round
ok(all.length === U.MOST_SYSTEMS && all.every((entry, k) => entry.system === k && entry.name === systems[k].name), 'one entry for each of the 320 systems, in order, named as the sky names them');
const ids = new Set();
let planets = 0;
let moons = 0;
for (const entry of all) {
  for (const sun of entry.suns) {
    ok(!ids.has(sun.id), `a sun's id is its own (${sun.id})`);
    ids.add(sun.id);
  }
  for (const body of entry.bodies) {
    ok(!ids.has(body.id), `every body's id is its own (${body.id})`);
    ids.add(body.id);
  }
}
for (const [k, entry] of all.entries()) {
  const sys = systems[k];
  const byId = new Map([...entry.suns.map((sun) => [sun.id, sun]), ...entry.bodies.map((body) => [body.id, body])]);
  for (const [p, planet] of sys.planets.entries()) {
    const body = byId.get(`s${k}p${p}`);
    ok(body !== undefined && body.parent === `s${k}` && body.layer === 'planets' && body.drawn, `system ${k} planet ${p} has a body going round its sun, on the planets layer`);
    planets += 1;
    for (const [m] of planet.moons.entries()) {
      const moon = byId.get(`s${k}p${p}m${m}`);
      ok(moon !== undefined && moon.parent === body.id && moon.layer === 'moons' && moon.drawn, `system ${k} planet ${p} moon ${m} goes round its planet, on the moons layer`);
      moons += 1;
    }
  }
  for (const body of entry.bodies) ok(byId.has(body.parent), `${body.id} goes round something that is there (${body.parent})`);
  // Nothing made by life yet: MAN-MADE (off by default) comes with the orbit layers, push 3.
  ok(entry.bodies.every((body) => body.madeByLife === false), `system ${k}: nothing made by life in the groundwork`);
}

// ------------------------------------------------------------------ the data agrees with what the sky already draws
for (const [k, entry] of all.entries()) {
  const odd = B.ODD_SYSTEMS.find((one) => one.system === k);
  for (const body of entry.bodies) {
    if (!body.drawn || body.moon >= 0) continue;
    const planet = systems[k].planets[body.planet];
    if (odd !== undefined && odd.planet === body.planet) continue;
    ok(body.radius === planet.radius && body.rings === planet.ring, `${body.id}: its size and ring as drawn`);
    ok(body.air === C.airOf(planet.radius, planet.tone), `${body.id}: its air as ATMOSPHERES draws it (${body.air})`);
    // sim.ts: s.tilt = ((tone * 53.3) % 1 - 0.5) * 0.9, s.bands = radius > 0.36 ? ... : 0 (banded is a gas world).
    // (TURNS, 2026-12-11, Luke's "3 in 10 odd": the other 3 in 10 lean, lie down or turn as turns.ts's table says.)
    ok(T.turnSeed(k, body.planet) >= T.TURN_SHARES.plain || body.axis === (((planet.tone * 53.3) % 1) - 0.5) * 0.9, `${body.id}: its axis tipped as drawn`);
    ok(planet.radius > 0.36 ? body.kind === 'gas' : body.kind === 'rocky' || body.kind === 'metal', `${body.id}: banded worlds are gas, the small ones rocky or metal (${body.kind})`);
    ok(Math.abs(body.starDistance - planet.a) < 1e-12, `${body.id}: its distance from its sun is its orbit's`);
    // (TURNS: a backwards world turns under 0, slowly.)
    ok(body.spin !== 0 && Math.abs(body.spin) < 1, `${body.id}: it turns (${body.spin.toFixed(3)} a second)`);
  }
  for (const body of entry.bodies) {
    if (body.layer !== 'moons' || !body.drawn) continue;
    const moon = systems[k].planets[body.planet].moons[body.moon];
    if (odd !== undefined && odd.kind === 'double-planet' && odd.planet === body.planet && body.moon === 0) continue;
    ok(body.kind === 'moon' && body.radius === moon.radius && body.air === 0, `${body.id}: a moon, as drawn, with no air`);
    ok(Math.abs(body.spin - moon.n) < 1e-12, `${body.id}: a moon keeps one face to its planet (it turns once a month)`);
  }
}
const kinds = new Set(all.flatMap((entry) => entry.bodies.map((body) => body.kind)));
ok(['rocky', 'gas', 'moon', 'metal', 'anomaly'].every((kind) => kinds.has(kind)), `every kind is somewhere (${[...kinds]})`);

// ------------------------------------------------------------------ the five odd systems
// The fewest systems a start shows: the UNIVERSE look's 220 (POP, everyone's start since R1201-34, shows all 320).
const SHOWN = D.STARFIELD_PLUS_OLD_DEFAULTS.systems;
const odds = B.ODD_SYSTEMS;
ok(odds.length === 5 && new Set(odds.map((one) => one.kind)).size === 5 && new Set(odds.map((one) => one.system)).size === 5, 'five odd systems, five kinds, five places');
ok(odds.every((one) => one.system < SHOWN), `all among the first ${SHOWN}, so the sky as it starts holds them`);
for (let i = 0; i < odds.length; i += 1) {
  for (let j = i + 1; j < odds.length; j += 1) {
    const [a, b] = [systems[odds[i].system], systems[odds[j].system]];
    ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) > 40, `${odds[i].kind} and ${odds[j].kind} are far apart in the cloud`);
  }
}
const oddOf = (kind) => {
  const one = odds.find((o) => o.kind === kind);
  return { one, entry: all[one.system], sys: systems[one.system] };
};
{
  const { one, entry, sys } = oddOf('ringed-giant');
  const giant = entry.bodies.find((body) => body.id === `s${one.system}p${one.planet}`);
  const its = entry.bodies.filter((body) => body.parent === giant.id);
  ok(entry.odd === 'ringed-giant' && giant.kind === 'gas' && giant.rings && sys.planets[one.planet].ring && giant.radius > 0.6, 'the ringed giant: a gas giant the sky already draws with a ring');
  ok(its.length >= 8 && its.every((moon) => moon.layer === 'moons'), `with many moons (${its.length})`);
  const extra = its.filter((moon) => !moon.drawn);
  ok(extra.length > 0 && extra.every((moon) => moon.orbit && moon.orbit.a > giant.radius * 2.2), 'its extra moons are data only for now, each on an orbit clear of the giant');
}
{
  const { one, entry, sys } = oddOf('metal-world');
  const world = entry.bodies.find((body) => body.id === `s${one.system}p${one.planet}`);
  ok(entry.odd === 'metal-world' && world.kind === 'metal' && world.air === 0 && sys.planets[one.planet].radius <= 0.36, 'the metal world: a small bare metal planet');
  ok(C.airOf(sys.planets[one.planet].radius, sys.planets[one.planet].tone) === 0, 'and the sky already draws it with no air, so the data and the screen agree');
}
{
  const { one, entry } = oddOf('anomaly');
  const strange = entry.bodies.find((body) => body.id === `s${one.system}p${one.planet}`);
  ok(entry.odd === 'anomaly' && strange.kind === 'anomaly' && Number.isInteger(strange.pattern) && strange.pattern >= 0, 'the anomaly: a body of its own kind, with its own pattern number (a dither, never a picture)');
}
{
  const { entry, sys } = oddOf('twin-star');
  const [first, second] = entry.suns;
  const inner = sys.planets[0].a * (1 - sys.planets[0].e);
  ok(entry.odd === 'twin-star' && entry.suns.length === 2 && second.mass < first.mass && first.mass === sys.mass, 'the twin star: two suns, the first as the sky draws it, the second lighter');
  ok(entry.separation > (first.radius + second.radius) * 1.1 && entry.separation * 2.4 <= inner, `the two suns clear of each other and well inside the first planet's orbit (${entry.separation.toFixed(2)} of ${inner.toFixed(2)})`);
}
{
  const { one, entry, sys } = oddOf('double-planet');
  const world = entry.bodies.find((body) => body.id === `s${one.system}p${one.planet}`);
  const partner = entry.bodies.find((body) => body.id === `s${one.system}p${one.planet}m0`);
  ok(entry.odd === 'double-planet' && sys.planets[one.planet].moons.length >= 1 && partner.radius >= world.radius * 0.5 && partner.kind === 'rocky' && partner.air > 0, 'the double planet: a moon big enough to be a planet, with air of its own');
}
const plain = all.filter((entry) => entry.odd === null);
ok(plain.length === U.MOST_SYSTEMS - 5 && plain.every((entry) => entry.suns.length === 1 && entry.separation === 0), 'every other system has one sun');

// ------------------------------------------------------------------ the same from the seed, and plain data
const again = B.makeBodies(U.makeUniverse());
ok(JSON.stringify(again) === JSON.stringify(all), 'the same data from the same seed, every time');
ok(JSON.stringify(JSON.parse(JSON.stringify(all))) === JSON.stringify(all), 'plain data (numbers, words, lists): it goes into a file and back unchanged, for a system editor later');
ok(B.BODY_SEED !== U.UNIVERSE_SEED && B.BODY_SEED !== U.UNIVERSE_SEED + 7, 'a seed stream of its own (the systems and the black holes keep theirs)');
const digest = crypto.createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 16);
// (TURNS, 2026-12-11, Luke's "3 in 10 odd": re-taken, 3 worlds in 10 turning and leaning their own way, some `locked`.)
const PINNED = '79470fe6d7c9d650';
ok(digest === PINNED, `the groundwork's print is pinned (${digest})`);

// ================================================================== PUSH 3: THE ORBIT LAYERS
const L = require(path.join(OUT, 'starfieldplus/layers.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const DEF = D.STARFIELD_PLUS_DEF;
const sim = require('./omega-sim.cjs').simText();
ok(!/from '\.\/bodies'/.test(sim) && /from '\.\/layers'/.test(sim), 'the sky reads the groundwork only through the orbit layers (push 1 still shows nothing of its own)');

// ------------------------------------------------------------------ the switch
const knob = DEF.knobs.find((one) => one.key === 'manmade');
ok(knob !== undefined && knob.kind === 'switch' && knob.tab === 'universe' && knob.label === 'MAN-MADE', 'one MAN-MADE switch, on the UNIVERSE tab');
ok(DEF.defaults.manmade === false && K.parseValues(DEF, {}).manmade === false && K.parseValues(DEF, D.STARFIELD_PLUS_OLD_DEFAULTS).manmade === false, 'off by default, and off for a copy saved before it existed');
ok(K.parseValues(DEF, { ...DEF.defaults, manmade: true }).manmade === true, 'and it saves on');
ok(L.LAYERS.on === true, 'the moons\' rings are on for everyone (only the checks turn the layers off, to hold the older pinned pictures)');
ok(Object.values(L.RING_LIGHT).every((light) => light >= 0.1 && light <= 0.2), `each layer's rings 10 to 20% of their planet's colour (${Object.values(L.RING_LIGHT)})`);

// ------------------------------------------------------------------ the satellites' and stations' rails
ok(new Set([L.MADE_SEED, B.BODY_SEED, U.UNIVERSE_SEED, U.UNIVERSE_SEED + 7]).size === 4, 'the made-by-life rails have a seed stream of their own');
let builders = 0;
let stations = 0;
let satellites = 0;
const railsAll = [];
for (const [k, sys] of systems.entries()) {
  for (const p of sys.planets.keys()) {
    const rails = L.railsOf(systems, k, p);
    railsAll.push(rails);
    const body = all[k].bodies.find((one) => one.planet === p && one.moon === -1);
    const can = (body.kind === 'rocky' || body.kind === 'metal') && body.air > 0;
    if (!can) {
      ok(rails.length === 0, `s${k}p${p}: a ${body.kind} world${body.air > 0 ? '' : ' with no air'} holds nothing made by life`);
      continue;
    }
    builders += 1;
    const sats = rails.filter((rail) => rail.layer === 'satellites');
    const stas = rails.filter((rail) => rail.layer === 'stations');
    stations += stas.length;
    satellites += sats.length;
    ok(sats.length >= 2 && sats.length <= 5 && stas.length <= 1 && sats.length + stas.length === rails.length, `s${k}p${p}: 2 to 5 satellites and at most one station (${sats.length}, ${stas.length})`);
    ok(sats.every((rail) => rail.a >= 1.35 && rail.a <= 2.1) && stas.every((rail) => rail.a >= 2.6 && rail.a <= 3.4), `s${k}p${p}: satellites low, a station farther out, all clear of the world (in its radii)`);
    ok(rails.every((rail) => rail.e === 0 && rail.n !== 0 && Number.isFinite(rail.n)), `s${k}p${p}: each goes round on a circle`);
  }
}
ok(builders > 50 && stations > 0 && satellites > 100, `worlds with air hold them (${builders} worlds, ${satellites} satellites, ${stations} stations)`);
{
  delete require.cache[require.resolve(path.join(OUT, 'starfieldplus/layers.js'))];
  const fresh = require(path.join(OUT, 'starfieldplus/layers.js'));
  const again = [];
  for (const [k, sys] of U.makeUniverse().entries()) for (const p of sys.planets.keys()) again.push(fresh.railsOf(systems, k, p));
  ok(JSON.stringify(again) === JSON.stringify(railsAll), 'the same rails from the same seed, every time');
}
const railDigest = crypto.createHash('sha256').update(JSON.stringify(railsAll)).digest('hex').slice(0, 16);
const RAILS_PINNED = '02d297dc3702069f';
ok(railDigest === RAILS_PINNED, `the rails' print is pinned (${railDigest})`);

// ------------------------------------------------------------------ on the screen
const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
const [SW, SH] = [640, 360];
const env = { w: SW, h: SH, pointer: null, solids: [], random: Math.random };
// The sky as everyone starts it, held still enough to compare: no twinkle, no moments, no afterglow.
const valuesOf = (changes = {}) => K.parseValues(DEF, { ...DEF.defaults, twinkle: 0, moments: 0, afterglow: 0, ...changes });
const engine = ST.starfieldplusEngine;
const draw = (s, values, layers = true) => {
  L.LAYERS.on = layers;
  try {
    const px = new Uint32Array(SW * SH);
    ST.renderStars(s, values, px, palette, env);
    return px;
  } finally {
    L.LAYERS.on = true;
  }
};
const changed = (a, b) => {
  const out = [];
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) out.push(i);
  return out;
};
const brightest = (c) => Math.max(c & 255, (c >>> 8) & 255, (c >>> 16) & 255);
// Faint: on empty sky no brighter than a fifth; over something drawn (a ring crossing its planet's face), no channel moved
// more than a fifth.
const FIFTH = Math.ceil(0.2 * 255);
const faint = (before, after) => before === 0 ? brightest(after) <= FIFTH : [0, 8, 16].every((b) => Math.abs(((after >>> b) & 255) - ((before >>> b) & 255)) <= FIFTH);
const still = valuesOf();
const made = valuesOf({ manmade: true });

// Out in the open, nothing visited: no layer drawn anywhere.
{
  const s = engine.init(env, still);
  for (let n = 0; n < 30; n += 1) engine.step(s, still, env);
  ok(s.visit === null && changed(draw(s, made, true), draw(s, made, false)).length === 0, 'nothing visited: the layers draw nothing, MAN-MADE on or off ("visited only")');
}

// Follows the first planet `pick` likes on the tour (NEAREST, then NEXT), and lets the flight arrive.
const follow = (pick) => {
  const s = engine.init(env, still);
  for (let n = 0; n < 30; n += 1) engine.step(s, still, env);
  for (let n = 0; n < 250; n += 1) {
    engine.action(s, n === 0 ? 'nearest' : 'next', still, env);
    const k = s.visit.system;
    const p = s.systems[k].planets.findIndex((planet, i) => i < Math.round(still.planets) && pick(s.systems, k, i, planet));
    if (p < 0) continue;
    for (let m = 0; m < 300; m += 1) engine.step(s, still, env);
    for (let m = 0; m <= p; m += 1) engine.action(s, 'follow', still, env);
    for (let m = 0; m < 300; m += 1) engine.step(s, still, env);
    if (s.visit.planet === p) return { s, k, p };
  }
  return null;
};
// The wheel out, a notch at a time, still following planet p, until the biggest of its rings (every layer, MAN-MADE on) is under
// 3 cells across while the planet is still drawn: how many cells the layers then draw round it (within its drawn size and 4
// cells), and how big that ring was (null if the wheel ran out first). A ring's size on the screen is its rail times the
// planet's drawn radius over its true one (a moon's rail is in world units, a satellite's in drawn radii).
const zoomedOut = (s, k, p) => {
  const planet = s.systems[k].planets[p];
  const size = 0.5 + 0.5 * still.size;
  const rails = [...planet.moons.map((moon) => moon.a / (planet.radius * size)), ...L.dataMoonsOf(s.systems, k, p).map((moon) => moon.a / (planet.radius * size)), ...L.railsOf(s.systems, k, p).map((rail) => rail.a)];
  for (let notch = 0; notch < 60 && s.visit !== null && s.visit.system === k; notch += 1) {
    const was = s.visit.zoom;
    engine.action(s, 'zoom-out', still, env);
    if (s.visit.zoom === was && s.visit.planet >= 0) {
      // As far out as a planet's visit goes (ZOOM_SYSTEM): on to its sun (FOLLOW goes round the planets, then to the sun), and on out.
      for (let m = 0; m < 12 && s.visit.planet >= 0; m += 1) engine.action(s, 'follow', still, env);
      for (let m = 0; m < 300; m += 1) engine.step(s, still, env);
    }
    for (let m = 0; m < 40; m += 1) engine.step(s, still, env);
    s.pickR[p] = 0;
    const on = draw(s, made, true);
    const off = draw(s, made, false);
    const r = s.pickR[p];
    const biggest = Math.max(...rails) * r;
    if (r < 0.5 || biggest >= 3) continue;
    const reach = r + 4;
    const near = changed(on, off).filter((i) => Math.hypot((i % SW) - s.pickX[p], Math.floor(i / SW) - s.pickY[p]) <= reach);
    return { cells: near.length, biggest };
  }
  return null;
};
const ceiling = FIFTH;
{
  const visit = follow((_, k, i, planet) => planet.moons.length > 0);
  ok(visit !== null, 'a planet with moons is found on the tour and followed');
  const { s, k, p } = visit;
  const off = draw(s, still, false);
  const on = draw(s, still, true);
  const rings = changed(on, off);
  ok(rings.length >= 20, `followed (system ${k}, planet ${p}, ${s.systems[k].planets[p].moons.length} moons): its moons' rings show (${rings.length} cells)`);
  const across = rings.filter((i) => off[i] !== 0).length;
  // A moon goes round just outside its world's drawn disc at the starting size, so its ring's far half is mostly hidden.
  ok(across > 0, `the near half crosses its planet's face (${rings.length - across} cells on the sky, ${across} across what is drawn)`);
  ok(rings.every((i) => faint(off[i], on[i])), 'faint: on the sky no ring cell brighter than a fifth, across a face no channel moved more than a fifth');
  ok(changed(draw(s, valuesOf({ moons: false }), true), draw(s, valuesOf({ moons: false }), false)).length === 0, 'MOONS off: no moons, so no moons\' rings');
  const far = zoomedOut(s, k, p);
  ok(far !== null && far.cells === 0, `the wheel out until its biggest ring reaches under 3 cells from its middle (${far?.biggest.toFixed(2)}): they fade by their size on the screen, none drawn round it (${far?.cells} cells, against ${rings.length} close in)`);
}
{
  const visit = follow((systemsNow, k, i) => L.railsOf(systemsNow, k, i).length > 0);
  ok(visit !== null, 'a world with air is found on the tour and followed');
  const { s, k, p } = visit;
  const off = draw(s, still, false);
  const on = draw(s, still, true);
  // The lights alone: the same picture with them drawn black, and the cells where the two differ.
  const lightsOf = () => {
    const withMade = draw(s, made, true);
    const kept = { ...L.GLINT_LIGHT };
    Object.assign(L.GLINT_LIGHT, { satellites: 0, stations: 0 });
    try {
      const dark = draw(s, made, true);
      return { withMade, dark, lights: changed(withMade, dark) };
    } finally {
      Object.assign(L.GLINT_LIGHT, kept);
    }
  };
  // MAN-MADE off hides every satellite and station: their rails are never even read.
  const kept = L.railsOf;
  let asked = 0;
  L.railsOf = (...args) => {
    asked += 1;
    return kept(...args);
  };
  try {
    draw(s, still, true);
    ok(asked === 0, 'MAN-MADE off: the satellites\' and stations\' rails are not read (nothing of them drawn)');
    const { withMade, lights } = lightsOf();
    ok(asked > 0, 'MAN-MADE on: they are');
    const added = changed(withMade, on);
    const railCount = kept(s.systems, k, p).length;
    ok(added.length >= 20, `MAN-MADE on: satellites and stations show round the world followed (system ${k}, planet ${p}, ${railCount} rails: ${added.length} cells)`);
    ok(lights.length >= 1 && lights.length <= railCount, `each a single light on its ring, no more lights than rails (${lights.length} of ${railCount})`);
    ok(lights.some((i) => brightest(withMade[i]) > ceiling), 'and a light is brighter than any ring');
    const ringCells = added.filter((i) => !lights.includes(i));
    ok(ringCells.length > 0 && ringCells.every((i) => faint(on[i], withMade[i])), `the rest faint rings (${ringCells.length} cells), as the moons' are`);
    ok(changed(draw(s, made, false), off).length === 0, 'the layers off (as the checks hold the older pictures): MAN-MADE on changes nothing');
  } finally {
    L.railsOf = kept;
  }
  // A light goes round its ring with time: the same moment with every rail held still (each light where it starts) puts the
  // lights elsewhere. (Their places on the screen change anyway as the world goes round its sun and the camera with it.)
  const lit = lightsOf().lights;
  L.railsOf = (...args) => kept(...args).map((rail) => ({ ...rail, n: 0 }));
  try {
    ok(JSON.stringify(lightsOf().lights) !== JSON.stringify(lit), `the lights go round their rings with time (${s.t.toFixed(1)} s in)`);
  } finally {
    L.railsOf = kept;
  }
  const near = changed(draw(s, made, true), draw(s, made, false)).length;
  const far = zoomedOut(s, k, p);
  ok(far !== null && far.cells === 0 && near > 0, `the wheel out until its biggest ring reaches under 3 cells from its middle (${far?.biggest.toFixed(2)}): what life has built fades with the rest, none drawn round it (${far?.cells} cells, against ${near} close in)`);
}

// ================================================================== PUSH 4: INTO THE AIR
let airLine = '';
const A = require(path.join(OUT, 'starfieldplus/air.js'));
ok(/from '\.\/air'/.test(sim), 'the sky reads the air from air.ts');
ok(A.AIR.on === true, 'the way into the air is on for everyone (only the checks turn it off, to hold the older pinned pictures)');
ok(A.AIR_FROM === ST.SKYLINE, `the air starts where SKYLINE stopped (${A.AIR_FROM} radii from the planet's middle)`);
ok(A.AIR_LOW > 1 && A.AIR_LOW < A.AIR_FROM, `and goes down to ${A.AIR_LOW} radii, still over the ground`);

// ------------------------------------------------------------------ the height follows the wheel
ok([1.1, 1.5, 3, 10].every((D) => A.airDistance(D * 2, 2) === D * 2), 'at SKYLINE and farther the camera is where the zoom alone puts it (no change there)');
ok(Math.abs(A.airDistance(0, 2) - A.AIR_LOW * 2) < 1e-9 && Math.abs(A.airDistance(A.AIR_FROM * 2 * A.AIR_SHARE_LEAST, 2) - A.AIR_LOW * 2) < 1e-9, 'never under AIR_LOW');
{
  const height = (plain) => A.airDistance(plain, 1) - 1;
  const shares = [0.95, 0.7, 0.5].map((part) => height(A.AIR_FROM * part * 0.82) / height(A.AIR_FROM * part));
  ok(shares.every((share) => Math.abs(share - 0.82) < 1e-9), `each step of the wheel takes the same share off the height over the ground (${shares.map((x) => x.toFixed(3))})`);
}
ok(A.descentOf(A.AIR_FROM) === 0 && A.descentOf(2) === 0 && A.descentOf(A.AIR_LOW) === 1 && A.descentOf(1) === 1, 'how far down: 0 at SKYLINE and farther, 1 at the bottom');

// ------------------------------------------------------------------ the sky, alone
{
  const [AW, AH] = [200, 300];
  const [black, white, colour, star] = [E.pixel(0, 0, 0), E.pixel(255, 255, 255), E.pixel(200, 120, 60), E.pixel(9, 9, 9)];
  // The planet's middle far under the screen, its horizon across row 280 in the middle; a star on every cell of the sky first.
  const [cx, cy, r] = [AW / 2, 680, 400];
  const sky = ({ d = 1, bands = 3, air = 0.03, day = 1 } = {}) => {
    const px = new Uint32Array(AW * AH).fill(star);
    A.airSky(px, AW, AH, cx, cy, r, d, bands, colour, air, day, black, white);
    return px;
  };
  const inDisc = (i) => Math.hypot((i % AW) + 0.5 - cx, Math.floor(i / AW) + 0.5 - cy) <= r;
  const skyCells = [...Array(AW * AH).keys()].filter((i) => !inDisc(i));
  const painted = (px) => skyCells.filter((i) => px[i] !== star);
  const full = sky();
  ok(painted(sky({ d: 0 })).length === 0 && painted(sky({ air: 0 })).length === 0, 'at SKYLINE (none of the way down), or over a world with no air: no sky drawn');
  ok(painted(full).length > skyCells.length * 0.35, `down in thick air by day the sky fills (${painted(full).length} of ${skyCells.length} cells)`);
  ok(painted(full).length < skyCells.length, 'dithered: some stars still show through');
  ok(new Set(painted(full).map((i) => full[i])).size === 4, 'a haze band and three sky bands, each its own tone');
  ok([...Array(AW * AH).keys()].filter(inDisc).every((i) => full[i] === star), 'the ground itself is left as drawn');
  const hazeOnly = sky({ bands: 0 });
  ok(painted(hazeOnly).length > 0 && painted(hazeOnly).every((i) => Math.hypot((i % AW) + 0.5 - cx, Math.floor(i / AW) + 0.5 - cy) - r < AH * 0.15 + 1),'under the first band: the haze along the horizon alone');
  const counts = [0.1, 0.3, 0.5, 0.7, 1].map((d) => painted(sky({ d })).length);
  ok(counts.every((n, k) => k === 0 || n > counts[k - 1]), `no cut: the deeper, the more sky, step by step (${counts})`);
  const night = sky({ day: 0 });
  const bright = (px) => painted(px).reduce((sum, i) => sum + Math.max(px[i] & 255, (px[i] >>> 8) & 255, (px[i] >>> 16) & 255), 0) / Math.max(1, painted(px).length);
  ok(painted(night).length < painted(full).length * 0.7 && bright(night) < bright(full) * 0.6, `by night it is thinner (${painted(night).length} cells) and darker (${bright(night).toFixed(0)} against ${bright(full).toFixed(0)})`);
  ok(painted(sky({ air: 0.008 })).length < painted(full).length, `thin air, less sky (${painted(sky({ air: 0.008 })).length})`);
  ok(painted(full).filter((i) => Math.floor(i / AW) < 40).length < painted(full).filter((i) => Math.floor(i / AW) >= 150 && Math.floor(i / AW) < 190).length, 'thicker toward the horizon, thinning upward');
}

// ------------------------------------------------------------------ on the screen: down into a planet's air and back
{
  const size = 0.5 + 0.5 * still.size;
  const at = { x: 0, y: 0, z: 0 };
  // How far the camera is from the middle of the planet followed, in its radii, and how its sun stands to the ground under the
  // camera (+1: straight overhead behind the camera; -1: under the far side).
  const away = (s, k, p) => {
    const planet = s.systems[k].planets[p];
    const sys = s.systems[k];
    U.placeOnOrbit(planet, s.t, at);
    const x = sys.x + s.sb.off[k * 3] + s.visit.ox + at.x;
    const y = sys.y + s.sb.off[k * 3 + 1] + s.visit.oy + at.y;
    const z = sys.z + s.sb.off[k * 3 + 2] + s.visit.oz + at.z;
    const length = Math.hypot(x - s.camera.x, y - s.camera.y, z - s.camera.z);
    const below = ((x - s.camera.x) * at.x + (y - s.camera.y) * at.y + (z - s.camera.z) * at.z) / (length * Math.hypot(at.x, at.y, at.z));
    return { D: length / (planet.radius * size), below };
  };
  const steps = (s, n) => {
    for (let m = 0; m < n; m += 1) engine.step(s, still, env);
  };
  const keptSky = A.airSky;
  // What the sky over the horizon adds: the picture as drawn, against the same with airSky drawing nothing; and each call's
  // arguments.
  const skyOf = (s) => {
    const calls = [];
    A.airSky = (...args) => {
      calls.push(args);
      keptSky(...args);
    };
    try {
      const real = draw(s, still, true);
      A.airSky = () => {};
      const bare = draw(s, still, true);
      return { real, bare, cells: changed(real, bare), calls };
    } finally {
      A.airSky = keptSky;
    }
  };
  const third = SH / 2 - SH / 2 / 3;
  const looks = [];
  const seen = new Set();
  let first = null;
  for (let tries = 0; tries < 6; tries += 1) {
    const visit = follow((_, k, i, planet) => planet.radius > 0.55 && !seen.has(`${k}:${i}`));
    if (visit === null) break;
    const { s, k, p } = visit;
    seen.add(`${k}:${p}`);
    const look = { k, p };
    if (first === null) {
      // Far out, as a visit starts: the air adds nothing.
      ok(changed(draw(s, still, true), (() => {
        A.AIR.on = false;
        try {
          return draw(s, still, true);
        } finally {
          A.AIR.on = true;
        }
      })()).length === 0, 'a visit as it starts, far out: the air changes nothing');
      A.AIR.on = false;
      const skyline = ST.zoomLeast(s, s.visit, still);
      A.AIR.on = true;
      const least = ST.zoomLeast(s, s.visit, still);
      ok(skyline < 0.2 && Math.abs(least / skyline - A.AIR_SHARE_LEAST) < 1e-9, `the wheel goes on past SKYLINE (${skyline.toFixed(4)}) to ${least.toFixed(4)}, SKYLINE's height times ${A.AIR_SHARE_LEAST.toFixed(2)}`);
      // With the air off the wheel stops at SKYLINE, as push 3 left it; then down a notch at a time with it on: how many notches
      // from SKYLINE to the bottom, and the sky's bands on the way.
      A.AIR.on = false;
      try {
        for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', still, env);
        look.offZoom = s.visit.zoom;
        steps(s, 200);
      } finally {
        A.AIR.on = true;
      }
      ok(Math.abs(look.offZoom - skyline) < 1e-9, `the air off, the wheel stops at SKYLINE (${look.offZoom.toFixed(4)})`);
      look.skylineD = away(s, k, p).D;
      draw(s, still, true);
      look.skylineEdge = s.pickY[p] - s.pickR[p];
      let notches = 0;
      const bands = [];
      while (notches < 40) {
        const was = s.visit.zoom;
        engine.action(s, 'zoom-in', still, env);
        // At the floor a notch moves it no more than the floor itself drifts (the bare patch easing): under 0.1%.
        if (s.visit.zoom > was * 0.999) break;
        notches += 1;
        steps(s, 60);
        const { calls } = skyOf(s);
        bands.push(calls.length > 0 ? calls[calls.length - 1][7] : -1);
      }
      look.notches = notches;
      look.bands = bands;
      look.rippled = [...s.rungs.keys()].some((key) => key < 0);
    } else {
      for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', still, env);
    }
    steps(s, 200);
    const where = away(s, k, p);
    look.D = where.D;
    look.below = where.below;
    const { cells, calls, real, bare } = skyOf(s);
    look.edge = s.pickY[p] - s.pickR[p];
    look.cells = cells.length;
    look.outside = cells.every((i) => Math.hypot((i % SW) + 0.5 - s.pickX[p], Math.floor(i / SW) + 0.5 - s.pickY[p]) > s.pickR[p] - 1);
    look.day = calls.length > 0 ? calls[calls.length - 1][10] : Number.NaN;
    look.calls = calls.length;
    if (first === null) {
      first = { s, k, p, real, bare };
      // ESC climbs back up to SKYLINE, still on the planet; the next ESC leaves.
      engine.action(s, 'wide', still, env);
      steps(s, 300);
      look.escD = s.visit !== null && s.visit.planet === p ? away(s, k, p).D : Number.NaN;
      look.escAir = changed(draw(s, still, true), (() => {
        A.AIR.on = false;
        try {
          return draw(s, still, true);
        } finally {
          A.AIR.on = true;
        }
      })()).length;
      engine.action(s, 'wide', still, env);
      look.left = s.visit === null;
    }
    looks.push(look);
  }
  const list = looks.map((l) => `s${l.k}p${l.p} ${l.D.toFixed(3)}r ${l.cells}c day ${l.day.toFixed(2)} sun ${l.below.toFixed(2)}`).join('; ');
  ok(looks.length >= 4, `big planets with air found and followed down (${looks.length})`);
  const one = looks[0];
  ok(Math.abs(one.skylineD - ST.SKYLINE) < 0.02, `the wheel in to SKYLINE: ${one.skylineD.toFixed(3)} radii`);
  ok(Math.abs(one.skylineEdge - third) < 4, `there its horizon lies a third of the way down, as before (row ${one.skylineEdge.toFixed(1)})`);
  ok(one.notches >= 5 && one.notches <= 8, `about six more notches of the wheel to the bottom (${one.notches})`);
  ok(looks.every((l) => Math.abs(l.D - A.AIR_LOW) < 0.01), `at the bottom the camera is ${A.AIR_LOW} radii from the middle (${list})`);
  const tilted = SH / 2 - (SH / 2 / 3) * (1 - A.TILT);
  ok(looks.every((l) => Math.abs(l.edge - tilted) < 4), `the view tips to look across the planet: its horizon near the middle (rows ${looks.map((l) => l.edge.toFixed(1))}, aimed at ${tilted.toFixed(1)})`);
  ok(one.bands.length === one.notches && one.bands.every((b, n) => b >= 0 && (n === 0 || b >= one.bands[n - 1])) && one.bands[0] <= 1 && one.bands[one.bands.length - 1] === 3, `on the way down the sky gains its bands one by one (${one.bands})`);
  ok(one.rippled, 'and they come in as a rung, so they ripple');
  ok(looks.every((l) => l.calls === 1 && l.outside), 'the sky is drawn once, round the planet followed, never over its ground');
  ok(looks.every((l) => l.cells > SW * SH * 0.08), `down in thick air the sky over the horizon fills (${list})`);
  ok(looks.every((l) => Math.abs(l.day - Math.min(1, Math.max(0, (0.25 + l.below) / 0.5))) < 0.05), `bright where it is day under the camera, dark where it is night (${list})`);
  const days = looks.filter((l) => l.day > 0.7);
  const nights = looks.filter((l) => l.day < 0.3);
  if (days.length > 0 && nights.length > 0) ok(Math.max(...nights.map((l) => l.cells)) < Math.min(...days.map((l) => l.cells)), `a night sky is thinner than a day one (${list})`);
  else console.log(`  (no day and night pair among ${looks.length}: thinner by night held by the sky alone above)`);
  ok(Math.abs(one.escD - ST.SKYLINE) < 0.02, `ESC climbs back to SKYLINE, still on the planet (${one.escD.toFixed(3)} radii)`);
  ok(one.escAir === 0, 'and at SKYLINE the air changes nothing (the picture as push 3 drew it)');
  ok(one.left, 'the next ESC leaves the planet');
  airLine = `${one.notches} notches from SKYLINE to the bottom, bands ${one.bands}; ${list}`;
}
{
  // A world with no air: the wheel still goes down and the view tips, but no sky is drawn.
  const visit = follow((_, k, i, planet) => C.airOf(planet.radius, planet.tone) === 0);
  ok(visit !== null, 'a world with no air is found and followed');
  const { s, p } = visit;
  for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', still, env);
  for (let n = 0; n < 200; n += 1) engine.step(s, still, env);
  const keptSky = A.airSky;
  let asked = 0;
  A.airSky = (...args) => {
    asked += 1;
    keptSky(...args);
  };
  try {
    draw(s, still, true);
  } finally {
    A.airSky = keptSky;
  }
  ok(asked === 0 && Number.isFinite(s.pickR[p]) && s.pickR[p] > SW, `no air, no sky: none drawn over its horizon (drawn ${s.pickR[p].toFixed(0)} cells across its radius)`);
}
{
  // Beside a window (the forum's at 1920x1080: the bare patch a strip down the left, a sixth of the screen wide), at SKYLINE and
  // down in the air, the planet's middle lies under the strip and its horizon a third of the way down it (tipped across in
  // the air), on the screen. Before, two small turns fell short there and the planet's face filled the whole screen
  // (DESCENT push 4's drive, 2026-12-04).
  env.solids = [{ x0: Math.round(SW * 0.166), y0: Math.round(SH * 0.08), x1: Math.round(SW * 0.834), y1: Math.round(SH * 0.83) }];
  try {
    const lines = [];
    const seen = new Set();
    for (let tries = 0; tries < 3; tries += 1) {
      const visit = follow((_, k, i, planet) => planet.radius > 0.55 && !seen.has(`${k}:${i}`));
      if (visit === null) break;
      const { s, k, p } = visit;
      seen.add(`${k}:${p}`);
      for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', still, env);
      for (let n = 0; n < 300; n += 1) engine.step(s, still, env);
      draw(s, still, true);
      const low = { x: s.pickX[p], edge: s.pickY[p] - s.pickR[p], want: s.aim.y - (s.aim.r / 3) * (1 - A.TILT), bare: s.aim.x };
      engine.action(s, 'wide', still, env);
      for (let n = 0; n < 300; n += 1) engine.step(s, still, env);
      draw(s, still, true);
      const high = { x: s.pickX[p], edge: s.pickY[p] - s.pickR[p], want: s.aim.y - s.aim.r / 3, bare: s.aim.x };
      lines.push({ k, p, low, high });
    }
    const said = lines.map((l) => `s${l.k}p${l.p} middle at ${l.low.x.toFixed(1)}/${l.high.x.toFixed(1)} (strip ${l.low.bare.toFixed(0)}), horizon ${l.low.edge.toFixed(1)}/${l.high.edge.toFixed(1)} (wanted ${l.low.want.toFixed(1)}/${l.high.want.toFixed(1)})`).join('; ');
    ok(lines.length === 3 && lines.every((l) => l.low.bare < SW * 0.17 && l.high.bare < SW * 0.17), `beside a window the bare patch is the strip at the side (${said})`);
    ok(lines.every((l) => [l.low, l.high].every((v) => Math.abs(v.x - v.bare) < 1.5)), `beside a window the planet's middle lies under the bare strip, in the air and at SKYLINE (${said})`);
    ok(lines.every((l) => [l.low, l.high].every((v) => Math.abs(v.edge - v.want) < 4 && v.edge > 0 && v.edge < SH)), `and its horizon a third of the way down it, on the screen (${said})`);
    airLine += `. Beside a window (in the air / at SKYLINE): ${lines.map((l) => `s${l.k}p${l.p} middle ${l.low.x.toFixed(1)}/${l.high.x.toFixed(1)} under the strip at ${l.low.bare.toFixed(0)}, horizon ${l.low.edge.toFixed(1)}/${l.high.edge.toFixed(1)}`).join('; ')}`;
  } finally {
    env.solids = [];
  }
}
{
  // Scrolling back climbs out, every notch higher.
  const visit = follow((_, k, i, planet) => planet.radius > 0.55);
  const { s, p } = visit;
  for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', still, env);
  for (let n = 0; n < 200; n += 1) engine.step(s, still, env);
  const heights = [];
  for (let n = 0; n < 10; n += 1) {
    engine.action(s, 'zoom-out', still, env);
    for (let m = 0; m < 120; m += 1) engine.step(s, still, env);
    draw(s, still, true);
    heights.push(s.pickR[p]);
  }
  ok(heights.every((r, n) => n === 0 || r < heights[n - 1]) && heights[heights.length - 1] < heights[0] * 0.8, `scrolling back climbs out: the planet smaller every notch (${heights.map((r) => r.toFixed(0))})`);
}

// ================================================================== PUSH 5: CLIMATE AND WEATHER
// Luke, 2026-12-04: "Weather needs to be emergent and understandable from the environment"; "Combination of 1 and 3 similar to
// universe simulator 2": a planet's own conditions (air, how near its sun, day and night, spin) drive a coarse climate grid
// stepped on the sky's clock in the thread (the visited system's planets), the conditions rule alone for any other drawn close.
// Not random, not a fixed loop: the same universe at the same clock is the same weather; it moves; a day later it differs.
const CL = require(path.join(OUT, 'starfieldplus/climate.js'));
let weatherLine = '';
{
  ok(CL.WEATHER.on === true, 'the weather is on for everyone (only the checks turn it off, to hold the older pinned pictures)');
  const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'climate.ts'), 'utf8');
  ok(!/Math\.random|\brandom\s*\(|Date\.now|performance\.now|crypto/.test(source), 'nothing random and no wall clock in the climate: only the planet and the sky\'s clock');
  ok(/else stepWeather\(state\.weather, state\.systems, [^;]*worldClock\(state\)\)/.test(sim) && /if \(state\.features\.omega\) stepSharedWeather\(state\.weather, state\.systems, [^;]*worldClock\(state\), STEPS_A_FRAME_OMEGA, back\)/.test(sim) /* ONE WORLD CLOCK: OMEGA's is everybody's (check-omega-world-clock) */ && /const worldClock = \(state: StarState\): number => state\.clock - state\.heldClock;/.test(sim) && /planetFrame\(s\.frame, drawn \* 9, state\.systems, k, p, worldClock\(state\)/.test(sim) /* TURNS: each world turns by that clock (turns.ts) */, 'the sky steps the weather on its own steady clock (the one the ground turns by), with the system visited');
  ok(/state\.heldClock \+= 1 \/ 60 - stop\(sandboxStep, /.test(sim), 'OMEGA\'s days and weather keep TIME\'s pace, and go back with BACKWARDS (R1205-19)');

  // Air or none: a planet with air has conditions, one without (the metal world among them) has none, so no weather.
  let airy = 0;
  let airless = 0;
  let wrong = [];
  for (const [k, entry] of all.entries()) {
    for (const p of systems[k].planets.keys()) {
      const body = entry.bodies.find((one) => one.id === `s${k}p${p}`);
      const c = CL.conditionsOf(systems, k, p);
      if ((c === null) !== (body.air === 0)) wrong.push(`s${k}p${p}`);
      if (c === null) airless += 1;
      else airy += 1;
    }
  }
  ok(wrong.length === 0 && airy > 100 && airless > 100, `conditions for every planet with air (${airy}) and none for every one without (${airless})${wrong.length ? `: wrong ${wrong.slice(0, 5)}` : ''}`);
  // Nearer its sun, more light: within each system, the farther a planet (with air) the less light it gets.
  let ordered = 0;
  for (const [k, sys] of systems.entries()) {
    const lights = sys.planets.map((planet, p) => [planet.a, CL.conditionsOf(systems, k, p)]).filter(([, c]) => c !== null).sort((x, y) => x[0] - y[0]).map(([, c]) => c.light);
    if (lights.length > 1 && lights.every((l, n) => n === 0 || l <= lights[n - 1] + 1e-9)) ordered += 1;
    else if (lights.length > 1) wrong.push(`s${k}`);
  }
  ok(wrong.length === 0 && ordered > 50, `the nearer its sun the more light a planet has, in every system (${ordered} systems)`);

  // Planets to try: gas and rock, hot and cold, from the first 60 systems.
  const picks = [];
  for (let k = 0; k < 60 && picks.length < 10; k += 1) for (const p of systems[k].planets.keys()) {
    const c = CL.conditionsOf(systems, k, p);
    if (c !== null && picks.length < 10 && (picks.length % 2 === 0) === c.gas) picks.push({ k, p, c });
  }
  ok(picks.length === 10 && picks.some((x) => x.c.light > 1) && picks.some((x) => x.c.light < 0.3), `ten planets with air to try, gas and rock, near and far (${picks.map((x) => `s${x.k}p${x.p} ${x.c.light.toFixed(2)}`)})`);
  const runTo = (c, from, to, offset = 0) => {
    const g = CL.startClimate(c, from, offset);
    while (g.tick < to) CL.stepClimate(g, c, offset);
    return g;
  };
  const most = (a, b) => {
    let m = 0;
    for (let n = 0; n < a.length; n += 1) m = Math.max(m, Math.abs(a[n] - b[n]));
    return m;
  };
  const same = (a, b) => a.length === b.length && a.every((v, n) => Object.is(v, b[n]));
  const T = 4321;
  // Five days: as near a whole number of steps as a few days come (a loop of the day would come back to within a hair).
  const day = Math.round((5 * Math.PI * 2) / CL.DAY_TURN / CL.CLIMATE_DT);
  const lines = [];
  for (const { k, p, c } of picks) {
    const a = runTo(c, T, T);
    const b = runTo(c, T, T);
    ok(['heat', 'east', 'north', 'wet', 'cloud', 'storm'].every((f) => same(a[f], b[f])), `s${k}p${p}: the same conditions at the same clock, the same weather, dot for dot`);
    // A visit begun at another moment of the same stretch starts from the same grid, so it is the very same weather.
    const later = CL.startClimate(c, T - 300, 0);
    while (later.tick < T) CL.stepClimate(later, c, 0);
    ok(same(later.cloud, a.cloud) && same(later.heat, a.heat), `s${k}p${p}: a visit begun 30 s earlier in the same stretch has the very same weather now`);
    // Begun in another stretch entirely: it has forgotten where it started (held to the planet's conditions).
    const other = runTo(c, T - 2 * CL.WARM, T);
    const forgot = most(other.cloud, a.cloud);
    ok(forgot < 0.02, `s${k}p${p}: begun ${2 * CL.WARM} steps further back, the same weather within 0.02 of cover (${forgot.toExponential(1)}): it comes from the planet, not from where it began`);
    // It moves: five seconds later, cloud has moved.
    const soon = runTo(c, T, T + 50);
    const moved = most(soon.cloud, a.cloud);
    ok(moved > 0.05, `s${k}p${p}: five seconds on, the weather has moved (cover changed by up to ${moved.toFixed(2)})`);
    // Not a loop of the day: the same hour five days later is other weather.
    const next = runTo(c, T + day, T + day);
    const daily = most(next.cloud, a.cloud);
    ok(daily > 0.02, `s${k}p${p}: the same hour five days later (${day} steps) is other weather (cover differs by up to ${daily.toFixed(2)})`);
    lines.push(`s${k}p${p} moved ${moved.toFixed(2)} day ${daily.toFixed(2)} forgot ${forgot.toExponential(0)}`);
  }
  {
    delete require.cache[require.resolve(path.join(OUT, 'starfieldplus/climate.js'))];
    const fresh = require(path.join(OUT, 'starfieldplus/climate.js'));
    const { k, p } = picks[0];
    const c = fresh.conditionsOf(U.makeUniverse(), k, p);
    const g = fresh.startClimate(c, T, 0);
    while (g.tick < T) fresh.stepClimate(g, c, 0);
    ok(same(g.cloud, runTo(picks[0].c, T, T).cloud), 'a fresh copy of the climate, from a fresh universe: the same weather (nothing kept from before)');
  }

  // Understandable from the planet: the clouds sit where its conditions put them.
  const mean = (a, keep = () => true) => {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < a.length; i += 1) if (keep(i)) {
      sum += a[i];
      n += 1;
    }
    return n === 0 ? 0 : sum / n;
  };
  const litOf = (g, i) => {
    const j = Math.floor(i / CL.LON);
    const lat = ((j + 0.5) / CL.LAT) * Math.PI - Math.PI / 2;
    const lon = ((i % CL.LON) + 0.5) * ((Math.PI * 2) / CL.LON);
    return Math.sin(lat) * Math.sin(g.sunNorth) + Math.cos(lat) * Math.cos(g.sunNorth) * Math.cos(lon - g.sunAt);
  };
  let towersByDay = 0;
  let cloudsByNight = 0;
  let nearEquator = 0;
  let polarWet = 0;
  const polarWinters = [];
  let thinner = 0;
  const hot = [];
  const cold = [];
  for (const { k, p, c } of picks) {
    const g = runTo(c, T, T);
    // Storms boil up where the sun warms the ground (wet air rising), not on the night side.
    if (mean(g.storm, (i) => litOf(g, i) > 0.3) > mean(g.storm, (i) => litOf(g, i) < -0.3)) towersByDay += 1;
    // By night the air cools faster than it dries: cloud there. (TURNS, 2026-12-11, Luke's "3 in 10 odd": a world on its side
    // with its sun far north or south has a long polar winter for its night side, cold and dry: ice, not cloud. Those count
    // apart, below.)
    const nightCloud = mean(g.cloud, (i) => litOf(g, i) < -0.3);
    if (Math.abs(g.sunNorth) < 0.5) {
      nearEquator += 1;
      if (nightCloud > 0.03) cloudsByNight += 1;
    } else polarWinters.push(`s${k}p${p} sun ${((g.sunNorth * 180) / Math.PI).toFixed(0)} night ${nightCloud.toFixed(3)} day ${mean(g.cloud, (i) => litOf(g, i) > 0.3).toFixed(3)}`);
    if (Math.abs(g.sunNorth) >= 0.5 && !(nightCloud < mean(g.cloud, (i) => litOf(g, i) > 0.3))) polarWet += 1;
    // Thinner air, thinner cloud: the same planet with a fifth of the air.
    const thin = { ...c, thick: c.thick * 0.2 };
    // (TURNS: a world on its side, its sun far north or south, still thinner, by less: much of it is in all-day or all-night.)
    if (mean(runTo(thin, T, T).cloud) < mean(g.cloud) * (Math.abs(g.sunNorth) < 0.5 ? 0.85 : 0.95)) thinner += 1;
  }
  // Livelier near the sun, the turning held alike: worlds TURNS left as they were (T2 "plain"), two gas and two rocky each side,
  // taken in order. (A slow turner is stormier at any light, below: comparing it would measure its turning, not its sun.)
  const stormsOf = (c) => {
    let storms = 0;
    for (const v of runTo(c, T, T).storm) if (v > 0.2) storms += 1;
    return storms;
  };
  for (let k = 0; k < 60 && (hot.length < 4 || cold.length < 4); k += 1) for (const p of systems[k].planets.keys()) {
    const c = CL.conditionsOf(systems, k, p);
    if (c === null || TU.turnKindOf(TU.turnBody(systems, k, p)) !== 'plain') continue;
    const side = c.light > 1 ? hot : c.light < 0.4 ? cold : null;
    if (side !== null && side.length < 4 && (side.length % 2 === 0) === c.gas) side.push(stormsOf(c));
  }
  // The weather to match a slow turner (TURNS T2, Luke's "3 in 10 odd"): its winds bend less, so they meet more: more storm
  // cells than the same world turning ten times faster.
  const slow = picks.filter(({ k, p }) => TU.turnKindOf(TU.turnBody(systems, k, p)) === 'backwards');
  const stormier = slow.map(({ k, p, c }) => `s${k}p${p} ${stormsOf(c)} turning ${c.spin.toFixed(3)}, ${stormsOf({ ...c, spin: -c.spin * 10, jet: -c.jet * 10 })} turning ten times faster`);
  ok(slow.length > 0 && slow.every(({ c }) => stormsOf(c) > stormsOf({ ...c, spin: -c.spin * 10, jet: -c.jet * 10 })), `a slow backwards turner's winds bend less and meet more: stormier than turning ten times faster (${stormier.join('; ')})`);
  ok(towersByDay === picks.length, `storms boil up on the day side, where the sun warms wet air, on every planet tried (${towersByDay}/${picks.length})`);
  ok(nearEquator >= 8 && cloudsByNight === nearEquator, `cloud gathers on the night side, where the air cools, on every planet tried whose sun stands near its equator (${cloudsByNight}/${nearEquator} of ${picks.length})`);
  ok(polarWet === 0, `a world whose sun stands far north or south: its long polar night is drier than its day side (ice, not cloud) (${polarWinters.join('; ') || 'none among these ten'})`);
  ok(thinner === picks.length, `the same planet with a fifth of the air has thinner cloud (${thinner}/${picks.length})`);
  const avg = (xs) => xs.reduce((x, y) => x + y, 0) / xs.length;
  ok(hot.length > 0 && cold.length > 0 && avg(hot) > avg(cold) * 1.5, `livelier near the sun: ${avg(hot).toFixed(0)} storm cells on the hot planets tried, ${avg(cold).toFixed(0)} on the cold (turning as they always did)`);
  // The rule alone (for planets drawn close outside the system visited): also only the planet and the clock.
  {
    const { c } = picks[1];
    const r1 = CL.ruleGrid(c, 123.4);
    const r2 = CL.ruleGrid(c, 123.4);
    const r3 = CL.ruleGrid(c, 133.4);
    ok(same(r1.cloud, r2.cloud) && most(r1.cloud, r3.cloud) > 0.05, 'the conditions rule: the same at the same clock, moved ten seconds on');
  }

  // In the sky: the visited system's planets with air get a climate each, stepped a few at a time, the followed one first;
  // planets without air none; the clouds drawn only over a planet with air.
  const visit = follow((sysNow, k, i) => CL.conditionsOf(sysNow, k, i) !== null && sysNow[k].planets.some((_, q) => CL.conditionsOf(sysNow, k, q) === null));
  ok(visit !== null, 'a system with planets with air and without is visited, one with air followed');
  {
    const { s, k, p } = visit;
    const keys = [...s.weather.grids.keys()];
    const withAir = systems[k].planets.map((_, q) => q).filter((q) => CL.conditionsOf(systems, k, q) !== null);
    ok(s.weather.system === k && keys.length === withAir.length && keys.every((key) => Math.floor(key / 16) === k && withAir.includes(key % 16)), `a climate for each planet with air in the system visited (${withAir}), none for the rest (${keys.map((key) => key % 16)})`);
    ok(CL.ready(s.weather.grids.get(k * 16 + p), s.clock, p), 'the planet followed has caught up with the clock');
    const before = new Map([...s.weather.grids].map(([key, g]) => [key, g.tick]));
    engine.step(s, still, env);
    let stepped = 0;
    for (const [key, g] of s.weather.grids) stepped += g.tick - before.get(key);
    ok(stepped >= 1 && stepped <= CL.STEPS_A_FRAME, `a frame steps the weather at most ${CL.STEPS_A_FRAME} times in all (${stepped})`);
    // Start again (as a fresh visit to this system does): the followed planet catches up first.
    s.weather.grids.clear();
    s.weather.system = -1;
    let firstReady = -1;
    for (let n = 0; n < 2000 && firstReady < 0; n += 1) {
      engine.step(s, still, env);
      for (const [key, g] of s.weather.grids) if (firstReady < 0 && CL.ready(g, s.clock, key % 16)) firstReady = key % 16;
    }
    ok(firstReady === p, `starting again, the planet followed catches up first (${firstReady})`);
    for (let n = 0; n < 2000; n += 1) engine.step(s, still, env);
    ok([...s.weather.grids].every(([key, g]) => CL.ready(g, s.clock, key % 16)), 'and in time every planet with air in the system');

    // Drawn: at SKYLINE over the planet followed, the clouds are its own grid's, drawn once, over its disc only.
    for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', still, env);
    for (let n = 0; n < 300; n += 1) engine.step(s, still, env);
    const kept = C.cloudDisc;
    const calls = [];
    C.cloudDisc = (...args) => {
      calls.push(args);
      kept(...args);
    };
    let on;
    try {
      on = draw(s, still, true);
    } finally {
      C.cloudDisc = kept;
    }
    CL.WEATHER.on = false;
    let off;
    try {
      off = draw(s, still, true);
    } finally {
      CL.WEATHER.on = true;
    }
    const grid = s.weather.grids.get(k * 16 + p);
    const mine = calls.filter((args) => args[14] === grid.cloud);
    const clouded = changed(on, off);
    ok(mine.length === 1, `at SKYLINE the planet followed is drawn with its own climate's clouds, once (${calls.length} cloud drawings)`);
    const [, , , cx, cy, r] = mine[0];
    ok(clouded.length > 0 && clouded.every((i) => Math.hypot((i % SW) + 0.5 - cx, Math.floor(i / SW) + 0.5 - cy) <= r + 0.5), `the weather off, only cells over the planet's disc change (${clouded.length} cells)`);
    weatherLine = `s${k}p${p} at SKYLINE ${clouded.length} cells of cloud`;
  }
  {
    // A world with no air followed close: no clouds drawn on it, and the weather changes nothing of its picture.
    const bare = follow((sysNow, k, i, planet) => CL.conditionsOf(sysNow, k, i) === null && planet.radius > 0.3);
    ok(bare !== null, 'a world with no air is found and followed');
    const { s, k, p } = bare;
    for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', still, env);
    for (let n = 0; n < 300; n += 1) engine.step(s, still, env);
    ok(!s.weather.grids.has(k * 16 + p), 'no climate for it');
    const kept = C.cloudDisc;
    let drawnOn = 0;
    C.cloudDisc = (...args) => {
      if (Math.hypot(args[3] - s.pickX[p], args[4] - s.pickY[p]) < 1 && Math.abs(args[5] - s.pickR[p]) < 1) drawnOn += 1;
      kept(...args);
    };
    let on;
    try {
      on = draw(s, still, true);
    } finally {
      C.cloudDisc = kept;
    }
    CL.WEATHER.on = false;
    let off;
    try {
      off = draw(s, still, true);
    } finally {
      CL.WEATHER.on = true;
    }
    const near = changed(on, off).filter((i) => Math.hypot((i % SW) + 0.5 - s.pickX[p], Math.floor(i / SW) + 0.5 - s.pickY[p]) <= s.pickR[p]);
    ok(drawnOn === 0 && near.length === 0, `no air, no weather: no clouds drawn on it (${drawnOn}), nothing of it changes (${near.length} cells)`);
  }
  weatherLine += `; ${lines.join('; ')}`;
}

// ------------------------------------------------------------------ push 6: the sky
const SK = require(path.join(OUT, 'starfieldplus/sky.js'));
let skyLine = '';
let contrailDots = 0;
const sameSky = (a, b) => a.length === b.length && a.every((v, n) => v === b[n]);
{
  ok(/from '\.\/sky'/.test(sim), 'the sky reads what moves in it from sky.ts');
  ok(SK.SKY.on === true, 'the sky\'s lights are on for everyone (only the checks turn them off)');
  const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'sky.ts'), 'utf8');
  ok(!/Math\.random|\brandom\s*\(|Date\.now|performance\.now|crypto/.test(source), 'nothing random and no wall clock in the sky: only the planet and the sky\'s clock');
  ok(/if \(AIR\.on[^]*?if \(SKY\.on\) \{[^]*?skyLights\(/.test(sim) && (sim.match(/skyLights\(/g) || []).length === 1, 'drawn once, inside the way into the air, behind its own gate');
  ok(/skyLights\([^;]*airClock\(state\)[^;]*values\.manmade === true/.test(sim) && /const airClock = \(state: StarState\): number => \(state\.features\.omega \? state\.t \+ state\.heldT - state\.heldAir : state\.clock\);/.test(sim), 'on the sky\'s steady clock in STARFIELDPLUS, frozen, and on its own time in OMEGA\'s galaxies (TIME\'s pace, BACKWARDS back; never slowed by the ground), the glints and trails only with MAN-MADE on');

  // Alone, as the air's own sky above: the planet's middle far under the screen, its horizon across row 280.
  const [AW, AH] = [200, 300];
  const [white, star] = [E.pixel(255, 255, 255), E.pixel(9, 9, 9)];
  const [cx, cy, r] = [AW / 2, 680, 400];
  const gridOf = (storm, east = 0) => ({
    storm: new Float32Array(CL.CELLS).fill(storm),
    east: new Float32Array(CL.CELLS).fill(east),
    north: new Float32Array(CL.CELLS),
    cloud: new Float32Array(CL.CELLS),
    sunAt: 0,
  });
  const groundOf = (storm, east = 0) => ({ lx: 0.3, ly: -0.2, lz: -0.6, tilt: 0.2, grid: gridOf(storm, east) });
  const lights = ({ d = 1, air = 0.03, day = 1, clock = 100, seed = 7, manmade = false, ground = null } = {}) => {
    const px = new Uint32Array(AW * AH).fill(star);
    SK.skyLights(px, AW, AH, cx, cy, r, d, air, day, clock, seed, manmade, ground, white);
    return px;
  };
  const lit = (px) => {
    const out = [];
    for (let i = 0; i < px.length; i += 1) if (px[i] !== star) out.push(i);
    return out;
  };
  const inDisc = (i) => Math.hypot((i % AW) + 0.5 - cx, Math.floor(i / AW) + 0.5 - cy) <= r;
  const over = (from, seconds, options) => {
    const frames = [];
    for (let t = 0; t < seconds; t += 1 / 30) frames.push(lit(lights({ ...options, clock: from + t })));
    return frames;
  };
  ok(sameSky(lights({ manmade: true, ground: groundOf(1) }), lights({ manmade: true, ground: groundOf(1) })), 'the same moment over the same planet, the same sky, dot for dot');

  // Nothing at SKYLINE, nothing without air, whatever the weather and the switch.
  const quiet = (options) => over(50, 40, options).every((frame) => frame.length === 0);
  ok(quiet({ d: 0, manmade: true, ground: groundOf(1), day: 0 }) && quiet({ air: 0, manmade: true, ground: groundOf(1), day: 0 }), 'at SKYLINE, or over a world with no air: nothing moves in the sky (40 s, storms and MAN-MADE on)');

  {
    // No cut: a hair under SKYLINE the lights are all but nothing, and they come in with the depth.
    const peakOf = (d) => {
      let most = 0;
      for (let t = 0; t < 20; t += 0.1) {
        const px = lights({ d, manmade: true, ground: groundOf(1), day: 0, clock: 60 + t });
        for (const i of lit(px)) most = Math.max(most, brightest(px[i]) - 9);
      }
      return most;
    };
    const [hair, part, full] = [peakOf(0.005), peakOf(SK.SKY_FADE / 2), peakOf(0.6)];
    ok(hair <= 12 && part > hair && full > part && full > 150, `no cut at SKYLINE: the sky's brightest light a hair under it ${hair}, halfway in ${part}, down in the air ${full}`);
  }

  // Lightning: only in the clouds over the ground (the meteors burn out above the horizon), only with a storm, the more often
  // the stronger it is.
  const flashes = (storm, ground = groundOf(storm)) => over(10, 30, { ground, day: 1 }).filter((frame) => frame.some(inDisc)).length;
  const calm = flashes(0);
  const weak = flashes(SK.STORM_FROM * 0.9);
  const mid = flashes(0.5);
  const strong = flashes(1);
  const noWeather = over(10, 30, { ground: null, day: 1 }).filter((frame) => frame.some(inDisc)).length;
  ok(calm === 0 && weak === 0 && noWeather === 0, `no lightning on a calm world, under the storm's least (${SK.STORM_FROM}), or with no weather (${calm}, ${weak}, ${noWeather} frames of 900)`);
  ok(strong > 60 && mid > 0 && strong > mid * 1.3, `lightning in storms, the more often the stronger: ${mid} frames of 900 lit by it at storm 0.5, ${strong} at 1`);
  {
    // Where the storm is, and only there: a storm over half the grid's longitudes, the flashes' cells all near that half.
    const half = groundOf(0);
    for (let i = 0; i < CL.CELLS; i += 1) half.grid.storm[i] = (i % CL.LON) < CL.LON / 2 ? 1 : 0;
    // At each moment, every cell it lights is one the storm everywhere lights too (the same flashes, those in its half), and
    // fewer of them: each flash comes from the storm at its own spot.
    const halfFrames = over(10, 30, { ground: half, day: 1 });
    const fullFrames = over(10, 30, { ground: groundOf(1), day: 1 });
    let halfCells = 0;
    let fullCells = 0;
    let stray = 0;
    halfFrames.forEach((frame, n) => {
      const full = new Set(fullFrames[n]);
      halfCells += frame.length;
      fullCells += full.size;
      for (const i of frame) if (!full.has(i)) stray += 1;
    });
    ok(halfCells > 0 && halfCells < fullCells * 0.85 && stray === 0, `a storm over half the planet: only the flashes whose spot is in it (${halfCells} cells lit over 30 s, against ${fullCells} with the storm everywhere, ${stray} anywhere else)`);
  }

  // Meteors: above the horizon, burning out, more by night.
  const meteors = (day) => over(200, 60, { day, ground: null });
  const night = meteors(0);
  const daytime = meteors(1);
  const shows = (frames) => frames.filter((frame) => frame.length > 0).length;
  ok(night.every((frame) => !frame.some(inDisc)) && daytime.every((frame) => !frame.some(inDisc)), 'meteors stay in the sky (none on the ground)');
  ok(shows(night) > 30 && shows(night) > shows(daytime) * 1.5, `meteors, more by night: ${shows(night)} frames of 1800 with one by night, ${shows(daytime)} by day`);
  {
    // Each burns in and out: a streak's light, frame by frame, rises from nothing and falls back to nothing.
    const brightness = (frame, px) => frame.reduce((sum, i) => sum + brightest(px[i]), 0);
    let runs = 0;
    let shaped = 0;
    let run = [];
    for (let t = 0; t < 60; t += 1 / 60) {
      const px = lights({ day: 0, clock: 200 + t });
      const b = brightness(lit(px), px);
      if (b > 0) run.push(b);
      else if (run.length > 0) {
        runs += 1;
        const peak = run.indexOf(Math.max(...run));
        if (run.length >= 6 && peak > 0 && peak < run.length - 1 && run[0] < run[peak] * 0.7 && run[run.length - 1] < run[peak] * 0.9) shaped += 1;
        run = [];
      }
    }
    ok(runs > 5 && shaped >= runs * 0.6, `each meteor burns in and out (${shaped} of ${runs} streaks rise and fall)`);
  }

  // MAN-MADE: off, none of it; on, lights high up and crossing.
  const madeFrames = over(300, 60, { manmade: true, day: 0.3 });
  const plainFrames = over(300, 60, { manmade: false, day: 0.3 });
  const extra = madeFrames.filter((frame, n) => frame.length > plainFrames[n].length).length;
  ok(extra > madeFrames.length * 0.9, `with MAN-MADE on there are lights in the sky nearly always (${extra} of ${madeFrames.length} frames have more)`);
  ok(madeFrames.every((frame) => !frame.some(inDisc)), 'the glints, trails and missiles all over the horizon (none on the ground)');
  ok(SK.MISSILE_DOT >= 2 && !/\[ox, oy\]|\[1, 0\], \[-1, 0\]/.test(source), `lights and trails only: every light one cell, a missile's trail dots ${SK.MISSILE_DOT} cells apart (never a shape)`);
  {
    // And in what is drawn: the cells MAN-MADE adds, in touching clusters, over an hour by day and by night. Its lights and trail
    // dots are one cell, a dithered dot two; three or more only where two happen to cross (on 2026-12-05: 205 of 527839
    // clusters, the biggest 5). Anything drawn as a shape (a plane, a missile) would be a big cluster in every frame it shows.
    let clusters = 0;
    let crowds = 0;
    let biggest = 0;
    for (const day of [0, 1]) for (let clock = 0; clock < 3600; clock += 2) {
      const off = lights({ manmade: false, day, clock });
      const on = lights({ manmade: true, day, clock });
      const added = new Set();
      for (let i = 0; i < on.length; i += 1) if (on[i] !== off[i]) added.add(i);
      const seen = new Set();
      for (const i of added) {
        if (seen.has(i)) continue;
        let n = 0;
        const stack = [i];
        seen.add(i);
        while (stack.length > 0) {
          const j = stack.pop();
          n += 1;
          const x = j % AW;
          for (let dy = -AW; dy <= AW; dy += AW) for (let dx = -1; dx <= 1; dx += 1) {
            const k = j + dy + dx;
            if (x + dx >= 0 && x + dx < AW && added.has(k) && !seen.has(k)) {
              seen.add(k);
              stack.push(k);
            }
          }
        }
        clusters += 1;
        if (n > 2) crowds += 1;
        biggest = Math.max(biggest, n);
      }
    }
    ok(clusters > 50000 && crowds < clusters * 0.002 && biggest <= 6, `lights and trails only, as drawn: MAN-MADE's ${clusters} clusters of lit cells over an hour, ${crowds} of three cells or more, the biggest ${biggest} (a shape would be big in every frame)`);
  }
  {
    // Contrails drift with the climate's wind at your spot: a wind one way and the other, the trails' cells move apart.
    const centre = (wind) => {
      let sum = 0;
      let n = 0;
      for (let t = 0; t < 60; t += 0.5) {
        const base = lit(lights({ manmade: false, day: 1, clock: 400 + t, ground: groundOf(0, 0) }));
        const without = new Set(base);
        const still0 = new Set(lit(lights({ manmade: true, day: 1, clock: 400 + t, ground: groundOf(0, 0) })));
        const blown = lit(lights({ manmade: true, day: 1, clock: 400 + t, ground: groundOf(0, wind) }));
        for (const i of blown) if (!without.has(i) && !still0.has(i)) {
          sum += i % AW;
          n += 1;
        }
      }
      return { x: sum / Math.max(1, n), n };
    };
    const east = centre(SK.WIND_REF);
    const west = centre(-SK.WIND_REF);
    contrailDots = east.n + west.n;
    ok(east.n > 50 && west.n > 50 && Math.abs(east.x - west.x) > 3, `the contrails drift with the wind: blown one way their moved dots sit at column ${east.x.toFixed(1)}, the other way ${west.x.toFixed(1)} (${east.n} and ${west.n} dots)`);
  }
  {
    // A missile: rare, up from the horizon, still climbing when it burns out, its trail left behind.
    let found = null;
    let count = 0;
    for (let t = 0; t < 3600; t += 1) {
      const m = SK.missileOf(7, t);
      if (m !== null && m.since < 1) {
        count += 1;
        if (found === null) found = t - m.since;
      }
    }
    ok(count >= 15 && count <= 60, `rare: ${count} missiles in an hour over one planet`);
    const heights = [0.5, 2, 4, 5.9].map((t) => SK.missileHeight(t));
    ok(heights.every((v, n) => n === 0 || v > heights[n - 1]) && SK.missileHeight(0) === 0, `it climbs from the horizon all the while it burns (${heights.map((v) => v.toFixed(2))})`);
    const flameAt = (t) => {
      const px = lights({ manmade: true, day: 0.5, clock: found + t });
      return lit(px).filter((i) => ((px[i] >>> 16) & 255) < ((px[i]) & 255) - 40).length;
    };
    // Its trail, 3 s after it burns out: the cells along the arc it flew (the sky's height over this horizon, as the screen
    // shows it; each dot risen a little since), lit now and not before it went up.
    const late = found + SK.MISSILE_BURN + 3;
    const m = SK.missileOf(7, late);
    const top = Math.min(AH * 1.1, Math.max(AH * 0.15, Math.hypot(AW / 2 - cx, AH / 2 - cy) - r + AH / 2));
    const a0 = Math.atan2(AH / 2 - cy, AW / 2 - cx);
    const span = Math.min(Math.PI, (AW * 1.3) / r);
    const arc = new Set();
    for (let t = 0; t <= SK.MISSILE_BURN; t += 0.02) {
      const e = SK.missileHeight(t) * m.peak * top - AH * 0.01 + (m.since - t) * 0.05 * (AH / 360);
      if (e < 0) continue;
      const a = a0 + (m.s0 + m.lean * (t / (SK.MISSILE_BURN * 1.4)) ** 2 - 0.5) * span;
      const [x, y] = [Math.floor(cx + (r + e) * Math.cos(a)), Math.floor(cy + (r + e) * Math.sin(a))];
      for (let oy = -1; oy <= 1; oy += 1) for (let ox = -1; ox <= 1; ox += 1) if (x + ox >= 0 && x + ox < AW && y + oy >= 0 && y + oy < AH) arc.add((y + oy) * AW + x + ox);
    }
    const onArc = (clock) => lit(lights({ manmade: true, day: 0.5, clock })).filter((i) => arc.has(i)).length;
    const [trailAfter, before] = [onArc(late), onArc(found - 0.5)];
    ok(flameAt(3) > 0 && flameAt(SK.MISSILE_BURN + 1) === 0, `its warm light while it burns (${flameAt(3)} cells), gone after (${flameAt(SK.MISSILE_BURN + 1)})`);
    ok(m !== null && trailAfter > 30 && before * 4 < trailAfter, `its dotted trail lingers along its arc after it burns out (${trailAfter} cells on the arc lit 3 s after, ${before} before it went up)`);
    skyLine = `lightning ${mid}/${strong} frames at storm 0.5/1; meteors ${shows(night)} by night, ${shows(daytime)} by day; ${count} missiles an hour; contrails at ${contrailDots} dots`;
  }

  // On the screen: down in the air, the sky's lights change the picture; at SKYLINE, nothing.
  const visit = follow((_, k, i, planet) => planet.radius > 0.55 && C.airOf(planet.radius, planet.tone) > 0);
  ok(visit !== null, 'a big planet with air followed');
  const { s } = visit;
  const offOn = (values, state = s) => {
    // A frame's first draw can start a ripple (a rung seen for the first time, as right after NEAREST), which the next draw
    // already shows: one draw first, so off and on are both drawn on a settled frame and only THE SKY tells them apart.
    draw(state, values, true);
    SK.SKY.on = false;
    let off;
    try {
      off = draw(state, values, true);
    } finally {
      SK.SKY.on = true;
    }
    return changed(draw(state, values, true), off).length;
  };
  // With the air off the wheel stops at SKYLINE (push 4); the air back on, the camera sits there, the descent 0.
  A.AIR.on = false;
  try {
    for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', still, env);
  } finally {
    A.AIR.on = true;
  }
  for (let n = 0; n < 300; n += 1) engine.step(s, still, env);
  let atSkyline = 0;
  for (let n = 0; n < 20; n += 1) {
    engine.step(s, made, env);
    atSkyline += offOn(made);
  }
  ok(atSkyline === 0, `at SKYLINE the sky's lights change nothing (${atSkyline} cells over 20 frames, MAN-MADE on)`);
  {
    // The open sky and a visit, MAN-MADE on: SKY.on off and on, the same picture (the count of cells that differ: 0).
    const open = engine.init(env, made);
    let pinDiff = 0;
    for (let n = 0; n < 40; n += 1) {
      engine.step(open, made, env);
      if (n % 4 === 0) pinDiff += offOn(made, open);
    }
    engine.action(open, 'nearest', made, env);
    for (let n = 0; n < 200; n += 1) {
      engine.step(open, made, env);
      if (n % 20 === 0) pinDiff += offOn(made, open);
    }
    ok(pinDiff === 0, `the open sky and a visit, SKY.on off against on: ${pinDiff} cells differ (20 frames, MAN-MADE on)`);
    skyLine += `; SKY.on off/on: ${pinDiff} cells in the open sky and a visit, ${atSkyline} at SKYLINE`;
  }
  for (let n = 0; n < 12; n += 1) {
    engine.action(s, 'zoom-in', still, env);
    for (let m = 0; m < 40; m += 1) engine.step(s, still, env);
  }
  let down = 0;
  for (let n = 0; n < 60; n += 1) {
    engine.step(s, made, env);
    if (offOn(made) > 0) down += 1;
  }
  ok(down > 30, `down in the air with MAN-MADE on, the sky's lights show (${down} of 60 frames)`);
  skyLine += `; in the air ${down}/60 frames`;
}

// ================================================================== PUSH 7a: THE GROUND (and R1202-08, the night texture)
const G = require(path.join(OUT, 'starfieldplus/ground.js'));
let groundLine = '';
{
  ok(/from '\.\/ground'/.test(sim), 'the planet close up reads its ground and its night texture from ground.ts');
  ok(G.GROUND.on === true, 'the ground and the night texture are on for everyone (only the checks turn them off)');
  const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'ground.ts'), 'utf8');
  ok(!/Math\.random|\brandom\s*\(|Date\.now|performance\.now|crypto/.test(source), 'nothing random and no wall clock in the ground: only the planet\'s map and seed and the sky\'s clock');
  // (THE 7a SWEEP, B5: the ground first, then the night texture on what it left; held on the screen at the end.)
  ok(/bandedDisc\([^;]*\);\s*if \(GROUND\.on\) \{[^}]*groundView\([^;]*;\s*if \(mine && groundPart < 1\) nightTexture\([^;]*;\s*\}\s*(?:\/\/[^\n]*\s*)*const weather[^;]*;\s*if \(weather !== null\) cloudDisc\(/.test(sim), 'drawn right after the planet\'s disc, behind its own gate, the ground and then the night texture on what it left, before the clouds (the weather lies over the ground)');
  ok(/groundView\([^;]*manmade: values\.manmade === true/.test(sim) && (sim.match(/groundView\(/g) || []).length === 1, 'drawn once, its lights only with MAN-MADE on');

  const [black, white] = [E.pixel(0, 0, 0), E.pixel(255, 255, 255)];
  const colour = E.pixel(176, 128, 84);
  const night = E.pixel(14, 12, 22);
  const [NW, NH, ncx, ncy, nr] = [200, 200, 100, 100, 90];
  const [tilt, spin, which] = [0.3, 1.2, 37];
  const sunSide = [0.92, -0.2, 0.33];
  const len = Math.hypot(...sunSide);
  const [lx, ly, lz] = sunSide.map((v) => v / len);
  // A planet's disc as bandedDisc draws it (lit from the right, its left side night), then the texture (or not).
  const disc = ({ bands = 0, light = [lx, ly, lz], texture = true, map = which, air = 0, nightTilt = tilt } = {}) => {
    const px = new Uint32Array(NW * NH);
    C.bandedDisc(px, NW, NH, ncx, ncy, nr, light[0], light[1], light[2], colour, night, bands, tilt, spin, which, white, air);
    if (texture) G.nightTexture(px, NW, NH, ncx, ncy, nr, colour, night, bands, nightTilt, spin, map, white);
    return px;
  };
  const near = (a, b, most) => [0, 8, 16].every((k) => Math.abs(((a >>> k) & 255) - ((b >>> k) & 255)) <= most);
  const DIM = Math.ceil(G.NIGHT_KEEP * 255) + 1;
  const textureLines = [];
  for (const bands of [0, 4]) {
    const flat = disc({ bands, texture: false });
    const done = disc({ bands });
    const nightCells = [...flat.keys()].filter((i) => flat[i] === night);
    const moved = changed(flat, done);
    const tones = new Set(moved.map((i) => done[i]));
    ok(nightCells.length > 8000, `a planet half in night (${nightCells.length} night cells, ${bands} bands)`);
    ok(moved.every((i) => flat[i] === night) && nightCells.every((i) => done[i] !== night), `the texture covers its whole night side and nothing else (${moved.length} cells changed of ${nightCells.length} at night, ${bands} bands)`);
    ok(moved.every((i) => near(done[i], night, DIM)), `very dim: every textured cell within ${DIM} of the night colour in each channel (${bands} bands)`);
    ok(tones.size >= (bands > 0 ? 4 : 3), `not one flat colour: ${tones.size} tones on the night side (${bands > 0 ? 'its bands' : 'its patches'})`);
    // The patches and bands run on across into night: each night cell's tone matches the tone the same cell has by day.
    const day = disc({ bands, light: [0, 0, -1], texture: false });
    const dayTones = [colour, E.mix(black, colour, 0.55), E.mix(colour, white, 0.2), E.mix(black, colour, 0.74)];
    const nightTones = dayTones.map((tone) => E.mix(night, tone, G.NIGHT_KEEP));
    const agree = (px) => nightCells.filter((i) => nightTones.indexOf(px[i]) >= 0 && nightTones.indexOf(px[i]) === dayTones.indexOf(day[i])).length / nightCells.length;
    const same = agree(done);
    // Against another planet's: a rocky world's patches from another map; a banded world's stripes (mostly by latitude) tipped
    // another way.
    const other = agree(disc(bands > 0 ? { bands, nightTilt: tilt + 0.6 } : { bands, map: which + 5 }));
    ok(same > 0.85 && same > other + 0.2, `its night side is its day side's map, dimmed: ${(same * 100).toFixed(0)}% of night cells have the tone the same cell has by day (${bands > 0 ? 'its stripes tipped another way' : 'another planet\'s map'}: ${(other * 100).toFixed(0)}%, ${bands} bands)`);
    textureLines.push(`${bands > 0 ? 'banded' : 'rocky'} ${tones.size} tones, ${(same * 100).toFixed(0)}% as by day`);
  }
  {
    // A planet with air: its dusk band is left as bandedDisc drew it.
    const flat = disc({ texture: false, air: 0.05 });
    const done = disc({ air: 0.05 });
    const dusk = E.mix(night, E.mix(colour, white, 0.5), 0.25);
    const duskCells = [...flat.keys()].filter((i) => flat[i] === dusk);
    ok(duskCells.length > 50 && duskCells.every((i) => done[i] === dusk), `its dusk band, in the air, left as it was (${duskCells.length} cells)`);
  }

  // ------------------------------------------------------------------ the ground, alone
  const look = (changes = {}) => ({ colour, night, which, spin, lx, ly, air: 0, day: 1, manmade: false, clock: 100, white, ...changes });
  const ground = (changes = {}, part = 1, base = null) => {
    const px = base === null ? disc({ texture: false, air: changes.air ?? 0 }) : base.slice();
    G.groundView(px, NW, NH, ncx, ncy, nr, part, look(changes));
    return px;
  };
  const flat = disc({ texture: false });
  const full = ground();
  const inDisc = (i) => Math.hypot((i % NW) + 0.5 - ncx, Math.floor(i / NW) + 0.5 - ncy) <= nr;
  ok(sameSky(full, ground()), 'the same moment, the same ground, dot for dot');
  ok(changed(flat, full).every(inDisc) && changed(flat, full).length > 10000, `drawn over the planet only (${changed(flat, full).length} cells)`);
  ok(changed(flat, ground({}, 0)).length === 0, 'part 0 (the rung not reached): nothing drawn');
  {
    // The ring runs from the middle out to the farthest corner of the disc's square (0.55 of the way is still inside the disc).
    const far = Math.hypot(nr + 1, nr + 1);
    const counts = [0.15, 0.35, 0.55, 1].map((part) => changed(flat, ground({}, part)).length);
    ok(counts.every((n, k) => k === 0 || n > counts[k - 1]) && counts[0] > 0, `it ripples in from the middle out: ${counts} cells at 0.15, 0.35, 0.55 of the way and all of it`);
    const half = ground({}, 0.45);
    const reachOf = (i) => Math.hypot((i % NW) + 0.5 - ncx, Math.floor(i / NW) + 0.5 - ncy);
    const farthest = Math.max(...changed(flat, half).map(reachOf));
    ok(farthest < far * 0.45, `partway, nothing past its ring (the farthest cell drawn ${farthest.toFixed(1)} from the middle, the ring at ${(far * 0.45).toFixed(1)})`);
  }
  const lit = [...flat.keys()].filter((i) => flat[i] !== night && flat[i] !== 0);
  const dayTones = new Set(lit.map((i) => full[i]));
  ok(dayTones.size >= 6, `by day, more than the three patches seen from orbit: ${dayTones.size} tones (seas deep and shallow, the land shaded, plain, lit, its heights, the surf)`);
  {
    // The hills are shaded by the sun: from the other side, the land's tones change.
    const other = ground({ lx: -lx, ly: -ly });
    const turned = lit.filter((i) => other[i] !== full[i]).length;
    ok(turned > lit.length * 0.1, `the hills shaded by the sun: from the other side ${turned} of ${lit.length} lit cells change`);
  }
  const nights = [...flat.keys()].filter((i) => flat[i] === night);
  ok(nights.every((i) => near(full[i], night, DIM)), `its night side stays dim: within ${DIM} of the night colour in each channel`);
  ok(G.groundLights.city === 0 && G.groundLights.boat === 0, 'MAN-MADE off: no city or boat lights');
  // MAN-MADE on: city lights on land, boats at sea, single cells; none of it by day; all of it fixed to the ground.
  const landNight = E.mix(night, colour, G.NIGHT_KEEP);
  const seaNight = E.mix(night, E.mix(black, colour, 0.55), G.NIGHT_KEEP);
  const cityTones = new Set([E.pixel(255, 214, 160), E.pixel(255, 238, 214)]);
  const boatHead = E.pixel(255, 244, 228);
  // Two views: FAR, the whole planet (a dot spans many city sites: their lights a spaced dither, a boat too small to show);
  // LOW, as down at the bottom of the descent: the planet filling the view, its horizon across row 60, its sun behind it (near
  // the bottom a boat shows; far toward the horizon the cities are a dither).
  const sceneOf = (name, cx, cy, r, sun) => ({ name, cx, cy, r, sun: sun.map((v) => v / Math.hypot(...sun)) });
  const scenes = [sceneOf('far', ncx, ncy, nr, sunSide), sceneOf('low', NW / 2, 60 + 3000, 3000, [0.25, -0.1, 0.96])];
  const baseOf = (sc) => {
    const px = new Uint32Array(NW * NH);
    C.bandedDisc(px, NW, NH, sc.cx, sc.cy, sc.r, sc.sun[0], sc.sun[1], sc.sun[2], colour, night, 0, tilt, spin, which, white, 0);
    return px;
  };
  const viewOf = (sc, changes = {}) => {
    const px = baseOf(sc);
    G.groundView(px, NW, NH, sc.cx, sc.cy, sc.r, 1, look({ lx: sc.sun[0], ly: sc.sun[1], ...changes }));
    return px;
  };
  let [cityCells, boatCells, wrongPlace, byDay, biggest, clusters, crowds, boatFrames] = [0, 0, 0, 0, 0, 0, 0, 0];
  const perScene = {};
  for (const sc of scenes) for (let clock = 0; clock < 600; clock += 5) {
    const base = baseOf(sc);
    const off = viewOf(sc, { clock });
    const on = viewOf(sc, { clock, manmade: true });
    if (sc.name === 'low' && G.groundLights.boat > 0) boatFrames += 1;
    perScene[sc.name] = perScene[sc.name] ?? { city: 0, boat: 0 };
    perScene[sc.name].city += G.groundLights.city;
    perScene[sc.name].boat += G.groundLights.boat;
    const added = new Set(changed(off, on));
    for (const i of added) {
      if (base[i] !== night) byDay += 1;
      if (cityTones.has(on[i])) {
        cityCells += 1;
        if (off[i] !== landNight) wrongPlace += 1;
      } else if (on[i] === boatHead) {
        boatCells += 1;
        if (off[i] !== seaNight) wrongPlace += 1;
      }
    }
    const seen = new Set();
    for (const i of added) {
      if (seen.has(i)) continue;
      let n = 0;
      const stack = [i];
      seen.add(i);
      while (stack.length > 0) {
        const j = stack.pop();
        n += 1;
        const x = j % NW;
        for (let dy = -NW; dy <= NW; dy += NW) for (let dx = -1; dx <= 1; dx += 1) {
          const k = j + dy + dx;
          if (x + dx >= 0 && x + dx < NW && added.has(k) && !seen.has(k)) {
            seen.add(k);
            stack.push(k);
          }
        }
      }
      clusters += 1;
      if (n > 2) crowds += 1;
      biggest = Math.max(biggest, n);
    }
  }
  const sceneLine = scenes.map((sc) => `${sc.name} ${perScene[sc.name].city} city and ${perScene[sc.name].boat} boat cells`).join(', ');
  ok(perScene.far.city > 500 && perScene.low.city > 500 && boatCells > 20 && boatFrames > 30, `MAN-MADE on: city lights and boats (${sceneLine} over 120 moments each; low down ${boatFrames} of 120 moments with a boat)`);
  ok(perScene.far.boat === 0, 'the whole planet seen at once: no boat lights (each would be under a dot)');
  ok(byDay === 0 && wrongPlace === 0, `cities only on land and boats only at sea, all on the night side (${wrongPlace} out of place, ${byDay} by day)`);
  ok(crowds < clusters * 0.05 && biggest <= 6, `lights and trails only, as drawn: ${clusters} clusters of lit cells, ${crowds} of three cells or more, the biggest ${biggest} (a shape would be big every time)`);
  {
    // The boats sail: the same planet a few seconds on, its boat lights elsewhere, its city lights where they were.
    const at = (clock) => {
      const px = viewOf(scenes[1], { clock, manmade: true });
      return { boats: new Set([...px.keys()].filter((i) => px[i] === boatHead)), cities: new Set([...px.keys()].filter((i) => cityTones.has(px[i]))) };
    };
    const [a, b] = [at(200), at(203)];
    const kept = (x, y) => [...x].filter((i) => y.has(i)).length;
    ok(a.boats.size > 0 && kept(a.boats, b.boats) < a.boats.size && kept(a.cities, b.cities) === a.cities.size, `the boats sail (${a.boats.size - kept(a.boats, b.boats)} of ${a.boats.size} boat lights moved in 3 s), the cities stay put (${kept(a.cities, b.cities)} of ${a.cities.size})`);
    // Turned with the planet: its spin on, the city lights move with the ground.
    const spun = viewOf(scenes[1], { manmade: true, spin: spin + 0.02 });
    const before = viewOf(scenes[1], { manmade: true });
    const citiesOf = (px) => new Set([...px.keys()].filter((i) => cityTones.has(px[i])));
    const [c0, c1] = [citiesOf(before), citiesOf(spun)];
    ok(c0.size > 0 && kept(c0, c1) < c0.size * 0.5, `the lights turn with the planet (${kept(c0, c1)} of ${c0.size} city lights still in place after a turn)`);
  }
  groundLine = `night texture: ${textureLines.join(', ')}; ground ${dayTones.size} day tones; MAN-MADE ${sceneLine}, biggest cluster ${biggest}`;

  // ------------------------------------------------------------------ on the screen
  const keptView = G.groundView;
  const keptTexture = G.nightTexture;
  const watch = (fn) => {
    const parts = [];
    let textures = 0;
    G.groundView = (...args) => {
      parts.push(args[6] /* groundView(pixels, w, h, cx, cy, r, part, look) */);
      keptView(...args);
    };
    G.nightTexture = (...args) => {
      textures += 1;
      keptTexture(...args);
    };
    try {
      fn();
    } finally {
      G.groundView = keptView;
      G.nightTexture = keptTexture;
    }
    return { parts, textures };
  };
  const gateOff = (fn) => {
    G.GROUND.on = false;
    try {
      return fn();
    } finally {
      G.GROUND.on = true;
    }
  };
  {
    // The open sky: the gate off and on, the same picture.
    const open = engine.init(env, made);
    let diff = 0;
    for (let n = 0; n < 40; n += 1) {
      engine.step(open, made, env);
      if (n % 4 === 0) diff += changed(draw(open, made, true), gateOff(() => draw(open, made, true))).length;
    }
    ok(diff === 0, `out in the open sky, the gate off against on: ${diff} cells differ (10 frames)`);
  }
  const visit = follow((_, k, i, planet) => planet.radius > 0.24 && planet.radius <= 0.36);
  ok(visit !== null, 'a rocky planet followed');
  const { s } = visit;
  // To SKYLINE (the air off stops the wheel there), then a notch at a time down to the bottom.
  A.AIR.on = false;
  try {
    for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', still, env);
  } finally {
    A.AIR.on = true;
  }
  for (let n = 0; n < 300; n += 1) engine.step(s, still, env);
  draw(s, still, true);
  const skyline = watch(() => draw(s, still, true));
  ok(skyline.parts.length === 0 && skyline.textures > 0, `at SKYLINE: its night texture (${skyline.textures} drawn), no ground yet`);
  const between = [];
  let notches = 0;
  for (; notches < 40; notches += 1) {
    const was = s.visit.zoom;
    engine.action(s, 'zoom-in', still, env);
    if (s.visit.zoom > was * 0.999) break;
    for (let m = 0; m < 60; m += 1) {
      engine.step(s, still, env);
      if (m % 3 === 0) between.push(...watch(() => draw(s, still, true)).parts);
    }
  }
  for (let n = 0; n < 300; n += 1) engine.step(s, still, env);
  const bottom = watch(() => draw(s, made, true));
  ok(bottom.parts.length === 1 && bottom.parts[0] === 1 && bottom.textures === 0, `at the bottom, the ground drawn whole (part ${bottom.parts[0]}), no night texture under it`);
  ok(between.some((p) => p > 0 && p < 1), `on the way down it rippled in (${between.filter((p) => p > 0 && p < 1).length} frames partway)`);
  const shown = changed(draw(s, still, true), gateOff(() => draw(s, still, true))).length;
  ok(shown > SW * SH * 0.2, `down low the ground fills the view (${shown} of ${SW * SH} cells change with it)`);
  draw(s, still, true);
  ok(G.groundLights.city === 0 && G.groundLights.boat === 0, 'MAN-MADE off, on the screen: no lights on the ground');
  // ESC climbs back to SKYLINE: the ground goes (it ripples out).
  engine.action(s, 'wide', still, env);
  for (let n = 0; n < 300; n += 1) engine.step(s, still, env);
  const up = watch(() => draw(s, still, true));
  ok(up.parts.length === 0, 'ESC back up to SKYLINE: the ground gone again');
  groundLine += `; on screen ${notches} notches down, ${shown} cells`;
}

// ================================================================== THE 7a SWEEP (the TERRAIN scout's B3, B5 and B9)
// Luke, 2026-12-06 ~17:02Z, of the live ground: "its live but super buggy ... make it so camera movement is much claener too
// when close to a planet". The STARFIELD lane's small fixes ahead of TERRAIN's rewrite (scouts/R1206-09.md), on the screen.
{
  const visit = follow((_, k, i, planet) => planet.radius > 0.24 && planet.radius <= 0.36);
  ok(visit !== null, 'sweep: a rocky planet followed');
  const { s, p: vp } = visit;
  const notches = (action, most) => {
    let n = 0;
    for (; n < most; n += 1) {
      const was = s.visit.zoom;
      engine.action(s, action, made, env);
      if (Math.abs(s.visit.zoom - was) <= was * 0.001) break;
      for (let m = 0; m < 60; m += 1) engine.step(s, made, env);
    }
    return n;
  };
  A.AIR.on = false;
  try {
    for (let n = 0; n < 80; n += 1) engine.action(s, 'zoom-in', made, env);
  } finally {
    A.AIR.on = true;
  }
  for (let n = 0; n < 300; n += 1) engine.step(s, made, env);
  notches('zoom-in', 40);
  for (let n = 0; n < 300; n += 1) engine.step(s, made, env);
  // Where the planet's disc is drawn (its middle and radius in cells), read off the last drawing.
  const disc = () => [s.pickX[vp], s.pickY[vp], s.pickR[vp]];

  // B3: the orbit dragged round under the planet (its pitch up to +1.0, as a drag sets it): the view's own pitch stays at or
  // under PITCH_MOST_CLOSE, and the horizon stays on the screen (a column where the ground's top edge is below the first row).
  // Before: the view pinned at the ±1.5 clamp and the screen was all ground, looking down (Luke's shot 2).
  const tops = [];
  for (const pitch of [-0.32, 0.2, 0.6, 1.0]) {
    s.visit.pitch = pitch;
    for (let n = 0; n < 30; n += 1) engine.step(s, made, env);
    draw(s, made, true);
    const [cx, cy, r] = disc();
    let top = -Infinity;
    for (let x = 0; x < SW; x += 1) top = Math.max(top, cy - Math.sqrt(Math.max(0, r * r - (x + 0.5 - cx) ** 2)));
    tops.push([pitch, s.camera.pitch, top]);
  }
  const listed = tops.map(([pitch, view, top]) => `${pitch}: ${view.toFixed(2)} rad, row ${top.toFixed(0)}`).join('; ');
  ok(tops.every(([, view]) => view <= ST.PITCH_MOST_CLOSE + 1e-9), `B3: the orbit dragged under the planet, the view's pitch stays at or under ${ST.PITCH_MOST_CLOSE} (${listed})`);
  ok(tops.every(([, , top]) => top > 2), 'and the horizon stays on the screen at every pitch');
  s.visit.pitch = -0.32;
  for (let n = 0; n < 60; n += 1) engine.step(s, made, env);

  // B9: a world with moons followed from SKYLINE down to the bottom, a frame drawn after each step as on the page. Close up the
  // planet is a ball as big as the screen, and what its sphere hides stays hidden: the orbit layers (MAN-MADE's satellites and
  // their rings, the moons' rails) and the moons change no cell of its face; out in its sky they still show. Before: bodies
  // went in order by their MIDDLE's depth, and a moon behind the horizon but nearer than the planet's middle (a radius under
  // the ground) was drawn over the ground (on world 77/4, some 90,000 cells over three notches).
  let onFace = 0;
  let inSky = 0;
  let b9Heights = 0;
  {
    const moonWorld = follow((_, k, i, planet) => planet.moons.length > 0 && planet.radius > 0.55);
    ok(moonWorld !== null, 'B9: a big world with moons followed');
    const { s: ms, p: mp } = moonWorld;
    const noMoons = valuesOf({ manmade: true, moons: false });
    const shown = () => {
      engine.step(ms, made, env);
      draw(ms, made, true);
    };
    A.AIR.on = false;
    try {
      for (let n = 0; n < 80; n += 1) engine.action(ms, 'zoom-in', made, env);
    } finally {
      A.AIR.on = true;
    }
    for (let n = 0; n < 300; n += 1) engine.step(ms, made, env);
    for (let notch = 0; notch <= 8; notch += 1) {
      b9Heights += 1;
      for (let turn = 0; turn < 4; turn += 1) {
        ms.visit.yaw += 1.57;
        for (let n = 0; n < 12; n += 1) shown();
        const all = draw(ms, made, true);
        const [cx, cy, r] = [ms.pickX[mp], ms.pickY[mp], ms.pickR[mp]];
        for (const off of [draw(ms, made, false), draw(ms, noMoons, true)]) {
          for (const i of changed(all, off)) {
            if (Math.hypot((i % SW) + 0.5 - cx, Math.floor(i / SW) + 0.5 - cy) < r - 1.5) onFace += 1;
            else inSky += 1;
          }
        }
      }
      const was = ms.visit.zoom;
      engine.action(ms, 'zoom-in', made, env);
      if (Math.abs(ms.visit.zoom - was) <= was * 0.001) break;
      // (Stepped to the next height undrawn; each turn then draws its frames before the pictures are compared.)
      for (let m = 0; m < 60; m += 1) engine.step(ms, made, env);
    }
  }
  ok(inSky > 0, `B9: from SKYLINE to the bottom (${b9Heights} heights, 4 turns each) the layers and moons still show in the planet's sky (${inSky} cells)`);
  ok(onFace === 0, `and change no cell of its face, whatever is behind the horizon (${onFace} cells)`);

  // B5: on the night side, up across the ground's rung and down again: through every frame of the ripple no cell the planet's
  // disc drew as night comes out as lit day ground. Before: the night texture recoloured those cells first, so the ground no
  // longer found them night and drew them lit (a flash of day each crossing).
  const keptDisc = C.bandedDisc;
  const keptView = G.groundView;
  const black = E.pixel(0, 0, 0);
  const white = E.pixel(255, 255, 255);
  let raw = null;
  let parts = [];
  let counting = false;
  let flashes = 0;
  let nightKept = 0;
  const tones = (c) => [E.mix(black, c, 0.42), E.mix(black, c, 0.55), E.mix(black, c, 0.66), E.mix(black, c, 0.84), c, E.mix(c, white, 0.28), E.mix(c, white, 0.55)];
  C.bandedDisc = (...args) => {
    keptDisc(...args);
    // The followed planet's disc (the biggest drawn): what it drew, before anything goes over it.
    if (raw === null || args[5] > raw.r) raw = { r: args[5], cells: args[0].slice(), night: args[10] };
  };
  // Read right as the ground is laid (the clouds, the air and the sky go over it later): the cells bandedDisc drew as night,
  // in the ground's lit day tones (with its ripple's seam) or in its night ones.
  G.groundView = (...args) => {
    parts.push(args[6]);
    keptView(...args);
    if (!counting || raw === null || !(args[6] > 0 && args[6] < 1)) return;
    const [px, , , , , , , look] = args;
    const day = new Set(tones(look.colour).flatMap((t) => [t, E.mix(t, white, 0.35)]));
    const dim = new Set([E.mix(raw.night, look.colour, G.NIGHT_KEEP), E.mix(raw.night, E.mix(black, look.colour, 0.55), G.NIGHT_KEEP)]);
    for (let i = 0; i < px.length; i += 1) {
      if (raw.cells[i] !== raw.night) continue;
      if (day.has(px[i])) flashes += 1;
      else if (dim.has(px[i])) nightKept += 1;
    }
  };
  // A frame drawn after each step, as on the page (the ground's rung and its ripple are kept as each picture is drawn).
  // The orbit turns by itself (a slow turn round the planet): held where it shows the night, as a held mouse holds it.
  let held = null;
  const frame = () => {
    if (held !== null) s.visit.yaw = held;
    engine.step(s, made, env);
    raw = null;
    parts = [];
    draw(s, made, true);
  };
  try {
    // At the bottom, the night side: the turn that shows most of the disc's night.
    let best = { count: -1, yaw: s.visit.yaw };
    for (let turn = 0; turn < 8; turn += 1) {
      held = s.visit.yaw + Math.PI / 4;
      for (let n = 0; n < 6; n += 1) frame();
      const count = raw === null ? 0 : raw.cells.reduce((sum, c) => sum + (c === raw.night ? 1 : 0), 0);
      if (count > best.count) best = { count, yaw: held };
    }
    held = best.yaw;
    // Up a notch at a time until the ground is gone (above its rung), then back down the same way and on to the bottom.
    let up = 0;
    for (; up < 40; up += 1) {
      engine.action(s, 'zoom-out', made, env);
      for (let m = 0; m < 60; m += 1) frame();
      if (parts.length === 0) break;
    }
    up += 1;
    for (let n = 0; n < 30; n += 1) frame();
    let rippled = 0;
    counting = true;
    for (let notch = 0; notch < up + 2; notch += 1) {
      engine.action(s, 'zoom-in', made, env);
      for (let m = 0; m < 90; m += 1) {
        frame();
        if (parts.some((part) => part > 0 && part < 1)) rippled += 1;
      }
      // (Once it has rippled in and lies whole, the crossing is over.)
      if (rippled > 0 && parts.length === 1 && parts[0] === 1) break;
    }
    counting = false;
    held = null;
    ok(up > 0 && rippled >= 3, `B5: up ${up} notches on the night side (${best.count} night cells) and down again, the ground rippled in over ${rippled} frames`);
    ok(nightKept > 0, `and inside its ripple the night side came out as night ground (${nightKept} cells)`);
    ok(flashes === 0, `with no cell the disc drew as night drawn as lit day ground (${flashes} cells)`);
    groundLine += `; sweep: B3 ${listed}; B9 ${inSky} cells in the sky, ${onFace} on the face; B5 ${rippled} ripple frames, ${nightKept} night, ${flashes} day`;
  } finally {
    C.bandedDisc = keptDisc;
    G.groundView = keptView;
  }
}

// B11 (Luke's shot of 2026-12-06, low over a blue world): a sun bigger than the screen, its middle off to the left and below,
// was cut by a straight vertical line (the halo's reach, held to the screen's width, was also the box the disc is drawn in),
// and its shapes were hard rectangles (the map's cells read one for one, each many dots across). Now every cell of the disc on
// the screen is drawn, and no straight vertical edge runs down inside it: a long run of rows where, at the same column, the
// four cells left and the four right share no colour.
{
  const [BW, BH] = [480, 270];
  const [black, white] = [E.pixel(0, 0, 0), E.pixel(255, 255, 255)];
  const [pink, core] = [E.pixel(230, 90, 170), E.pixel(255, 220, 240)];
  let holes = 0;
  for (const glow of [1, 3]) {
    const cells = new Uint32Array(BW * BH);
    const [cx, cy, r] = [-150, 420, 600];
    C.sunClose(cells, BW, BH, cx, cy, r, glow, pink, core, 0, 3);
    for (let y = 0; y < BH; y += 1) for (let x = 0; x < BW; x += 1) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r - 1 && cells[y * BW + x] === 0) holes += 1;
  }
  ok(holes === 0, `B11: a sun bigger than the screen (radius 600 on 480x270, its middle off the screen) is drawn whole, GLOW 1 and 3 (${holes} cells of its disc left empty)`);
  let straight = 0;
  let longest = 0;
  const RUN = 6;
  for (const [cx, cy, r, spin] of [[-150, 420, 600, 0.4], [-150, 420, 600, 2.1], [240, 1700, 1500, 0], [-300, 600, 800, 0.4]]) {
    const cells = new Uint32Array(BW * BH);
    C.sunClose(cells, BW, BH, cx, cy, r, 0, pink, core, spin, 3);
    for (let x = 4; x < BW - 5; x += 1) {
      let run = 0;
      for (let y = 0; y <= BH; y += 1) {
        let hard = false;
        if (y < BH && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < r - 6) {
          const left = new Set();
          for (let k = 0; k < 4; k += 1) left.add(cells[y * BW + x - k]);
          hard = true;
          for (let k = 1; k <= 4; k += 1) if (left.has(cells[y * BW + x + k])) { hard = false; break; }
        }
        if (hard) run += 1;
        else {
          if (run >= RUN) straight += 1;
          longest = Math.max(longest, run);
          run = 0;
        }
      }
    }
  }
  ok(straight === 0, `B11: no straight vertical edge of ${RUN} rows or more inside a big sun's disc (radius 600, 800 and 1500, four turns: ${straight} found, the longest ${longest} rows)`);
  groundLine += `; B11 ${holes} holes, ${straight} straight edges (longest ${longest} rows)`;
}

// ================================================================== SKY SOUND (R1205-18, SPEC-starfield-descent.md "SKY SOUND")
// What the sky hears as it draws (sky.ts skyLights' `heard`, sim.ts StarState.hear), carried to the page by the meters only
// while the knob is up. The page's sound itself (skysound.ts, SkySound.tsx) is the drive's: no Web Audio here.
let soundLine = '';
{
  const [AW, AH] = [200, 300];
  const [white, star] = [E.pixel(255, 255, 255), E.pixel(9, 9, 9)];
  const [cx, cy, r] = [AW / 2, 680, 400];
  const fill = (v) => new Float32Array(CL.CELLS).fill(v);
  const groundOf = (fields) => ({ lx: 0.3, ly: -0.2, lz: -0.6, tilt: 0.2, grid: { storm: fill(0), east: fill(0), north: fill(0), cloud: fill(0), sunAt: 0, ...fields } });
  const newHeard = () => ({ near: 0, wind: 0, storm: 0, slot: -1, lit: 0, loud: 0, far: 1 });
  const sky = ({ d = 1, air = 0.03, day = 1, clock = 100, manmade = false, ground = null } = {}, heard) => {
    const px = new Uint32Array(AW * AH).fill(star);
    SK.skyLights(px, AW, AH, cx, cy, r, d, air, day, clock, 7, manmade, ground, white, heard);
    return px;
  };
  const inDisc = (i) => Math.hypot((i % AW) + 0.5 - cx, Math.floor(i / AW) + 0.5 - cy) <= r;

  // Hearing changes nothing drawn: the same sky, dot for dot, heard or not (20 s of a storm by night, MAN-MADE on).
  const stormy = groundOf({ storm: fill(1), east: fill(0.4) });
  let drawnDiff = 0;
  for (let t = 0; t < 20; t += 0.05) drawnDiff += changed(sky({ clock: 50 + t, manmade: true, ground: stormy, day: 0 }), sky({ clock: 50 + t, manmade: true, ground: stormy, day: 0 }, newHeard())).length;
  ok(drawnDiff === 0, `SKY SOUND: hearing the sky changes nothing drawn (${drawnDiff} cells differ over 20 s of a storm, MAN-MADE on)`);

  // The wind and the storm at your spot: the cell under the middle of the view at the horizon (where the contrails drift by),
  // the wind's whole speed (east and north) over the reference wind; on a grid that differs from cell to cell.
  const ramp = (k) => new Float32Array(CL.CELLS).map((_, i) => (((i * k) % CL.CELLS) / CL.CELLS) * 0.5);
  const g = groundOf({ east: ramp(7), north: ramp(13), storm: ramp(29) });
  const a0 = Math.atan2(AH / 2 - cy, AW / 2 - cx);
  const [sx, sy] = [Math.cos(a0) * 0.97, Math.sin(a0) * 0.97];
  const h1 = newHeard();
  sky({ ground: g }, h1);
  const wantWind = Math.min(1, Math.hypot(SK.gridAt(g.grid.east, g, sx, sy), SK.gridAt(g.grid.north, g, sx, sy)) / SK.WIND_REF);
  const wantStorm = SK.gridAt(g.grid.storm, g, sx, sy);
  ok(wantWind > 0.05 && wantStorm > 0.02 && Math.abs(h1.wind - wantWind) < 1e-6 && Math.abs(h1.storm - wantStorm) < 1e-6, `SKY SOUND: the wind and storm heard are the grid's at your spot (wind ${h1.wind.toFixed(3)} of ${wantWind.toFixed(3)}, storm ${h1.storm.toFixed(3)} of ${wantStorm.toFixed(3)})`);
  const h2 = newHeard();
  sky({ ground: groundOf({ north: fill(0.3) }) }, h2);
  ok(Math.abs(h2.wind - 0.3 / SK.WIND_REF) < 1e-6, `SKY SOUND: a wind blowing north is heard as well as one blowing east (${h2.wind.toFixed(3)})`);
  const h3 = newHeard();
  sky({ d: SK.SKY_FADE / 2, ground: stormy }, h3);
  const h4 = newHeard();
  sky({ ground: null }, h4);
  ok(Math.abs(h3.near - 0.5) < 1e-6 && h4.wind === 0 && h4.storm === 0, `SKY SOUND: heard as much as you are in the air (${h3.near.toFixed(2)} halfway into the lights' fade); no weather, no wind or storm`);
  // A frame with no sky (back up out of the air, or no air) hears nothing: never the last frame's wind (the push review).
  const stale = [{ d: 0 }, { air: 0 }].map((leave) => {
    const h = newHeard();
    sky({ ground: stormy, manmade: true, day: 0 }, h);
    const was = h.near * (h.wind + h.storm);
    sky({ ground: stormy, ...leave }, h);
    return [was, h.near + h.wind + h.storm + h.lit];
  });
  ok(stale.every(([was, now]) => was > 0 && now === 0), `SKY SOUND: a frame with no sky hears nothing, not the frame before (${JSON.stringify(stale)})`);

  // The flashes heard are the flashes the sky lights: in each lightning slot (its first, brightest moment) lightning drawn in
  // the clouds is always heard (one lit just past the screen's edge or the horizon is heard too: thunder from out of view);
  // none in calm air; and in a middling storm as many heard a slot as the lightning's own odds light (each of its spots
  // flashes at the storm's strength times its rate), so no spot is heard that didn't flash.
  let unheard = 0;
  let heardFlashes = 0;
  let calmHeard = 0;
  let middling = 0;
  const STORM = 0.4;
  const mid = groundOf({ storm: fill(STORM) });
  for (let slot = 400; slot < 640; slot += 1) {
    const clock = slot * SK.FLASH_SLOT + 0.005;
    const h = newHeard();
    const px = sky({ clock, ground: stormy }, h);
    let drawnHere = false;
    for (let i = 0; i < px.length && !drawnHere; i += 1) if (px[i] !== star && inDisc(i)) drawnHere = true;
    if (drawnHere && h.lit === 0) unheard += 1;
    heardFlashes += h.lit;
    const hc = newHeard();
    sky({ clock, ground: groundOf({}) }, hc);
    calmHeard += hc.lit;
    const hm = newHeard();
    sky({ clock, ground: mid }, hm);
    middling += hm.lit;
  }
  const odds = SK.SPOTS * ((STORM - SK.STORM_FROM) / (1 - SK.STORM_FROM)) * SK.FLASH_RATE;
  const perSlot = middling / 240;
  ok(unheard === 0 && heardFlashes > 40 && calmHeard === 0, `SKY SOUND: every flash drawn is heard (${unheard} of 240 slots drew lightning none heard; ${heardFlashes} heard in a storm, ${calmHeard} in calm air)`);
  ok(Math.abs(perSlot - odds) < odds * 0.3, `SKY SOUND: in a storm of ${STORM}, ${perSlot.toFixed(2)} flashes heard a slot, as the lightning's own odds light (${odds.toFixed(2)})`);

  // OMEGA only (2026-12-06: STARFIELDPLUS is frozen as tag starfieldplus-1; STARFIELDPLUS-2 is CYCLICAL OMEGA): STARFIELDPLUS
  // has no knob, and a state reads SKY SOUND into its meters only with `features.skySound` (OMEGA's galaxy) and its knob up.
  ok(!DEF.knobs.some((one) => one.key === 'skysound') && DEF.defaults.skysound === undefined, 'SKY SOUND: STARFIELDPLUS (frozen) has no knob of its own');
  // OMEGA hands its galaxy OMEGA's values, which carry the knob from cyclical/def.ts (STARFIELDPLUS's own parse would drop it).
  const loud = { ...valuesOf(), skysound: 50 };
  const ids =(s, values) => engine.meters(s, values, env).map((meter) => meter.id);
  {
    const s = engine.init(env, still);
    for (let n = 0; n < 30; n += 1) engine.step(s, still, env);
    const sky4 = ['sky-wind', 'sky-storm', 'sky-flashes', 'sky-close'];
    ok(!ids(s, loud).some((id) => id.startsWith('sky-')), 'SKY SOUND: without features.skySound, no readings even with a knob up');
    s.features.skySound = true;
    ok(!ids(s, still).some((id) => id.startsWith('sky-')) && sky4.every((id) => ids(s, loud).includes(id)), 'SKY SOUND: with features.skySound, no readings with the knob at 0; the four with it up');
  }

  // On the screen: down in the air of a big planet with air, the wind and storm are heard (as much as you are in the air);
  // with weather off, or back up past SKYLINE, nothing; the pictures the same with the knob up as at 0.
  const visit = follow((_, k, i, planet) => planet.radius > 0.55 && C.airOf(planet.radius, planet.tone) > 0);
  ok(visit !== null, 'SKY SOUND: a big planet with air followed');
  const { s } = visit;
  for (let n = 0; n < 90; n += 1) {
    engine.action(s, 'zoom-in', still, env);
    for (let m = 0; m < 12; m += 1) engine.step(s, still, env);
  }
  // STARFIELDPLUS as frozen (features off) hears nothing down in the air, and draws the same as OMEGA's hearing galaxy.
  let deafHeard = 0;
  for (let n = 0; n < 10; n += 1) {
    engine.step(s, still, env);
    draw(s, loud);
    deafHeard += s.hear.wind + s.hear.storm + s.hear.flashes;
  }
  ok(deafHeard === 0, `SKY SOUND: without features.skySound nothing is heard down in the air (${deafHeard})`);
  draw(s, loud);
  const deafPic = draw(s, loud);
  s.features.skySound = true;
  // (INSIDE A STORM is OMEGA's alone, and takes the sound over there: this sky has OMEGA's ears and nothing else of it, which no sky on the site has.)
  const { INSIDE } = require(path.join(OUT, 'starfieldplus/inside.js'));
  const inside = INSIDE.on;
  INSIDE.on = false;
  const hearPic = draw(s, loud);
  ok(changed(deafPic, hearPic).length === 0, `SKY SOUND: switching it on draws the same frame (${changed(deafPic, hearPic).length} cells differ)`);
  let heardFrames = 0;
  let unlike = 0;
  let pictureDiff = 0;
  for (let n = 0; n < 120; n += 1) {
    engine.step(s, still, env);
    if (n % 20 === 0) {
      draw(s, still);
      const a = draw(s, still);
      pictureDiff += changed(a, draw(s, loud)).length;
    } else draw(s, loud);
    if (s.hear.wind > 0 || s.hear.storm > 0) heardFrames += 1;
    if (Math.abs(s.hear.wind - s.heard.near * s.heard.wind) > 1e-9) unlike += 1;
  }
  const flashesSeen = s.hear.flashes;
  ok(heardFrames > 100 && unlike === 0, `SKY SOUND: down in the air, the wind or storm heard in ${heardFrames} of 120 frames (${flashesSeen} flashes counted)`);
  ok(pictureDiff === 0, `SKY SOUND: the knob up draws the same sky as at 0 (${pictureDiff} cells differ over 6 frames)`);
  CL.WEATHER.on = false;
  let noWeather;
  try {
    draw(s, loud);
    noWeather = s.hear.wind + s.hear.storm;
  } finally {
    CL.WEATHER.on = true;
  }
  draw(s, loud);
  const backOn = s.hear.wind + s.hear.storm;
  for (let n = 0; n < 40; n += 1) {
    engine.action(s, 'zoom-out', still, env);
    for (let m = 0; m < 12; m += 1) engine.step(s, still, env);
  }
  draw(s, loud);
  const above = s.hear.wind + s.hear.storm;
  ok(noWeather === 0 && backOn > 0 && above === 0, `SKY SOUND: weather off, nothing heard (${noWeather}); back on, heard (${backOn.toFixed(3)}); back up past SKYLINE, nothing (${above})`);
  INSIDE.on = inside;
  soundLine = `heard in ${heardFrames}/120 frames down in the air (${flashesSeen} flashes), 0 above SKYLINE and with weather off; ${heardFlashes} flashes heard = drawn over 240 slots; pictures ${pictureDiff} cells apart with the knob up`;
}

// ------------------------------------------------------------------ TERRAIN H2-H4 (R1206-09; CYCLICAL OMEGA's features.terrain only)
// Below CAMERA_FROM radii the planet followed is seen through TERRAIN's camera: the hand-over from the orbit, the stages down
// (SKY, TERRAIN), the input while it holds the view (grab, SHIFT-turn, wheel, arrows, ESC), the climb back out; and the ESC
// climb remembered. STARFIELDPLUS (frozen, features off) never hands over and keeps its ESC as it was.
let terrainLine = '';
let terraSoundLine = '';
let terrainAsideLine = '';
const awayD = (s, k, p) => {
  const planet = s.systems[k].planets[p];
  const sys = s.systems[k];
  const o = { x: 0, y: 0, z: 0 };
  U.placeOnOrbit(planet, s.simT, o);
  const [x, y, z] = [sys.x + s.sb.off[k * 3] + s.visit.ox + o.x, sys.y + s.sb.off[k * 3 + 1] + s.visit.oy + o.y, sys.z + s.sb.off[k * 3 + 2] + s.visit.oz + o.z];
  return Math.hypot(x - s.camera.x, y - s.camera.y, z - s.camera.z) / (planet.radius * (0.5 + 0.5 * still.size));
};
{
  const T = require(path.join(OUT, 'starfieldplus/terrain/index.js'));
  const rocky = (systemsAll, k, i, planet) => planet.radius <= 0.36 && C.airOf(planet.radius, planet.tone) > 0 && T.terrainWorld(T.makeTerrainState(), systemsAll, k, i) !== null;
  const a = follow(rocky);
  const b = follow(rocky);
  ok(a !== null && b !== null && a.k === b.k && a.p === b.p, 'TERRAIN H2: a rocky planet with air followed, twice the same');
  const [frozen, omega] = [a.s, b.s];
  omega.features.terrain = true;
  const both = (fn) => [fn(frozen), fn(omega)];
  // Down a notch at a time, both alike, until OMEGA's hands over (the frame before is the orbit's last, drawn as TERRAIN.on
  // draws it, the same globe: the hand-over frame is compared with that).
  let orbitLast = null;
  let handFrame = null;
  let notches = 0;
  let frozenAt = null;
  for (; notches < 200 && ST.terrainAway(omega) === null; notches += 1) {
    both((s) => engine.action(s, 'zoom-in', still, env));
    for (let m = 0; m < 12 && ST.terrainAway(omega) === null; m += 1) {
      T.TERRAIN.on = true;
      try {
        orbitLast = draw(omega, still);
      } finally {
        T.TERRAIN.on = false;
      }
      both((s) => engine.step(s, still, env));
    }
  }
  handFrame = draw(omega, still);
  frozenAt = ST.terrainAway(frozen);
  const handAway = ST.terrainAway(omega);
  ok(frozenAt === null && frozen.visit.terrain == null, 'TERRAIN H2: STARFIELDPLUS (frozen, features off) never hands over to the terrain camera');
  ok(handAway !== null && handAway < T.CAMERA_FROM && handAway > T.CAMERA_FROM - 0.2, `TERRAIN H2: OMEGA hands over just under CAMERA_FROM (${handAway?.toFixed(3)} radii, after ${notches} notches)`);
  // The orbit's pose at the same moment: STARFIELDPLUS's, in step with OMEGA's to here. The terrain camera takes it exactly
  // (position and every direction), and draws the planet's outline where the orbit's globe (TERRAIN.on) has it. How the
  // globe's colours come out through a camera rather than as a disc is TERRAIN's to judge (its frames are sent to it).
  const poseGap = Math.max(...['x', 'y', 'z', 'rx', 'ry', 'rz', 'ux', 'uy', 'uz', 'fx', 'fy', 'fz'].map((key) => Math.abs(frozen.camera[key] - omega.camera[key])));
  ok(poseGap < 1e-6, `TERRAIN H2: the hand-over takes the orbit's pose exactly (largest gap ${poseGap.toExponential(1)})`);
  T.TERRAIN.on = true;
  let orbitNow;
  try {
    orbitNow = draw(frozen, still);
  } finally {
    T.TERRAIN.on = false;
  }
  let outline = 0;
  for (let i = 0; i < handFrame.length; i += 1) if ((handFrame[i] === 0) !== (orbitNow[i] === 0)) outline += 1;
  const handDiff = changed(orbitNow, handFrame).length;
  ok(outline < SW * SH * 0.01, `TERRAIN H2: the hand-over frame has the orbit's outline (${outline} of ${SW * SH} cells drawn in one, empty in the other; ${handDiff} differ in colour)`);
  // The pair as PNGs for TERRAIN to judge (the check's own palette, not a theme's): the orbit's globe and the terrain camera,
  // the same moment. Written, never read back.
  {
    const zlib = require('node:zlib');
    const CRC = new Uint32Array(256).map((_, n) => {
      let c = n;
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      return c >>> 0;
    });
    const crc32 = (buf) => {
      let c = 0xffffffff;
      for (const byte of buf) c = CRC[(c ^ byte) & 255] ^ (c >>> 8);
      return (c ^ 0xffffffff) >>> 0;
    };
    const png = (pixels) => {
      const raw = Buffer.alloc((SW * 3 + 1) * SH);
      for (let y = 0; y < SH; y += 1) {
        for (let x = 0; x < SW; x += 1) {
          const p = pixels[y * SW + x];
          const o = y * (SW * 3 + 1) + 1 + x * 3;
          raw[o] = p & 255;
          raw[o + 1] = (p >>> 8) & 255;
          raw[o + 2] = (p >>> 16) & 255;
        }
      }
      const chunk = (type, data) => {
        const len = Buffer.alloc(4);
        len.writeUInt32BE(data.length);
        const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
        const crc = Buffer.alloc(4);
        crc.writeUInt32BE(crc32(body));
        return Buffer.concat([len, body, crc]);
      };
      const header = Buffer.alloc(13);
      header.writeUInt32BE(SW, 0);
      header.writeUInt32BE(SH, 4);
      header[8] = 8;
      header[9] = 2;
      return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
    };
    const dir = path.join(__dirname, 'browse', 'starfieldplus-terrain');
    require('node:fs').mkdirSync(dir, { recursive: true });
    require('node:fs').writeFileSync(path.join(dir, 'node-handover-orbit-globe.png'), png(orbitNow));
    require('node:fs').writeFileSync(path.join(dir, 'node-handover-terrain-camera.png'), png(handFrame));
  }
  // With a window over the left of the screen (coordinator-1206, (b)): the orbit looks aside to put the planet in the bare
  // desk, and the terrain camera's first frame keeps it there (no jump to the middle).
  {
    env.solids = [{ x0: 0, y0: 0, x1: Math.round(SW * 0.45), y1: SH }];
    try {
      const fa = follow(rocky);
      const fb = follow(rocky);
      const [still2, aside] = [fa.s, fb.s];
      aside.features.terrain = true;
      for (let n = 0; n < 200 && ST.terrainAway(aside) === null; n += 1) {
        for (const s of [still2, aside]) engine.action(s, 'zoom-in', still, env);
        for (let m = 0; m < 12 && ST.terrainAway(aside) === null; m += 1) for (const s of [still2, aside]) engine.step(s, still, env);
      }
      const asideFrame = draw(aside, still);
      T.TERRAIN.on = true;
      let asideOrbit;
      try {
        asideOrbit = draw(still2, still);
      } finally {
        T.TERRAIN.on = false;
      }
      let asideOutline = 0;
      for (let i = 0; i < asideFrame.length; i += 1) if ((asideFrame[i] === 0) !== (asideOrbit[i] === 0)) asideOutline += 1;
      const asideX = aside.aim.x - SW / 2;
      // Where each frame's drawn cells sit (their middle) and how many: for the message.
      const mass = (px) => {
        let [n, sx, sy] = [0, 0, 0];
        for (let i = 0; i < px.length; i += 1) if (px[i] !== 0) [n, sx, sy] = [n + 1, sx + (i % SW), sy + Math.floor(i / SW)];
        return `${n} at ${(sx / Math.max(1, n)).toFixed(0)},${(sy / Math.max(1, n)).toFixed(0)}`;
      };
      // The planet's middle on the screen through each camera (the scene camera is the terrain camera's frame, turned with the
      // planet): the same cell. The outlines differ by more than when centred, and that is the orbit's: its globe is a circle
      // round the middle, where through a camera a ball seen this far aside is a slightly bigger ellipse, pushed outward.
      const middleX = (s) => {
        const sys = s.systems[fb.k];
        const o = { x: 0, y: 0, z: 0 };
        U.placeOnOrbit(sys.planets[fb.p], s.simT, o);
        const [x, y, z] = [sys.x + s.sb.off[fb.k * 3] + s.visit.ox + o.x - s.camera.x, sys.y + s.sb.off[fb.k * 3 + 1] + s.visit.oy + o.y - s.camera.y, sys.z + s.sb.off[fb.k * 3 + 2] + s.visit.oz + o.z - s.camera.z];
        const c = s.camera;
        return SW / 2 + (c.focal * (x * c.rx + y * c.ry + z * c.rz)) / (x * c.fx + y * c.fy + z * c.fz);
      };
      const [orbitMid, terrainMid] = [middleX(still2), middleX(aside)];
      ok(ST.terrainAway(aside) !== null && Math.abs(asideX) > SW * 0.1 && Math.abs(orbitMid - terrainMid) < 2, `TERRAIN H2: with a window open the hand-over keeps the planet in the bare desk (${asideX.toFixed(0)} cells aside; its middle at ${orbitMid.toFixed(1)} in the orbit, ${terrainMid.toFixed(1)} through the terrain camera; ${asideOutline} of ${SW * SH} cells of outline apart, the orbit's circle against the camera's ellipse: orbit ${mass(asideOrbit)}, terrain ${mass(asideFrame)})`);
      terrainAsideLine = `with a window open the planet's middle ${Math.abs(orbitMid - terrainMid).toFixed(2)} cells from the orbit's at the hand-over (${asideX.toFixed(0)} aside)`;
    } finally {
      env.solids = [];
    }
  }
  // Down through SKY to TERRAIN (the wheel at the middle), each stage drawn: ground in the lower part, sky above.
  const stageOf = (d) => (d > 1.4 ? 'ATMOSPHERE' : d > T.CAMERA_SKY ? 'ATMOSPHERE' : d > 1.01 ? 'SKY' : 'TERRAIN');
  const seenStages = new Set();
  const lowerDrawn = [];
  for (let n = 0; n < 60; n += 1) {
    engine.action(omega, 'wheel-in', still, env);
    for (let m = 0; m < 20; m += 1) engine.step(omega, still, env);
    const d = ST.terrainAway(omega);
    if (d === null) break;
    const stage = stageOf(d);
    if (!seenStages.has(stage)) {
      seenStages.add(stage);
      const px = draw(omega, still);
      let low = 0;
      for (let y = Math.floor(SH * 0.75); y < SH; y += 1) for (let x = 0; x < SW; x += 1) if (px[y * SW + x] !== 0) low += 1;
      lowerDrawn.push([stage, d.toFixed(4), (low / (SW * Math.ceil(SH * 0.25))).toFixed(2)]);
    }
  }
  const lowest = ST.terrainAway(omega);
  ok(seenStages.has('SKY') && seenStages.has('TERRAIN') && lowest !== null && lowest - 1 >= ST.TERRAIN_FLOOR * 0.99 && lowest - 1 < ST.TERRAIN_FLOOR * 1.5, `TERRAIN H4: the wheel goes down through SKY to TERRAIN and stops at the floor (${lowest?.toFixed(5)} radii; floor ${ST.TERRAIN_FLOOR})`);
  // Up in ATMOSPHERE the planet is still a ball in the middle (its bottom quarter half covered); from SKY down the ground fills it.
  ok(lowerDrawn.every(([stage, , share]) => Number(share) > (stage === 'ATMOSPHERE' ? 0.3 : 0.95)), `TERRAIN H2: the planet drawn at every stage, the ground filling the bottom quarter from SKY down (${JSON.stringify(lowerDrawn)})`);
  // SKY SOUND under the terrain camera (coordinator-1206: "Down in the air is the whole point of it"): with features.skySound
  // the wind and storm are heard down here, the frame drawn the same; without it, nothing.
  const loud = { ...valuesOf(), skysound: 50 };
  omega.features.skySound = false;
  let terraDeaf = 0;
  for (let n = 0; n < 6; n += 1) {
    engine.step(omega, still, env);
    draw(omega, loud);
    terraDeaf += omega.hear.wind + omega.hear.storm + omega.hear.flashes;
  }
  const terraDeafPic = draw(omega, loud);
  omega.features.skySound = true;
  const terraHearPic = draw(omega, loud);
  let terraHeard = 0;
  let terraUnlike = 0;
  for (let n = 0; n < 60; n += 1) {
    engine.step(omega, still, env);
    draw(omega, loud);
    if (omega.hear.wind > 0 || omega.hear.storm > 0) terraHeard += 1;
    if (Math.abs(omega.hear.wind - omega.heard.near * omega.heard.wind) > 1e-9) terraUnlike += 1;
  }
  const terraNear = omega.heard.near;
  const terraPlanet = omega.systems[b.k].planets[b.p];
  const terraThick = Math.min(1, C.airOf(terraPlanet.radius, terraPlanet.tone) / 0.017);
  omega.features.skySound = false;
  // At the floor you are all the way in the air: heard with the terrain camera's floor (coordinator-1206, 2026-12-07: at
  // least 0.6 of a full-air world's loudest; thin still below full). The wind's loudness goes as its level to the 1.2
  // (skysound.ts), the storm's as its level: the wind is the stricter.
  ok(terraDeaf === 0 && terraHeard > 50 && terraUnlike === 0 && terraNear ** 1.2 >= 0.6 && (terraThick >= 1 || terraNear < 1 - 1e-6), `SKY SOUND under TERRAIN's camera: heard in ${terraHeard} of 60 frames at ${ST.terrainAway(omega)?.toFixed(4)} radii (in the air ${terraNear.toFixed(2)}, loudness ${(terraNear ** 1.2).toFixed(2)} of a full-air world's, its thickness ${terraThick.toFixed(2)}), nothing without features.skySound (${terraDeaf})`);
  // The floor for every air there is: all at least 0.6 of full air's loudness, thinner always quieter, full air as the air
  // sky hears it.
  const ladderAirs = [0.0005, 0.002, 0.004, 0.008, 0.012, 0.017];
  const ladder = ladderAirs.map((air) => {
    const heardHere = {};
    SK.skyHear(new Uint32Array(64 * 36), 64, 36, 32, 200, 170, 1, air, 1, 0, 1, false, null, 0xffffffff, heardHere);
    return heardHere.near;
  });
  const fullAir = {};
  SK.skyLights(new Uint32Array(64 * 36), 64, 36, 32, 200, 170, 1, 0.017, 1, 0, 1, false, null, 0xffffffff, fullAir);
  const ladderUp = ladder.every((near, n) => n === 0 || near > ladder[n - 1]);
  ok(ladder.every((near) => near ** 1.2 >= 0.6) && ladderUp && Math.abs(ladder[ladder.length - 1] - fullAir.near) < 1e-9, `SKY SOUND under TERRAIN's camera, the floor: airs ${ladderAirs.join(', ')} heard ${ladder.map((near) => near.toFixed(3)).join(', ')} (loudness ${ladder.map((near) => (near ** 1.2).toFixed(2)).join(', ')}; full air in the orbit's sky ${fullAir.near.toFixed(3)})`);
  ok(changed(terraDeafPic, terraHearPic).length === 0, `SKY SOUND under TERRAIN's camera: hearing draws nothing (${changed(terraDeafPic, terraHearPic).length} cells differ)`);
  // A HOLE SEEN FROM THE GROUND (coordinator-1211, 2026-12-11): it bends the sky behind the planet, before TERRAIN draws the
  // ground and the air over it, and never the ground (coordinator-1206's "pale stepped rectangle" in 4-terrain).
  const LZ = require(path.join(OUT, 'starfieldplus/lensing.js'));
  const ringWas = LZ.LENS.ring;
  // TERRAIN bakes its tiles and (since T5) its rivers in slices of a few milliseconds a frame, so two draws can catch the
  // ground at different points, the more so on a loaded machine (the rivers' slices change nothing seen until they are done,
  // and then every tile is baked again). Settled the way TERRAIN counts it: drawn (no time passing), then everything it wants
  // baked with no time limit, again until a draw leaves the rivers baked and no tile wanted or stale. Then bends on, off, and
  // on again, the two "on" the same (the control).
  const baking = () => [...omega.terrain.seen.values()].some((seen) => !seen.tiles.rivers.baked || seen.tiles.wanted.length > 0 || seen.tiles.stale.length > 0);
  let settleDraws = 0;
  for (; settleDraws < 60; settleDraws += 1) {
    draw(omega, loud);
    if (settleDraws > 0 && !baking()) break;
    for (const seen of omega.terrain.seen.values()) T.bakeSome(seen.tiles, omega.clock, Infinity, () => 0, omega.terrain.frame);
  }
  // The far holes are out of reach from down here, so one is added as POWERS adds it (under a spot on the screen, close in),
  // and taken away after. Drawn bent, with every bend off (a ring of 0 bends nothing), and bent again (the control).
  const GB = require(path.join(OUT, 'starfieldplus/terrain/globe.js'));
  const PW = require(path.join(OUT, 'starfieldplus/powers.js'));
  // What TERRAIN lets the sky be seen through: its drawing laid over two plain fields; the cells that differ are sky, the
  // rest ground (and sky too bright to see past). And the order things are drawn in, the bends and TERRAIN.
  const bendWas = LZ.bendSky;
  const groundWas = GB.terrainDraw;
  let drawnOrder = [];
  let field = 0;
  let overField = null;
  LZ.bendSky = (...args) => {
    if (args[5] >= 1) drawnOrder.push('bend');
    return bendWas(...args);
  };
  GB.terrainDraw = (...args) => {
    if (field !== 0) args[2].fill(field);
    const out = groundWas(...args);
    drawnOrder.push('ground');
    if (field !== 0) overField = args[2].slice();
    return out;
  };
  // (SURFACE SKY, 2026-12-12, coordinator-1211's word: a day sky with air now hides what is behind it, so the plain fields
  // would find no sky; the sky from below is drawn as it was for this claim, and put back after it.)
  const COVERED = require(path.join(OUT, 'starfieldplus/terrain/index.js')).SKYCOVER;
  if (COVERED) COVERED.on = false;
  field = E.pixel(90, 10, 10);
  draw(omega, loud);
  const overRed = overField;
  field = E.pixel(10, 90, 10);
  draw(omega, loud);
  const skyCells = new Set(changed(overRed, overField));
  field = 0;
  // The hole goes under the sky in view, at the sky cell nearest the middle of it. (TURNS, 2026-12-11: the world turns its own
  // way now, so the descent lands elsewhere, under a hill, with the sky a strip along the top; a fixed spot a fifth of the way
  // down put the hole behind the hill, bending 36 cells. Where the sky is, it bends what the check means it to.)
  let [sumX, sumY] = [0, 0];
  for (const i of skyCells) [sumX, sumY] = [sumX + (i % SW), sumY + Math.floor(i / SW)];
  const [midX, midY] = [sumX / Math.max(1, skyCells.size), sumY / Math.max(1, skyCells.size)];
  let skyMid = 0;
  let nearest = Infinity;
  for (const i of skyCells) {
    const d = (i % SW - midX) ** 2 + (Math.floor(i / SW) - midY) ** 2;
    if (d < nearest) [skyMid, nearest] = [i, d];
  }
  const holeAt = PW.underScreen(omega.camera, omega.w, omega.h, ((skyMid % SW) + 0.5) * (omega.w / SW), (Math.floor(skyMid / SW) + 0.5) * (omega.h / SH), 2, { x: 0, y: 0, z: 0 });
  const addedHole = PW.addFree(omega.sb, PW.HOLE, holeAt, { x: 0, y: 0, z: 0 }, 1, 0.5, 0, 0);
  drawnOrder = [];
  const bentPic = draw(omega, loud);
  const terraOrder = drawnOrder.slice();
  LZ.LENS.ring = 0;
  const flatPic = draw(omega, loud);
  LZ.LENS.ring = ringWas;
  const bentAgain = draw(omega, loud);
  LZ.bendSky = bendWas;
  GB.terrainDraw = groundWas;
  if (COVERED) COVERED.on = true;
  omega.sb.free = omega.sb.free.filter((body) => body !== addedHole);
  const bentCells = changed(bentPic, flatPic);
  const groundBent = bentCells.filter((i) => !skyCells.has(i)).length;
  ok(terraOrder.includes('bend') && terraOrder.lastIndexOf('bend') < terraOrder.indexOf('ground'), `under TERRAIN's camera a hole bends the sky before the ground is drawn (${terraOrder.join(', ')})`);
  ok(changed(bentPic, bentAgain).length === 0, `under TERRAIN's camera, the ground settled after ${settleDraws} draws: the same frame twice (${changed(bentPic, bentAgain).length} cells differ)`);
  // (TURNS: with only a strip of plain sky in view, a bend has little to move: 100 cells, or a hundredth of the sky in view.)
  ok(bentCells.length > Math.min(100, skyCells.size / 100) && groundBent === 0, `under TERRAIN's camera a hole bends the sky and never the ground: ${bentCells.length} cells bent, ${groundBent} of them ground (${skyCells.size} of sky in view, ${SW * SH - skyCells.size} of ground; the hole under the sky's cell ${skyMid % SW},${Math.floor(skyMid / SW)})`);
  terraSoundLine = `heard in ${terraHeard}/60 frames under the terrain camera, frame unchanged, floor ${ladder.map((near) => (near ** 1.2).toFixed(2)).join('<')}`;

  // NEAR THE GROUND (coordinator-1211, 2026-12-11): under the terrain camera AFTERGLOW and the dotted orbits and rings fade
  // out between 1.15 and 1.1 radii, and below that are not drawn at all (TERRAIN's speed gate; nothing pops).
  let lowLine = '';
  {
    const settle = () => {
      for (let n = 0; n < 60; n += 1) {
        draw(omega, still);
        if (n > 0 && !baking()) return;
        for (const seen of omega.terrain.seen.values()) T.bakeSome(seen.tiles, omega.clock, Infinity, () => 0, omega.terrain.frame);
      }
    };
    const stand = (away) => {
      omega.visit.terrain.c.lhAim = Math.log(away - 1);
      for (let n = 0; n < 150; n += 1) engine.step(omega, still, env);
      settle();
      return ST.terrainAway(omega);
    };
    // Every colour of every cell that differs, added up.
    const apart = (x, y) => {
      let sum = 0;
      for (let i = 0; i < x.length; i += 1) if (x[i] !== y[i]) for (const k of [0, 8, 16]) sum += Math.abs(((x[i] >>> k) & 255) - ((y[i] >>> k) & 255));
      return sum;
    };
    // The orbits (and the moons' and satellites' rings) alone: the same instant with them and without.
    const none = valuesOf({ orbits: 0 });
    const lines = () => apart(draw(omega, valuesOf({ orbits: 100 })), draw(omega, none));
    const rings = () => apart(draw(omega, valuesOf({ moons: true }), true), draw(omega, valuesOf({ moons: true }), false));
    // And how many dots of them are worked out at all (the ground hides most: that is the cost).
    const UN = require(path.join(OUT, 'starfieldplus/universe.js'));
    const dots = () => {
      const was = UN.pointOnEllipse;
      let n = 0;
      UN.pointOnEllipse = (...args) => {
        n += 1;
        return was(...args);
      };
      draw(omega, valuesOf({ orbits: 100, moons: true, manmade: true }));
      UN.pointOnEllipse = was;
      return n;
    };
    // AFTERGLOW alone: a bright sky kept from a moment ago, and this instant's drawing laid over what is left of it.
    const glowing = valuesOf({ afterglow: 20 });
    const tail = () => {
      omega.glow = new Float32Array(SW * SH * 3).fill(255);
      omega.glowBase = null;
      omega.glowAt = omega.clock - 4 / 60;
      const with_ = draw(omega, glowing);
      const kept = omega.glow !== null;
      omega.glow = null;
      omega.glowBase = null;
      const plain = draw(omega, still);
      return { apart: apart(with_, plain), kept };
    };
    const rows = [1.2, 1.15, 1.14, 1.13, 1.12, 1.11, 1.103, 1.0999, 1.08].map((to) => {
      const away = stand(to);
      // The same lines, were they never to fade.
      const low = ST.NEAR_GROUND;
      const was = { ...low };
      Object.assign(low, { from: 0.5, gone: 0.4 });
      const whole = lines();
      Object.assign(low, was);
      return { to, away, whole, lines: lines(), rings: rings(), dots: dots(), ...tail() };
    });
    const at = (to) => rows.find((row) => row.to === to);
    ok(rows.every((row) => row.away !== null && Math.abs(row.away - row.to) < 1e-3), `NEAR THE GROUND: the camera stands where it is put (${rows.map((row) => row.away?.toFixed(3)).join(', ')})`);
    ok(at(1.2).dots > 100 && at(1.2).apart > 1e6 && at(1.2).kept, `NEAR THE GROUND: at 1.2 radii the orbits and the glow are there (${at(1.2).dots} dots, ${at(1.2).apart})`);
    ok([1.0999, 1.08].every((to) => at(to).dots === 0 && at(to).lines === 0 && at(to).rings === 0 && at(to).apart === 0 && !at(to).kept), `NEAR THE GROUND: at 1.1 radii and under no orbit, no ring and no glow, and none kept (${[1.0999, 1.08].map((to) => [at(to).dots, at(to).lines, at(to).rings, at(to).apart, at(to).kept].join('/')).join(', ')})`);
    const fading = rows.slice(1, 8).map((row) => row.apart);
    ok(fading.every((v, n) => n === 0 || v < fading[n - 1] || v === 0) && at(1.103).apart < at(1.15).apart * 0.2 && at(1.103).whole > 1000 && at(1.103).lines < at(1.103).whole * 0.25, `NEAR THE GROUND: nothing pops: the glow goes as you come down (${fading.join(', ')}), the orbits (${at(1.103).lines} of ${at(1.103).whole} at 1.103)`);
    ok(Math.abs(at(1.2).apart - at(1.15).apart) < at(1.2).apart * 0.2, `NEAR THE GROUND: whole at 1.15 and over (${at(1.2).apart}, ${at(1.15).apart})`);
    lowLine = rows.map((row) => `${row.to}: ${row.dots}/${row.lines}/${row.rings}/${row.apart}`).join('; ');
  }

  // H3, input while it holds the view.
  const c = () => omega.visit.terrain.c;
  const vec = (v) => Array.from(v).map((x) => x.toFixed(6)).join(',');
  const yawWas = omega.visit.yaw;
  const gWas = vec(c().gAim);
  engine.action(omega, 'right', still, env);
  ok(vec(c().gAim) !== gWas && omega.visit.yaw === yawWas, 'TERRAIN H3: an arrow pans the ground under the terrain camera (the orbit\'s turn untouched)');
  for (let m = 0; m < 60; m += 1) engine.step(omega, still, env);
  // A press on the ground grabs it; a drag moves it; let go, nothing held.
  const at = (x, y, down) => ({ ...env, pointer: { x, y, down } });
  engine.press(omega, SW / 2, SH * 0.8, still, at(SW / 2, SH * 0.8, true), false);
  const grabbed = c().held !== null;
  const gBefore = vec(c().gAim);
  for (let m = 0; m < 10; m += 1) engine.step(omega, still, at(SW / 2 + m * 3, SH * 0.8, true));
  const dragged = vec(c().gAim) !== gBefore;
  engine.step(omega, still, at(SW / 2 + 30, SH * 0.8, false));
  ok(grabbed && dragged && c().held === null && omega.pending === null, `TERRAIN H3: a press grabs the ground, a drag moves it, letting go holds nothing (and is no click: still ${omega.visit === null ? 'gone' : 'following'})`);
  ok(omega.visit !== null && ST.terrainAway(omega) !== null, 'TERRAIN H3: a press and let go on the ground leave nothing (no click that leaves)');
  // SHIFT turns: the heading moves, nothing grabbed.
  const tBefore = vec(c().tAim);
  engine.press(omega, SW / 2, SH / 2, still, at(SW / 2, SH / 2, true), true);
  for (let m = 0; m < 10; m += 1) engine.step(omega, still, at(SW / 2 + m * 4, SH / 2, true));
  const turned = vec(c().tAim) !== tBefore;
  const heldWhileTurning = c().held !== null;
  engine.step(omega, still, at(SW / 2 + 40, SH / 2, false));
  ok(turned && !heldWhileTurning, 'TERRAIN H3: SHIFT and a drag turn the view, holding no ground (no right button reaches a background: the coordinator\'s 3a)');
  const lhWas = c().lhAim;
  engine.action(omega, 'wheel-out', still, env);
  ok(c().lhAim > lhWas, 'TERRAIN H3: the wheel out raises it');
  // ESC climbs back to the hand-over, and the orbit takes the view at CAMERA_FROM; the next ESC leaves.
  engine.action(omega, 'wide', still, env);
  let climbSteps = 0;
  for (; climbSteps < 1200 && ST.terrainAway(omega) !== null; climbSteps += 1) engine.step(omega, still, env);
  const outAt = omega.visit === null ? NaN : awayD(omega, a.k, a.p);
  ok(omega.visit !== null && ST.terrainAway(omega) === null && Math.abs(outAt - T.CAMERA_FROM) < 0.05, `TERRAIN H2: ESC climbs back, and the orbit takes the view at CAMERA_FROM (${outAt.toFixed(3)} radii, ${climbSteps} steps)`);
  for (let m = 0; m < 30; m += 1) engine.step(omega, still, env);
  ok(ST.terrainAway(omega) === null && omega.visit !== null, 'TERRAIN H2: out at CAMERA_FROM it stays the orbit\'s (no hand-over back without the wheel)');
  engine.action(omega, 'wide', still, env);
  ok(omega.visit === null, 'TERRAIN H2: then ESC leaves the visit');
  terrainLine = `hand-over at ${handAway.toFixed(3)} radii after ${notches} notches, the pose exact, ${outline} cells of outline and ${handDiff} of colour apart from the orbit at the same moment; stages ${JSON.stringify(lowerDrawn)}; near the ground ${lowLine}; out again in ${climbSteps} steps`;
}

// ------------------------------------------------------------------ the ESC climb remembered (features.terrain only)
// CYCLICAL's drive: hide and show every window, then two ESCs from the air did not leave. SKYLINE follows the bare patch of
// desk, which eases after the windows move: a climb is remembered with features.terrain; STARFIELDPLUS keeps its ESC.
let escLine = '';
{
  const giant = (_, k, i, planet) => planet.radius > 0.55 && C.airOf(planet.radius, planet.tone) > 0;
  const shown = { ...env, solids: [{ x0: 0, y0: 0, x1: Math.floor(SW * 0.62), y1: SH }] };
  const run = (terrain, order) => {
    const v = follow(giant);
    const s = v.s;
    s.features.terrain = terrain;
    const [first, second] = order === 'grow' ? [shown, env] : [env, shown];
    for (let n = 0; n < 200; n += 1) engine.step(s, still, first);
    for (let n = 0; n < 90; n += 1) {
      engine.action(s, 'zoom-in', still, first);
      for (let m = 0; m < 6; m += 1) engine.step(s, still, first);
    }
    const inAir = s.visit !== null && awayD(s, v.k, v.p) < ST.SKYLINE * 0.99;
    // The windows go (or come back): the patch of desk eases toward its new size; two ESCs a few frames apart.
    engine.step(s, still, second);
    engine.action(s, 'wide', still, second);
    for (let m = 0; m < 4; m += 1) engine.step(s, still, second);
    engine.action(s, 'wide', still, second);
    return { inAir, left: s.visit === null };
  };
  const results = {};
  for (const order of ['grow', 'shrink']) for (const terrain of [false, true]) results[`${terrain ? 'omega' : 'frozen'}-${order}`] = run(terrain, order);
  ok(Object.values(results).every((one) => one.inAir), 'ESC: each run down in the air first');
  ok(results['omega-grow'].left && results['omega-shrink'].left, `ESC: with features.terrain, two ESCs from the air leave however the windows just moved (${JSON.stringify(results)})`);
  ok(!results['frozen-grow'].left && results['frozen-shrink'].left, `ESC: STARFIELDPLUS (frozen) as ever: the patch growing, the second ESC climbs again; shrinking, it leaves (${JSON.stringify(results)})`);
  escLine = JSON.stringify(results);
}

console.log(`ok: ${passed} assertions (DESCENT push 1: ${planets} planets and ${moons} moons in 320 systems; the five odd systems ${odds.map((o) => `${o.kind} ${o.system}`).join(', ')}; print ${digest}. Push 3: ${builders} worlds with air, ${satellites} satellites, ${stations} stations; rails ${railDigest}. Push 4: ${airLine}. Push 5: ${weatherLine}. Push 6: ${skyLine}. Push 7a: ${groundLine}. SKY SOUND: ${soundLine}; ${terraSoundLine}. TERRAIN H2-H4: ${terrainLine}; ${terrainAsideLine}. ESC: ${escLine})`);
