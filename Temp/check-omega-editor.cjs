/*
 * THE EDITOR (OMEGA's EDIT card, BODY EDITOR B8): UNDO, COPY and PASTE, in a galaxy stepped as a page steps it.
 *   RAILS    edits that keep a system on its rails, each taken back: every number of it is the one of before, to the last bit
 *   LOOSE    an edit that sets a system loose, taken back: on its rails again, as made; with the bodies moved on meanwhile
 *   NUMBERS  edits of a body that is loose already, taken back one by one: its own numbers, its look and its speed; a moon taken away comes back, held, one added goes
 *   DRAG     a slider dragged is one step; twenty steps are kept; RESET still goes all the way after an undo, and leaves nothing to undo
 *   PASTE    a body made another: its card reads the same, its orbit stays; one undo takes all of it back; a sun can't be made of rock
 *   GONE     a step on a body swallowed since is passed over
 *   ONE FREE an edit that sets one body loose: the rest of its system goes on round its sun on its own orbits, to a hair, and the card says so; its moons stay with it; a heavy body dropped among them, and they let go
 *   AHEAD    the path shown before a number is kept: nothing of the sky changes for it; kept, the body goes where it said, falls into what it said, at the second it said
 *   KEYS     [ STOP ], [ LET LOOSE ], [ REMOVE ], [ BLOW UP ], on rails and off them, each taken back
 * node Temp/check-omega-editor.cjs [--plants]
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
  'a try is done': ['edit-live.ts', '  live.trying = { key, value, es,', '  editLive(live, galaxy, key, value); live.trying = { key, value, es,', /AHEAD/],
  'the blown sun keeps its worlds': ['edit-model.ts', 'export const NOVA_KICK = 7;', 'export const NOVA_KICK = 0;', /KEYS/],
  'what is removed stays away': ['edit-live.ts', '        if (away.includes(one) && p !== undefined) {', '        if (false) {', /NUMBERS|KEYS/],
  'a dead body is asked': ['edit-live.ts', '    there: (to) => to.taken && (to.bound.has(id) || away.includes(id)),', '    there: () => true,', /GONE/],
};
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : null);
function run(plant) {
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
  const named = (name, f) => { try { claim(name, f); } catch (error) { throw new Error(`${name}: ${error.message.split('\n').slice(0, 3).join(' ')}`); } };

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
for (const line of run()) console.log(line);
if (process.argv.includes('--plants') || process.env.PLANTS !== 'off') {
  // (Each in a program of its own, four at a time.)
  const { spawn } = require('node:child_process');
  const names = Object.keys(PLANTS);
  let [bad, busy] = [0, 0];
  const next = () => {
    while (busy < 4 && names.length > 0) {
      busy += 1;
      const child = spawn(process.execPath, [__filename, '--only', names.shift()], { stdio: ['ignore', 'inherit', 'inherit'] });
      child.on('exit', (code) => { busy -= 1; if (code !== 0) bad += 1; next(); });
    }
    if (busy === 0 && names.length === 0) { console.log(bad === 0 ? `check-omega-editor: green, and ${Object.keys(PLANTS).length} plants red` : `check-omega-editor: ${bad} plants not caught`); process.exitCode = bad === 0 ? 0 : 1; }
  };
  next();
}
