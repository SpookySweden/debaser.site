#!/usr/bin/env node
/**
 * GALAXY-LIFE GL1, WHERE YOU ARE (app/lib/backdrops/cyclical/surroundings.ts; I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\
 * GALAXY-LIFE.md section 3.1 and card GL1): a galaxy's surroundings at the moment the rails stand at, and the place line.
 *   1. the same answer at LOW, MEDIUM and HIGH detail, to the bit, for 300 patches at five moments of two cycles (read by
 *      patch, never from the detail's dots);
 *   2. through the hour (medians): a knot gathers to at least twice its start by mid-hour; a void's galaxies first run out
 *      onto its walls (the Zel'dovich web empties a void that way) and then thin, by f 0.65 under their start and a quarter
 *      under their busiest; mid-hour a void reads under half a knot;
 *   3. read again only when the rails step (a 400th of the cycle): within a step the same answer, the next step its own;
 *   4. the nearest: at most 8, nearest first, never itself, never one its hole has taken; nearing is true for one whose
 *      distance falls by the next step;
 *   5. the pull: 0 to 1; mid-hour about 4 in 10 PULLED and 5 to 20 in 100 PULLED HARD, and at the start (f 0.03, before the web gathers) under 3 in 100;
 *   6. a galaxy its hole has taken reads TAKEN BY ITS HOLE, with no crowd and no pull;
 *   7. the words: placeWords / nearWords / placeLine, and the corner label inside a galaxy (`whereLine` scale 1) carries the
 *      place line after what the galaxy is, and stays as before without it;
 *   8. the cost: a new step under 40 ms (both steps' places), a new galaxy at a step under 5 ms, the same one again ~nothing.
 * Plants (WHERE_PLANT=name, or --plants), on the compiled code: each must fail.
 *   node Temp/check-omega-where.cjs [--plants]
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const WEB = require('./cyclical/both-widths.cjs').bothWidths(__filename);

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'Temp', 'omega-where-out');
const plant = process.env.WHERE_PLANT;

const PLANTS = {
  // The patches laid at the detail's own (jittered, fewer) dots: the answer changes with DETAIL.
  'read-from-dots': ['rails.js', 'railInto(s, r * cols + c, ((c + 0.5) / cols) * exports.W, ((r + 0.5) / rows) * exports.H, push, amp);', 'railInto(s, r * cols + c, cycle.matter.qx[(r * cols + c) % cycle.matter.n], cycle.matter.qy[(r * cols + c) % cycle.matter.n], push, amp);'],
  // The crowd read where the galaxies started, never where the web has carried them: a void reads as crowded all hour.
  'void-reads-crowded': ['surroundings.js', 'const now = placedAt(cycle, step);', 'const now = placedAt(cycle, 0);'],
  // Taken galaxies still counted (they sit on their hole): neighbours from inside a hole.
  'taken-still-counted': ['surroundings.js', 'if (now.gone[i] === 1)', 'if (false)'],
  // The answer kept past its step.
  'held-past-step': ['surroundings.js', 'last.patch === patch && last.step === step', 'last.patch === patch'],
  // The pull with no scale: every galaxy PULLED HARD.
  'pull-saturates': ['surroundings.js', 'Math.log(raw / exports.SURROUND.lo) / Math.log(exports.SURROUND.hi / exports.SURROUND.lo)', '1'],
};

if (process.argv.includes('--plants')) {
  let caught = 0;
  for (const name of Object.keys(PLANTS)) {
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, WHERE_PLANT: name }, encoding: 'utf8' });
    const said = `${run.stdout}${run.stderr}`.split('\n').find((l) => l.includes('AssertionError')) ?? '';
    if (run.status !== 0 && said !== '' && !said.includes('plant text found')) {
      caught += 1;
      console.log(`caught: ${name} (${said.trim().slice(0, 160)})`);
    } else console.log(`MISSED: ${name} (status ${run.status}) ${said.trim().slice(0, 200)}`);
  }
  console.log(`check-omega-where plants: ${caught} of ${Object.keys(PLANTS).length} caught`);
  process.exit(caught === Object.keys(PLANTS).length ? 0 : 1);
}

fs.rmSync(OUT, { recursive: true, force: true });
execFileSync(
  process.execPath,
  [
    path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), 'app/lib/backdrops/cyclical/surroundings.ts', 'app/lib/backdrops/cyclical/readout.ts',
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

const C = path.join(OUT, 'backdrops', 'cyclical');
const rails = require(path.join(C, 'rails.js'));
const sur = require(path.join(C, 'surroundings.js'));
const readout = require(path.join(C, 'readout.js'));
const places = require(path.join(C, 'places.js'));

let held = 0;
const ok = (cond, msg) => {
  assert.ok(cond, msg);
  held += 1;
};
// (The map's width, read where it stands: this check compiles only the surroundings and the words.)
const LY = Number(new RegExp(`export const ${WEB ? 'WEB_LY' : 'UNIVERSE_LY'} = ([\\d.e]+);`).exec(fs.readFileSync(path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'map-width.ts'), 'utf8'))?.[1]);
ok(LY > 0, 'the width of the map is found in map-width.ts');
const N = rails.LATTICES.high.matter[0] * rails.LATTICES.high.matter[1];
const sample = (k) => Array.from({ length: k }, (_, j) => Math.floor(((j + 0.5) / k) * N));
const flat = (s) => JSON.stringify(s);

// 1. The same at every DETAIL.
for (const n of [5, 350]) {
  const low = rails.makeCycle(0, n, { detail: 'low' });
  const medium = rails.makeCycle(0, n, { detail: 'medium' });
  const high = rails.makeCycle(0, n, { detail: 'high' });
  let same = 0;
  for (const f of [0.05, 0.3, 0.45, 0.6, 0.75]) {
    for (const p of sample(60)) {
      const a = flat(sur.surroundingsOf(low, f, p));
      assert.equal(flat(sur.surroundingsOf(medium, f, p)), a, `1: cycle ${n} f ${f} patch ${p}: MEDIUM reads as LOW`);
      assert.equal(flat(sur.surroundingsOf(high, f, p)), a, `1: cycle ${n} f ${f} patch ${p}: HIGH reads as LOW`);
      same += 1;
    }
  }
  ok(same === 300, `1: cycle ${n}: 300 readings the same at LOW, MEDIUM and HIGH`);
}

const cycle = rails.makeCycle(0, 350, { detail: 'low' });
const pl = places.placesOf(cycle);
const pr = rails.patchRailsOf(cycle);
const live = (f) => sample(600).map((p) => sur.surroundingsOf(cycle, f, p)).filter((s) => !s.gone);

// 2. The crowd through the hour (medians).
const median = (list, place) => {
  const of = list.filter((s) => s.place === place).map((s) => s.count).sort((a, b) => a - b);
  return of.length === 0 ? NaN : of[Math.floor((of.length - 1) / 2)];
};
const start = live(0.05);
const mid = live(0.45);
const knot0 = median(start, 'knot');
const knot1 = median(mid, 'knot');
const voids = [0.05, 0.2, 0.3, 0.45, 0.55, 0.65].map((f) => median(f === 0.05 ? start : f === 0.45 ? mid : live(f), 'void'));
const voidLate = voids[voids.length - 1];
const voidMost = Math.max(...voids);
ok(knot1 >= 2 * knot0, `2: a knot gathers: median count ${knot0} at the start, ${knot1} mid-hour`);
// (THE MAP GATHERS GENTLY: what a hollow loses comes to its edge and stays, so it need not end thinner than it began.)
ok((rails.gentleFrom(cycle.n) || voidLate < voids[0]) && voidLate <= 0.75 * voidMost, `2: a void thins late: medians ${voids.join(', ')} (f 0.05 to 0.65)`);
ok(voids[3] < knot1 / 2, `2: mid-hour a void (${voids[3]}) reads under half a knot (${knot1})`);
ok(start.every((s) => s.crowd >= 0 && s.crowd <= 1) && mid.every((s) => s.crowd >= 0 && s.crowd <= 1), '2: crowd 0 to 1');

// 3. Read by step.
{
  const p = sample(7)[3];
  const step = 0.45 * sur.SURROUND.steps;
  const a = flat(sur.surroundingsOf(cycle, (step + 0.1) / sur.SURROUND.steps, p));
  sur.surroundingsOf(cycle, 0.45, sample(7)[1]);
  const b = flat(sur.surroundingsOf(cycle, (step + 0.9) / sur.SURROUND.steps, p));
  ok(a === b, '3: within a step the same answer');
  let moved = 0;
  for (let k = 1; k <= 40; k += 1) if (flat(sur.surroundingsOf(cycle, (step + k + 0.5) / sur.SURROUND.steps, p)) !== a) moved += 1;
  ok(moved === 40, `3: each next step its own answer (${moved} of 40 steps differ)`);
}

// 4. The nearest.
{
  let checked = 0;
  let late = 0;
  for (const f of [0.3, 0.6, 0.7]) {
    let here = 0;
    for (const s of live(f)) {
      assert.ok(s.nearest.length <= 8, '4: at most 8');
      for (let k = 1; k < s.nearest.length; k += 1) assert.ok(s.nearest[k].distance >= s.nearest[k - 1].distance, '4: nearest first');
      const placed = rails.patchesAt(cycle, pr, s.f);
      const after = rails.patchesAt(cycle, pr, Math.min(1, s.f + 1 / sur.SURROUND.steps));
      for (const n of s.nearest) {
        assert.ok(n.patch !== s.patch, '4: never itself');
        assert.equal(placed.gone[n.patch], 0, `4: never one its hole has taken (patch ${n.patch} at f ${s.f})`);
        const near = (d, span) => d - span * Math.round(d / span);
        const later = Math.hypot(near(after.x[n.patch] - after.x[s.patch], rails.W), near(after.y[n.patch] - after.y[s.patch], rails.H));
        assert.equal(n.nearing, later < n.distance, '4: nearing as the next step says');
        checked += 1;
        here += 1;
        if (f > 0.5) late += 1;
      }
      if (here > 1500) break;
    }
  }
  ok(checked > 3000 && late > 1500, `4: ${checked} neighbours (${late} late in the hour, while holes take galaxies): sorted, not itself, live, nearing as the rails say`);
}

// 5. The pull.
{
  const share = (list, from) => list.filter((s) => s.pull !== null && s.pull.strength >= from).length / list.length;
  ok(mid.every((s) => s.pull === null || (s.pull.strength >= 0 && s.pull.strength <= 1)), '5: strength 0 to 1');
  const felt = share(mid, readout.PLACE_LINE.felt);
  const hard = share(mid, readout.PLACE_LINE.hard);
  const early = share(live(0.03), readout.PLACE_LINE.felt);
  ok(felt > 0.25 && felt < 0.6, `5: mid-hour ${Math.round(felt * 100)} in 100 PULLED`);
  ok(hard > 0.05 && hard < 0.2, `5: mid-hour ${Math.round(hard * 100)} in 100 PULLED HARD`);
  ok(early < 0.03, `5: at the start ${Math.round(early * 100)} in 100 PULLED`);
}

// 6. Taken.
{
  const p = sample(11)[5];
  let taken = null;
  for (let f = 0.5; f <= 0.95 && taken === null; f += 0.01) {
    const s = sur.surroundingsOf(cycle, f, p);
    if (s.gone) taken = s;
  }
  ok(taken !== null && taken.count === 0 && taken.pull === null, `6: taken by its hole: no crowd, no pull (patch ${p}, taken at f ${taken?.f})`);
  ok(readout.placeWords(3, 0) === 'TAKEN BY ITS HOLE', '6: its words');
}

// 7. The words.
ok(readout.placeWords(2, 31) === 'IN A KNOT OF 31' && readout.placeWords(1, 12) === 'ON A THREAD OF 12', '7: knot and thread words');
ok(readout.placeWords(0, 3) === 'ALONE IN A VOID' && readout.placeWords(0, 9) === 'IN A VOID OF 9', '7: void words');
ok(readout.placeWords(null, 3) === null && readout.placeWords(2, null) === null, '7: no place without both readings');
ok(readout.nearWords(310_000, 0.7, 1) === 'NEAREST GALAXY 310,000 LY · PULLED HARD TOWARD A HOLE', `7: ${readout.nearWords(310_000, 0.7, 1)}`);
ok(readout.nearWords(4.1e6, 0.4, 4) === 'NEAREST GALAXY 4.1 MILLION LY · PULLED TOWARD A GIANT', `7: ${readout.nearWords(4.1e6, 0.4, 4)}`);
ok(readout.nearWords(4.1e6, 0.1, 4) === 'NEAREST GALAXY 4.1 MILLION LY' && readout.nearWords(null, null, null) === null, '7: a weak pull unsaid');
{
  const base = [
    { id: 'scale', value: 1 },
    { id: 'kind', value: 2 },
    { id: 'galaxy-ly', value: 138_000 },
    { id: 'heart-suns', value: 4e6 },
  ];
  const before = readout.whereLine(base);
  ok(before === 'GIANT · 140,000 LY ACROSS · HEART 4.0 MILLION SUNS', `7: without GL1's readings the line is as before: ${before}`);
  const s = mid.find((x) => x.place === 'knot' && x.pull !== null && x.pull.strength >= readout.PLACE_LINE.hard) ?? mid[0];
  const line = readout.whereLine([...base, ...sur.surroundingsReadings(s, LY)]);
  ok(line.startsWith(`${before} · `) && line.includes(readout.placeWords(['void', 'thread', 'knot'].indexOf(s.place), s.count)), `7: inside a galaxy: ${line}`);
  ok(/ · NEAREST GALAXY [\d.,]+ (MILLION |BILLION )?LY/.test(line), `7: the nearest galaxy said: ${line}`);
  ok(line.includes(` · NEAREST GALAXY ${readout.lyWords(s.nearest[0].distance * LY)}`), `7: as far as it is on a map ${LY} light-years wide: ${line}`);
}
// HOME reads it too.
{
  const home = pl.home.findIndex((h) => h === 1);
  const s = sur.surroundingsOf(cycle, 0.45, home);
  ok(home >= 0 && s.nearest.length > 0 && typeof s.count === 'number', `7: HOME's patch ${home}: ${readout.placeWords(s.gone ? 3 : ['void', 'thread', 'knot'].indexOf(s.place), s.count)}`);
}

// 8. The cost.
{
  const fresh = rails.makeCycle(0, 777, { detail: 'low' });
  rails.patchRailsOf(fresh);
  let t = process.hrtime.bigint();
  sur.surroundingsOf(fresh, 0.5, 100);
  const firstStep = Number(process.hrtime.bigint() - t) / 1e6;
  t = process.hrtime.bigint();
  for (let k = 0; k < 20; k += 1) sur.surroundingsOf(fresh, 0.5, 200 + k * 97);
  const each = Number(process.hrtime.bigint() - t) / 1e6 / 20;
  t = process.hrtime.bigint();
  for (let k = 0; k < 1000; k += 1) sur.surroundingsOf(fresh, 0.5, 200 + 19 * 97);
  const again = Number(process.hrtime.bigint() - t) / 1e6 / 1000;
  ok(inTime(firstStep < 40), `8: a new step ${firstStep.toFixed(1)} ms`);
  ok(inTime(each < 5), `8: a new galaxy at a step ${each.toFixed(2)} ms`);
  ok(again < 0.01, `8: the same again ${(again * 1000).toFixed(1)} µs`);
}

console.log(`check-omega-where: ok (${held} held)`);
