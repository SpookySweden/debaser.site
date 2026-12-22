#!/usr/bin/env node
/**
 * FATED CRASHES F1, "fated" means everyone sees the same crashes: HOME's fated list depends only on its seed and cycle (and
 * its dot's fate that cycle, itself the cycle's), never on what happened before in the page. Built by OMEGA's own code:
 * HOME entered at a cycle's moment and its list read; built again in the same process after an earlier HOME was played on
 * (its moons sinking, its worlds falling: fate writes those into THE universe's shared planets); at another DETAIL; and in a
 * fresh process. All the lists the same.
 *
 *   node Temp/check-omega-fated-same.cjs [--plants]
 *
 * Found 2026-12-12 (drive runs 25-26): the page's list for HOME cycle 173 was not the one worked out in node, and node's own
 * third build differed from its first. The cause: HOME's systems are THE universe, made once a page and shared by every
 * HOME entered; fate writes its sinking moons and falling worlds onto them (`writeRails`), and an old HOME left without
 * being put back left them so, for the next HOME's list to be made from (a moon gone or a world nearer changes the picks,
 * and every pick after it). The fix (`fated-hookup.ts`): the last fate on a set of systems is put back before another's
 * list is made on them.
 *
 * THE WAY IN (RED-GLOW-2, 2026-12-22): the web has several dots that hold HOME, each with a life of its own, and the list was dealt by the
 * one you came in at. While the first was still there everyone came in by it, so it looked the same; once its hole had taken it, late
 * comers came in by the next and were dealt another list (cycle 173: a fall for one, a ring for the other). It is dealt by HOME's own dot
 * now, whichever way you come in (and once that dot is gone there is no way in), and what of it happens is what falls in that dot's lit life: there is one
 * HOME, and it goes like any other galaxy (Luke, the same day): nothing before its suns, nothing once a hole has it.
 *
 * DETAIL (coordinator-1211, 2026-12-12, "(a)"): the same DETAIL always gives the same list; another DETAIL is another
 * lattice, so HOME's dot and its fate can be another, and the lists may differ only inside the fading stretches (where
 * falls are dealt), the count of differing lines reported. Each event draws from its own stream (`fated.ts`), so one dealt
 * differently there never reshuffles the rest.
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-fated-same-out');
const plant = process.env.FATED_SAME_PLANT;
const one = process.argv.indexOf('--one');

// Plants, on the compiled code: [file, from, to].
const PLANTS = {
  'old-fate-left-on': ['fated-hookup.js', 'if (was !== undefined && was !== live)', 'if (false)'],
  'list-from-math-random': ['fated.js', 'const random = (0, universe_1.seeded)((base ^', 'const random = Math.random || (0, universe_1.seeded)((base ^'],
  // Dealt by the dot you came in at, as it was.
  'dealt-by-the-way-in': ['sim.js', '=== galaxies_1.HOME_SEED ? homeDotOf(state.cycle) : dot;', '=== galaxies_1.HOME_SEED ? dot : dot;'],
  // Played outside HOME's lit life.
  'played-when-taken': ['fated-live.js', '.filter((e) => e.at >= live.lives[0] && e.at < live.lives[1])', ''],
  // One stream for the whole list again: an event dealt differently inside a fading stretch reshuffles every one after it.
  'one-stream-for-all': ['fated.js', 'const random = (0, universe_1.seeded)((base ^ Math.imul(i + 1, 0x9e3779b1)) >>> 0);', ''],
};

if (process.argv.includes('--plants')) {
  let caught = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, FATED_SAME_PLANT: name }, encoding: 'utf8' });
    const said = `${run.stdout}${run.stderr}`.split('\n').find((l) => l.includes('AssertionError')) ?? '';
    // A plant whose text was not found in the compiled code planted nothing: never a catch.
    if (run.status !== 0 && said !== '' && !said.includes('plant text found')) {
      caught += 1;
      console.log(`caught: ${name} (${said.slice(0, 160)})`);
    } else console.log(`NOT CAUGHT: ${name} (exit ${run.status})`);
  }
  console.log(`FATED same list: ${caught} of ${Object.keys(PLANTS).length} plants caught`);
  process.exit(caught === Object.keys(PLANTS).length ? 0 : 1);
}

if (one < 0) {
  fs.rmSync(OUT, { recursive: true, force: true });
  execFileSync(
    process.execPath,
    [
      path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/dive.ts', 'app/lib/backdrops/cyclical/def.ts', 'app/lib/backdrops/engine.ts',
      '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--lib', 'es2023,dom,dom.iterable', '--skipLibCheck', '--strict', '--types', 'node',
    ],
    { cwd: ROOT, stdio: 'inherit' },
  );
  if (plant !== undefined) {
    const [file, from, to] = PLANTS[plant];
    const at = path.join(OUT, 'backdrops', 'cyclical', file);
    const text = fs.readFileSync(at, 'utf8');
    assert.ok(text.includes(from), `plant text found: ${plant}`);
    fs.writeFileSync(at, text.replace(from, to));
  }
}

const at = (file) => require(path.join(OUT, 'backdrops', 'cyclical', `${file}.js`));
const S = at('sim');
const C = at('cycle');
const D = at('dive');
const G = at('galaxies');
const H = at('fated-hookup');
const F = at('fated');
const FA = at('fate');
const { CYCLICAL_DEF } = at('def');
const K = require(path.join(OUT, 'backdrops', 'knobs.js'));
const CYCLE_MS = 60 * 60_000;
let clock = 0;
S.CYCLICAL_CLOCK.now = () => clock;

/** HOME entered at cycle `n`, `share` of the way in, at DETAIL `detail`, by the first of its ways in still there or the `door`th; then played on to `later` (null: not). Its list, as words. */
function homeList(n, share, detail, later = null, door = 0) {
  clock = C.CYCLE_EPOCH + (n + share) * CYCLE_MS;
  const env = { w: 228, h: 128, pointer: null, solids: [], random: () => 0.5, ground: 0 };
  const v = K.parseValues(CYCLICAL_DEF, { ...CYCLICAL_DEF.defaults, detail, twinkle: 0, crowd: 0 });
  const state = D.omegaEngine.init(env, v);
  D.omegaEngine.step(state, v, env);
  const { matter } = state.cosmos.cycle;
  const doors = [];
  for (let i = 0; i < matter.n; i += 1) if (state.cosmos.rails.matterIn[i] !== 1 && G.galaxySeed(state.cosmos.u, state.cosmos.n, matter, i) === G.HOME_SEED) doors.push(i);
  if (doors.length <= door) return null;
  const dot = doors[door];
  D.dive(state, dot, v, env);
  for (let k = 0; k < 900 && state.rung !== 'galaxy'; k += 1) D.omegaEngine.step(state, v, env);
  // (OUT BEFORE THE END, 2026-12-22: once its own dot is taken there is no HOME to go into, by any of its dots.)
  if (state.rung !== 'galaxy' && state.cosmos.rails.matterIn[S.homeDotOf(state.cosmos.cycle)] === 1) return { shut: true, doors: doors.length };
  D.omegaEngine.step(state, v, env);
  const live = H.FATED_OF.get(state.galaxy);
  if (live === undefined) return null;
  // (Its hole takes it with you in it, and you are put out: OUT BEFORE THE END. What is asked after is the HOME that was played.)
  const { phase, galaxy } = state;
  const words = live.all.map((e) => `${e.id} ${e.kind} ${e.at.toFixed(6)} ${e.system}:${e.planet}:${e.moon}`).join('\n');
  // Played on: the clock moved through the rest of the cycle a step at a time, so fate sinks its moons and drops its worlds.
  if (later !== null) {
    for (let k = 0; k <= 40; k += 1) {
      clock = C.CYCLE_EPOCH + (n + share + ((later - share) * k) / 40) * CYCLE_MS;
      D.omegaEngine.step(state, v, env);
    }
  }
  // HOME's fading stretch this cycle (its own dot's fate, which is that dot's at this DETAIL): where its falls may be dealt.
  const own = S.homeDotOf(state.cosmos.cycle);
  const fate = FA.fateOf(FA.fateAt(state.cosmos.cycle, own, FA.newFate()));
  const lived = FA.fateOf(phase.life.fate);
  const one = lived.ignite === fate.ignite && lived.tau === fate.tau && lived.swallow === fate.swallow;
  const outside = live.events.filter((e) => !(e.at >= lived.ignite && e.at < lived.swallow)).length;
  const fading = F.fadingOf(fate);
  return { words, count: live.all.length, written: wrote(galaxy.systems), fading, fate, state, live, dot, doors: doors.length, outside, one, gone: state.cosmos.rails.matterIn[own] === 1 };
}

/** How many of the universe's planets and moons fate has moved off their rails or taken (a planet gone, a moon gone). */
const MADE = new Map();
function wrote(systems) {
  let moved = 0;
  systems.forEach((s, k) => s.planets.forEach((p, j) => {
    const key = `${k}:${j}`;
    if (!MADE.has(key)) MADE.set(key, { a: p.a, moons: p.moons.map((m) => m.a) });
    const was = MADE.get(key);
    if (p.a !== was.a || p.gone === true || p.moons.length !== was.moons.length || p.moons.some((m, i) => m.a !== was.moons[i])) moved += 1;
  }));
  return moved;
}

if (one >= 0) {
  // A fresh process: one list, printed.
  const [n, share, detail] = process.argv.slice(one + 1);
  const got = homeList(Number(n), Number(share), detail);
  process.stdout.write(JSON.stringify(got === null ? null : got.words));
  process.exit(0);
}

/** Where two lists first part (for a claim's words). */
const parted = (a, b) => {
  if (a === null || b === null) return 'not built';
  const [x, y] = [a.split('\n'), b.split('\n')];
  const k = x.findIndex((line, i) => line !== y[i]);
  return k < 0 && x.length === y.length ? 'same' : `line ${k}: "${x[k]}" / "${y[k]}" (${x.length} / ${y.length})`;
};
let claims = 0;
const ok = (cond, what) => {
  assert.ok(cond, what);
  claims += 1;
};

// The cycles: the next few from a fixed moment (the check's own clock, not the real one), HOME free at 30% into each.
const FIRST = 170;
let played = 0;
// (DETAIL's claims last: the rest are made for every cycle first.)
const details = [];
let checked = 0;
let [ways, whenGone, playedOut] = [0, 0, 0];
for (let n = FIRST; n < FIRST + 4; n += 1) {
  const first = homeList(n, 0.3, 'high');
  if (first === null) continue;
  checked += 1;
  // The first HOME played on through the cycle: fate writes its sinkings into the shared planets.
  const playedOn = homeList(n, 0.3, 'high', 0.95);
  played = Math.max(played, playedOn.written);
  ok(playedOn.words === first.words, `cycle ${n}: built again in the same process, the same ${first.count} events (${parted(first.words, playedOn.words)})`);
  const again = homeList(n, 0.3, 'high');
  ok(again.words === first.words, `cycle ${n}: built a third time, after a HOME played on to the cycle's end (${playedOn.written} planets written), the same ${first.count} events (${parted(first.words, again.words)})`);
  const low = homeList(n, 0.3, 'low');
  const lowAgain = homeList(n, 0.3, 'low', 0.95) && homeList(n, 0.3, 'low');
  ok(low !== null && lowAgain !== null && lowAgain.words === low.words, `cycle ${n}: at DETAIL LOW, built again after a LOW HOME played on, the same ${low && low.count} events (${parted(low && low.words, lowAgain && lowAgain.words)})`);
  if (low !== null) details.push([n, first, low]);
  const late = homeList(n, 0.6, 'high');
  ok(late !== null, `cycle ${n}: at 60% one of its dots is still there`);
  if (!late.shut) ok(late.words === first.words, `cycle ${n}: HOME entered later in the cycle (60%), the same ${first.count} events (${parted(first.words, late && late.words)})`);
  // Every other way in, early and late, HOME's own dot taken or not.
  for (const share of [0.3, 0.6, 0.72]) {
    const first0 = share === 0.3 ? first : share === 0.6 ? late : homeList(n, share, 'high');
    if (first0 === null) continue; // (every way in taken by then)
    for (let door = share === 0.72 || first0.shut ? 0 : 1; door < first0.doors; door += 1) {
      const by = homeList(n, share, 'high', null, door);
      if (first0.shut || by.shut) {
        ok(first0.shut && by.shut, `cycle ${n}: HOME's own dot gone at ${share}, its dot number ${door} leads nowhere either`);
        whenGone += 1;
        continue;
      }
      ok(by.words === first.words, `cycle ${n}: HOME entered by its dot ${by.dot} at ${share}${by.gone ? ', its own dot gone' : ''}, the same ${first.count} events (${parted(first.words, by.words)})`);
      ok(by.one, `cycle ${n}: and it lives HOME's one life there (dot ${by.dot} at ${share})`);
      ways += 1;
      playedOut += by.outside;
    }
    if (!first0.shut) playedOut += first0.outside;
  }
  const fresh = spawnSync(process.execPath, [__filename, '--one', String(n), '0.3', 'high'], { env: { ...process.env, FATED_SAME_PLANT: '' }, encoding: 'utf8' });
  ok(fresh.status === 0 && JSON.parse(fresh.stdout) === first.words, `cycle ${n}: in a fresh process, the same ${first.count} events`);
}
// Another DETAIL is another lattice, so HOME's dot (and with it the dot's fate) can be another: its fading stretch, where
// falls are dealt, may sit elsewhere (coordinator-1211, 2026-12-12, "(a)": each reader's own cosmos rules). The lists may
// differ only there, and on what that touched: a line not in both lists lies inside one of the two fading stretches, or (a
// consequence) is on a world or sun that an earlier differing line was on (a world fallen in one list is not there for a
// later comet; a moon broken, or an event APART on the same world, moves the next pick there). Nothing else.
const span = (s) => (s === null ? 'none' : `${s[0].toFixed(3)}..${s[1].toFixed(3)}`);
/** The lines of two lists that differ, and those of them not explained (outside both stretches, on no body touched before). */
function differing(x, y, stretches) {
  const parse = (l) => {
    const [id, kind, when, where] = l.split(' ');
    const [system, planet] = where.split(':').map(Number);
    return { l, id, kind, at: Number(when), body: planet < 0 ? `${system}:s` : `${system}:${planet}` };
  };
  const [sx, sy] = [new Set(x), new Set(y)];
  const odd = [...x.filter((l) => !sy.has(l)), ...y.filter((l) => !sx.has(l))].map(parse).sort((p, q) => p.at - q.at);
  const byId = new Map();
  for (const e of odd) byId.set(e.id, [...(byId.get(e.id) ?? []), e]);
  const touched = new Set();
  const [inside, after, unexplained] = [[], [], []];
  for (const e of odd) {
    if (stretches.some((s) => s !== null && e.at >= s[0] && e.at < s[1])) inside.push(e);
    else if (byId.get(e.id).some((v) => touched.has(v.body))) after.push(e);
    else unexplained.push(e);
    touched.add(e.body);
  }
  return { odd: odd.length, inside: inside.length, after: after.length, unexplained: unexplained.map((e) => e.l) };
}
let [differ, inside, after] = [0, 0, 0];
for (const [n, high, low] of details) {
  const d = differing(high.words.split('\n'), low.words.split('\n'), [high.fading, low.fading]);
  [differ, inside, after] = [differ + d.odd, inside + d.inside, after + d.after];
  ok(d.unexplained.length === 0, `cycle ${n}: DETAIL HIGH and LOW (fading ${span(high.fading)} / ${span(low.fading)}) differ in ${d.odd} event lines of ${high.count} / ${low.count}: ${d.inside} inside a fading stretch, ${d.after} on a body one of those touched${d.unexplained.length === 0 ? '' : `; NOT explained: ${d.unexplained.slice(0, 3).join(' | ')}`}`);
}
console.log(`DETAIL HIGH against LOW: ${differ} event lines differ across ${details.length} cycles (${inside} inside fate's fading stretches, ${after} on a body those touched)`);

// The same, over many cycles, straight from the list's own maker: HOME's systems as fate found them, and its fate against
// the same fate with the fading stretch moved (as another DETAIL's dot can have it).
{
  const base = homeList(FIRST, 0.3, 'high');
  at('fated-live').fatedRestore(base.live);
  const systems = structuredClone(base.state.galaxy.systems);
  const lines = (n, fate) => F.fatedOf(G.HOME_SEED, n, 'spiral', systems, fate, true).map((e) => `${e.id} ${e.kind} ${e.at.toFixed(6)} ${e.system}:${e.planet}:${e.moon}`);
  let [lists, odd, ins, aft, bad, example] = [0, 0, 0, 0, 0, ''];
  for (let n = 0; n < 200; n += 1) {
    for (const shift of [-0.12, 0.07, 0.2]) {
      const [a, b] = [{ ...base.fate }, { ...base.fate, ignite: base.fate.ignite + shift, swallow: base.fate.swallow + shift }];
      const d = differing(lines(n, a), lines(n, b), [F.fadingOf(a), F.fadingOf(b)]);
      [lists, odd, ins, aft, bad] = [lists + 1, odd + d.odd, ins + d.inside, aft + d.after, bad + d.unexplained.length];
      if (example === '' && d.unexplained.length > 0) example = `cycle ${n}, moved ${shift}: ${d.unexplained[0]}`;
    }
  }
  ok(bad === 0, `HOME's list with its fading stretch moved, ${lists} lists: ${odd} event lines differ, ${ins} inside the stretches, ${aft} on a body those touched, ${bad} not explained${example === '' ? '' : ` (first: ${example})`}`);
  console.log(`HOME's fading stretch moved: ${odd} event lines differ over ${lists} lists (${ins} inside the stretches, ${aft} on a body those touched, ${bad} not explained)`);
}
ok(checked >= 3, `HOME checked in ${checked} of 4 cycles (free to enter at 30%)`);
ok(ways > 5 && whenGone > 0, `HOME entered ${ways} other ways, and ${whenGone} not, its own dot taken`);
ok(playedOut === 0, `and nothing is played outside HOME's lit life (${playedOut})`);
ok(played > 0, `a played-on HOME did write fate into the shared planets (${played} planets), so the builds after it were tested against that`);
console.log(`FATED same list: ${claims} claims held`);
