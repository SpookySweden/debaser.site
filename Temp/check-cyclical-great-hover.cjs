/**
 * GL2b THE GREAT LIST, hooked up (GALAXY-LIFE line 449: "Hover on a galaxy: what meets it and when, which hole takes it and
 * when"; "made in slices under budget"). The real engine, compiled fresh:
 *   1. SLICES: `meetingsSoon` with a budget of one step a call gives exactly `meetingsOf`'s list (a separate making of the
 *      cycle), over many calls, and caches it (the next call is the same list at once);
 *   2. THE WORDS (`meetingWords`): the next meeting (MEETS), the one under way (MEETING ... SINCE), the last (MET); great or a
 *      quiet join by the kept set; the taking said until it happens; nothing for a galaxy with neither;
 *   3. THE HOVER (omega engine at minute 18 of cycle 24): a galaxy with a great meeting ahead says it, word for word as
 *      `meetingWords` says it from `keptOf(meetingsOf)`, and so does one with a quiet join; HOME's says its taking and no
 *      meeting (that is by decree; it goes like any other since 2026-12-22);
 *   4. IN A PAGE: nothing is made inside a frame: the first picture of the web asks for idle time, once, so that the last blue ones shine
 *      with nobody pointing (THE LONG RED GLOW, 2026-12-22; only a hover asked until then); a hover meanwhile asks no second time and
 *      says no meeting yet; once the idle slices have run, the same hover says it;
 *   5. IN THE WORKER (backdrop.worker.ts answers the hover; no window, no idle callback): made over several timed slices, not at once.
 * Run: node Temp/check-cyclical-great-hover.cjs  (compiles itself)
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/cyclical-great-hover-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const LIB = process.env.GREAT_HOVER_LIB || path.join(ROOT, 'app', 'lib');
const OUT_DIR = path.join(ROOT, 'Temp', 'cyclical-great-hover-out' + (process.env.GREAT_HOVER_LIB ? '-plant' : ''));
fs.rmSync(OUT_DIR, { recursive: true, force: true });
const files = ['cyclical/dive.ts', 'cyclical/def.ts', 'engine.ts', 'knobs.ts'].map((f) => path.join(LIB, 'backdrops', f));
const made = spawnSync(process.execPath, [require.resolve('typescript/bin/tsc'), ...files, '--outDir', OUT_DIR, '--rootDir', LIB, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { cwd: ROOT, encoding: 'utf8' });
assert.ok(fs.existsSync(path.join(OUT_DIR, 'backdrops', 'cyclical', 'sim.js')), `the compile made nothing: ${(made.stdout || '') + (made.stderr || '')}`.slice(0, 900));
const OUT = path.join(OUT_DIR, 'backdrops');
const O = require(OUT + '/cyclical/dive.js');
const S = require(OUT + '/cyclical/sim.js');
const C = require(OUT + '/cyclical/cycle.js');
const K = require(OUT + '/knobs.js');
const E = require(OUT + '/engine.js');
const G = require(OUT + '/cyclical/great.js');
const R = require(OUT + '/cyclical/rails.js');
const P = require(OUT + '/cyclical/places.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
S.AUTO.on = false;
const flat = (list) => JSON.stringify(list.map((m) => [m.i, m.j, m.start, m.end, m.tally, m.place, m.major, m.lighter, m.youngest]));

// 1. Slices.
{
  let calls = 0;
  let tick = 0;
  const cycle = R.makeCycle(0, 33, { detail: 'high' });
  let got = null;
  while (got === null) {
    calls += 1;
    assert.ok(calls < 10000, 'the sliced search ends');
    got = G.meetingsSoon(cycle, 0, () => (tick += 1));
  }
  const whole = G.meetingsOf(R.makeCycle(0, 33, { detail: 'high' }));
  assert.ok(calls > 100, `it was made over many calls (${calls}), one step at a time`);
  assert.equal(flat(got), flat(whole), 'the list made in slices is the list made at once');
  assert.equal(G.meetingsSoon(cycle, 0, () => (tick += 1)), got, 'and it is kept: asked again, the same list at once');
  assert.equal(G.meetingsOf(cycle), got, 'meetingsOf reads the same kept list');
  console.log(`1. slices: ${calls} calls of one step make the ${got.length} meetings of cycle 33, the same as made at once`);
}

// 2. The words.
{
  const a = { i: 4, j: 9, start: 0.3, end: 0.3 + 8 / 60, len: 8 / 60, tally: 'A', place: 'thread', major: true, lighter: 1, youngest: 0.05 };
  const b = { i: 4, j: 12, start: 0.62, end: 0.62 + 4 / 60, len: 4 / 60, tally: 'C', place: 'thread', major: false, lighter: 0, youngest: 0.4 };
  const kinds = { 4: 'spiral', 9: 'giant', 12: 'dwarf' };
  const say = (f, kept = new Set([a])) => G.meetingWords([a, b], kept, 4, f, 60, (p) => kinds[p], 0.8, "KNOT 7'S HOLE");
  assert.equal(say(0.1), "MEETS A GIANT AT MINUTE 18 · A GREAT COLLISION · TAKEN BY KNOT 7'S HOLE AT MINUTE 48");
  assert.equal(say(0.35), "MEETING A GIANT SINCE MINUTE 18 · A GREAT COLLISION · TAKEN BY KNOT 7'S HOLE AT MINUTE 48");
  assert.equal(say(0.5), "MEETS A DWARF AT MINUTE 37 · A QUIET JOIN · TAKEN BY KNOT 7'S HOLE AT MINUTE 48", 'the next once the first has ended');
  assert.equal(say(0.75), "MET A DWARF AT MINUTE 37 · A QUIET JOIN · TAKEN BY KNOT 7'S HOLE AT MINUTE 48", 'the last once all have ended');
  assert.equal(say(0.1, new Set()), "MEETS A GIANT AT MINUTE 18 · A QUIET JOIN · TAKEN BY KNOT 7'S HOLE AT MINUTE 48", 'not kept: a quiet join');
  assert.equal(say(0.82), "MET A DWARF AT MINUTE 37 · A QUIET JOIN", 'the taking is not said once it has happened');
  assert.equal(G.meetingWords([a, b], new Set(), 9, 0.1, 30, (p) => kinds[p], 0.5, "KNOT 2'S HOLE"), "MEETS A SPIRAL AT MINUTE 9 · A QUIET JOIN · TAKEN BY KNOT 2'S HOLE AT MINUTE 15", "the other side of the pair, and the cycle's own length");
  assert.equal(G.meetingWords([a, b], new Set(), 5, 0.9, 60, (p) => kinds[p], 0.85, 'X'), '', 'nothing for a galaxy with neither');
  console.log('2. the words: next, under way, last; great or quiet; the taking until it happens');
}

// The engine, as the site runs it.
const LENGTH = 60 * 60_000;
const open = (cycleN, share) => {
  const real = C.CYCLE_EPOCH + cycleN * LENGTH + Math.round(share * LENGTH);
  S.CYCLICAL_CLOCK.now = () => real;
  const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const env = { w: 228, h: 128, pointer: null, solids: [], random: Math.random, ground: 0 };
  const state = O.omegaEngine.init(env, values);
  O.omegaEngine.step(state, values, env);
  return { state, values, env, cosmos: state.cosmos };
};
const lastLine = (line) => line.split('\n').at(-1);
const patchOf = (cosmos, d) => P.patchIndexOf(cosmos.cycle.matter.qx[d], cosmos.cycle.matter.qy[d]);

// 3. The hover, in node (made at once).
{
  const { cosmos } = open(24, 0.3);
  const f = cosmos.rails.f;
  const all = G.meetingsOf(cosmos.cycle);
  const kept = new Set(G.keptOf(all, undefined, G.thinOf(cosmos.cycle.n)));
  const home = S.homeDotOf(cosmos.cycle);
  const places = P.placesOf(cosmos.cycle);
  const said = (d) => G.meetingWords(all, kept, patchOf(cosmos, d), f, cosmos.minutes, (p) => P.KIND_IDS[places.kind[p]], R.patchRailsOf(cosmos.cycle).swallow[patchOf(cosmos, d)], S.swallowWords(cosmos, d).knot);
  let great = -1;
  let quiet = -1;
  for (let d = 0; d < cosmos.cycle.matter.n && (great < 0 || quiet < 0); d += 1) {
    if (d === home || cosmos.rails.matterIn[d] === 1) continue;
    const patch = patchOf(cosmos, d);
    const next = all.find((m) => (m.i === patch || m.j === patch) && m.end > f);
    if (next === undefined || next.start <= f) continue;
    if (kept.has(next) && great < 0) great = d;
    if (!kept.has(next) && quiet < 0) quiet = d;
  }
  assert.ok(great >= 0 && quiet >= 0, `cycle 24 at minute 18 has a galaxy with a great meeting ahead (${great}) and one with a quiet join (${quiet})`);
  for (const [d, word] of [[great, 'A GREAT COLLISION'], [quiet, 'A QUIET JOIN']]) {
    const line = S.galaxyLine(cosmos, d);
    assert.ok(line.startsWith('GALAXY · '), `a galaxy's hover (${line})`);
    assert.equal(lastLine(line), said(d), `its last line is its meeting and its taking, word for word (${lastLine(line)})`);
    assert.ok(lastLine(line).startsWith('MEETS A ') && lastLine(line).includes(` · ${word} · TAKEN BY KNOT `), `and says ${word} (${lastLine(line)})`);
  }
  const homeLine = S.galaxyLine(cosmos, home);
  assert.ok(!homeLine.startsWith('HOME · ') || (!/MEET|MET A /.test(homeLine) && /TAKEN BY KNOT \d+'S HOLE AT MINUTE \d+$/.test(homeLine)), `HOME's hover says its taking and no meeting from the list (${homeLine.replace(/\n/g, ' / ')})`);
  console.log(`3. the hover: "${lastLine(S.galaxyLine(cosmos, great))}"; "${lastLine(S.galaxyLine(cosmos, quiet))}"; "${lastLine(homeLine)}"`);
}

// 4. In a page: idle time only, asked for once by the web's first picture, never made in it.
{
  const asked = [];
  globalThis.window = {};
  globalThis.requestIdleCallback = (cb) => asked.push(cb);
  const timer = globalThis.setTimeout;
  globalThis.setTimeout = () => assert.fail('requestIdleCallback is offered: no timer');
  try {
    const { state, values, env, cosmos } = open(61, 0.3);
    const pixels = new Uint32Array(env.w * env.h);
    const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
    for (let k = 0; k < 3; k += 1) {
      O.omegaEngine.step(state, values, env);
      O.omegaEngine.render(state, values, pixels, palette, env);
    }
    assert.ok(pixels.some((p) => p !== 0), 'the frames were drawn');
    assert.equal(asked.length, 1, 'three pictures of the web ask for idle time once, and nothing of the list is made inside them');
    let d = -1;
    const f = cosmos.rails.f;
    const all = G.meetingsOf(R.makeCycle(0, cosmos.cycle.n, { detail: 'high' }));
    for (let k = 0; k < cosmos.cycle.matter.n && d < 0; k += 1) {
      const patch = patchOf(cosmos, k);
      if (k !== S.homeDotOf(cosmos.cycle) && cosmos.rails.matterIn[k] !== 1 && all.some((m) => (m.i === patch || m.j === patch) && m.end > f)) d = k;
    }
    assert.ok(d >= 0, 'a galaxy with a meeting ahead in cycle 61');
    const before = S.galaxyLine(cosmos, d);
    assert.ok(!/MEET|TAKEN BY/.test(lastLine(before)) && asked.length === 1, `a hover before it is made says no meeting yet and asks no second time (${asked.length})`);
    S.galaxyLine(cosmos, d);
    assert.equal(asked.length, 1, 'asked again before it is made: no second request');
    let slices = 0;
    while (asked.length > 0) {
      slices += 1;
      assert.ok(slices < 5000, 'the idle slices end');
      asked.shift()({ timeRemaining: () => 3, didTimeout: false });
    }
    const after = S.galaxyLine(cosmos, d);
    assert.ok(/^(MEETS|MEETING|MET) A /.test(lastLine(after)), `once the ${slices} idle slices have run, the same hover says its meeting (${lastLine(after)})`);
    console.log(`4. in a page: the first picture asks once; ${slices} idle slices; then "${lastLine(after)}"`);
  } finally {
    delete globalThis.window;
    delete globalThis.requestIdleCallback;
    globalThis.setTimeout = timer;
  }
}

// 5. In the backdrop's worker (backdrop.worker.ts answers the hover there): no window and no idle callback, so timers, in slices.
{
  const timers = [];
  globalThis.WorkerGlobalScope = function WorkerGlobalScope() {};
  const timer = globalThis.setTimeout;
  globalThis.setTimeout = (cb, ms) => timers.push({ cb, ms });
  try {
    const { cosmos } = open(88, 0.3);
    let d = -1;
    const f = cosmos.rails.f;
    const all = G.meetingsOf(R.makeCycle(0, cosmos.cycle.n, { detail: 'high' }));
    for (let k = 0; k < cosmos.cycle.matter.n && d < 0; k += 1) {
      const patch = patchOf(cosmos, k);
      if (k !== S.homeDotOf(cosmos.cycle) && cosmos.rails.matterIn[k] !== 1 && all.some((m) => (m.i === patch || m.j === patch) && m.end > f)) d = k;
    }
    assert.ok(d >= 0, 'a galaxy with a meeting ahead in cycle 88');
    assert.ok(!/MEET|TAKEN BY/.test(lastLine(S.galaxyLine(cosmos, d))) && timers.length === 1, `in a worker the first hover says no meeting yet and sets one timer (${timers.length})`);
    let slices = 0;
    while (timers.length > 0) {
      slices += 1;
      assert.ok(slices < 5000, 'the timed slices end');
      const t = timers.shift();
      assert.ok(t.ms >= 16, `a slice waits for the next turn of the worker (${t.ms} ms)`);
      t.cb();
    }
    assert.ok(slices > 1, `made over several timed slices (${slices}), not at once`);
    assert.ok(/^(MEETS|MEETING|MET) A /.test(lastLine(S.galaxyLine(cosmos, d))), 'then the same hover says its meeting');
    console.log(`5. in the worker: ${slices} timed slices, then "${lastLine(S.galaxyLine(cosmos, d))}"`);
  } finally {
    delete globalThis.WorkerGlobalScope;
    globalThis.setTimeout = timer;
  }
}
console.log('check-cyclical-great-hover: all held');
