/**
 * LIVING SKY part 9's check (`LIVING-SKY.md`, "Proof" of PART 9): the SKY dial and the governor (`starfieldplus/skydial.ts`). Pure
 * arithmetic, no browser. `SKYDIAL_SRC` points it at a planted copy (`Temp/LIVING-SKY/mutate-skydial.cjs`: every plant must go red).
 *  1. The dial's amounts: at 50 exactly the design (1, 96, 1, today's count); at 0 and 100 the table (0.6/1.3 clouds, 48/144 wisps,
 *     0.6/1.4 depth, suns 0.6 x today and the RICH count: dwarf 144, spiral 320, giant 320, never below today's); straight lines between;
 *     never decreasing as the dial rises; not a number or out of range: 50, or the end.
 *  2. Ranks: the shown set at 30 is inside the set at 70 (each thing at its own rank: dealt once), at 50 more than at 0, a thing's
 *     shown share never falls as the line rises, and the edge is a fade (a thing a little under the line is part shown), not a cut.
 *  3. Turning it fades over half a second: 0 to 100 arrives in 0.5 s (30 pictures at 60 a second, within one), exactly, no overshoot,
 *     either way; at its target it does not move.
 *  4. The governor: a steady 10 ms never sheds; 30 ms sheds one level at a time, the first after 0.4 s, never past 5; one 100 ms
 *     picture alone sheds nothing; between quick and slow (18 ms) it neither sheds nor gives back; under 15 ms it gives back one
 *     level every 4 s (ten times slower than it sheds); the order is wisps to half, wisps none, part 7 off, samples a third down, far
 *     stars over rank 0.7 out.
 */
const { SKYDIAL: D } = require('./LIVING-SKY/wisps-load.cjs');
let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };
const near = (a, b, e = 1e-9) => Math.abs(a - b) <= e;

/* ---- 1. the amounts. */
must(near(D.cloudsFactor(50), 1) && D.wispPlaces(50) === 96 && near(D.starDepth(50), 1), 'at 50 the design: 1, 96, 1');
must(near(D.cloudsFactor(0), 0.6) && near(D.cloudsFactor(100), 1.3), 'clouds 0.6 to 1.3');
must(D.wispPlaces(0) === 48 && D.wispPlaces(100) === 144, 'wisps 48 to 144');
must(near(D.starDepth(0), 0.6) && near(D.starDepth(100), 1.4), 'far stars depth 0.6 to 1.4');
must(near(D.cloudsFactor(25), 0.8) && near(D.cloudsFactor(75), 1.15) && D.wispPlaces(25) === 72 && D.wispPlaces(75) === 120 && near(D.starDepth(25), 0.8) && near(D.starDepth(75), 1.2), 'straight lines between the stops');
must(D.sunCount('spiral', 220, 50) === 220 && D.sunCount('spiral', 220, 0) === 132 && D.sunCount('spiral', 220, 100) === 320, 'suns: a spiral of 220 today is 132, 220, 320');
must(D.sunCount('dwarf', 90, 100) === 144 && D.sunCount('giant', 320, 100) === 320 && D.sunCount('giant', 320, 50) === 320, 'a dwarf 144 at RICH; a giant has no more to give');
must(D.sunCount('dwarf', 200, 100) === 200, 'never below today');
for (const fn of [(d) => D.cloudsFactor(d), (d) => D.wispPlaces(d), (d) => D.starDepth(d), (d) => D.sunCount('spiral', 220, d)]) {
  let prev = -1, ok = true;
  for (let d = 0; d <= 100; d += 5) { const v = fn(d); if (v < prev - 1e-9) ok = false; prev = v; }
  must(ok, 'never decreasing as the dial rises');
}
must(near(D.starDepth(-30), 0.6) && near(D.starDepth(400), 1.4) && near(D.starDepth(undefined), 1) && near(D.starDepth(NaN), 1), 'out of range: the end; not a number: 50');

/* ---- 2. ranks. */
{
  let a = 99;
  const rnd = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ranks = Array.from({ length: 1000 }, rnd);
  const set = (have) => new Set(ranks.map((r, i) => (D.shownAt(r, D.lineOf(have, 320)) >= 0.5 ? i : -1)).filter((i) => i >= 0));
  const s30 = set(D.sunCount('spiral', 220, 30)), s70 = set(D.sunCount('spiral', 220, 70)), s0 = set(D.sunCount('spiral', 220, 0)), s50 = set(D.sunCount('spiral', 220, 50));
  must([...s30].every((i) => s70.has(i)) && s70.size > s30.size, `the set at 30 (${s30.size}) is inside the set at 70 (${s70.size})`);
  must([...s0].every((i) => s50.has(i)) && s50.size > s0.size, 'and 0 inside 50');
  let rose = true;
  for (const r of ranks) { let prev = -1; for (let line = 0; line <= 1.0001; line += 0.02) { const v = D.shownAt(r, line); if (v < prev - 1e-12) rose = false; prev = v; } }
  must(rose, "a thing's shown share never falls as the line rises");
  must(D.shownAt(0.5, 0.5) > 0.4 && D.shownAt(0.5, 0.5) < 0.6 && D.shownAt(0.49, 0.5) > D.shownAt(0.5, 0.5) && D.shownAt(0.3, 0.5) === 1 && D.shownAt(0.7, 0.5) === 0, 'the edge is a fade, not a cut');
  must(D.shownAt(0.49, 0.5) > 0.6 && D.shownAt(0.49, 0.5) < 0.9 && D.shownAt(0.51, 0.5) > 0.1 && D.shownAt(0.51, 0.5) < 0.4, 'a thing a hair off the line is part shown');
  must(D.lineOf(0, 0) === 0 && D.lineOf(400, 320) === 1 && D.lineOf(-3, 320) === 0, 'the line is kept to 0..1');
}

/* ---- 3. easing. */
for (const [from, to] of [[0, 100], [100, 0], [50, 90]]) {
  let cur = from, n = 0, over = false;
  while (cur !== to && n < 1000) { cur = D.easeDial(cur, to, 1 / 60); n += 1; if (cur < Math.min(from, to) || cur > Math.max(from, to)) over = true; }
  const want = Math.ceil((Math.abs(to - from) / 100) * 30);
  must(cur === to && Math.abs(n - want) <= 1 && !over, `${from} to ${to} arrives exactly in ${n} pictures (about ${want}), no overshoot`);
}
must(D.easeDial(40, 40, 1 / 60) === 40, 'at its target it does not move');

/* ---- 4. the governor. */
{
  const run = (g, ms, secs) => { const levels = []; for (let t = 0; t < secs * 60; t += 1) levels.push(D.stepGovernor(g, ms, 1 / 60)); return levels; };
  let g = D.newGovernor();
  must(Math.max(...run(g, 10, 30)) === 0, 'a steady 10 ms never sheds');
  g = D.newGovernor();
  run(g, 10, 2);
  run(g, 100, 1 / 60);
  must(run(g, 10, 2).every((l) => l === 0), 'one 100 ms picture alone sheds nothing');
  g = D.newGovernor();
  const up = run(g, 30, 4);
  const first = up.findIndex((l) => l >= 1) / 60;
  must(first >= 0.4 && first <= 0.8, `30 ms: the first level after ${first.toFixed(2)} s (about 0.4 to 0.7)`);
  let step1 = true;
  for (let i = 1; i < up.length; i += 1) if (up[i] - up[i - 1] > 1) step1 = false;
  must(step1 && Math.max(...up) === 5, `one level at a time, to 5 and no further (${Math.max(...up)})`);
  const mid = run(g, 18, 20);
  must(mid.every((l) => l === 5), 'between quick and slow (18 ms): it neither sheds nor gives back');
  const gap = D.newGovernor();
  must(Math.max(...run(gap, 18, 20)) === 0, 'between quick and slow from the start (18 ms for 20 s): no level');
  const held = D.newGovernor();
  run(held, 40, 1.4);
  const at = held.level;
  must(at >= 2 && run(held, 18, 20).every((l) => l === at), `and held where it is once shed (level ${at})`);
  const jitter = D.newGovernor();
  let jl = 0;
  for (let t = 0; t < 300; t += 1) jl = D.stepGovernor(jitter, t % 2 === 0 ? 30 : 18, 1 / 60);
  must(jl >= 1, `a load jittering 30 and 18 (24 on average) is slow, not missed between the quick ones (level ${jl})`);
  const down = run(g, 8, 30);
  const back1 = down.findIndex((l) => l <= 4) / 60;
  const back5 = down.findIndex((l) => l === 0) / 60;
  must(back1 >= 3.5 && back1 <= 5 && back5 > 15 && back5 < 28, `under 15 ms it gives back one level in ${back1.toFixed(1)} s, all five in ${back5.toFixed(1)} s (slower than it sheds)`);
  const s = D.shedOf;
  must(s(0).wisps === 1 && s(0).flow && s(0).samples === 1 && s(0).starRank === 1, 'level 0 sheds nothing');
  must(s(1).wisps === 0.5 && s(1).flow && s(1).samples === 1 && s(1).starRank === 1, 'level 1: wisps to half');
  must(s(2).wisps === 0 && s(2).flow && s(2).samples === 1, 'level 2: wisps none');
  must(s(3).wisps === 0 && !s(3).flow && s(3).samples === 1 && s(3).starRank === 1, 'level 3: part 7 off');
  must(!s(4).flow && Math.abs(s(4).samples - 2 / 3) < 1e-9 && s(4).starRank === 1, 'level 4: the clouds samples down a third');
  must(s(5).starRank === 0.7 && Math.abs(s(5).samples - 2 / 3) < 1e-9, 'level 5: far stars over rank 0.7 out');
}

if (fail > 0) {
  console.error(`check-omega-skydial: ${fail} failed`);
  process.exit(1);
}
console.log('check-omega-skydial: held (50 is the design; the table at 0 and 100; nested sets by rank; half a second to turn; the governor sheds one level at a time in order and gives back ten times slower)');
