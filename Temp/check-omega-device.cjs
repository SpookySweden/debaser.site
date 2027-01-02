/**
 * THE DEVICE (`?device=1`): one system sealed off from CYCLICAL OMEGA's universe, on OMEGA's own code in plain node (Temp/THE-DEVICE/bench.cjs). Ten claims, and the fault each must turn red for (--plants).
 *   node Temp/check-omega-device.cjs [--only 1,5] [--plants]
 */
'use strict';
const { spawn } = require('node:child_process');
const os = require('node:os');
const { story } = require('./THE-DEVICE/bench.cjs');
const [LAW, SKY, DIVE] = ['cyclical/device.ts', 'cyclical/device-live.ts', 'cyclical/dive.ts'];
const PLANTS = {
  'a drag of the strip lives years away': [1, LAW, 'own: ownAt(held, sim), at: change.to ?? sim', 'own: ownAt(held, change.to ?? sim), at: change.to ?? sim'],
  'its clock goes back with the universe': [1, LAW, 'Math.max(0, sim - held.at)', '(sim - held.at)'],
  'a small sun as short as its book': [2, LAW, 'sun.end === END.outlives ? sun.born + (sun.years * 1000) / STEP_YEARS : sun.dies', 'Math.min(sun.dies, STEPS)'],
  'junk taken for a record': [3, LAW, "  if (pattern === null || (raw.state !== 'sealed' && !isNum(raw.into))) return null;", ''],
  'a size comes through': [4, LAW, 'const a = out * room;', 'const a = out * 20;'],
  'the order lost': [4, LAW, 'out: p.a / far,', 'out: 1 - 0.5 * (p.a / far),'],
  'put out with everybody else': [6, DIVE, 'phase === undefined || isWithin(state)) return null;', 'phase === undefined) return null;', SKY, 'if (dot < 0 !== d.alone) {', 'if (false) {'],
  'the others left standing': [6, SKY, '  if (alone) emptyRound(galaxy, k);', ''],
  'its sun by the clock out there': [7, SKY, 'const at = d.alone ? own : f;', 'const at = f;'],
  'its sun by the clock out there, while its galaxy stands': [7, SKY, 'd.alone ? d.book : readAt(d.book, own, f)', 'd.book'],
  'still on the map': [8, SKY, '    sb.how[held.k] = GONE;\n', ''],
  'the next universe without it': [9, DIVE, 'const systems = laidHere(seed, made);', 'const systems = made;'],
  'its worlds hushed with a sun of another galaxy': [11, 'starfieldplus/body.ts', '  quiets.fill(0, n);\n', ''],
  'there before it was let in': [11, SKY, '    if (k !== held.k || state.seed !== held.seed || f >= held.sealed) [galaxy.sb.how[k], galaxy.agedDwarf[k]] = [GONE, 0];\n', ''],
  'its first self gone with it': [11, SKY, 'f < held.sealed - 1e-9 || ', ''],
  'let in, and its place still empty': [11, SKY, "(held.state === 'open' && held.into === held.n && held.to?.seed", "(false && held.to?.seed"],
  'an early moment that costs nothing': [11, SKY, 'own: ownAt(held, moment), at: moment, rate: 1,', 'own: ownAt(held, moment), at: moment, rate: 0.001,'],
  'no opening to be seen from within': [6, SKY, '  PLACE_OF.set(galaxy, d.place);\n', ''],
};
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);
if (process.argv.includes('--plants')) {
  const todo = Object.keys(PLANTS).slice();
  const all = todo.length;
  let caught = 0;
  const one = async () => {
    for (let name = todo.shift(); name !== undefined; name = todo.shift()) {
      const claim = String(PLANTS[name][0]);
      const said = await new Promise((done) => {
        const run = spawn(process.execPath, [__filename, '--only', claim], { env: { ...process.env, DEVICE_PLANT: name } });
        let text = '';
        for (const s of [run.stdout, run.stderr]) s.on('data', (d) => (text += d));
        run.on('exit', (code) => done({ code, text }));
      });
      const red = said.text.split('\n').find((line) => line.startsWith(`FAIL ${claim}.`));
      if (said.code === 1 && red !== undefined) caught += 1;
      console.log(`${said.code === 1 && red !== undefined ? 'seen red' : 'NOT SEEN'}: ${name} | ${red ?? said.text.slice(-300)}`);
    }
  };
  Promise.all(Array.from({ length: Math.max(1, Math.min(4, os.cpus().length)) }, one)).then(() => {
    console.log(`the device: ${caught} of ${all} faults seen`);
    process.exit(caught === all ? 0 : 1);
  });
  return;
}
const only = arg('--only')?.split(',').map(Number);
const plant = process.env.DEVICE_PLANT === undefined ? null : PLANTS[process.env.DEVICE_PLANT].slice(1).reduce((all, part, n) => { if (n % 3 === 0) all.push([]); all[all.length - 1].push(part); return all; }, []);
let [bad, claims, claim] = [0, 0, 0];
const ok = (yes, what) => { claims += 1; if (!yes) bad += 1; console.log(`${yes ? 'ok  ' : 'FAIL'} ${claim}. ${what}`); };
const asked = (n) => { claim = n; return only === undefined || only.includes(n); };
const [w, h, N] = [320, 180, 60];
const fresh = (over = {}) => story({ plant, w, h, N, ...over });
const differ = (a, b) => a.reduce((n, c, i) => n + (c !== b[i] ? 1 : 0), 0);
const s = fresh();
const { L, X, V, O } = s;
const SUN = { born: 400, dies: 520, end: 2, mass: 1000, metal: 4, years: 1e7, late: 2e9, gas: 300, marks: 0, why: 2, from: 300 };
const KEPT = { galaxy: 5, bodies: [], sky: { web: null, galaxy: null } };
const record = (more = {}) => ({ v: 1, state: 'sealed', name: 'X', seed: 5, spec: { kind: 'spiral', heart: null }, k: 3, n: N, line: 0, minutes: 10, place: { x: 0.5, y: 0.2 }, sun: SUN, own: 0.4, at: s.moment(N, 0.4), rate: 1, runs: true, sealed: 0.4, kept: KEPT, pattern: { weight: 0.5, worlds: [] }, ...more });
const near = (a, b, by = 1e-9) => Math.abs(a - b) <= by;

if (asked(1)) {
  const r = record();
  ok(near(L.ownAt(r, s.moment(N, 0.45)), 0.45, 1e-6) && near(L.ownAt({ ...r, rate: 0.1 }, s.moment(N, 0.5)), 0.41, 1e-6), 'within, time goes by its own pace');
  ok(L.ownAt(r, s.moment(N, 0.2)) === 0.4 && L.ownAt({ ...r, runs: false }, s.moment(N + 9, 0)) === 0.4, 'never back, and while nobody is there it stands');
  const dragged = L.goesOn(r, s.moment(N, 0.41), { to: s.moment(N, 0.8) });
  ok(near(dragged.own, 0.41, 1e-6) && near(L.ownAt(dragged, s.moment(N, 0.81)), 0.42, 1e-6), 'the universe dragged on: nothing within has moved for it, and it goes on from there');
  const [quick, slow] = [1, 0.01].map((rate) => L.universesLeft({ ...r, rate }, 0.4));
  ok(near(slow / quick, 100, 1e-6) && L.yearsLeft({ ...r, rate: 1 }, 0.4) === L.yearsLeft({ ...r, rate: 0.01 }, 0.4), `a clock a hundred times as slow lasts a hundred times as long outside (${quick.toFixed(3)}, ${slow.toFixed(1)} universes), and as many years within`);
  ok(L.energyAt(r, 400 / 1200) === 1 && near(L.energyAt(r, 460 / 1200), 0.5) && L.energyAt(r, 0.5) === 0 && !L.stands(r, 0.44) && L.stands(r, 0.43), 'its energy is what its sun has left: whole at its birth, half half-way, none when it is spent, and then the shell is open');
  const pace = L.paceToOutlast(r, 0.4, 0.4);
  ok(pace === 0.01 && L.universesLeft(r, 0.4, pace) > 0.6 + L.PAST_THE_TURN && L.universesLeft(r, 0.4, 0.1) < 0.6 + L.PAST_THE_TURN, `it is set at the quickest clock that outlasts the end (${pace})`);
  ok(L.endsOutlasted(r, s.moment(N, 0.99)) === 0 && L.endsOutlasted(r, s.moment(N + 2, 0.1)) === 2, 'and counts the ends it has outlasted');
}
if (asked(2)) {
  const small = { ...SUN, end: 0, dies: 1e6, years: 9e8, mass: 300 };
  const r = record({ sun: small });
  ok(near(L.burnsTo(small), 400 + 9e11 / (1e11 / 1200), 1e-3) && L.universesLeft(r, 0.4) > 8 && L.universesLeft(r, 0.4) < 10, `a small sun lasts its true years, longer than its book's story: ${L.universesLeft(r, 0.4).toFixed(1)} universes, and not for ever`);
}
if (asked(3)) {
  const r = record({ pattern: { weight: 0.5, worlds: [{ e: 0.1, px: 1, py: 0, pz: 0, qx: 0, qy: 1, qz: 0, m0: 2, out: 1, wide: 1, tone: 0.4, ring: true, moons: [] }] } });
  ok(JSON.stringify(L.readKept(JSON.stringify(r))) === JSON.stringify({ ...r, pattern: r.pattern }), 'kept as text and read back it is the same, to the last number');
  const junk = [null, '', '{', '[]', '{"v":1}', JSON.stringify({ ...r, v: 2 }), JSON.stringify({ ...r, rate: 7 }), JSON.stringify({ ...r, sun: { ...SUN, dies: null } }), JSON.stringify({ ...r, pattern: { weight: 1, worlds: [{}] } }), JSON.stringify({ ...r, state: 'laid' }), JSON.stringify({ ...r, place: null })];
  ok(junk.every((text) => L.readKept(text) === null), `${junk.length} things that are no record are none`);
}
if (asked(4)) {
  const { buildGalaxy } = s.lib('cyclical/structure.ts');
  const made = [77, 912].map((seed) => buildGalaxy(seed, { kind: 'spiral', heart: null }).systems);
  const k = made[0].findIndex((one) => one.planets.length >= 4 && one.planets.some((p) => p.moons.length > 0));
  const pattern = L.patternOf(made[0], k, 120);
  const to = L.gathersAlong(pattern, made[1], 120);
  const laid = L.laidInto(pattern, made[1], to);
  const [was, is] = [made[0][k], laid[to]];
  const ratios = (one) => one.planets.flatMap((p) => [p.a / one.planets[one.planets.length - 1].a, p.radius / one.planets[one.planets.length - 1].radius, p.e, ...p.moons.flatMap((m) => [m.a / p.radius, m.radius / p.radius])]);
  const [a, b] = [ratios(was), ratios(is)];
  ok(is.planets.length === was.planets.length && a.length === b.length && a.every((v, n) => near(v, b[n], 1e-9)), `in the next universe it has its ${was.planets.length} worlds and their moons again, in the same order and the same proportions (${a.length} numbers)`);
  const far = (one) => Math.max(...one.planets.map((p) => p.a * (1 + p.e)));
  ok(near(far(is), far(made[1][to]), 1e-6) && Math.abs(far(is) / far(was) - 1) > 0.02, `at the size there is there: ${far(was).toFixed(2)} across then, ${far(is).toFixed(2)} now`);
  ok(is.mass === made[1][to].mass && laid.every((one, n) => n === to || one === made[1][n]), 'round the sun that is there; every other system is the very same');
}
const begun = asked(5) || only === undefined || only.some((n) => n >= 5) ? s.sealed() : null;
const held = begun?.said?.device ?? null;
if (asked(5)) {
  const twin = fresh();
  const t = twin.begin();
  const found = twin.ask(t, X.DEVICE_SAYS.find);
  twin.step(t, 30);
  const said = twin.ask(t, X.DEVICE_SAYS.seal);
  for (let n = 0; n < 5; n += 1) twin.step(t);
  const after = twin.draw(t);
  const not = fresh();
  const u = not.begin();
  not.ask(u, X.DEVICE_SAYS.find);
  not.step(u, 35);
  const before = not.draw(u);
  ok(found?.why === '' && said?.device !== null && said.why === '', `a sun is found and sealed (${found?.why}${said?.why}; ${said?.device?.name}, ${said?.device?.pattern.worlds.length} worlds)`);
  ok(differ(before, after) === 0, `and not a cell of the picture changes for it (${differ(before, after)})`);
  ok(JSON.stringify(said.device) === JSON.stringify(held), 'twice the same: the same record to the last number');
  const empty = twin.begin();
  ok(twin.ask(empty, X.DEVICE_SAYS.seal)?.device === null, 'on the map there is nothing to seal, and it says so');
}
if (begun !== null && (only === undefined || only.some((n) => n === 6 || n === 7 || n === 8 || n === 9))) {
  const { state } = begun;
  const dies = Math.min(0.85, state.phase?.life?.fate?.[2] ?? 0.85);
  const suns = () => state.galaxy.systems.filter((_, k) => state.galaxy.sb.how[k] !== 1).length;
  const reads = () => { const { book, f } = s.M.livedBy(state.galaxy) ?? {}; return book === undefined ? null : s.M.sunNow(book, held.k, f, s.M.newSunNow()); };
  const should = () => s.M.sunNow(L.bookFor(held, null), held.k, L.ownAt(held, s.clock.now), s.M.newSunNow());
  const same = (a, b) => a !== null && ['state', 'size', 'old', 'age', 'light', 'red'].every((key) => (typeof a[key] === 'number' ? near(a[key], b[key], 1e-6) : a[key] === b[key]));
  s.go(state, N, dies - 0.004, 400);
  if (asked(7)) ok(held.rate < 1 && same(reads(), should()), `while its galaxy stands its own sun goes by the shell's clock (${held.rate}; ${JSON.stringify({ is: reads()?.old.toFixed(3), should: should().old.toFixed(3) })})`);
  s.go(state, N, dies + 0.004, 100);
  if (asked(6)) {
    const other = fresh();
    const t = other.begin();
    other.ask(t, X.DEVICE_SAYS.find);
    other.step(t, 30);
    other.go(t, N, dies - 0.004, 400);
    other.go(t, N, dies + 0.004, 100);
    other.step(t, 300);
    ok(t.rung === 'cosmos', 'its galaxy goes: who protected nothing is put out on the map, as ever');
    ok(state.rung === 'galaxy' && state.device.alone && !state.dark && suns() === 1 && state.galaxy.visit?.system === held.k, `who is within is there still, at the same sun, and it is the only one left (${suns()})`);
  }
  s.go(state, N, 0.9995, 600);
  const black = s.draw(state);
  s.D.pourOf(state.cosmos.next.cycle, Infinity);
  s.go(state, N + 1, 0.02, 200);
  const opening = s.draw(state);
  if (asked(6)) {
    const lit = (px) => px.reduce((n, c) => n + (c !== 0 && c !== s.ground ? 1 : 0), 0);
    ok(lit(black) > 5 && lit(black) < w * h * 0.2, `at the end: its sun and worlds in the dark (${lit(black)} lit cells)`);
    ok(state.cosmos.n === N + 1 && state.rung === 'galaxy' && lit(opening) > w * h * 0.5, `and the next universe opens all round it (${lit(opening)} lit cells)`);
  }
  s.go(state, N + 1, 0.4, 600);
  if (asked(6)) ok(state.rung === 'galaxy' && suns() === 1 && state.sky !== null && state.sky.length > 20, `then that one's galaxies stand round it (${state.sky?.length})`);
  if (asked(7)) ok(same(reads(), should()) && L.stands(held, L.ownAt(held, s.clock.now)), `through it all its sun went by the shell's clock (${JSON.stringify({ is: reads()?.old.toFixed(3), should: should().old.toFixed(3) })})`);
  if (asked(8)) {
    const back = fresh();
    const t = back.begin(0.45);
    const other = back.begin(0.45);
    back.tell(t, held);
    const { matter } = t.cosmos.cycle;
    const { galaxySeed } = back.G, O = back.O;
    let dot = -1;
    for (let i = 0; i < matter.n && dot < 0; i += 1) if (galaxySeed(0, N, matter, i) === held.seed) dot = i;
    for (const one of [t, other]) { back.clock.now = back.moment(N, 0.45); O.dive(one, dot, back.values, back.env); back.step(one, 300); }
    const gone = (one) => one.galaxy.systems.flatMap((_, k) => (one.galaxy.sb.how[k] === 1 ? [k] : []));
    ok(!gone(other).includes(held.k) && gone(t).includes(held.k) && gone(t).length === gone(other).length + 1 && t.galaxy.visit?.system !== held.k, `from outside its place in its galaxy is empty, and every other sun is there (${gone(other).length} gone there by themselves, ${gone(t).length} with it: ${gone(other)}; ${gone(t)}; its own ${held.k}, record ${t.device?.held?.state}, at ${t.seed === held.seed ? 'its galaxy' : 'another'}, universe ${t.cosmos.n}, looking at ${t.galaxy.visit?.system})`);
  }
  if (asked(9)) {
    let said = s.ask(state, X.DEVICE_SAYS.ahead);
    if (said?.at !== undefined) { s.clock.now = s.moment(N + 1, said.at); s.step(state, 2); said = s.ask(state, X.DEVICE_SAYS.ahead); }
    s.step(state, 5);
    const sun = s.M.sunHere(state.galaxy, state.galaxy?.visit?.system ?? 0)?.state;
    ok(said?.at === undefined && sun === 'shining', `the sun there is alight when one looks (${sun})`);
    const at = state.galaxy?.visit?.system ?? -1;
    ok(said?.why === '' && state.rung === 'galaxy' && at >= 0 && state.galaxy !== null && state.galaxy.systems[at].planets.length === held.pattern.worlds.length, `looking ahead one is at a sun with its ${held.pattern.worlds.length} worlds (${state.galaxy?.systems[at]?.name})`);
    // Whoever rolls into that galaxy from the map finds the very same.
    const now = s.clock.now;
    const by = s.begin(0.4, N + 1);
    s.clock.now = now;
    by.device = state.device;
    O.dive(by, state.dot, s.values, s.env);
    s.step(by, 40);
    ok(by.galaxy !== null && by.seed === state.seed && by.galaxy.systems === state.galaxy.systems, 'and who goes into that galaxy by hand finds that very system in it');
    // Another browser, the same record, the same universe: the same, number for number.
    const grown = [0, 1].map(() => { const one = fresh(); const t = one.begin(0.4, N + 1); const laid = one.V.layDown(t, JSON.parse(JSON.stringify(held)), held.place); return JSON.stringify([laid.seed, laid.k, laid.systems]); });
    ok(grown[0] === grown[1] && grown[0].length > 1e5, `worked out twice from the record alone it is the same, number for number (${grown[0].length} letters)`);
  }
}
if (asked(11)) {
  // LET IN: in its own universe after it was sealed, before, and in the next one.
  const { state, held: from } = (() => { const one = s.sealed(); return { state: one.state, held: one.said.device }; })();
  const at = (t, seed, n, f, device) => { s.clock.now = s.moment(n, f); const one = s.begin(f, n); s.tell(one, device); let dot = -1; const { matter } = one.cosmos.cycle; for (let i = 0; i < matter.n && dot < 0; i += 1) if (s.G.galaxySeed(0, n, matter, i) === seed) dot = i; O.dive(one, dot, s.values, s.env); s.step(one, 300); return one; };
  const sunAt = (one, k) => s.M.sunHere(one.galaxy, k);
  s.go(state, N, 0.45, 400);
  const later = s.ask(state, X.DEVICE_SAYS.open)?.device;
  s.step(state, 60);
  ok(later?.state === 'open' && later.to.slot === from.k && later.to.seed === from.seed && state.rung === 'galaxy' && !state.device.inside && state.galaxy.sb.how[from.k] !== 1 && state.galaxy.visit?.system === from.k, 'let in after it was sealed it is in its own place again, and one is there still');
  const own = L.ownAt(from, s.moment(N, 0.45));
  const [gone, back] = [at(s, from.seed, N, 0.43, later), at(s, from.seed, N, 0.5, later)];
  ok(gone.galaxy.sb.how[from.k] === 1 && back.galaxy.sb.how[from.k] !== 1, 'between the two its place is empty, and from then on it is there, for whoever comes by hand');
  const aged = L.ownAt(later, s.clock.now) - own;
  ok(near(aged, (s.clock.now - s.moment(N, 0.45)) / 600_000, 1e-6) && near(sunAt(back, from.k)?.old ?? -1, s.M.sunNow(L.bookFor(from, null), from.k, own + aged, s.M.newSunNow()).old, 1e-6), `and its sun has aged by that universe's time since (${aged.toFixed(4)} of a cycle)`);
  const two = s.begin(0.34);
  s.tell(two, from);
  const early = s.ask(two, X.DEVICE_SAYS.open)?.device;
  s.step(two, 200);
  const g = two.galaxy;
  ok(early?.state === 'open' && early.to.slot !== from.k && g.systems[early.to.slot].name === from.name && g.sb.how[early.to.slot] !== 1 && g.sb.how[from.k] !== 1, `let in before it was sealed there are two of it: ${g?.systems[early?.to.slot]?.name} and its first self`);
  ok(near(L.yearsLeft(later, L.ownAt(later, s.moment(N, 0.5))) - L.yearsLeft(early, L.ownAt(early, s.moment(N, 0.5))), (0.11 * 1) * 1e11, 1e9), 'and the earlier, the more of its sun has burnt by any moment after');
  const next = s.begin(0.4, N + 1);
  s.tell(next, from);
  const over = s.ask(next, X.DEVICE_SAYS.open)?.device;
  s.step(next, 200);
  const was = s.G.enterGalaxy(from.seed).systems[from.k], is = next.galaxy?.systems[over?.to.slot];
  ok(over?.into === N + 1 && is !== undefined && is.planets.length === was.planets.length && is.planets.every((p, n) => p.a === was.planets[n].a && p.radius === was.planets[n].radius) && next.galaxy.visit?.system === over.to.slot, 'in the next universe it stands as it was, not as its pattern would grow: the shell brought it through, size and all');
  const before = at(s, over.to.seed, N + 1, 0.38, over);
  ok(before.galaxy.sb.how[over.to.slot] === 1, 'and not before it was let in');
}
if (asked(11)) {
  const { quietSuns } = s.Body, far = Array.from({ length: 320 }, (_, k) => ({ x: k * 50, y: 0, z: 0, heat: k < 60 ? 1 : 0 })), off = new Float32Array(960), eye = { x: 0, y: 0, z: 0 };
  const hushed = quietSuns(far, off, 320, eye, 0)[319], then = quietSuns(far, off, 100, eye, 319)[319];
  ok(hushed === 1 && then === 0, `a sun past those on show is not as quiet as one of that number in another galaxy was (${hushed}, then ${then}): its worlds are drawn`);
}
if (asked(10)) {
  const plain = s.begin();
  ok(plain.device === undefined && !s.E.meters(plain, s.values, s.env).some((each) => /^device/.test(each.id)), 'nobody asks: no word of it, and nothing kept');
  s.E.action(plain, `${X.DEVICE_SAYS.held}null`, s.values, s.env);
  ok(plain.device === undefined, 'nor when the page says that nothing is protected');
}
console.log(`THE DEVICE: ${claims - bad} of ${claims} claims hold`);
process.exitCode = bad > 0 ? 1 : 0;
