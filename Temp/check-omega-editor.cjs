/*
 * THE EDITOR (OMEGA's EDIT card, BODY EDITOR B8): UNDO, COPY and PASTE, in a galaxy stepped as a page steps it.
 *   RAILS    edits that keep a system on its rails, each taken back: every number of it is the one of before, to the last bit
 *   LOOSE    an edit that sets a system loose, taken back: on its rails again, as made; with the bodies moved on meanwhile
 *   NUMBERS  edits of a body that is loose already, taken back one by one: its own numbers, its look and its speed; a moon taken away comes back, held, one added goes
 *   DRAG     a slider dragged is one step; twenty steps are kept; RESET still goes all the way after an undo, and leaves nothing to undo
 *   PASTE    a body made another: its card reads the same, its orbit stays; one undo takes all of it back; a sun can't be made of rock
 *   HOST     a world set going round a heavier one: it stays round that one, its moons with it and the others on their orbits; without its rail gravity alone keeps it; its line in the picture holds still; saved and loaded, taken back, sent home, its host removed
 *   SCENE    a galaxy with every kind of edit in it, saved and loaded: on a page opened afresh, over what was set since, and twice over, it is the one saved, to the last bit, goes on as it does, and RESET goes back to the universe's own
 *   GONE     a step on a body swallowed since is passed over
 *   ONE FREE an edit that sets one body loose: the rest of its system goes on round its sun on its own orbits, to a hair, and the card says so; its moons stay with it; a heavy body dropped among them, and they let go
 *   AHEAD    the path shown before a number is kept: nothing of the sky changes for it; kept, the body goes where it said, falls into what it said, at the second it said
 *   POINTER  the crash drawn as a red cross where it is in the picture; out of it, or behind the camera, red arrowheads at the edge, on its side, pointing there
 *   KEYS     [ STOP ], [ LET LOOSE ], [ REMOVE ], [ BLOW UP ], on rails and off them, each taken back
 * node Temp/check-omega-editor.cjs [--claims SCENE,GONE: these alone, without the plants; each claim stands by itself] [--part 1/3: that share of the plants]
 * (A planted fault is run against the claims that have to catch it, and no others.)
 */
'use strict';
const assert = require('node:assert/strict');
const L = require('./THE-VIEW/load.cjs');
const PLANTS = {
  'undo skips looks': ['edits.ts', '      putIn(airs, w.planet, w.air);\n      putIn(bands, w.planet, w.band);\n    }\n    for (const b of all) {\n      Object.assign(b.body, { spin', '    }\n    for (const b of all) {\n      Object.assign(b.body, { spin', /RAILS/],
  'the rails stay': ['edits.ts', '    for (const { target, was } of fields) Object.assign(target, was);', '', /RAILS/],
  'loose stays loose': ['edit-live.ts', '      if (to.taken) putOnRails(to, galaxy);', '', /LOOSE/],
  'its weight stays': ['edit-live.ts', '        Object.assign(f, { kind: o.kind, m: o.m, r: o.r, heat: o.heat });', '        Object.assign(f, { kind: o.kind, r: o.r, heat: o.heat });', /NUMBERS/],
  'the moon is let go': ['edit-live.ts', '          if (o.held) linkMoon(', '          if (o.held && false) linkMoon(', /NUMBERS/],
  'each notch a step': ['edit-live.ts', ' && now - last.at < UNDO.same', ' && false', /DRAG/],
  'what was held is forgotten': ['edit-model.ts', '    for (const [id, one] of was.held) held.set(id, one);', '', /RAILS|DRAG|PASTE/],
  'heavy before big': ['edit-model.ts', "  for (let n = 0; n < 4 && (differs(", "  for (let n = 4; n < 4 && (differs(", /PASTE/],
  'all of them free': ['edit-live.ts', '  keepOrbits(live);\n  live.taken = true;', '  live.taken = true;', /ONE FREE/],
  'kept worlds meet': ['powers.ts', '      if (onRailsWith(a, b) || onRailsWith(b, a)) continue;\n', '', /ONE FREE/],
  'a grain is a blow': ['keep-rails.ts', 'export const HIT = 0.1;', 'export const HIT = 0;', /ONE FREE/],
  'a grown sun loses them': ['keep-rails.ts', '      if (orbit === null && (at', '      if (orbit === null || (at', /ONE FREE/],
  'nothing lets go': ['keep-rails.ts', ' || torn(sb, f, round)', '', /ONE FREE/],
  'time stands still': ['keep-rails.ts', '(f.railAt as number) + h;', '(f.railAt as number);', /ONE FREE/],
  'the path forgets the others': ['edit-ahead.ts', '      if (d2 < o.r * o.r) hit = o.b;', '', /AHEAD/],
  'the path falls slower': ['edit-ahead.ts', '  const mu = G * ((moon', '  const mu = 0.8 * G * ((moon', /AHEAD/],
  'no pointer to it': ['edit-ahead.ts', '  if (way !== null) {', '  if (way !== null && false) {', /POINTER/],
  'it is under the card': ['edit-ahead.ts', "  return box !== null && x >", "  return false && box !== null && x >", /POINTER/],
  'it points away': ['edit-ahead.ts', '{ x: right / long, y: down / long }', '{ x: -right / long, y: -down / long }', /POINTER/],
  'a try is done': ['edit-live.ts', '  live.trying = { key, value, es,', '  editLive(live, galaxy, key, value); live.trying = { key, value, es,', /AHEAD/],
  'the blown sun keeps its worlds': ['edit-model.ts', 'export const NOVA_KICK = 7;', 'export const NOVA_KICK = 0;', /KEYS/],
  'what is removed stays away': ['edit-live.ts', '        if (away.includes(one) && p !== undefined) {', '        if (false) {', /NUMBERS|KEYS/],
  'its moons stay behind': ['edit-live.ts', "    if (key === 'circles' && b.parent === live.id &&", "    if (key === 'nothing' && b.parent === live.id &&", /HOST/],
  'its host lets it fall': ['edit-live.ts', "  if (host?.kind === PLANET) linkMoon(", "  if (false) linkMoon(", /HOST/],
  'its line goes wild': ['loose.ts', '    if (host !== undefined) writeRail(w.planet,', '    if (false) writeRail(w.planet,', /HOST/],
  'set too near': ['edit-model.ts', '=> 1.2 * (reachesTo(state, host) + reachesTo(state, b));', '=> 0.3 * (reachesTo(state, host) + reachesTo(state, b));', /HOST/],
  'a loaded one is its sun\'s': ['edit-live.ts', "    const parent = b.role === 'planet' ? roundOf(live, f, b) : b.parent;", '    const parent = b.parent;', /HOST/],
  'it goes with its host': ['edit-model.ts', '        one.parent = sun.id;\n', '', /HOST/],
  'rails are not saved': ['scene-live.ts', '    edits,\n    books,\n  };', '    books,\n  };', /SCENE/],
  'the book is not saved': ['scene-live.ts', '    edits,\n    books,\n  };', '    edits,\n  };', /SCENE/],
  'loaded worlds all loose': ['scene-live.ts', '    if (round !== null) railIn(f, raw.rail, round);', '', /SCENE/],
  'what was set since stays': ['scene-live.ts', '    resetLooks(systems);\n', '', /SCENE/],
  'the edit is taken for made': ['scene-live.ts', ' readMade(systems, all, k);', ' void all;', /SCENE/],
  'saved off its rails': ['loose.ts', "  for (const k of [...(state.sb.loose?.keys() ?? [])]) dropLoose(state, k);\n  for (const one of looked.get(state.sb)?.values() ?? []) {", "  for (const one of looked.get(state.sb)?.values() ?? []) {", /SCENE/],
  'a moon keeps its spin': ['edits.ts', "    keep(systems, k, body, ['spin', 'axis']);\n", '', /SCENE/],
  'its turning is thrown': ['turns.ts', '  else turnedOn.set(body, turn.on);', '', /SCENE/],
  'a loose look is lost': ['scene-live.ts', '    if (raw.look !== undefined) f.look = readLook(raw.look);', '', /SCENE/],
  'a dead body is asked': ['edit-live.ts', '    there: (to) => to.taken && (to.bound.has(id) || away.includes(id)),', '    there: () => true,', /GONE/],
};
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
/** `want`: which claims (by name); none: all of them. */
function run(plant, want = plant?.[3]) {
  let hit = plant === undefined;
  const own = L.engine(plant === undefined ? null : (file, source) => {
    if (!file.replace(/\\/g, '/').endsWith(`/${plant[0]}`) || source.split(plant[1]).length !== 2) return source;
    hit = true;
    return source.replace(plant[1], () => plant[2]);
  });
  const at = (name) => own.lib(`${name}.ts`);
  const [E, EL, O, GX, P, ST, LY, ML] = ['cyclical/edit-model', 'cyclical/edit-live', 'cyclical/dive', 'cyclical/galaxies', 'starfieldplus/powers', 'starfieldplus/sim', 'starfieldplus/layers', 'cyclical/moon-links'].map(at);
  assert.ok(hit, 'the plant has lost its line');
  let clock = 0;
  EL.UNDO.now = () => clock;
  const env = { w: 120, h: 80, pointer: null, solids: [], random: () => 0.5, ground: 0, still: true };
  const v = own.values({ time: 1 });
  const sky = O.galaxyOf(GX.HOME_SEED, env);
  const asMade = JSON.stringify(sky.systems);
  const madeList = at('starfieldplus/layers').bodiesOf(sky.systems).map((one) => JSON.stringify(one));
  const bodies = LY.bodiesOf(sky.systems);
  const step = (n) => { for (let i = 0; i < n; i += 1) ST.stepStars(sky, v, env); };
  step(3);
  const openOn = (k, id) => ({ k, id, es: E.makeEditState(sky.systems, bodies, k, ST.simTime(sky)), taken: false, bound: new Map(), was: null, version: 1, sent: 0, since: 0, hold: null });
  const sent = (live) => { live.version += 1; return EL.cardLive(live, sky); };
  const row = (live, key) => sent(live).card.rows.find((r) => r.key === key);
  const set = (live, key, value) => { clock += 5000; EL.editLive(live, sky, key, value); };
  // (And what an edit keeps beside them: the air and the bands a world is drawn with, its TYPE and MASS as set.)
  const ED = at('starfieldplus/edits');
  const numbers = (k) => JSON.stringify([sky.systems[k], bodies[k], sky.systems[k].planets.map((planet) => [ED.skyAir(planet), ED.isBanded(planet)]), bodies[k].bodies.map((b) => [ED.lookType(b), ED.lookMass(b)])]);
  const marks = (live) => sent(live).card.rows.filter((r) => r.changed || r.held).map((r) => `${r.key}${r.held ? ' held' : ''}`).join();
  const one = (k) => bodies[k].suns.length === 1;
  const all = (want) => sky.systems.flatMap((s, k) => (one(k) ? s.planets.map((_, p) => ({ k, p, b: bodies[k].bodies.find((b) => b.id === `s${k}p${p}`) })) : [])).filter(({ k, p, b }) => b !== undefined && want(b, sky.systems[k].planets[p], k));
  const said = [];
  const claim = (name, f) => { said.push(`ok   ${name}: ${f()}`); };
  const named = (name, f) => { if (want !== undefined && !want.test(name)) return; try { claim(name, f); } catch (error) { throw new Error(`${name}: ${error.message.split('\n').slice(0, 3).join(' ')}`); } };

  // (One of each system: what is done to one is not seen in another.)
  const airy = all((b, planet) => b.kind === 'rocky' && b.air > 0 && planet.moons.length > 0).filter((a, n, list) => list.findIndex((c) => c.k === a.k) === n);
  assert.ok(airy.length >= 12, `${airy.length} rocky worlds with air and a moon`);
  named('RAILS', () => {
    const { k, p } = airy[0];
    const live = openOn(k, `s${k}p${p}`);
    const states = [];
    const edits = [['radius', () => row(live, 'radius').value * 1.05], ['air', () => 3], ['spin', () => 7], ['type', () => 'ice'], ['axis', () => 31], ['distance', () => row(live, 'distance').value * 1.04], ['mass', () => row(live, 'mass').value * 1.02], ['air', () => 9]];
    for (const [key, value] of edits) {
      // (What is held is no step, and goes back with the one before it.)
      if (key === 'mass') set(live, 'hold', 'radius');
      states.push([numbers(k), key === 'mass' ? null : marks(live)]);
      set(live, key, value());
      assert.notEqual(numbers(k), states[states.length - 1][0], `${key} changes something`);
      assert.ok(!live.taken, `${key} keeps the rails`);
      step(2);
    }
    for (const [n, [was, marked]] of states.reverse().entries()) {
      const { undo } = sent(live);
      assert.ok(undo !== undefined && undo.includes(sent(live).card.name), `says what it takes back: ${undo}`);
      EL.undoLive(live, sky);
      assert.equal(sent(live).said, `${undo} PUT BACK`, 'and says what it did');
      assert.equal(numbers(k), was, `${edits[edits.length - 1 - n][0]} taken back`);
      if (marked !== null) assert.equal(marks(live), marked, `${edits[edits.length - 1 - n][0]}: what the card marks`);
      step(1);
    }
    assert.equal(sent(live).undo, undefined, 'nothing left');
    return `${edits.length} edits and as many undos on ${live.id}, every number as before`;
  });
  named('LOOSE', () => {
    const { k, p } = airy[1];
    const made = numbers(k);
    const live = openOn(k, `s${k}p${p}`);
    set(live, 'axis', 12);
    const tipped = numbers(k);
    set(live, 'type', 'hole');
    assert.ok(live.taken && sky.sb.how[k] === P.GONE, 'a hole takes the system off its rails');
    step(90);
    EL.undoLive(live, sky);
    assert.ok(!live.taken && sky.sb.how[k] === P.WHOLE, 'on its rails again');
    step(2);
    assert.equal(numbers(k), tipped, 'as it was before that, the axis as set');
    assert.ok(!sky.sb.free.some((f) => f.alive && f.part?.k === k), 'no loose body left');
    EL.undoLive(live, sky);
    assert.equal(numbers(k), made, 'as made');
    return `${live.id} made a hole, a second and a half on, taken back`;
  });
  named('NUMBERS', () => {
    const { k, p } = airy[2];
    const id = `s${k}p${p}`;
    const live = openOn(k, `s${k}`);
    set(live, 'type', 'dwarf');
    assert.ok(live.taken, 'loose');
    live.id = id;
    step(5);
    const f = () => live.bound.get(id);
    const own = () => JSON.stringify([f().kind, f().m, f().r, f().heat, f().look ?? null]);
    const states = [];
    for (const [key, value] of [['mass', () => row(live, 'mass').value * 1.1], ['air', () => 11], ['type', () => 'metal'], ['radius', () => row(live, 'radius').value * 1.2]]) {
      states.push(own());
      set(live, key, value());
      assert.notEqual(own(), states[states.length - 1], `${key} changes something`);
      step(1);
    }
    for (const was of states.reverse()) { EL.undoLive(live, sky); assert.equal(own(), was); step(1); }
    const sun = live.bound.get(`s${k}`);
    const speed = () => Math.hypot(f().vx - sun.vx, f().vy - sun.vy, f().vz - sun.vz);
    const before = speed();
    set(live, 'speed', row(live, 'speed').value * 1.3);
    assert.ok(Math.abs(speed() / before - 1.3) < 0.01, 'a third faster');
    step(4);
    EL.undoLive(live, sky);
    assert.ok(Math.abs(speed() / before - 1) < 1e-9, 'as fast as it was');
    const moons = () => [...live.bound.entries()].filter(([name, g]) => name.startsWith(`${id}m`) && g.alive);
    const many = moons().length;
    assert.ok(many > 0, 'it has moons');
    const held = moons().filter(([, g]) => ML.moonLinkOf(g) !== undefined).length;
    set(live, 'moons', row(live, 'moons').value - 1);
    assert.equal(moons().length, many - 1, 'one less');
    step(3);
    EL.undoLive(live, sky);
    assert.equal(moons().length, many, 'back again');
    assert.equal(moons().filter(([, g]) => ML.moonLinkOf(g) !== undefined).length, held, 'and held by its world');
    set(live, 'moons', row(live, 'moons').value + 1);
    const more = live.bound.size;
    EL.undoLive(live, sky);
    assert.equal(live.bound.size, more - 1, 'one added goes');
    assert.equal(sent(live).undo.startsWith('TYPE'), true, 'the sun next');
    EL.undoLive(live, sky);
    assert.ok(!live.taken && live.id === `s${k}`, 'the whole system back, the card on the sun');
    return `${id}: its own numbers after 4 edits, its speed, a moon taken away and one added`;
  });
  named('DRAG', () => {
    const { k, p } = airy[3];
    const made = numbers(k);
    const live = openOn(k, `s${k}p${p}`);
    set(live, 'hold', 'radius');
    const from = row(live, 'mass').value;
    clock += 5000;
    for (let n = 1; n <= 30; n += 1) { clock += 16; EL.editLive(live, sky, 'mass', from * (1 + n / 300)); }
    clock += 400;
    EL.editLive(live, sky, 'mass', from * 1.12);
    EL.undoLive(live, sky);
    assert.equal(numbers(k), made, 'one undo takes the whole drag back');
    assert.equal(sent(live).undo, undefined, 'one step');
    assert.equal(row(live, 'radius').held, true, 'SIZE still held');
    for (let n = 0; n < 26; n += 1) set(live, 'axis', n + 1);
    let many = 0;
    for (; sent(live).undo !== undefined; many += 1) EL.undoLive(live, sky);
    assert.equal(many, 20, 'twenty steps');
    assert.equal(Math.round(row(live, 'axis').value), 6, 'and no further');
    EL.resetLive(live, sky);
    assert.equal(numbers(k), made, 'RESET goes all the way');
    set(live, 'axis', 3);
    EL.resetLive(live, sky);
    assert.equal(sent(live).undo, undefined, 'nothing to undo after RESET');
    return '31 notches one step; 26 edits, 20 kept';
  });
  named('PASTE', () => {
    const gas = all((b) => b.kind === 'gas')[0];
    const from = openOn(gas.k, `s${gas.k}p${gas.p}`);
    EL.copyLive(from, sky);
    const { k, p } = airy.find((a) => a.k !== gas.k && ![airy[0].k, airy[1].k, airy[2].k, airy[3].k].includes(a.k));
    const live = openOn(k, `s${k}p${p}`);
    const made = numbers(k);
    const card = sent(live);
    assert.equal(card.copied, sent(from).card.name, 'says what was copied');
    assert.equal(card.fits, true);
    const orbit = ['distance', 'stretch', 'tilt'].map((key) => row(live, key).value);
    clock += 5000;
    EL.pasteLive(live, sky);
    step(1);
    for (const key of ['type', 'mass', 'radius', 'density', 'spin', 'axis', 'gravity', 'rings']) {
      const [a, b] = [row(live, key), row(from, key)];
      if (b === undefined || a === undefined) continue;
      assert.ok(a.text === b.text || Math.abs(a.value - b.value) <= 1e-5 * Math.abs(b.value), `${key}: ${a.text} for ${b.text}`);
    }
    ['distance', 'stretch', 'tilt'].forEach((key, n) => assert.ok(Math.abs(row(live, key).value - orbit[n]) < 0.02 * Math.max(1, orbit[n]), `${key} stays`));
    EL.undoLive(live, sky);
    step(1);
    assert.equal(numbers(k), made, 'one undo, as made');
    const sun = openOn(k, `s${k}`);
    EL.copyLive(live, sky);
    assert.equal(sent(sun).fits, false, 'a sun of rock: no');
    const kept = numbers(k);
    EL.pasteLive(sun, sky);
    assert.equal(numbers(k), kept, 'and nothing happens');
    const suns = sky.systems.map((s, j) => ({ s, j })).filter(({ j }) => one(j) && sky.sb.how[j] === P.WHOLE);
    const hot = suns.reduce((a, b) => (b.s.mass > a.s.mass ? b : a));
    const other = openOn(hot.j, `s${hot.j}`);
    EL.copyLive(other, sky);
    clock += 5000;
    EL.pasteLive(sun, sky);
    for (const key of ['type', 'mass', 'radius', 'kelvin', 'class']) assert.ok(row(sun, key).text === row(other, key).text, `sun's ${key}: ${row(sun, key).text} for ${row(other, key).text}`);
    EL.undoLive(sun, sky);
    step(1);
    assert.equal(numbers(k), made, "the sun's paste taken back");
    return `a gas world on ${live.id}, a sun of ${row(other, 'mass').text} SUNS on s${k}, each taken back in one`;
  });
  named('ONE FREE', () => {
    const at3 = own.lib('starfieldplus/universe.ts').placeOnOrbit;
    const many = airy.filter((a) => sky.sb.how[a.k] === P.WHOLE && sky.systems[a.k].planets.length >= 4);
    const { k, p } = many[0];
    const id = `s${k}p${p}`;
    const rails = sky.systems[k].planets.map((planet) => ({ ...planet }));
    const moons = sky.systems[k].planets[p].moons.length;
    const live = openOn(k, id);
    set(live, 'speed', 400);
    assert.ok(live.taken, 'too fast for any orbit: its system is off its rails');
    const off = () => {
      const sun = live.bound.get(`s${k}`);
      let most = 0;
      rails.forEach((rail, q) => {
        const f = live.bound.get(`s${k}p${q}`);
        if (q === p || f === undefined || !f.alive) return;
        const want = at3(rail, ST.orbitTime(sky, k), { x: 0, y: 0, z: 0 });
        most = Math.max(most, Math.hypot(f.x - sun.x - want.x, f.y - sun.y - want.y, f.z - sun.z - want.z) / rail.a);
      });
      return most;
    };
    const kept = () => rails.filter((_, q) => live.bound.get(`s${k}p${q}`)?.rail !== undefined).length;
    assert.equal(kept(), rails.length - 1, 'every other world is kept');
    const gap = () => { const [f, sun] = [live.bound.get(id), live.bound.get(`s${k}`)]; return Math.hypot(f.x - sun.x, f.y - sun.y, f.z - sun.z); };
    const from = gap();
    step(600);
    const drift = off();
    assert.equal(kept(), rails.length - 1, 'ten seconds on, all of the others are still there and kept');
    assert.ok(drift < 1e-3, `ten seconds on, the others are where their orbits have them (${drift.toExponential(1)} of their orbit off)`);
    assert.ok(gap() > from * 1.2 || !live.bound.get(id).alive, 'and the one goes its own way');
    const line = (q) => { live.id = `s${k}p${q}`; return sent(live).card.loose; };
    assert.equal(line(p), true, 'its card says LOOSE');
    const other = rails.findIndex((_, q) => q !== p && live.bound.get(`s${k}p${q}`)?.alive);
    assert.equal(line(other), false, "another's does not");
    live.id = id;
    const near = [...live.bound.entries()].filter(([name, f]) => name.startsWith(`${id}m`) && f.alive).length;
    assert.ok(near >= Math.min(1, moons), `its moons go with it (${near} of ${moons})`);
    // The sun grows by a fifth: each goes on from where it is, as fast as it is.
    const sun = live.bound.get(`s${k}`);
    const places = () => rails.map((_, q) => live.bound.get(`s${k}p${q}`)).map((f, q) => (q === p ? null : [f.x - sun.x, f.y - sun.y, f.z - sun.z, f.vx - sun.vx, f.vy - sun.vy, f.vz - sun.vz]));
    const other0 = rails.findIndex((_, q) => q !== p);
    const [was, weighed] = [places(), sun.m];
    sun.m *= 1.2;
    step(1);
    places().forEach((now, q) => { if (now !== null) assert.ok(Math.hypot(now[0] - was[q][0], now[1] - was[q][1], now[2] - was[q][2]) < 3 * Math.hypot(...was[q].slice(3)) / 60 + 1e-9, `world ${q} does not leap`); });
    assert.equal(kept(), rails.length - 1, 'a sun that grows keeps its worlds');
    sun.m = weighed;
    step(1);
    // One swells till it touches its sun and the others, and the sun till it reaches past the nearest orbit as it grows: on their rails nothing meets, and nobody lets go.
    const [swells, wide, broad] = [live.bound.get(`s${k}p${other0}`), live.bound.get(`s${k}p${other0}`).r, sun.r];
    swells.r = Math.hypot(swells.x - sun.x, swells.y - sun.y, swells.z - sun.z) * 1.05;
    step(2);
    swells.r = wide;
    assert.equal(kept(), rails.length - 1, 'two kept worlds that touch each other, or their sun, do not meet');
    sun.r = Math.hypot(swells.x - sun.x, swells.y - sun.y, swells.z - sun.z) * 1.05;
    sun.m *= 1.003;
    step(2);
    [sun.r, sun.m] = [broad, weighed];
    step(1);
    assert.equal(kept(), rails.length - 1, 'one whose orbit the grown sun reaches stays on it');
    // In other systems too, where orbits lie close: a world thrown out of each, and ten seconds on every other one is there.
    // (And those six whose nearest world comes nearest to touching its sun.)
    const nearest = (j) => Math.min(...sky.systems[j].planets.map((o) => (o.a * (1 - o.e)) / (sky.systems[j].radius + o.radius)));
    let counted = 0;
    for (const one of airy.filter((a) => sky.sb.how[a.k] === P.WHOLE && a.k !== k && sky.systems[a.k].planets.length >= 3).slice(0, 8).concat(airy.filter((a) => sky.systems[a.k].planets.length >= 3).sort((a, b) => nearest(a.k) - nearest(b.k)).slice(0, 6))) {
      const l = openOn(one.k, `s${one.k}p${one.p}`);
      set(l, 'speed', 400);
      if (!l.taken) continue;
      // (On the way its sun swallows a little something, as suns do.)
      // (One the thrown world runs into is lost by right.)
      const crashes = [];
      const heard = sky.sb.onCrash;
      sky.sb.onCrash = (e) => { crashes.push(e); heard?.(e); };
      step(200);
      l.bound.get(`s${one.k}`).m *= 1.003;
      // (And each world catches grains, one after another.)
      for (let n = 0; n < 40; n += 1) { for (const [name, f] of l.bound) if (/p\d+$/.test(name)) f.m *= 1.002; step(10); }
      sky.sb.onCrash = heard;
      const thrown = l.bound.get(`s${one.k}p${one.p}`);
      const struck = crashes.filter((e) => [e.a.body, e.b.body].includes(thrown) && [e.a.body, e.b.body].some((x) => x?.rail !== undefined || x?.part?.p >= 0 && x !== thrown)).length;
      const there = struck + sky.systems[one.k].planets.filter((_, q) => q !== one.p && l.bound.get(`s${one.k}p${q}`)?.alive && l.bound.get(`s${one.k}p${q}`).rail !== undefined).length;
      assert.ok(there >= sky.systems[one.k].planets.length - 1, `system ${one.k}: ${there} of ${sky.systems[one.k].planets.length - 1} others left; ${crashes.map((e) => `${e.outcome} ${[e.a, e.b].map((x) => `${x.kind}/${x.body?.part?.p ?? 'none'}`).join('+')}`).join(', ')}`);
      counted += there;
      EL.resetLive(l, sky);
      step(1);
    }
    assert.ok(counted >= 12, `${counted} worlds counted`);
    // A sun's worth of hole beside another world.
    const f = live.bound.get(`s${k}p${other}`);
    P.addFree(sky.sb, P.HOLE, { x: f.x + rails[other].a * 0.6, y: f.y + rails[other].a * 0.6, z: f.z }, { x: f.vx, y: f.vy, z: f.vz }, 20, 0.2, 0, 0);
    step(2);
    assert.equal(f.rail, undefined, 'a heavy hole beside it, and it lets go');
    EL.resetLive(live, sky);
    step(2);
    assert.ok(!live.taken && sky.sb.how[k] === P.WHOLE, 'RESET');
    for (const g of sky.sb.free) g.alive = false;
    step(1);
    return `${id} thrown out; ${rails.length - 1} others on their orbits ten seconds on, ${drift.toExponential(1)} off, and all ${counted} in other systems; one lets go beside a hole`;
  });
  named('AHEAD', () => {
    const { k, p } = airy.filter((a) => sky.sb.how[a.k] === P.WHOLE && sky.systems[a.k].planets.length >= 3)[1];
    const id = `s${k}p${p}`;
    const live = openOn(k, id);
    const made = numbers(k);
    const SPEED = row(live, 'speed').value;
    EL.tryLive(live, sky, 'speed', SPEED * 1.1);
    const wide = sent(live);
    assert.match(wide.ahead, /^GOES ONCE ROUND .+ IN .+ (YEARS|DAYS), .+ AU OUT$/, `an orbit: ${wide.ahead}`);
    assert.ok(Math.abs(wide.card.rows.find((r) => r.key === 'speed').value / SPEED - 1.1) < 1e-6, 'the card reads as it would');
    EL.tryLive(live, sky, 'speed', SPEED * 3);
    assert.match(sent(live).ahead, /^LEAVES .+ FOR GOOD$/);
    EL.tryLive(live, sky, 'speed', SPEED * 0.02);
    const said = sent(live).ahead;
    const { ahead } = live.trying;
    const name = E.cardOf(live.es, `s${k}`).name;
    assert.ok(said.startsWith(`FALLS INTO ${name} IN `), said);
    assert.equal(numbers(k), made, 'only shown: nothing of the sky is another');
    assert.ok(!live.taken && sent(live).undo === undefined, 'and nothing to undo');
    // Kept: it falls as it said.
    set(live, 'speed', SPEED * 0.02);
    assert.ok(live.taken && live.trying === undefined);
    const h = 1 / 60;
    let t = 0;
    let most = 0;
    const way = [];
    while (live.bound.get(id)?.alive && t < ahead.seconds * 2) {
      const [f, sun] = [live.bound.get(id), live.bound.get(`s${k}`)];
      way.push([f.x - sun.x, f.y - sun.y, f.z - sun.z]);
      step(1);
      t += h;
    }
    assert.ok(Math.abs(t - ahead.seconds) < 0.03 * ahead.seconds + 2 * h, `it fell in after ${t.toFixed(2)} s, ${ahead.seconds.toFixed(2)} said`);
    const start = Math.hypot(...way[0]);
    for (let n = 0; n < ahead.path.length; n += 3) {
      const q = ahead.path.slice(n, n + 3);
      most = Math.max(most, Math.min(...way.map((a) => Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]))));
    }
    assert.ok(most < 0.05 * start, `its way is the one shown (${(most / start).toFixed(3)} of its start off at the most)`);
    EL.resetLive(live, sky);
    step(2);
    // Aimed at another world: the path ends in it.
    const two = airy.map((a) => a.k).concat([k]).flatMap((j) => sky.systems[j].planets.length < 2 || sky.sb.how[j] !== P.WHOLE ? [] : [j])[0];
    const es = E.makeEditState(sky.systems, bodies, two, ST.simTime(sky));
    const [a, b] = es.bodies.filter((x) => x.role === 'planet');
    const loose = { ...b, loose: true, orbit: null };
    const T = 1.5;
    const to = own.lib('starfieldplus/universe.ts').placeOnOrbit(a.orbit, es.time + T, { x: 0, y: 0, z: 0 });
    Object.assign(loose, { x: to.x * 1.3, y: to.y * 1.3, z: to.z * 1.3 });
    Object.assign(loose, { vx: (to.x - loose.x) / T, vy: (to.y - loose.y) / T, vz: (to.z - loose.z) / T });
    const A = own.lib('cyclical/edit-ahead.ts');
    const big = { ...es, bodies: es.bodies.map((x) => (x.id === b.id ? loose : x.id === a.id ? { ...x, r: Math.hypot(to.x, to.y, to.z) * 0.12 } : x)) };
    const meets = A.aheadOf(big, b.id, () => 1e-3);
    assert.equal(meets.end, 'falls');
    assert.equal(meets.who, a.name, 'and says into whom');
    return `${id}: ${said}; fell in after ${t.toFixed(2)} s where ${ahead.seconds.toFixed(2)} was said, ${(100 * most / start).toFixed(1)} in 100 off its way`;
  });
  named('POINTER', () => {
    const A = own.lib('cyclical/edit-ahead.ts');
    const [w, h] = [160, 100];
    const palette = Object.fromEntries(own.lib('engine.ts').DYES.map((name) => [name, name === 'rose' ? 0xff3060ff : 0xffffffff]));
    const U = own.lib('starfieldplus/universe.ts');
    const was = { ...sky.camera };
    const { aim, visit } = sky;
    sky.aim = { x: 70, y: 46, r: 40 };
    const sun = { x: 0, y: 0, z: 0 };
    /** The red cells of a fall that ends `right`, `up`, `on` from the camera (its own axes). */
    const reds = (right, up, on) => {
      const c = sky.camera;
      const to = (f, r, u) => c[f] + right * c[r[0]] + up * c[u[0]] + on * c[r[1]];
      const end = [to('x', ['rx', 'fx'], ['ux']), to('y', ['ry', 'fy'], ['uy']), to('z', ['rz', 'fz'], ['uz'])];
      const pixels = new Uint32Array(w * h).fill(0xff000000);
      A.drawAhead({ path: [...end, ...end], end: 'falls', who: null, seconds: 1, near: 1, far: 1 }, sun, sky, pixels, palette, w, h);
      const out = [];
      pixels.forEach((ink, n) => { if (ink === palette.rose) out.push([n % w, Math.floor(n / w)]); });
      return out;
    };
    const mid = (cells) => cells.reduce((m, [x, y]) => [m[0] + x / cells.length, m[1] + y / cells.length], [0, 0]);
    U.aimCamera(sky.camera);
    const on = 50;
    const wide = (w / 2 / sky.camera.focal) * on;
    const seen = mid(reds(wide * 0.3, 0, on));
    assert.ok(Math.abs(seen[0] - w / 2 * 1.3) < 3 && Math.abs(seen[1] - h / 2) < 3, `in the picture: the cross is where it is (${seen.map((n) => n.toFixed(0))})`);
    const sides = [];
    for (const [what, right, up, depth, dx, dy] of [['right', 3, 0, on, 1, 0], ['left', -3, 0, on, -1, 0], ['above', 0, 3, on, 0, -1], ['below', 0, -3, on, 0, 1], ['behind, to the right', 1, 0, -on, 1, 0], ['behind, to the left and up', -1, 1, -on, -1, -1]]) {
      const cells = reds(wide * right, wide * up, depth);
      assert.ok(cells.length > 20, `${what}: arrowheads (${cells.length} cells)`);
      const [x, y] = mid(cells);
      const long = Math.hypot(dx, dy);
      const along = ((x - sky.aim.x) * dx + (y - sky.aim.y) * dy) / long;
      const across = ((x - sky.aim.x) * dy - (y - sky.aim.y) * dx) / long;
      assert.ok(along > sky.aim.r * 0.5 && along < sky.aim.r && Math.abs(across) < 3, `${what}: at the edge on that side (${along.toFixed(0)} out, ${across.toFixed(0)} beside)`);
      // (Its tip is the farthest out, and there it is narrowest.)
      const far = cells.map(([a, b]) => [((a - sky.aim.x) * dx + (b - sky.aim.y) * dy) / long, Math.abs((a - sky.aim.x) * dy - (b - sky.aim.y) * dx) / long]).sort((p, q) => q[0] - p[0]);
      assert.ok(Math.max(...far.slice(0, 4).map((c) => c[1])) <= 3 && Math.max(...far.map((c) => c[1])) >= 5, `${what}: it points that way`);
      sides.push(what);
    }
    // The card over the right half, told as the page tells it: nothing red under it, and the way to what lies there or beyond is pointed out beside it.
    const W = own.lib('cyclical/edit-words.ts');
    const card = { x0: 0.5, y0: 0.05, x1: 0.98, y1: 0.75 };
    O.omegaEngine.action({}, W.cardAtAction(card), {}, env);
    assert.deepEqual(A.CARD_OVER.at, card, 'the sky has heard where the card is');
    for (const [what, right] of [['out to the right', 3], ['in the picture, under the card', 0.4]]) {
      const cells = reds(wide * right, 0, on);
      assert.ok(cells.length > 20, `${what}: arrowheads`);
      assert.ok(cells.every(([x]) => x < card.x0 * w), `${what}: none of it under the card`);
      assert.ok(mid(cells)[0] > card.x0 * w - 30, `${what}: beside it`);
    }
    assert.ok(mid(reds(-wide * 0.5, 0, on))[0] < w * 0.3, 'a crash clear of the card keeps its cross');
    O.omegaEngine.action({}, W.cardAtAction(null), {}, env);
    assert.equal(A.CARD_OVER.at, null, 'the card shut');
    Object.assign(sky.camera, was);
    Object.assign(sky, { aim, visit });
    return `a cross in the picture; arrowheads ${sides.join(', ')}`;
  });
  named('KEYS', () => {
    const { k, p } = airy.filter((a) => sky.sb.how[a.k] === P.WHOLE && sky.systems[a.k].planets.length >= 3)[2];
    const id = `s${k}p${p}`;
    const live = openOn(k, id);
    const made = numbers(k);
    const many = sky.systems[k].planets.length;
    const worlds = () => [...live.bound].filter(([name, f]) => /p\d+$/.test(name) && f.alive).length;
    for (const [key, value] of [['round', 'stop'], ['rails', 'loose'], ['end', 'remove'], ['end', 'nova']]) {
      set(live, key, value);
      assert.ok(live.taken, `${value}: off its rails`);
      const f = live.bound.get(id);
      if (key === 'end') {
        assert.ok(f === undefined && worlds() === many - 1, `${value}: gone, the others there`);
        assert.equal(sent(live).card.line, value === 'nova' ? 'GONE · YOU BLEW IT UP' : 'GONE · YOU TOOK IT AWAY');
        assert.ok(EL.leftEmpty(live, sky), 'nothing left to look at there');
      }
      else assert.ok(f.rail === undefined, `${value}: on no orbit`);
      if (value === 'nova') assert.ok(sky.sb.flashes.length > 0, 'with a flash');
      step(20);
      EL.undoLive(live, sky);
      assert.ok(!live.taken && live.id === id, `${value} taken back`);
      step(1);
      assert.equal(numbers(k), made, `${value} taken back: as made`);
    }
    // Off its rails already.
    const other = [...Array(many).keys()].find((q) => q !== p);
    live.id = `s${k}p${other}`;
    set(live, 'rails', 'loose');
    live.id = id;
    const moons = [...live.bound.keys()].filter((name) => name.startsWith(`${id}m`)).length;
    set(live, 'end', 'remove');
    assert.equal(live.bound.has(id), false);
    step(10);
    EL.undoLive(live, sky);
    assert.ok(live.bound.get(id)?.alive && live.bound.get(id).rail !== undefined, 'REMOVE taken back: there, on its orbit');
    assert.equal([...live.bound.keys()].filter((name) => name.startsWith(`${id}m`)).length, moons, 'with its moons');
    EL.undoLive(live, sky);
    assert.equal(numbers(k), made);
    // A sun.
    live.id = `s${k}`;
    const from = E.makeEditState(sky.systems, bodies, k, ST.simTime(sky)).bodies.filter((b) => b.role === 'planet').map((b) => Math.hypot(b.x, b.y, b.z));
    set(live, 'end', 'nova');
    assert.equal(row(live, 'type').text, 'DWARF', 'a white dwarf is left');
    step(120);
    const out = [...live.bound].filter(([name]) => /p\d+$/.test(name)).map(([name, f]) => { const sun = live.bound.get(`s${k}`); return Math.hypot(f.x - sun.x, f.y - sun.y, f.z - sun.z) / from[Number(/p(\d+)$/.exec(name)[1])]; });
    assert.ok(out.length > 0 && out.filter((d) => d > 1.5).length >= out.length * 0.6, `its worlds are thrown out (${out.map((d) => d.toFixed(1)).join(', ')} times as far)`);
    EL.undoLive(live, sky);
    step(1);
    assert.equal(numbers(k), made, 'and all of it taken back');
    return `${id} stopped, let loose, removed and blown up, its sun blown up (worlds ${out.map((d) => d.toFixed(1)).join(', ')} times as far after 2 s), each taken back`;
  });
  named('HOST', () => {
    const SL = at('cyclical/scene-live');
    const place = own.lib('starfieldplus/universe.ts').placeOnOrbit;
    for (const g of sky.sb.free) g.alive = false;
    step(1);
    const gap = (f, g) => Math.hypot(f.x - g.x, f.y - g.y, f.z - g.z);
    /** Each world that can go round another, with what its row offers. */
    const able = [];
    sky.systems.forEach((s, k) => {
      if (!one(k) || sky.sb.how[k] !== P.WHOLE) return;
      const es = E.makeEditState(sky.systems, bodies, k, ST.simTime(sky));
      for (let p = 0; p < s.planets.length; p += 1) {
        const r = E.cardOf(es, `s${k}p${p}`)?.rows.find((x) => x.key === 'circles');
        if (r !== undefined) able.push({ k, p, hosts: r.options.slice(1).map((o) => o.value), moons: s.planets[p].moons.length });
      }
    });
    const systems = new Set(able.map((a) => a.k));
    assert.ok(systems.size >= 20, `${systems.size} systems have a world that can go round another`);
    const withMoons = able.filter((a, n) => a.moons > 0 && able.findIndex((b) => b.k === a.k && b.moons > 0) === n);
    const some = withMoons.slice(0, 2).concat(able.filter((a, n) => able.findIndex((b) => b.k === a.k) === n && !withMoons.slice(0, 2).some((w) => w.k === a.k)).slice(0, 4));
    let [most, freely] = [0, 0];
    for (const [n, { k, p, hosts }] of some.entries()) {
      const id = `s${k}p${p}`;
      const live = openOn(k, id);
      const made = numbers(k);
      const marked = marks(live);
      const rail = { ...sky.systems[k].planets[p] };
      set(live, 'circles', hosts[0]);
      assert.ok(live.taken, 'its system is off its rails');
      const [f, host] = [live.bound.get(id), live.bound.get(hosts[0])];
      const mine = [...live.bound].filter(([name]) => name.startsWith(`${id}m`)).map(([, m]) => m);
      const from = gap(f, host);
      const moonsAt = mine.map((m) => gap(m, f));
      assert.ok(f.rail !== undefined && f.railOf === host.id, 'on an orbit round that world');
      mine.forEach((m) => assert.ok(gap(m, f) < from, 'its moons came with it'));
      const others = [...live.bound].filter(([name, g]) => /p\d+$/.test(name) && g !== f).length;
      const line = sky.systems[k].planets[p].a;
      let wild = 0;
      for (let i = 0; i < 20; i += 1) {
        step(15);
        assert.ok(f.alive && host.alive, `${id}: both there`);
        most = Math.max(most, Math.abs(gap(f, host) / from - 1));
        wild = Math.max(wild, Math.abs(sky.systems[k].planets[p].a / line - 1));
      }
      assert.ok(most < 1e-6, `${id} five seconds on, as far from it as it was set (${most.toExponential(1)} off)`);
      assert.ok(wild < 0.02, `${id}: its line in the picture holds still (${wild.toFixed(3)})`);
      assert.equal([...live.bound].filter(([name, g]) => /p\d+$/.test(name) && g !== f && g.alive && g.rail !== undefined).length, others, 'every other world on its orbit');
      mine.forEach((m, i) => assert.ok(m.alive && gap(m, f) < 2.5 * moonsAt[i], 'its moons still with it'));
      const card = sent(live).card;
      assert.match(card.line, / · ON RAILS · ROUND /, `its card says so: ${card.line}`);
      assert.equal(card.rows.find((r) => r.key === 'moons').value, mine.length, 'and counts its own moons');
      live.id = hosts[0];
      assert.equal(sent(live).card.rows.find((r) => r.key === 'circles'), undefined, 'its host goes round nobody but the sun');
      live.id = id;
      if (n < 2) {
        // Saved, and loaded on a page opened afresh.
        const kept = JSON.parse(JSON.stringify([SL.galaxyOut(sky, -1, null, null), SL.bodiesOut(sky.sb).bodies]));
        const fresh = ST.newStars(env.w, env.h, { systems: JSON.parse(asMade), holes: sky.holesBorn, span: sky.span, features: sky.features, atlas: null });
        Object.assign(fresh.sb, { stepper: sky.sb.stepper, mostFree: sky.sb.mostFree });
        SL.putBack(fresh, kept[0], kept[1]);
        ST.stepStars(fresh, v, env);
        const mate = fresh.sb.free.find((x) => x.alive && x.part?.k === k && x.part.p === p && x.part.m < 0);
        Object.assign(mate, { sx: 60, sy: 40, sr: 3 });
        const loaded = EL.openEdit(fresh, 60, 40, null);
        assert.equal(loaded.id, id);
        assert.equal(EL.cardLive(loaded, fresh).card.line, card.line, 'loaded: round the same world');
      }
      // Its rail taken away: the world's own pull, and the sun's, and nothing else.
      for (const x of [f, ...mine]) for (const key of ['rail', 'railAt', 'railM', 'railBy', 'railOf']) delete x[key];
      step(300);
      // (Counted, not asked of each: three bodies and their moons are never wholly safe, here or anywhere.)
      if (f.alive && host.alive && gap(f, host) < 2 * from) freely += 1;
      EL.undoLive(live, sky);
      step(1);
      assert.ok(!live.taken, 'taken back');
      assert.equal(numbers(k), made, 'as made');
      // Sent home by its own key, off the rails by another first.
      const other = sky.systems[k].planets.findIndex((_, q) => q !== p && `s${k}p${q}` !== hosts[0]);
      if (other >= 0) {
        live.id = `s${k}p${other}`;
        set(live, 'rails', 'loose');
        live.id = id;
        const before = live.bound.get(id).railOf;
        set(live, 'circles', hosts[0]);
        step(5);
        EL.undoLive(live, sky);
        step(5);
        const sun = live.bound.get(`s${k}`);
        const at3 = () => { const w = place(rail, ST.orbitTime(sky, k), { x: 0, y: 0, z: 0 }); const g = live.bound.get(id); return Math.hypot(g.x - sun.x - w.x, g.y - sun.y - w.y, g.z - sun.z - w.z) / rail.a; };
        assert.equal(live.bound.get(id).railOf, before, 'taken back among loose ones: round its sun');
        assert.ok(at3() < 0.05, `and where it was (${at3().toFixed(3)})`);
        set(live, 'circles', hosts[0]);
        step(5);
        set(live, 'circles', `s${k}`);
        step(5);
        assert.ok(at3() < 1e-3, `[ ITS SUN ]: on the orbit it was made with (${at3().toExponential(1)})`);
        assert.equal(ML.moonLinkOf(live.bound.get(id)), undefined, 'and held by no world');
        // Its host taken away: it is left.
        set(live, 'circles', hosts[0]);
        live.id = hosts[0];
        set(live, 'end', 'remove');
        step(5);
        assert.ok(live.bound.get(id)?.alive, 'its host removed, it is still there');
        live.id = id;
        assert.match(sent(live).card.line, /LOOSE/, 'let go');
      }
      EL.resetLive(live, sky);
      step(1);
      assert.equal(numbers(k), made, 'RESET: as made');
      assert.equal(marks(live), marked);
    }
    assert.ok(freely >= some.length - 1, `gravity alone keeps ${freely} of ${some.length}`);
    return `${able.length} worlds of ${systems.size} systems can; ${some.length} set round another, ${most.toExponential(1)} off after five seconds, ${freely} of them held by gravity alone for five more; loaded, taken back, sent home, its host removed`;
  });
  named('SCENE', () => {
    const [SL, SC, T] = ['cyclical/scene-live', 'cyclical/scenes', 'starfieldplus/turns'].map(at);
    for (const g of sky.sb.free) g.alive = false;
    step(1);
    const ready = airy.filter((a) => sky.sb.how[a.k] === P.WHOLE && sky.systems[a.k].planets.length >= 3);
    const [a, b, c, d] = ready.slice(-4);
    // Of any galaxy: all that is drawn and said of system `k`, and where its loose bodies are.
    const all3 = (g, k) => { const list = LY.bodiesOf(g.systems)[k]; return JSON.stringify([g.systems[k], list, g.systems[k].planets.map((planet, p) => [ED.skyAir(planet), ED.isBanded(planet), T.turnOut(g.systems, k, p)]), list.bodies.map((x) => [ED.lookType(x), ED.lookMass(x)])]); };
    const loose = (g) => JSON.stringify(g.sb.free.filter((f) => f.alive).map((f) => [f.kind, f.x, f.y, f.z, f.vx, f.vy, f.vz, f.m, f.r, f.tone, f.heat, f.part, f.look ?? null, f.rail ?? null, f.railAt ?? null, f.railM ?? null, f.railBy ?? null, ML.moonLinkOf(f) !== undefined]));
    const cardOn = (g, k, id) => { const live = { k, id, es: E.makeEditState(g.systems, LY.bodiesOf(g.systems), k, ST.simTime(g)), taken: false, bound: new Map(), was: null, version: 1, sent: 0, since: 0, hold: null }; return EL.cardLive(live, g).card.rows.map((r) => [r.key, r.text, r.value, r.changed ?? false, r.held ?? false]); };
    // One on its rails with everything set; a sun made heavier, its worlds on new rails; one set loose after an edit on its rails, another's air set since; one set and put back.
    const one3 = openOn(a.k, `s${a.k}p${a.p}`);
    set(one3, 'hold', 'radius');
    for (const [key, value] of [['air', 7], ['spin', 9], ['axis', 33], ['type', 'metal'], ['distance', row(one3, 'distance').value * 1.04], ['mass', row(one3, 'mass').value * 1.1]]) { set(one3, key, value); step(3); }
    one3.id = LY.bodiesOf(sky.systems)[a.k].bodies.find((x) => x.planet === a.p && x.moon >= 0 && !x.madeByLife).id;
    set(one3, 'spin', 14);
    set(one3, 'axis', -20);
    one3.id = `s${a.k}p${a.p}`;
    assert.ok(!one3.taken, 'on its rails');
    const star = openOn(b.k, `s${b.k}`);
    set(star, 'mass', row(star, 'mass').value * 1.05);
    assert.ok(!star.taken, 'its sun heavier, on its rails');
    const thrown = openOn(c.k, `s${c.k}p${c.p}`);
    set(thrown, 'axis', 21);
    set(thrown, 'speed', 400);
    assert.ok(thrown.taken, 'one thrown out');
    thrown.id = `s${c.k}p${sky.systems[c.k].planets.findIndex((_, q) => q !== c.p)}`;
    set(thrown, 'air', 12);
    set(thrown, 'axis', -37);
    assert.ok(thrown.bound.get(thrown.id).look?.axis !== undefined, 'a look set on one that is off the rails');
    const undone = openOn(d.k, `s${d.k}p${d.p}`);
    set(undone, 'axis', 5);
    EL.undoLive(undone, sky);
    step(30);
    const ks = [a.k, b.k, c.k, d.k];
    const look = (g) => ks.map((k) => all3(g, k));
    const save = (g) => { const text = SC.encodeScene({ v: 1, name: 'A', savedAt: 1, knobs: {}, clock: { t: 1, rate: 1 }, bodies: SL.bodiesOut(g.sb).bodies, galaxy: 1, sky: { web: null, galaxy: SL.galaxyOut(g, -1, null, null) } }); assert.ok(text.length > 100, 'a scene the store keeps'); return text; };
    const was = [look(sky), loose(sky)];
    const text = save(sky);
    assert.deepEqual([look(sky), loose(sky)], was, 'saving changes nothing');
    const load = (g, from = text) => { const s = SC.decodeScene(from); const kept = SL.readSky(s.sky).galaxy; SL.putBack(g, kept, s.bodies); own.lib('starfieldplus/loose.ts').settleLoose(g); return kept; };
    const kept = SL.readSky(SC.decodeScene(text).sky).galaxy;
    assert.ok(!kept.edits.some((e) => e.k === d.k), 'what was put back is no edit');
    const same = (g, what) => { look(g).forEach((now, n) => assert.equal(now, was[0][n], `${what}: system ${n} as it was saved`)); assert.equal(loose(g), was[1], `${what}: every loose body`); };
    // A page opened afresh: systems nobody has read.
    const fresh = ST.newStars(env.w, env.h, { systems: JSON.parse(asMade), holes: sky.holesBorn, span: sky.span, features: sky.features, atlas: null });
    // (Moved by OMEGA's own steps, as `galaxyOf` has every galaxy.)
    Object.assign(fresh.sb, { stepper: sky.sb.stepper, mostFree: sky.sb.mostFree });
    load(fresh);
    same(fresh, 'afresh');
    load(fresh);
    same(fresh, 'twice over');
    assert.equal(save(fresh), text, 'saved again: the same scene');
    const ids = [[a.k, one3.id], [b.k, star.id]];
    for (const [k, id] of ids) assert.deepEqual(cardOn(fresh, k, id), cardOn(sky, k, id), `${id}: its card, and what it marks`);
    assert.equal(fresh.sb.free.filter((f) => f.alive && f.rail !== undefined).length, sky.sb.free.filter((f) => f.alive && f.rail !== undefined).length, 'as many on their orbits');
    const on = (g) => g.sb.free.filter((f) => f.alive && f.part?.k === c.k && f.part.m < 0 && f.part.p >= 0 && f.rail !== undefined).length;
    assert.equal(on(fresh), sky.systems[c.k].planets.length - 1, 'every world but the one thrown out');
    // (And they go on as the ones saved do.)
    for (let n = 0; n < 240; n += 1) { ST.stepStars(fresh, v, env); ST.stepStars(sky, v, env); }
    assert.equal(loose(fresh), loose(sky), 'four seconds on, the same');
    const on4 = on(fresh);
    assert.equal(on4, sky.systems[c.k].planets.length - 1, 'and all of them there');
    // RESET there: the universe's own.
    for (const [k, id] of ids.concat([[c.k, `s${c.k}`]])) {
      const f = fresh.sb.free.find((x) => x.alive && x.part?.k === k && x.part.p < 0);
      let live = { k, id, es: E.makeEditState(fresh.systems, LY.bodiesOf(fresh.systems), k, ST.simTime(fresh)), taken: false, bound: new Map(), was: null, version: 1, sent: 0, since: 0, hold: null };
      if (f !== undefined) { Object.assign(f, { sx: 60, sy: 40, sr: 3 }); live = EL.openEdit(fresh, 60, 40, null); assert.equal(live.k, k, 'its own card'); }
      EL.resetLive(live, fresh);
      assert.equal(JSON.stringify(fresh.systems[k]), JSON.stringify(JSON.parse(asMade)[k]), `s${k}: RESET, as the universe made it`);
      assert.equal(JSON.stringify(LY.bodiesOf(fresh.systems)[k]), madeList[k], `s${k}: RESET, its list of bodies as made, moons and all`);
    }
    // Over the same galaxy, other things set since: gone, and what was saved back.
    EL.resetLive(one3, sky);
    EL.resetLive(thrown, sky);
    set(undone, 'axis', 44);
    set(star, 'mass', row(star, 'mass').value * 1.03);
    step(5);
    const again = O.galaxyOf(GX.HOME_SEED, env);
    assert.equal(again.systems, sky.systems, 'one galaxy, one set of systems');
    load(again);
    same(again, 'over what was set since');
    // A scene of before: what is set stays. Nonsense: left out.
    const old = JSON.parse(text);
    delete old.sky.galaxy.edits;
    delete old.sky.galaxy.books;
    load(again, JSON.stringify(old));
    assert.equal(all3(again, a.k), was[0][0], 'a scene from before says nothing of rails, and changes none');
    const bad = JSON.parse(text);
    bad.sky.galaxy.edits = [5, null, { k: 1e9, id: 's1' }, { k: a.k, id: 'x' }, { k: a.k, id: one3.id, radius: -1, mass: 'x', rail: { a: 1 }, type: 'cheese' }];
    bad.sky.galaxy.books = [7, { k: a.k, held: 4, hand: [[1]], heat: [['s1', 'x']] }, { k: -1 }];
    load(again, JSON.stringify(bad));
    assert.equal(JSON.stringify(again.systems[a.k]), JSON.stringify(JSON.parse(asMade)[a.k]), 'nonsense sets nothing');
    for (const f of again.sb.free) f.alive = false;
    SL.putBack(again, { ...kept, edits: [], books: [], systems: [], moving: [] }, []);
    sky.sb.free = [];
    for (const k of ks) sky.sb.how[k] = P.WHOLE;
    step(2);
    return `${kept.edits.length} bodies set on their rails and ${SC.decodeScene(text).bodies.length} loose, ${on4} worlds still on their orbits beside the one thrown out: the same afresh, twice over and over later edits, ${(text.length / 1000).toFixed(0)},000 letters`;
  });
  named('GONE', () => {
    const { k, p } = airy.filter((a) => sky.sb.how[a.k] === P.WHOLE)[5];
    const live = openOn(k, `s${k}`);
    set(live, 'type', 'dwarf');
    live.id = `s${k}p${p}`;
    set(live, 'air', 8);
    live.bound.get(live.id).alive = false;
    live.id = `s${k}`;
    assert.ok(sent(live).undo.startsWith('TYPE'), 'the step on the dead world is passed over');
    EL.undoLive(live, sky);
    assert.ok(!live.taken, 'and the one before it taken back');
    return 'passed over, the one before it taken back';
  });
  return said;
}
const only = arg('--only');
if (only !== null) {
  try { run(PLANTS[only]); console.log(`NOT CAUGHT ${only}`); process.exit(1); } catch (error) { const ok = PLANTS[only][3].test(error.message); console.log(`${ok ? ' red ' : 'WRONG'} plant ${only}: ${error.message.slice(0, 200)}`); process.exit(ok ? 0 : 1); }
}
const claims = arg('--claims');
const [part, parts] = (arg('--part') ?? '1/1').split('/').map(Number);
// (The plants' other shares say nothing of the claims themselves.)
if (part === 1) for (const line of run(undefined, claims === null ? undefined : new RegExp(`^(${claims.split(',').join('|')})$`))) console.log(line);
if (claims === null && process.env.PLANTS !== 'off') {
  // (Each in a program of its own, four at a time.)
  const { spawn } = require('node:child_process');
  const names = Object.keys(PLANTS).filter((_, n) => n % parts === part - 1);
  const many = names.length;
  let [bad, busy] = [0, 0];
  const next = () => {
    while (busy < 4 && names.length > 0) {
      busy += 1;
      const child = spawn(process.execPath, [__filename, '--only', names.shift()], { stdio: ['ignore', 'inherit', 'inherit'] });
      child.on('exit', (code) => { busy -= 1; if (code !== 0) bad += 1; next(); });
    }
    if (busy === 0 && names.length === 0) { console.log(bad === 0 ? `check-omega-editor: green, and ${many} plants red` : `check-omega-editor: ${bad} plants not caught`); process.exitCode = bad === 0 ? 0 : 1; }
  };
  next();
}
