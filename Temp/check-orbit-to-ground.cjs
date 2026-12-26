/* eslint-disable */
/**
 * ORBIT TO GROUND (docs/lanes/orbit-to-ground/BRIEF.md): from the orbit's camera to the ground's and back the ball never jumps in the picture.      node Temp/check-orbit-to-ground.cjs [--plants] [--was 9f66740e7]
 * By place, not by eye: the ball's middle and rim as the page's own camera has them, step by step (a sixtieth of a second), with the site's own steps and no browser. Three worlds (523's sea, 505's green one, 502's desert),
 * by day and over the night side, one, two and five rolls a second, in and out; every switch as it stands, and again with EVEN WHEEL on; a page with a bar at its foot (the ball stands at row 120 of 270), and with a window open.
 *   GLIDES  from picture to picture the middle never moves by more than 2 rows beside what the ball's growth moves it (two thirds of what its rim grows at the most), at sixty pictures a second and at thirty
 *   STANDS  whoever stops half way stands still there: no row in two seconds; and at one size it is at one place, rolled in or out
 *   FAR     a ball smaller than where the glide begins is where 9f66740e7 has it, and so is all of the ground (within a hundredth of a row)
 *   SWING   the wheel turned as one arrives, while the view still comes round to the world (the first roll at four moments of the flight's end): the look turns in no picture by more than a flight's may, 2.4 degrees, the picture altogether by no more than 10 (99 on 9f66740e7)
 * `--was <commit>` takes the two files of the hand-over from there: GLIDES must be red (15 rows). `--plants`: that, a jump of 4 rows, a glide by the clock and one that begins too early, each seen.
 */
const { fork } = require('node:child_process'), path = require('node:path'), { open, BAR, angle } = require('./orbit-to-ground/lib.cjs'), OLD = '9f66740e7';
const day = () => require('./land-for-all/day-60.json').worlds, WORLDS = [523, 505, 502], arg = (n) => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const VISIT = 'starfieldplus/step-visit.ts', PLANTS = {
  'a jump of 4 rows': { spoil: [[VISIT, 'return off * left * left * (3 - 2 * left);', 'return Math.min(-4, off * left * left * (3 - 2 * left));']] },
  'a glide by the clock': { spoil: [[VISIT, 'return off * left * left * (3 - 2 * left);', 'const b = state.clock; const v = visit as unknown as { e?: number }; if (left > 0.6) v.e = undefined; else v.e ??= b; return v.e === undefined ? off : off * Math.max(0, 1 - (b - v.e) / 4);']] },
  'one that begins too early': { spoil: [[VISIT, 'const GROWS = 2.25;', 'const GROWS = 9;']] },
};
/** One world: every ride of it. What it finds: [ride, the most a step or two moved the middle beside its growth, and where]. */
function world({ n, wheel, was, spoil, windows }) {
  const E = day()[n], w = 480, h = 270, solids = windows ? [{ x0: 0, y0: 150, x1: w, y1: h }] : BAR(w, h), X = open({ n, f: (E.shines[0] + E.shines[1]) / 2, wheel, was, spoil, w, h, solids }), rides = [], g = () => X.state.galaxy, out = { n, wheel, windows, rides, still: 0, apart: 0, rows: [] };
  X.galaxy(E.galaxy); X.go(E.system, E.planet); X.arrive(); X.step(60);
  for (const night of [false, true]) {
    if (night) { const v = g().visit; v.yaw += Math.PI; X.step(2); } // (As a hand that has turned it: the page lets it be from then on.)
    for (const per of [1, 2, 5]) {
      const every = Math.round(60 / per), kept = {}; let ride;
      for (const act of ['wheel-in', 'wheel-out']) {
        const seen = [X.ball()]; let most = [-9], raw = [0]; for (let k = 0; k < 2400; k += 1) {
          if (k % every === 0) X.act(act); X.step(); seen.push(X.ball()); const b = seen.at(-1);
          for (const lag of [1, 2]) { const a = seen.at(-1 - lag); if (!a) continue; const by = Math.hypot(b.x - a.x, b.y - a.y), more = by - (2 / 3) * Math.abs(b.r - a.r), row = [more, +by.toFixed(2), `${b.away.toFixed(2)} radii off, ${a.y.toFixed(1)} to ${b.y.toFixed(1)}`]; if (more > most[0]) most = row; if (a.ground !== b.ground && by > raw[0]) raw = [by]; }
          if (act === 'wheel-in' ? b.away < 1.7 && b.ground : b.away > 5.2) break; }
        kept[act] = seen; rides.push({ ride: `${night ? 'night' : 'day'}, ${per} a second, ${act === 'wheel-in' ? 'in' : 'out'}`, most, hand: raw[0], handed: seen.some((b) => b.ground) });
        out.rows.push(seen.filter((_, k) => k % 7 === 0).map((b) => [b.ground ? 1 : 0, b.away, b.r, b.y, b.carrying ? 1 : 0]));
        // (All rolls played out, and what is still turning upright come round, before the way back.)
        X.step(150); }
      // At one size, at one place: the way out against the way in, in the orbit, once the view is upright again.
    }
  }
  // Half way: roll till the ball is in the glide, let go, and wait.
  { for (let k = 0; k < 900 && !(X.ball().away < 2.75); k += 1) { if (k % 30 === 0) X.act('wheel-in'); X.step(); } X.step(120); const a = X.ball(); X.step(120); const b = X.ball(); out.half = [a.away, a.y, b.y]; out.still = Math.abs(b.y - a.y);
    // ...one roll out and one in again: the same place at the same size.
    X.act('wheel-out'); X.step(150); X.act('wheel-in'); X.step(150); const c = X.ball(); out.apart = Math.abs(c.away - a.away) < 0.02 ? Math.abs(c.y - a.y) : NaN; }
  return out;
}
/** Rolled in at once: the most the look turns in a step from the first roll to the ground, and the most the picture does (its upright too). */
function swing({ at, was, spoil }) { const X = open({ n: 145, minutes: 10, f: 0.4, w: 160, h: 86, was, spoil, solids: [] }); X.galaxy(1207029547); X.go(99, 0); X.step(at); let a = X.ball(), look = 0, whole = 0, there = false; for (let j = 0; j < 700; j += 1) { if (j % 4 === 0) X.act('wheel-in'); X.step(); const b = X.ball(); look = Math.max(look, angle(b.look, a.look)); whole = Math.max(whole, angle(b.look, a.look), angle(b.tall, a.tall)); a = b; if (b.ground && b.away < 1.05) { there = true; break; } } return { look, whole, there }; }
const run = (job) => new Promise((ok, no) => { const p = fork(__filename, ['--job', JSON.stringify(job)], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); let got = null; p.on('message', (m) => { got = m; }); p.on('exit', () => (got ? ok(got) : no(new Error(`no answer: ${JSON.stringify(job).slice(0, 200)}`)))); });
/** So many at once as there are processors. */
async function all(jobs) { const out = new Array(jobs.length); let k = 0; await Promise.all(Array.from({ length: Math.max(2, Math.min(4, require('node:os').cpus().length)) }, async () => { while (k < jobs.length) { const n = k++; out[n] = await run(jobs[n]); } })); return out; }
async function main() {
  let reds = 0; const claim = (good, words) => { if (!good) reds += 1; console.log(`${good ? 'ok  ' : 'RED '} ${words}`); }, was = arg('--was') ?? undefined;
  const jobs = [...WORLDS.flatMap((n) => [false, true].map((wheel) => ({ n, wheel, was }))), { n: 523, wheel: false, was, windows: true }], own = await all([...jobs, ...(was ? [] : jobs.filter((j) => !j.wheel).map((j) => ({ ...j, was: OLD })))]), mine = own.slice(0, jobs.length), old = own.slice(jobs.length);
  const worst = (r) => r.rides.reduce((a, b) => (b.most[0] > a.most[0] ? b : a)), name = (r) => `${r.n}${r.wheel ? ', even wheel' : ''}${r.windows ? ', a window open' : ''}`;
  for (const r of mine) { const q = worst(r); claim(q.most[0] <= 2 && r.rides.every((x) => x.handed), `GLIDES ${name(r)}: ${r.rides.length} rides, at the most ${q.most[0].toFixed(2)} rows beside its growth (it moved ${q.most[1]}; ${q.ride}; ${q.most[2]}); in the picture of the hand-over itself ${Math.max(...r.rides.map((x) => x.hand)).toFixed(2)}`); }
  for (const r of mine) claim(r.still <= 0.05 && r.apart <= 0.3, `STANDS ${name(r)}: stopped ${r.half[0].toFixed(2)} radii off at row ${r.half[1].toFixed(1)}, two seconds later ${r.still.toFixed(3)} rows on; a roll out and in again ${r.apart.toFixed(3)} apart`);
  { const r = await all([585, 589, 593, 597].map((at) => ({ at, was }))), [look, whole] = ['look', 'whole'].map((k) => Math.max(...r.map((q) => q[k]))); claim(look <= 2.41 && whole <= 10 && r.every((q) => q.there), `SWING: rolled in as one arrives, ${r.length} rides: the look turns by ${look.toFixed(2)} degrees in a step at the most, the whole picture by ${whole.toFixed(1)}`); }
  // The same rides on both trees: the same steps, so row by row.
  const far = (a, b, glide) => { let ground = 0, off = 0, n = 0; a.rows.forEach((ride, k) => ride.forEach((q, j) => { const p = b.rows[k][j]; if (!p || p[0] !== q[0] || p[4] || q[4] || Math.abs(p[1] - q[1]) > 1e-6) return; n += 1; if (q[0]) ground = Math.max(ground, Math.abs(q[3] - p[3])); else if (q[2] < glide) off = Math.max(off, Math.abs(q[3] - p[3])); })); return { ground, off, n }; };
  if (!was) mine.filter((r) => !r.wheel).forEach((r, k) => { const d = far(r, old[k], r.windows ? 0 : 87); claim(d.ground < 1e-2 && d.off < 1e-2 && d.n > 100, `FAR ${name(r)}: ${d.n} pictures beside ${OLD}'s: on the ground ${d.ground.toExponential(1)} rows apart at the most, far off ${d.off.toExponential(1)}`); });
  if (process.argv.includes('--plants')) {
    const names = Object.keys(PLANTS), bad = await all([{ n: 523, was: OLD }, ...names.map((k) => ({ n: 523, ...PLANTS[k] })), { n: 523, was: OLD }]); { const q = worst(bad[0]); claim(q.most[0] > 2 && bad[0].rides.filter((r) => r.most[0] > 2).length >= 6, `  planted, ${OLD}'s own hand-over: ${q.most[0].toFixed(2)} rows (${q.ride}; ${q.most[2]}), seen in ${bad[0].rides.filter((r) => r.most[0] > 2).length} of 12 rides`); }
    { const q = (await all([{ at: 589, spoil: [[VISIT, ' && !(visit.behind === true && visit.arrive >= 1)) {', ') {']] }]))[0]; claim(q.look > 2.41, `  planted, the ground's camera taking over while the view still comes round: ${q.look.toFixed(1)} degrees`); }
    const seen = [(r) => worst(r).most[0] > 2, (r) => r.apart > 0.3 || r.still > 0.05 || worst(r).most[0] > 2, (r) => far(r, bad.at(-1), 87).off > 1e-3]; names.forEach((k, i) => { const r = bad[i + 1], q = worst(r); claim(seen[i](r), `  planted, ${k}: beside its growth ${q.most[0].toFixed(2)}, still ${r.still.toFixed(2)}, apart ${r.apart.toFixed(2)}, far off ${far(r, bad.at(-1), 87).off.toFixed(2)}`); });
  }
  console.log(reds === 0 ? 'ORBIT TO GROUND: all as claimed' : `${reds} RED`); process.exit(reds === 0 ? 0 : 1);
}
if (arg('--job')) { const job = JSON.parse(arg('--job')); process.send(job.at ? swing(job) : world(job), () => process.exit(0)); } else main();
