/**
 * CYCLICAL OMEGA's cosmology, C1: the map and the clock (`app/lib/backdrops/cyclical/cosmology.ts`; thinkers/OMEGA-STRUCTURE/
 * COSMOLOGY.md; Luke, 2026-12-12: "Slow opening", "Your diagram's"). Pure: nothing drawn.
 *
 * Held here:
 *   1. the age never falls, meets every anchor (0 at f 0, where it starts with the flight out, a second at 0.0003, 1 year at 0.004, 1,000 at 0.075, 380,000 at 0.08, 10 million at 0.20, 100 million at
 *      0.25), is continuous at every join, and stands still from POINT B;
 *   2. `fOfYears` undoes `yearsAt` to 1e-9 over 10,000 points;
 *   3. from dawn on it is OMEGA's own clock: for 2,000 ignitions (all at or after `IGNITE.from`) the years between two moments
 *      are `fate.ts`'s, to the year; the slow clock ends exactly where the first sun can light;
 *   4. `rateAt` is the slope (0 from POINT B);
 *   5. the acts cover the cycle in order, each saying the line Luke approved (2026-12-22), no line over 64 characters;
 *   6. C2, the naming line: an act's line is said once as it begins while the page watches (`lineAt`), never on a reload, a
 *      scrub or a step back, and across the turn the bounce's; the readout's title names the act (not the old phase word) and
 *      its clock line carries the age; SANDBOX's strip is the acts end to end;
 *   7. NO SCALE: which measurements there are at each moment (`measuresAt`), swept over the cycle: all gone together at f 0.92
 *      (the time at POINT B), all back as the next cycle opens; NO SCALE from f 0.978 to the turn; the first year by the clock.
 *
 * All of it twice: with the hot soup's clock (`soup.ts`, `SOUP.on`: a millionth of a second at 3:00 of the hour, 20 millionths at 3:35, 3 minutes at 4:00) and
 * with the one from before it.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/cosmology.ts app/lib/backdrops/cyclical/rails.ts app/lib/backdrops/cyclical/readout.ts --outDir Temp/omega-cosmology-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.COSMOLOGY_OUT || path.join(__dirname, 'omega-cosmology-out');
const K = require(path.join(OUT, 'cyclical/cosmology.js'));
const { YEARS_PER_CYCLE } = require(path.join(OUT, 'cyclical/fate.js'));
const { IGNITE } = require(path.join(OUT, 'cyclical/rails.js'));
const { STILL_FROM } = require(path.join(OUT, 'cyclical/cycle.js'));

// With the soup and without: each in a run of its own.
const { SOUP } = require(path.join(OUT, 'cyclical/soup.js'));
if (process.env.SOUP_CLOCK === undefined) {
  for (const which of ['hot', 'before']) require('node:child_process').execFileSync(process.execPath, [__filename], { env: { ...process.env, SOUP_CLOCK: which }, stdio: 'inherit' });
  process.exit(0);
}
const HOT = process.env.SOUP_CLOCK === 'hot';
SOUP.on = HOT;
const SECOND = 1 / 31_557_600;
const ANCHORS = HOT
  ? [[0, 0], [0.0003, 1e-12 * SECOND], [0.05, 1e-6 * SECOND], [215 / 3600, 20e-6 * SECOND], [240 / 3600, 180 * SECOND], [0.08, 380_000], [0.2, 10e6], [0.25, 100e6]]
  : [[0, 0], [0.0003, SECOND], [0.004, 1], [0.075, 1_000], [0.08, 380_000], [0.2, 10e6], [0.25, 100e6]];

// 1. The age.
{
  let was = -1;
  for (let k = 0; k <= 100_000; k += 1) {
    const f = k / 100_000;
    const y = K.yearsAt(f);
    assert.ok(y >= was, `the age never falls (at ${f}: ${y} after ${was})`);
    was = y;
  }
  for (const [f, years] of ANCHORS) {
    assert.ok(Math.abs(K.yearsAt(f) - years) <= years * 1e-9, `at f ${f} the universe is ${years} years old (${K.yearsAt(f)})`);
    if (f > 0) assert.ok(Math.abs(K.yearsAt(f - 1e-9) - K.yearsAt(f + 1e-9)) < years * 1e-5 + 1e-6, `and it is continuous there (${K.yearsAt(f - 1e-9)} against ${K.yearsAt(f + 1e-9)})`);
  }
  assert.equal(K.yearsAt(0.9), K.yearsAt(STILL_FROM), 'from POINT B the clock stands still');
  assert.ok(Math.abs(K.yearsAt(STILL_FROM) - 60.1e9) < 1e6, `POINT B is 60 billion years in (${K.yearsAt(STILL_FROM)})`);
}

// 2. Its inverse.
{
  let worst = 0;
  for (let k = 0; k < 10_000; k += 1) {
    const f = K.AGE_FROM + (k / 10_000) * (STILL_FROM - K.AGE_FROM);
    worst = Math.max(worst, Math.abs(K.fOfYears(K.yearsAt(f)) - f));
  }
  assert.ok(worst < 1e-9, `fOfYears(yearsAt(f)) is f (worst ${worst})`);
  assert.equal(K.fOfYears(0), 0, 'the age starts with the cycle');
}

// 3. From dawn on, OMEGA's own clock: the years a sun has burned are fate.ts's.
{
  assert.equal(K.AGES[K.AGES.length - 1][0], IGNITE.from, 'the slow clock ends where the first sun can light');
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  for (let k = 0; k < 2000; k += 1) {
    const lit = IGNITE.from + rand() * (STILL_FROM - IGNITE.from);
    const f = lit + rand() * (STILL_FROM - lit);
    const fate = (f - lit) * YEARS_PER_CYCLE;
    assert.ok(Math.abs(K.yearsAt(f) - K.yearsAt(lit) - fate) < 1, `a sun lit at ${lit}, seen at ${f}: ${fate} years, as fate.ts says`);
  }
}

// 4. The rate.
{
  for (let k = 1; k < 2000; k += 1) {
    const f = (k / 2000) * STILL_FROM;
    const d = 1e-7;
    const slope = (K.yearsAt(f + d) - K.yearsAt(f - d)) / (2 * d);
    if (ANCHORS.some(([j]) => Math.abs(j - f) < 2 * d)) continue;
    assert.ok(Math.abs(K.rateAt(f) - slope) <= slope * 1e-4 + 1e-6, `the rate at ${f} is the slope (${K.rateAt(f)} against ${slope})`);
  }
  assert.ok(Math.abs((K.rateAt(0) * 0.0003) / ANCHORS[1][1] - 1) < 1e-9, `at the start, its first anchor over the first stretch (${K.rateAt(0)} years a cycle)`);
  assert.equal(K.rateAt(0.3), YEARS_PER_CYCLE, 'after dawn, a cycle a cycle');
  assert.equal(K.rateAt(0.9), 0, 'from POINT B, none');
}

// 5. The acts.
{
  const want = [
    ['bounce', 0, 'THE VAULTS OPEN: WHAT WAS HIDDEN CAN BE READ'],
    ['infant', 0.004, 'THE GOO: WHAT WERE HOLES ARE THREADS NOW'],
    ['dispersal', 0.02, 'THE MAP: THE GOO IS THE DARK MATTER'],
    ['dark-ages', 0.08, "THE DARK AGES: GAS FALLS INTO THE GOO'S OLD GROOVES"],
    ['phase-lock', 0.2, 'THE SEED: THE WEB GROWS ALONG THE OLD ONE'],
    ['dawn', 0.25, 'COSMIC DAWN: THE FIRST SUNS LIGHT. FRICTION BEGINS'],
    ['friction', 0.26, 'FRICTION: POTENTIAL BURNS AWAY AS LIGHT'],
    ['event-horizon', 0.6, 'EVENT HORIZON: THE HOLES WRITE IT ALL DOWN'],
    ['point-b', 0.85, 'POINT B: ONLY THE HOLES ARE LEFT. NOTHING LEAKS'],
    ['shrink', 0.92, 'THAT IS THIS AND THIS IS THAT: EVERYTHING DRAWS INTO ONE'],
    ['pinch', 0.978, 'ONE HORIZON: NOTHING LEFT UNACCOUNTED FOR. RELATIVITY CEASES'],
  ];
  assert.deepEqual(K.ACTS.map((a) => [a.id, a.from, a.line]), want, 'the ten acts, their ids and starts as they were, in the lines Luke approved, and FRICTION, his to choose');
  for (const act of K.ACTS) assert.equal(act.name, act.line.split(':')[0], `${act.id}'s name is its line up to the colon`);
  assert.equal(K.ACTS[0].from, 0, 'the acts start at the bounce');
  for (let k = 1; k < K.ACTS.length; k += 1) assert.ok(K.ACTS[k].from > K.ACTS[k - 1].from && K.ACTS[k].from < 1, `in order (${K.ACTS[k].id})`);
  for (const act of K.ACTS) assert.ok(act.line.length <= 64 && act.line.startsWith(act.name), `${act.id}'s line is its own and short (${act.line.length})`);
  // (THE BLACK ENDING, 2026-12-23: a cycle that is drawn in has no holes left at POINT B, so it says another line there, as long at most, under the same name; every other act as ever.)
  {
    const { DRAWN } = require(path.join(OUT, 'cyclical/drawing-in.js'));
    assert.ok(DRAWN.on, 'THE DRAWING IN is on');
    for (const act of K.ACTS) {
      const now = act.id === 'point-b' ? 'POINT B: NOTHING IS LEFT TO SEE. NOTHING LEAKS' : act.line;
      assert.equal(K.lineOf(act, DRAWN.from - 1), act.line, `${act.id}, the cycle before it`);
      assert.equal(K.lineOf(act, DRAWN.from), now, `${act.id}, the first cycle that is drawn in`);
      assert.ok(now.length <= 64 && now.startsWith(act.name), `${act.id}'s new line is short and its own`);
    }
    assert.equal(K.lineAt({ n: DRAWN.from, f: 0.8499 }, { n: DRAWN.from, f: 0.8501 }), 'POINT B: NOTHING IS LEFT TO SEE. NOTHING LEAKS', 'said once as it begins');
    assert.equal(K.lineAt({ n: DRAWN.from, f: 0.8501 }, { n: DRAWN.from, f: 0.8503 }), null, 'and not again');
  }
  assert.equal(K.actAt(0.01).id, 'infant');
  assert.equal(K.actAt(0.05).id, 'dispersal');
  assert.equal(K.actAt(0.999).id, 'pinch');
  assert.equal(new Set(K.ACTS.map((a) => a.id)).size, K.ACTS.length, 'no act twice');
  for (const id of ['bounce', 'infant', 'dispersal', 'dark-ages', 'phase-lock', 'dawn', 'friction', 'event-horizon', 'point-b', 'shrink', 'pinch']) assert.ok(K.ACTS.some((a) => a.id === id), `${id} is there`);
}

// 6. C2, the naming line.
{
  const O = require(path.join(OUT, 'cyclical/readout.js'));
  const { CYCLE_EPOCH } = require(path.join(OUT, 'cyclical/cycle.js'));
  // Watched at x1 on an hour's cycle, a tick a second, from 54:00 of one cycle round to 30:00 of the next: each act's line
  // once, in order, as it begins, and nothing else.
  const said = [];
  let was = null;
  for (let s = 54 * 60; s <= 3600 + 30 * 60; s += 1) {
    const now = { n: 7 + Math.floor(s / 3600), f: (s % 3600) / 3600 };
    const line = K.lineAt(was, now);
    if (line !== null) said.push([s, line]);
    was = now;
  }
  const want = ['shrink', 'pinch', 'bounce', 'infant', 'dispersal', 'dark-ages', 'phase-lock', 'dawn', 'friction'].map((id) => K.ACTS.find((a) => a.id === id));
  assert.deepEqual(said.map(([, line]) => line), want.map((a) => a.line), `watched through the turn, each act's line once, in order (${said.map(([s]) => s).join(', ')})`);
  for (const [k, [s]] of said.entries()) {
    const from = (want[k].from * 3600) % 3600;
    assert.ok(s % 3600 >= from - 1e-6 && s % 3600 < from + 1, `${want[k].id}'s line the second it begins (at ${s % 3600} s, the act from ${from.toFixed(1)})`);
  }
  assert.equal(K.lineAt(null, { n: 7, f: 0.2501 }), null, 'a page opened just after an act began says nothing (a reload)');
  assert.equal(K.lineAt({ n: 7, f: 0.1 }, { n: 7, f: 0.2501 }), null, 'a scrub across an act says nothing');
  assert.equal(K.lineAt({ n: 7, f: 0.2499 }, { n: 7, f: 0.2491 }), null, 'a step back says nothing');
  assert.equal(K.lineAt({ n: 7, f: 0.2499 }, { n: 7, f: 0.2501 }), K.actAt(0.25).line, 'a step over the start: the line');
  assert.equal(K.lineAt({ n: 7, f: 0.2499 }, { n: 7, f: 0.2499 + K.LINES.jump }), null, `a step of ${K.LINES.jump} of a cycle is a scrub`);
  assert.equal(K.lineAt({ n: 7, f: 0.9995 }, { n: 8, f: 0.0005 }), K.ACTS[0].line, 'across the turn: the bounce');
  assert.equal(K.lineAt({ n: 7, f: 0.9995 }, { n: 9, f: 0.0005 }), null, 'a whole cycle skipped: a scrub');
  const standing = { line: K.actAt(0.03).line, at: 1000 };
  assert.ok(K.lineStands(standing, 12_999, { n: 7, f: 0.03 }) && !K.lineStands(standing, 13_000, { n: 7, f: 0.03 }), 'a line stands its 12 seconds');
  assert.ok(!K.lineStands(standing, 2_000, { n: 7, f: 0.12 }) && !K.lineStands(standing, 2_000, { n: 7, f: 0.01 }), 'and never under another act\'s title (a scrub)');
  assert.deepEqual([K.LINES.shown, K.LINES.fade], [12_000, 500], 'shown 12 seconds, half a second in and out');
  // The words: the act in the title, the age on the clock line.
  const at = (f) => O.readoutAt(CYCLE_EPOCH + 30 * 3_600_000 + Math.round(f * 3_600_000), 60, null);
  for (const act of K.ACTS) {
    const mid = act.from + 0.0005;
    assert.ok(at(mid).title.endsWith(` · ${act.name}`), `the title names ${act.id} (${at(mid).title})`);
  }
  assert.equal(at(0.9).age, at(0.86).age, 'the age held through POINT B');
  assert.ok(at(0.5).status.includes(` · ${at(0.5).age} · `), 'the age on the clock line');
  assert.deepEqual([at(0.03).age, at(0.3333).age, at(0.5123).age], [HOT ? 'AGE < 0.000001 SECONDS' : 'AGE 12 YEARS', 'AGE 8.4 BILLION YEARS', 'AGE 26.3 BILLION YEARS'], 'the age in words, three figures');
  assert.equal(K.ageWords(0), '0 SECONDS');
  assert.equal(K.ageWords(1), '1 YEAR');
  assert.equal(K.ageWords(999_700), '1.0 MILLION YEARS', 'no "1,000,000 YEARS"');
  assert.equal(K.ageWords(999_700_000), '1.0 BILLION YEARS', 'no "1000.0 MILLION YEARS"');
  // SANDBOX's strip: the acts end to end.
  assert.equal(K.ACT_SPANS.length, K.ACTS.length, 'a span an act');
  assert.equal(K.ACT_SPANS[0].from, 0);
  assert.equal(K.ACT_SPANS[K.ACT_SPANS.length - 1].to, 1, 'the last to the turn');
  for (let k = 1; k < K.ACT_SPANS.length; k += 1) assert.equal(K.ACT_SPANS[k].from, K.ACT_SPANS[k - 1].to, `no gap before ${K.ACT_SPANS[k].id}`);
}

// 7. NO SCALE.
{
  const STEP = 1e-5;
  const seen = { size: [], age: [], rate: [], time: [], noScale: [] };
  let last = K.measuresAt(0);
  assert.deepEqual(last, { size: true, age: true, rate: true, time: true, noScale: false }, 'a cycle opens with everything to measure by');
  for (let k = 1; k < 100_000; k += 1) {
    const now = K.measuresAt(k * STEP);
    for (const key of Object.keys(seen)) if (now[key] !== last[key]) seen[key].push([Math.round(k * STEP * 1e4) / 1e4, now[key]]);
    last = now;
  }
  assert.deepEqual(seen, { size: [[0.92, false]], age: [[0.92, false]], rate: [[0.92, false]], time: [[0.85, false]], noScale: [[0.978, true]] }, 'each measurement goes once, and NO SCALE stands to the turn');
  if (HOT) {
    // The soup's minutes, by what goes on in them.
    const words = ['3:00', '3:35', '3:50', '4:00', '4:10', '4:30', '4:48'].map((t) => K.ageAt((Number(t[0]) * 60 + Number(t.slice(2))) / 3600));
    assert.deepEqual(words, ['0.000001 SECONDS', '0.00002 SECONDS', '0.2 SECONDS', '3 MINUTES', '8 HOURS', '33 YEARS', '380,000 YEARS'], `the soup by the clock: ${words.join(', ')}`);
  } else {
  // The first year races by, by the clock: every second of the flight out (14.4 s of an hour) says another figure.
  const first = Array.from({ length: 15 }, (_, s) => K.ageAt(s / 3600));
  assert.deepEqual([first[0], first[1], first[14]], ['0 SECONDS', '0 SECONDS', '217 DAYS'], `the first year, second by second: ${first.join(', ')}`);
  assert.equal(new Set(first.slice(1)).size, 14, `no two alike (${first.join(', ')})`);
  for (const unit of ['SECOND', 'MINUTE', 'HOUR', 'DAY']) assert.ok(first.some((words) => new RegExp(`^\\d+ ${unit}S?$`).test(words)), `it passes through ${unit}S (${first.join(', ')})`);
  }
  assert.deepEqual([1, 60, 3_600, 86_400].map((s) => K.ageWords((s * 1.001) / 31_557_600)), ['1 SECOND', '1 MINUTE', '1 HOUR', '1 DAY'], 'one of each');
  assert.deepEqual([0.0041, 0.9, 0.93, 0.99].map(K.ageAt), [HOT ? '< 0.000001 SECONDS' : '1 YEAR', '60.1 BILLION YEARS', '—', '—'], 'then years; none from THAT IS THIS');
  assert.equal(K.unmeasured('VIEW 93 BILLION LY ACROSS · IN KNOT 41 · HOME 4.0 MILLION LY'), 'VIEW — ACROSS · IN KNOT 41 · HOME —', 'distances go, a knot keeps its number');
  assert.equal(K.unmeasured('SPIRAL · 26,000 LY ACROSS · HEART 4.0 MILLION SUNS · IN A KNOT OF 31'), 'SPIRAL · — ACROSS · HEART 4.0 MILLION SUNS · IN A KNOT OF 31', 'counts and masses stay');
  assert.equal(K.unmeasured('THIS GALAXY · SPENT · 2.1 BILLION YEARS IN'), 'THIS GALAXY · SPENT · — IN', 'and years go');
  assert.equal(K.unmeasured('0.45 AU FROM ITS SUN · 6,900 LY FROM THE HEART'), '— FROM ITS SUN · — FROM THE HEART');
  const { CYCLE_EPOCH } = require(path.join(OUT, 'cyclical/cycle.js'));
  const O = require(path.join(OUT, 'cyclical/readout.js'));
  const status = (f) => O.readoutAt(CYCLE_EPOCH + 30 * 3_600_000 + Math.round(f * 3_600_000), 60, null).status.replace(/ · E .*/, '');
  assert.deepEqual([0.9, 0.93, 0.98, 0, 0.0041].map(status), ['TIME — · AGE 60.1 BILLION YEARS', 'TIME — · AGE —', 'TIME — · AGE — · NO SCALE', 'TIME 00:00 · AGE 0 SECONDS', `TIME 00:14 · AGE ${HOT ? '< 0.000001 SECONDS' : '1 YEAR'}`], 'the clock line through the end and the start');
}

console.log(`check-omega-cosmology (${HOT ? 'the soup\'s clock' : 'the clock before it'}): OK` + ' (NO SCALE: every measurement gone from f 0.92, all back as the next cycle opens; C2: each act\'s line once as it begins, none on a reload, a scrub or a step back, the bounce across the turn; the act in the title, the age on the clock line; the strip the acts end to end; the age never falls, meets every anchor, continuous, still from POINT B; its inverse; from dawn fate.ts\'s years to the year; the rate its slope; the acts in order, his names, every line short)');
