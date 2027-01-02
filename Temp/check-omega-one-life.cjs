/**
 * ONE LIFE (Luke, 2026-12-22: "the inside of galaxies need to age and experience"): a galaxy has one life, whoever looks, on OMEGA's own code:
 *   1. ONE GALAXY, ONE LIFE: at LOW, MEDIUM and HIGH every galaxy of the web lights, burns and is taken at the same moment by the same hole,
 *      and is made the same (kind, heart, tilt, size, the colours of its suns); before, 48 of 100 were at another stage at minute 20;
 *   2. TWO VISITORS: somebody who came at minute 20 and stayed and somebody who comes at minute 40, at any DETAIL, have the same suns, dead
 *      ones, holes, light and gas round them at minute 40, and the same crashes to come; and it did age while the first one stayed;
 *   3. THINGS HAPPEN ALL ITS LIFE: its crashes go on past its first burn time, until its hole takes it;
 *      and one due at a sun that has died of age meanwhile is not put down as stopped by whoever was there;
 *   4. THE LAST BLUE ONES burn as bright at every DETAIL.
 * STARFIELDPLUS knows none of this: `Temp/SPLIT-OMEGA/same-sky.cjs` holds it cell for cell.
 *   node Temp/check-omega-one-life.cjs [--plants]
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here with the switch on, and once with it off (1b)
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { load } = require('./red-glow/kit.cjs');

const PLANTS = {
  "a dot's life is its own again": ['cyclical/rails.ts', '    const patch = patchAt(matter.qx[i], matter.qy[i]);\n    ignite[i]', '    const patch = i;\n    ignite[i]'],
  "HOME's life goes by its patch": ['cyclical/rails.ts', 'for (const i of HOME_LIFE) for', 'for (const i of [] as number[]) for'],
  'HOME switched off is one life still': ['cyclical/rails.ts', 'if (HOME.on) for (const i', 'for (const i'],
  'only the burn time is its own': ['cyclical/rails.ts', '    tau[i] = lives.tau[patch];', '    tau[i] = lives.tau[i];'],
  'its size goes by the dot': ['cyclical/sim.ts', 'hash(CYCLICAL_SEED, 33, patch)', 'hash(CYCLICAL_SEED, 33, i)'],
  "a seat's heart is counted in dots": ['cyclical/places.ts', 'taken * WITH_GOO * lives.unit', 'cycle.takes[hole].length * cycle.unit'],
  "the visitor's own clock": ['cyclical/dive.ts', '  const f = shareNow(cosmos, values);\n  stageIntoBuf(phase.place, life.fate, f);', '  const f = ((phase as unknown as { came?: number }).came ??= shareNow(cosmos, values));\n  stageIntoBuf(phase.place, life.fate, f);'],
  'steps counted from when you came': ['cyclical/dive.ts', '  if (phase.age !== age || phase.place.stage !== before) {', '  if (phase.age === undefined || age === undefined || Math.abs(age - phase.age) >= 0.02 || phase.place.stage !== before) {'],
  'vaults read as you arrive': ['cyclical/dive.ts', '  return matterInVault(cosmos.cycle, lifePatchOf(', '  return cosmos.rails.f < 0.5 && matterInVault(cosmos.cycle, lifePatchOf('],
  'crashes for its first burn time only': ['cyclical/fated.ts', 'const end = Math.min(1, Number.isNaN(', 'const end = Math.min(1, ignite + fate.tau, Number.isNaN('],
  'a sun dead of age: you stopped its crash': ['cyclical/fated-hookup.ts', 'aged: (k) => galaxy.agedDwarf[k] === 1,', ''],
  'a burst is as bright as the dots there are': ['cyclical/last-blue.ts', 'Math.max(gasOf(m.i, m.start), gasOf(m.j, m.start))', 'Math.max(pair[0] === undefined ? 0 : gasOf(m.i, m.start), pair[1] === undefined ? 0 : gasOf(m.j, m.start))'],
};
const names = Object.keys(PLANTS);
const planted = process.env.ONE_LIFE_PLANT;
if (process.argv.includes('--plants')) {
  let caught = 0;
  for (const name of names) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, ONE_LIFE_PLANT: name }, encoding: 'utf8' });
    const said = `${run.stdout}${run.stderr}`.split('\n').find((l) => l.includes('AssertionError')) ?? '';
    if (run.status !== 0 && said !== '') { caught += 1; console.log(`caught: ${name} (${said.slice(0, 220)})`); } else console.log(`NOT CAUGHT: ${name} (exit ${run.status}) ${run.stderr.slice(0, 300)}`);
  }
  console.log(`one life: ${caught} of ${names.length} plants caught`);
  process.exit(caught === names.length ? 0 : 1);
}

const K = load(undefined, planted === undefined ? 'one-life' : `one-life-${names.indexOf(planted)}`, planted === undefined ? null : PLANTS[planted]);
const at = (f) => require(path.join(K.OUT, `${f}.js`));
const { S, C, D, R, F, G, P, ground } = K;
const GAL = at('cyclical/galaxies');
const BLUE = at('cyclical/last-blue');
const MIX = at('starfieldplus/mix');
const FATED = at('cyclical/fated-hookup');
const { DWARF } = at('starfieldplus/powers');
const { OMEGA_DEFAULT } = at('cyclical/looks');
const LENGTH = 3_600_000;
const values = { ...OMEGA_DEFAULT, minutes: 60, cell: 4, pointer: 'ignore', twinkle: 0, moments: 0, crowd: 0 };
const env = { w: 240, h: 136, pointer: null, solids: [], random: () => 0.5, ground, still: false };
const DETAILS = ['high', 'medium', 'low'];
let now = 0;
S.CYCLICAL_CLOCK.now = () => now;
const moment = (n, f) => C.CYCLE_EPOCH + (n + f) * LENGTH;
let claims = 0;
const ok = (yes, what) => { assert.ok(yes, what); claims += 1; };
const patchOf = (cycle, i) => P.patchIndexOf(cycle.matter.qx[i], cycle.matter.qy[i]);

/* 1. One galaxy, one life, at every DETAIL. */
const N = 420;
const cycles = Object.fromEntries(DETAILS.map((detail) => [detail, R.makeCycle(0, N, { detail })]));
const high = cycles.high;
/** HOME's patches (none while the site has no HOME). */
const homes = Array.from({ length: high.matter.n }, (_, p) => p).filter((p) => GAL.galaxySeed(0, N, high.matter, p) === GAL.HOME_SEED);
for (const detail of ['medium', 'low']) {
  const cycle = cycles[detail];
  const { matter } = cycle;
  let [other, made, looked, home, first, unlike] = [0, 0, 0, 0, '', ''];
  const stages = { 20: 0, 28: 0, 36: 0 };
  for (let i = 0; i < matter.n; i += 1) {
    const p = patchOf(cycle, i); // (HIGH has one dot a patch, its own number: check-cyclical-dive)
    const seed = GAL.galaxySeed(0, N, matter, i);
    if (seed === GAL.HOME_SEED) home += 1;
    looked += 1;
    for (const m of [20, 28, 36]) if (F.stageOf(F.fateOf(F.fateAt(cycle, i, F.newFate())), m / 60).stage !== F.stageOf(F.fateOf(F.fateAt(high, p, F.newFate())), m / 60).stage) stages[m] += 1;
    if (['ignite', 'tau', 'swallow', 'owner'].some((key) => cycle[key][i] !== high[key][p])) { other += 1; first ||= `dot ${i}`; }
    const [a, b] = [GAL.specOfDot(cycle, matter, i, seed), GAL.specOfDot(high, high.matter, p, seed)];
    if (JSON.stringify(a) !== JSON.stringify(b)) { made += 1; unlike ||= `${JSON.stringify(a)} / ${JSON.stringify(b)}`; }
  }
  ok(looked > 4000 && other === 0, `${detail.toUpperCase()} and HIGH: ${looked} galaxies, ${other} with another life (at another stage at minute 20: ${stages[20]}, 28: ${stages[28]}, 36: ${stages[36]}${first === '' ? '' : `; ${first}`})`);
  if (homes.length > 0) ok(home > 0, `HOME among them (${home})`);
  ok(made === 0, `and ${made} made otherwise${unlike === '' ? '' : ` (${unlike})`}`);
}
if (homes.length > 0) {
  const lifeAt = (cycle) => { const i = S.homeDotOf(cycle); return ['ignite', 'tau', 'swallow', 'owner'].map((key) => cycle[key][i]).join(); };
  for (let n = N; n < N + 12; n += 1) {
    const said = DETAILS.map((detail) => lifeAt(n === N ? cycles[detail] : R.makeCycle(0, n, { detail })));
    ok(said.every((x) => x === said[0]), `cycle ${n}: HOME lives one life at HIGH, MEDIUM and LOW (${said.join(' / ')})`);
  }
  ok(homes.length > 1 && homes.every((p) => R.lifePatchOf(p) === R.lifePatchOf(homes[0])) && Array.from({ length: high.matter.n }, (_, p) => p).filter((p) => R.lifePatchOf(p) !== p).every((p) => homes.includes(p)), `its ${homes.length} patches live one life, and nobody else's does`);
}
// 1b. HOME switched off, as it is on the site: its patches are galaxies like the rest, each with a life of its own, the same at every DETAIL.
{
  const { HOME } = at('cyclical/home-switch');
  HOME.on = false;
  const [far, near] = ['high', 'low'].map((detail) => R.makeCycle(0, N + 40, { detail }));
  ok(homes.length === 6 && new Set(homes.map((p) => far.swallow[p])).size === 6 && homes.every((p) => R.lifePatchOf(p) === p), `HOME off: its ${homes.length} patches live ${new Set(homes.map((p) => far.swallow[p])).size} lives`);
  let other = 0;
  for (let i = 0; i < near.matter.n; i += 1) if (['ignite', 'tau', 'swallow', 'owner'].some((key) => near[key][i] !== far[key][patchOf(near, i)])) other += 1;
  ok(other === 0, `HOME off: LOW and HIGH, every galaxy one life (${other} have not)`);
  HOME.on = true;
}
{
  const lives = R.patchRailsOf(high);
  ok(lives.swallow.every((x, p) => x === high.swallow[p] && lives.ignite[p] === high.ignite[p]), "the pointer's words (its meeting, its taking) go by the same life as the picture");
  // (Taken in no neat ring: two as far from their hole go at moments of their own.)
  const shares = [];
  for (let p = 0; p < lives.n; p += 1) if (lives.owner[p] === lives.owner[p + 1] && p + 1 < lives.n) shares.push(Math.abs(lives.swallow[p] - lives.swallow[p + 1]));
  shares.sort((a, b) => a - b);
  ok(shares[shares.length >> 1] > 0.01, `neighbours are taken ${(shares[shares.length >> 1] * 60).toFixed(1)} minutes apart, one with another`);
}

/* 2. Two visitors, whenever they come, at any DETAIL. */
/** What somebody has round them in the galaxy they are in: its suns, dead ones, colours, holes, light, gas and crashes. */
function round(state) {
  const g = state.galaxy;
  const laid = D.galaxyValues(state, state.asked);
  const { own, ...lay } = laid;
  return {
    stage: state.phase.place.stage,
    age: g.age,
    suns: g.systems.map((s) => `${s.name} ${s.x} ${s.y} ${s.z} ${s.mass} ${s.heat}`).join('\n'),
    dead: Array.from(g.sb.how.subarray(0, g.systems.length)).join(''),
    rainbow: g.systems.map((s) => (MIX.wildAt(g, s) ? 1 : 0)).join(''),
    holes: g.holes.map((o) => `${o.x} ${o.y} ${o.z} ${o.r}`).join('\n'),
    laid: JSON.stringify(Object.fromEntries(Object.entries(lay).filter(([key]) => key !== 'detail').sort())),
    stopped: [...FATED.FATED_OF.get(g).stopped.keys()].join(),
    crashes: FATED.FATED_OF.get(g).all.map((e) => `${e.id} ${e.kind} ${e.at} ${e.system}:${e.planet}:${e.moon}`).join('\n'),
  };
}
/** Somebody who comes to patch `p` at minute `from` at `detail`, and is looked at at minute `to`, there all the while. */
function visitor(p, detail, from, to, N0 = N) {
  const asked = { ...values, detail };
  now = moment(N0, from / 60);
  const state = D.omegaEngine.init(env, asked);
  state.asked = asked;
  const go = (k) => { for (let j = 0; j < k; j += 1) D.omegaEngine.step(state, asked, env); };
  go(1);
  const { matter } = state.cosmos.cycle;
  let dot = -1;
  for (let i = 0; i < matter.n && dot < 0; i += 1) if (p === 'home' ? i === S.homeDotOf(state.cosmos.cycle) : patchOf(state.cosmos.cycle, i) === p) dot = i;
  assert.ok(dot >= 0, `patch ${p} is on the web at ${detail}`);
  D.dive(state, dot, asked, env);
  for (let k = 0; k < 400 && state.rung !== 'galaxy'; k += 1) go(1);
  go(2 * D.PHASE_EVERY);
  const came = round(state);
  // (The minutes between, a look every fifth of one.)
  for (let m = from; m < to; m += 0.2) { now = moment(N0, Math.min(m, to) / 60); go(D.AGE_EVERY); }
  now = moment(N0, to / 60);
  go(2 * D.PHASE_EVERY);
  return { came, seen: round(state), sky: state.galaxy };
}
{
  // Galaxies every DETAIL has: a spiral, a seat (its heart is its hole's), a small one, and one lit in a vault; alight at 20, there at 40.
  const has = (cycle) => { const out = new Set(); for (let i = 0; i < cycle.matter.n; i += 1) out.add(patchOf(cycle, i)); return out; };
  const [low, medium] = [has(cycles.low), has(cycles.medium)];
  const places = P.placesOf(high);
  const { matterInVault } = at('cyclical/darkmatter');
  const pick = (fits, until = 41) => { for (let p = 0; p < places.kind.length; p += 1) if (low.has(p) && medium.has(p) && places.home[p] === 0 && high.ignite[p] < 19.5 / 60 && high.swallow[p] > until / 60 && fits(p)) return p; return -1; };
  const picked = {
    'a spiral': pick((p) => places.kind[p] === 1 && places.seat[p] < 0 && !matterInVault(high, p)),
    'a giant': pick((p) => places.kind[p] === 2 && !matterInVault(high, p)),
    'one lit in a vault': pick((p) => places.kind[p] > 0 && matterInVault(high, p)),
  };
  for (const [who, p] of Object.entries(picked)) {
    ok(p >= 0, `${who} to visit (patch ${p})`);
    const stayed = visitor(p, 'high', 20, 40);
    ok(stayed.seen.age > stayed.came.age + 0.1 && stayed.seen.dead !== stayed.came.dead && stayed.seen.laid !== stayed.came.laid, `${who}: it aged round the one who stayed, ${stayed.came.age.toFixed(2)} to ${stayed.seen.age.toFixed(2)}, ${stayed.came.dead.split(String(DWARF)).length - 1} dead suns to ${stayed.seen.dead.split(String(DWARF)).length - 1}`);
    ok(stayed.seen.suns === stayed.came.suns && stayed.seen.rainbow === stayed.came.rainbow, `${who}: its suns kept their places and their own colours`);
    // (In the middle of its life too, where its age moves with every look.)
    const midway = visitor(p, 'high', 20, 24.3);
    for (const [when, other] of Object.entries({ 'came at 24.3, LOW': visitor(p, 'low', 24.3, 24.3), 'came at 22.1 and stayed, MEDIUM': visitor(p, 'medium', 22.1, 24.3) })) {
      for (const key of Object.keys(midway.seen)) ok(other.seen[key] === midway.seen[key], `${who} at minute 24.3 (age ${midway.seen.age}): "${key}" the same for the one who came at 20 at HIGH and the one who ${when} (${String(midway.seen[key]).slice(0, 60)} / ${String(other.seen[key]).slice(0, 60)})`);
    }
    ok(midway.seen.age < stayed.seen.age, `${who}: at 24.3 it had still to age (${midway.seen.age.toFixed(3)})`);
    const others = { 'came at 40, HIGH': visitor(p, 'high', 40, 40), 'came at 40, LOW': visitor(p, 'low', 40, 40), 'came at 31.3 and stayed, MEDIUM': visitor(p, 'medium', 31.3, 40), 'came at 20 and stayed, LOW': visitor(p, 'low', 20, 40) };
    for (const [when, other] of Object.entries(others)) {
      for (const key of Object.keys(stayed.seen)) ok(other.seen[key] === stayed.seen[key], `${who} at minute 40: "${key}" the same for the one who came at 20 at HIGH and the one who ${when} (${String(stayed.seen[key]).slice(0, 60)} / ${String(other.seen[key]).slice(0, 60)})`);
    }
    if (who === 'one lit in a vault') ok(stayed.seen.rainbow.split('1').length - 1 > stayed.seen.rainbow.length * 0.12, `${who}: about one system in four is RAINBOW (${stayed.seen.rainbow.split('1').length - 1} of ${stayed.seen.rainbow.length})`);
  }
}

/* 2b. HOME, by its own dot at each DETAIL (each in a patch of its own), at moments of its own life. */
if (homes.length > 0) {
  let [n, cycle, dot] = [N - 1, null, -1];
  do { n += 1; cycle = R.makeCycle(0, n, { detail: 'high' }); dot = S.homeDotOf(cycle); } while (!(cycle.swallow[dot] - cycle.ignite[dot] > 0.15));
  const [from, to] = [(cycle.ignite[dot] + 0.01) * 60, (cycle.ignite[dot] + 0.1) * 60];
  const stayed = visitor('home', 'high', from, to, n);
  ok(stayed.seen.age > stayed.came.age + 0.1, `HOME aged round the one who stayed, ${stayed.came.age.toFixed(2)} to ${stayed.seen.age.toFixed(2)}`);
  for (const detail of ['medium', 'low']) {
    const other = visitor('home', detail, to, to, n).seen;
    for (const key of Object.keys(stayed.seen)) ok(other[key] === stayed.seen[key], `HOME: "${key}" the same for the one who stayed at HIGH and the one who just came at ${detail.toUpperCase()} (${String(stayed.seen[key]).slice(0, 60)} / ${String(other[key]).slice(0, 60)})`);
  }
}

/* 3. Things happen all its life. */
{
  const { fatedOf } = at('cyclical/fated');
  let [all, late, outside, galaxies] = [0, 0, 0, 0];
  for (let p = 0; p < high.matter.n && galaxies < 12; p += 1) {
    if (P.placesOf(high).kind[p] !== 1 || P.placesOf(high).home[p] === 1 || !(high.swallow[p] > high.ignite[p] + 0.3)) continue;
    galaxies += 1;
    const seed = GAL.galaxySeed(0, N, high.matter, p);
    GAL.rememberGalaxy(seed, GAL.specOfDot(high, high.matter, p, seed));
    const fate = { ignite: high.ignite[p], tau: high.tau[p], swallow: high.swallow[p] };
    for (const e of fatedOf(seed, N, 'spiral', GAL.enterGalaxy(seed).systems, fate)) {
      all += 1;
      if (e.at > fate.ignite + fate.tau) late += 1;
      if (e.at < fate.ignite || e.at >= fate.swallow) outside += 1;
    }
  }
  ok(galaxies === 12 && late > all * 0.5 && outside === 0, `crashes go on all a galaxy's life: ${all} in ${galaxies} spirals, ${late} of them after its first burn time, ${outside} before its first light or once it is taken`);
}

/* 3b. A sun dies of age while somebody is there, and a ring or a fall comes due in its system: nobody stopped it. */
{
  // (When each sun dies is SUNS LIVE AND DIE's book now: asked of the book of whoever stands there. The old draw by the galaxy's age named one that happened to die, on today's map alone.)
  const { livedBy } = at('starfieldplus/sun-now');
  const { STEPS } = at('cyclical/book');
  let found = null;
  // (Rare since second suns take some of the places: looked for until it is found.)
  let visits = 0;
  for (let p = 0; p < high.matter.n && found === null && visits < 160; p += 1) {
    if (P.placesOf(high).kind[p] !== 1 || P.placesOf(high).home[p] === 1 || !(high.swallow[p] > high.ignite[p] + 0.3)) continue;
    visits += 1;
    const from = high.ignite[p] + 0.01;
    const { sky } = visitor(p, 'high', from * 60, from * 60);
    const { book } = livedBy(sky);
    // (There from its birth to its death, and a minute over; let out of the galaxy a while before that is taken.)
    const e = FATED.FATED_OF.get(sky).all.find((x) => (x.kind === 'ring' || x.kind === 'fall') && x.at < high.swallow[p] - 0.08 && book.born[x.system] >= 0 && book.dies[x.system] / STEPS > from + 0.02 && book.dies[x.system] / STEPS < x.at - 0.02);
    if (e !== undefined) found = { p, e, from: Math.max(from, book.dies[e.system] / STEPS - 0.02) };
  }
  ok(found !== null, `a ring or a fall due at a sun that dies of age before it (${visits} galaxies looked through)`);
  const { p, e, from } = found;
  const stayed = visitor(p, 'high', from * 60, (e.at + 0.01) * 60);
  ok(stayed.came.dead[e.system] === '0' && stayed.seen.dead[e.system] !== '0', `its sun went out while they were there (system ${e.system}, a ${e.kind} at minute ${(e.at * 60).toFixed(1)}: ${stayed.came.dead[e.system]} to ${stayed.seen.dead[e.system]})`);
  ok(stayed.seen.stopped === '', `and nothing is put down as stopped by them (${stayed.seen.stopped})`);
}

/* 4. The last blue ones, as bright at every DETAIL. */
{
  const meetings = G.meetingsOf(high);
  const most = (cycle) => { const list = BLUE.makeLastBlue(cycle, meetings); const out = new Map(); for (let i = 0; i < cycle.matter.n; i += 1) out.set(patchOf(cycle, i), Array.from(list.bright.subarray(list.from[i], list.from[i + 1])).join()); return out; };
  const [a, b] = [most(high), most(cycles.low)];
  let [lit, other] = [0, 0];
  for (const [p, said] of b) { if (said !== '') lit += 1; if (said !== a.get(p)) other += 1; }
  ok(lit > 100 && other === 0, `two that meet light up as bright at LOW as at HIGH (${lit} galaxies, ${other} otherwise)`);
}
console.log(`check-omega-one-life: OK (${claims} claims)`);
