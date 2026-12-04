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
 *   npx tsc app/lib/backdrops/starfieldplus/bodies.ts app/lib/backdrops/starfieldplus/layers.ts app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/starfieldplus-descent-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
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
    ok(body.axis === (((planet.tone * 53.3) % 1) - 0.5) * 0.9, `${body.id}: its axis tipped as drawn`);
    ok(planet.radius > 0.36 ? body.kind === 'gas' : body.kind === 'rocky' || body.kind === 'metal', `${body.id}: banded worlds are gas, the small ones rocky or metal (${body.kind})`);
    ok(Math.abs(body.starDistance - planet.a) < 1e-12, `${body.id}: its distance from its sun is its orbit's`);
    ok(body.spin > 0 && body.spin < 1, `${body.id}: it turns (${body.spin.toFixed(3)} a second)`);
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
const PINNED = 'e83dec5831fe8231';
ok(digest === PINNED, `the groundwork's print is pinned (${digest})`);

// ================================================================== PUSH 3: THE ORBIT LAYERS
const L = require(path.join(OUT, 'starfieldplus/layers.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const K = require(path.join(OUT, 'knobs.js'));
const E = require(path.join(OUT, 'engine.js'));
const DEF = D.STARFIELD_PLUS_DEF;
const sim = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts'), 'utf8');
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

console.log(`ok: ${passed} assertions (DESCENT push 1: ${planets} planets and ${moons} moons in 320 systems; the five odd systems ${odds.map((o) => `${o.kind} ${o.system}`).join(', ')}; print ${digest}. Push 3: ${builders} worlds with air, ${satellites} satellites, ${stations} stations; rails ${railDigest})`);
