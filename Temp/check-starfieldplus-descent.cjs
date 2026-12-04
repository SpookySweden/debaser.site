/*
 * R1204-02 STARFIELD DESCENT push 1, the groundwork (SPEC-starfield-descent.md; Luke, 2026-12-04: "Groundwork only",
 * "Data + odd systems and then a system editor.", "Five, more variety", "Plan is right"): every body of the 320 systems gets
 * its data (kind, what it goes round, its orbit layer, air, rings, spin, axis, distance from its sun), from a seed stream of
 * its own, and five hand-set odd systems sit among the first 220 (the default shown). Nothing on screen changes: the sky
 * never reads it yet, and Temp/check-starfieldplus.cjs's pinned prints hold it to that.
 *
 *   npx tsc app/lib/backdrops/starfieldplus/bodies.ts app/lib/backdrops/starfieldplus/def.ts --outDir Temp/starfieldplus-descent-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, 'starfieldplus-descent-out', 'backdrops');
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

// ------------------------------------------------------------------ nothing on screen changes
const sim = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts'), 'utf8');
ok(!/from '\.\/bodies'/.test(sim), 'the sky does not read the groundwork yet (push 1 shows nothing: the pinned prints in check-starfieldplus.cjs hold the dots)');

console.log(`ok: ${passed} assertions (DESCENT push 1: ${planets} planets and ${moons} moons in 320 systems; the five odd systems ${odds.map((o) => `${o.kind} ${o.system}`).join(', ')}; print ${digest})`);
