/* eslint-disable */
/**
 * THE SHARED PACE, its first step (`app/lib/backdrops/starfieldplus/shared-pace.ts`, `?pace=1`): the universe runs quick while nobody acts in it and sinks to a calm pace while somebody does.
 *   sum    the closed sums are what small steps add up to; the moment undone is the real time again; it never goes back, never stands, never leaps, whatever the list
 *   law    quick till somebody stands on a world; down in four seconds; held half a minute after the last of it; let go in twenty; a clock of one's own moves nothing; the corner's words
 *   ride   in the sky itself: quick as today from orbit; landed, a middling world's day is minutes long and the sun goes the right way; gone up again and left alone, quick once more
 *   two    one who did all that and one just come with the same list: the same sun, the same weather, every cell the same
 *   off    without the key the universe's moment is the real clock's, to the bit
 *   node Temp/check-omega-pace.cjs [--plants [name]] [--part sum,ride]
 */
'use strict';
const own = process.env.PACE_PART; process.env.ONE_TIME_PART ??= 'pace';
const P1 = require('./check-omega-one-time.cjs'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const { clock, pass, differ } = P1, PARTS = ['sum', 'law', 'ride', 'two', 'off'], BUILT = path.join(__dirname, 'pace-out'), S = 'backdrops/starfieldplus/';
/** [the part that must go red, whose code (`both`, or only `come`, the one just come), file, from, to] */
const PLANTS = {
  'years slowed by the day\'s own factor': ['ride', 'both', S + 'shared-pace.ts', 'year: 2_788_000 / 144 };', 'year: 1238 / 144 };'],
  "the weather's year at the quick pace": ['two', 'come', S + 'world-pace.ts', '  return orbitAt(day, 0);', '  return day;'],
  'the moment not carried over a change': ['sum', 'both', S + 'shared-pace.ts', 'moment: momentAt(real),', 'moment: real,'],
  'it lets go at once': ['law', 'both', S + 'shared-pace.ts', 'real - WORK.quiet >= LAW.holds', 'true'],
  'another law for the one who comes': ['two', 'come', S + 'shared-pace.ts', 'day: 1238 / 144,', 'day: 1240 / 144,'],
  'the pace sinks for a clock of one\'s own': ['law', 'both', S + 'shared-pace.ts', 'const people = free ? 0 :', 'const people = false ? 0 :'],
  'on without the key': ['off', 'both', S + 'shared-pace.ts', 'PACE = { on: false as boolean', 'PACE = { on: true as boolean'],
};

/** A page with the key: its universe by the real clock, folded through its own list. */
function page(dir, on = true) {
  const p = P1.open(dir, on), need = (f) => require(path.join(dir, 'backdrops', f));
  const [Q, C, K] = ['starfieldplus/shared-pace.js', 'cyclical/cycle.js', 'cyclical/sim.js'].map(need);
  if (on) Q.PACE.on = true;
  K.CYCLICAL_CLOCK.real = () => clock.real; K.CYCLICAL_CLOCK.now = () => C.universeMs(clock.real);
  return Object.assign(p, { Q, C, since: () => (clock.real - C.CYCLE_EPOCH) / 1000 });
}
/** Degrees the sun goes over the ground of the world visited, for each real second (under 0: from east to west, as it should). */
function sunPace(p, seconds = 20) {
  const g = p.galaxy, { system: k, planet: q } = g.visit, { dayTime, orbitTime } = p.M.state, at = () => { const s = P1.sunIn(p, k, q, dayTime(g, k), orbitTime(g, k)); return Math.atan2(s[2], s[0]); };
  let was = at(), gone = 0; for (let n = 0; n < seconds * 10; n += 1) { pass([p], 0.1, 60); const now = at(); gone += Math.atan2(Math.sin(now - was), Math.cos(now - was)); was = now; }
  return (gone * 180) / Math.PI / seconds;
}

function part(name, mine, come) {
  const words = [], ok = (good, said) => { assert.ok(good, said); words.push(`  ${name}: ${said}`); };
  const Q = require(path.join(mine, 'backdrops/starfieldplus/shared-pace.js')), EPOCH = require(path.join(mine, 'backdrops/cyclical/cycle.js')).CYCLE_EPOCH;
  if (name === 'sum') {
    Q.forget(); const at = 2.3e6, turns = [[0, 0.865, 4], [200, 0.98, 1.5], [201, 0.4, 20], [215, 0.865, 3], [900, 0, 17]]; let [worst, undone, back, leap, still, m, r, was] = [0, 0, 0, 0, 0, at, at, at], n = 0;
    for (let t = 0; t <= 1000; t += 0.01) { const real = at + t; while (n < turns.length && t >= turns[n][0]) { Q.turnTo(real, turns[n][1], turns[n][2], 'world'); n += 1; }
      const now = Q.momentAt(real), rails = Q.railsAt(real); if (t > 0) { const d = Q.depthAt(real - 0.005); m += 0.01 * Q.SINKS.day ** -d; r += 0.01 * Q.SINKS.year ** -d; }
      worst = Math.max(worst, Math.abs(now - m), Math.abs(rails - r)); if (now < was) back += 1; if (now - was > 0.0100001) leap += 1; if (t > 0 && now - was < 0.0005) still += 1; was = now; undone = Math.max(undone, Math.abs(Q.realAt(now) - real)); }
    ok(worst < 2e-3, `five changes in a thousand seconds: the sums are what 100,000 small steps add up to, within ${worst.toExponential(1)} s`);
    ok(undone < 1e-4, `the moment undone is the real time again, within ${undone.toExponential(1)} s`); ok(back === 0 && leap === 0 && still === 0, `it never went back (${back}), leapt (${leap}) or stood (${still})`);
    ok([0, 0.5, 1, 3, 50].every((n) => Q.depthOf(n) < 1) && Q.depthOf(1) > 0.95 && Q.depthOf(50) === Q.depthOf(1), `one at work brings it ${Q.depthOf(1).toFixed(2)} of the way down, fifty no deeper, and never the whole`);
  }
  if (name === 'law') {
    Q.forget(); const { paceLine } = require(path.join(mine, 'backdrops/cyclical/readout.js')), at = 2.3e6, corner = (t) => paceLine(0.33, true, 1238 * Q.speedAt(at + t), 28e6 * 31_557_600 * Q.speedAt(at + t), Q.yearsRate(at + t)), run = (from, to, standing, riding = false, free = false) => { for (let t = from; t < to; t += 1 / 60) Q.paceStep(at + t, standing, riding, free); return Q.depthAt(at + to); };
    ok(run(0, 30, false) === 0 && Q.TURNS.list.length === 0 && Q.paceWords(at + 30) === null, 'nobody at work: quick, and not a word'); ok(corner(30).startsWith('ITS DAYS 1 S = 21 MIN · ITS YEARS 1 S = 32 DAYS · THE UNIVERSE 1 S = 28 MILLION'), `quick, the corner says of days and of years what is true: ${corner(30)}`);
    ok(Math.abs(run(30, 34.2, true) - Q.depthOf(1)) < 1e-9, 'somebody on a world: down in four seconds'); ok(Q.paceWords(at + 33) === 'THE UNIVERSE SLOWS: YOU ARE ON A WORLD' && Q.paceWords(at + 34.2) === 'THE UNIVERSE RUNS SLOW: YOU ARE ON A WORLD', 'and the corner says so');
    ok(corner(34.2).startsWith('ITS WORLDS 1 S = 2.'), `slow, they are one: ${corner(34.2)}`); run(34.2, 600, true); ok(Q.TURNS.list.length === 1, 'ten minutes there are one line of the list'); ok(run(600, 629, false) === Q.depthOf(1) && Q.paceWords(at + 628) === 'THE UNIVERSE RUNS SLOW A WHILE LONGER', 'gone, it holds for half a minute, and the corner no longer says that one is there'); ok(run(629, 629.5, true) === Q.depthOf(1) && Q.paceWords(at + 629.5) === 'THE UNIVERSE RUNS SLOW: YOU ARE ON A WORLD', 'come back meanwhile: said again'); run(629.5, 658.6, false); const mid = run(658.6, 670, false); ok(mid > 0.1 && mid < Q.depthOf(1) && Q.paceWords(at + 670) === 'THE UNIVERSE GATHERS PACE AGAIN', `then lets go softly (${mid.toFixed(2)} of the way down ten seconds on)`);
    ok(run(670, 682, false) === 0, 'and is quick again after twenty'); Q.didDeed(at + 690); ok(run(690, 694.2, false) > 0.8, 'something changed brings it down too'); ok(run(694.2, 750, false) === 0, 'and holds as long as any');
    ok(run(750, 760, true, false, true) === 0, 'a clock of one\'s own moves nothing');
  }
  const first = (at, on = true) => { clock.real = EPOCH + 24 * 3_600_000 + at * 1000; return page(mine, on); };
  if (name === 'ride' || name === 'two') {
    const a = first(1300), dot = P1.dotOf(a, 0), where = P1.go(a, dot), g = a.galaxy, body = a.M.turns.turnBody(g.systems, ...where), { dayTime, orbitTime, simTime } = a.M.state;
    ok(Math.abs(dayTime(g, 0) - simTime(g)) < 1e-6 && Math.abs(orbitTime(g, 0) - simTime(g)) < 1e-6, `from orbit, nobody yet on a world: days and years are today\'s (apart ${(dayTime(g, 0) - simTime(g)).toExponential(1)}, ${(orbitTime(g, 0) - simTime(g)).toExponential(1)} s; ${a.Q.TURNS.list.length} changes)`);
    const before = sunPace(a, 5); P1.down(a); pass([a], 6); const depth = a.Q.depthAt(a.since()), slow = sunPace(a, 20);
    const day = 360 / Math.abs(slow) / 60, D = a.Q.depthOf(1), want = (2 * Math.PI) / Math.abs(body.spin * 8.597 ** -D - g.systems[where[0]].planets[where[1]].n * 19361 ** -D) / 60;
    ok(depth > 0.95, `landed on world ${where}: the universe is ${depth.toFixed(2)} of the way down`);
    ok(Math.abs(day / want - 1) < 0.03, `its day is ${day.toFixed(1)} minutes from sun to sun, by its turning and its year ${want.toFixed(1)}; seen from orbit, quick, the sun took ${(360 / Math.abs(before)).toFixed(0)} s`);
    ok(slow < 0 === body.spin > 0, 'and the sun goes the right way'); const u0 = a.C.universeMs(clock.real); pass([a], 60, 30); ok(Math.abs((a.C.universeMs(clock.real) - u0) / 60000 / a.Q.SINKS.day ** -a.Q.depthOf(1) - 1) < 1e-4, `a minute there is ${((a.C.universeMs(clock.real) - u0) / 1000).toFixed(1)} s of the universe`);
    ok(Math.abs(a.M.state.simTime(a.galaxy) - (a.C.universeMs(clock.real) - a.state.line.start) / 1000) < 0.05, `and its worlds are at the universe\'s moment, within ${Math.abs(a.M.state.simTime(a.galaxy) - (a.C.universeMs(clock.real) - a.state.line.start) / 1000).toFixed(3)} s`);
    if (name === 'ride') { P1.up(a); pass([a], 62, 30); ok(a.Q.depthAt(a.since()) === 0, 'up again and left alone: quick once more'); const after = sunPace(a, 5); ok(Math.abs(after / before - 1) < 0.25, `the sun goes round as before (${after.toFixed(1)} degrees a second, it was ${before.toFixed(1)})`); }
    else {
      pass([a], 240, 10); const b = page(come); [b.Q.TURNS.list, b.Q.PACE.writes, b.state.line] = [a.Q.TURNS.list, false, undefined]; P1.go(b, dot, where); pass([a, b], 40); P1.given(a, b); pass([a, b], 4);
      const [x, y] = [P1.hour(a), P1.hour(b)], sun = Math.acos(Math.min(1, x.sun.reduce((s, v, i) => s + v * y.sun[i], 0))) * 180 / Math.PI;
      ok(sun < 1e-3 && x.tick === y.tick && x.cloud.every((v, i) => v === y.cloud[i]), `five minutes there and one just come with the same list: suns ${sun.toFixed(6)} degrees apart, steps ${x.tick} and ${y.tick} of the weather, the same clouds`);
      for (const p of [a, b]) { p.galaxy.terrain.seen.clear(); for (const [m, n] of [['nightsky', 'drawSmall'], ['galaxy', 'drawGalaxy'], ['heartveil', 'drawVeils']]) p.M[m][n] = () => 0; }
      let cells = 0, inks = 0; for (let n = 0; n < 4; n += 1) { pass([a, b], 1 / 3); for (const p of [a, b]) p.env.still = p.galaxy.terrain.whole = true; const [one, two] = [a.draw(), b.draw()]; for (const p of [a, b]) p.env.still = false; if (n > 0) cells = Math.max(cells, differ(one, two)); inks = new Set(one).size; }
      const storms = [a, b].map((p) => p.galaxy.storms.list.map((s) => s.name).sort().join(' ')); ok(storms[0] === storms[1] && storms[0] !== '', `the same storms (${storms[0]})`); ok(cells === 0 && inks > 20, `${cells} of ${P1.W * P1.H} cells differ (${inks} inks)`);
    }
  }
  if (name === 'off') { const a = first(1300, false), g = (P1.go(a, P1.dotOf(a, 0)), a.galaxy); P1.down(a); ok(a.C.universeMs(clock.real) === clock.real && !a.Q.PACE.on && a.Q.TURNS.list.length === 0, 'the moment is the real clock\'s, and no list is kept, down on the ground too'); ok(['?pace=1', '?pace=0', ''].map(a.Q.paceAsked).join() === 'true,false,false', 'the address asks for it with ?pace=1'); ok(g.ease < 0.5, 'the ground slows time as it did'); }
  return words;
}

const run = (name, mine, come) => new Promise((done) => { const c = spawn(process.execPath, [__filename], { env: { ...process.env, PACE_PART: name, PACE_MINE: mine, PACE_COME: come } }); let out = ''; for (const s of [c.stdout, c.stderr]) s.on('data', (d) => (out += d)); c.on('close', (status) => done({ status, out })); });
const red = (out) => (out.match(/AssertionError[^\n]*/) ?? [out.slice(-1200)])[0].slice(0, 500);
async function main() {
  const arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }; let bad = 0; P1.build(BUILT);
  if (!process.argv.includes('--plants')) for (const got of await Promise.all(PARTS.filter((n) => arg('--part') === null || arg('--part').split(',').includes(n)).map(async (n) => ({ n, ...(await run(n, BUILT, BUILT)) })))) { if (got.status !== 0) bad += 1; console.log(got.status === 0 ? got.out.trimEnd() : `RED ${got.n}: ${red(got.out)}`); }
  else for (const [name, [asked, whose, file, from, to]] of Object.entries(PLANTS)) { if (arg('--plants') && !name.includes(arg('--plants'))) continue; const dir = path.join(__dirname, 'pace-out-plant'); fs.rmSync(dir, { recursive: true, force: true }); fs.cpSync(BUILT, dir, { recursive: true }); const src = P1.text(file), found = src.split(from).length === 2; fs.writeFileSync(path.join(dir, file.replace(/\.ts$/, '.js')), P1.js(src.replace(from, () => to)));
    const got = found ? await run(asked, whose === 'both' ? dir : BUILT, dir) : { status: 0, out: 'its text is not in the code' }, caught = got.status !== 0 && /AssertionError/.test(got.out); if (!caught) bad += 1; console.log(`${caught ? 'caught' : 'MISSED'}: ${name}, by ${asked}: ${red(got.out)}`); fs.rmSync(dir, { recursive: true, force: true }); }
  fs.rmSync(BUILT, { recursive: true, force: true }); console.log(bad === 0 ? 'check-omega-pace: all held' : `check-omega-pace: ${bad} RED`); process.exit(bad === 0 ? 0 : 1);
}
if (own) console.log(part(own, process.env.PACE_MINE, process.env.PACE_COME).join('\n')); else void main();
