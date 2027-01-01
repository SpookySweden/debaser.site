/*
 * OLD AGAINST NEW on one computer, by turns: the live map flown at 60 pictures a second in the size of the window people have, with the holes as they are today and as the new ones are. One ride: a second at rest on the map, three rolling in to a hole that feeds, a second and a half
 * at rest near it, one and a half rolling out. The first ride of each warms up and is not counted. Milliseconds of that computer, for a whole picture (step and drawing).
 *   node Temp/black-holes/cost.cjs <universe> <minute> [--pairs 3] [--control] [--set one-hole-fast.ts:FAST.on=false]
 *   node Temp/black-holes/cost.cjs --sum <logs>
 */
'use strict';
const args = process.argv.slice(2);
const mid = (v, u = 0.5) => { const s = [...v].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(u * s.length))]; };
const KINDS = ['rolling', 'rest map', 'rest near'];
if (args[0] === '--sum') {
  const rows = args.slice(1).flatMap((f) => require('node:fs').readFileSync(f, 'utf8').split('\n')).filter((l) => l.includes('COST {')).map((l) => JSON.parse(l.slice(l.indexOf('{'))));
  // THE TRAP (1 January 2027): by the PRETEND stopwatch (`THE-VIEW/watch.cjs`) the middle picture is right and the slow ones are another page's. A row that doesn't say it went by the real one gives no verdict on them.
  const real = rows.length > 0 && rows.every((r) => r.watch === 'real');
  if (!real) console.log(`PRETEND STOPWATCH in ${rows.filter((r) => r.watch !== 'real').length} of ${rows.length} rides: NO VERDICT on "one in twenty". Ride again with --watch.`);
  for (const kind of KINDS) {
    const of = (f) => rows.map((r) => f(r[kind]));
    const say = (name, was, now) => {
      const d = rows.map((r) => now(r[kind]) - was(r[kind]));
      const up = d.filter((v) => v > 0).length;
      console.log(`${kind}, ${name}: was ${mid(of(was)).toFixed(2)}, now ${mid(of(now)).toFixed(2)} ms; the difference in the middle of ${d.length} ${mid(d) >= 0 ? '+' : ''}${mid(d).toFixed(2)} (from ${mid(d, 0.1).toFixed(2)} to ${mid(d, 0.9).toFixed(2)}), dearer in ${up}`);
    };
    say('in the middle', (r) => r.was[0], (r) => r.now[0]);
    if (real) say('one in twenty', (r) => r.was[1], (r) => r.now[1]);
  }
  process.exit(0);
}
// (The real stopwatch, as a visitor's page has it: `THE-VIEW/watch.cjs`. Till 1 January 2027 this went by the pretend one, and every "one in twenty" it gave was another page's.)
process.env.WATCH ??= 'real';
const { page, fold } = require('./kit.cjs');
const opt = (name, or) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : or);
const [N, M] = args.slice(0, 2).map(Number);
const PAIRS = Number(opt('pairs', 3));
const sides = [false, !args.includes('--control')].map((on) => page(on, N, M - 0.2));
if (opt('set') !== undefined) { const [file, rest] = opt('set').split(':'); const [name, v] = rest.split('='); const [a, b] = name.split('.'); sides[1].own.lib(`cyclical/${file}`)[a][b] = JSON.parse(v); }
// (The hole that took most lately, of those that stand alone; the same for both.)
const { cycle, rails } = sides[1].state.cosmos;
sides.forEach((p) => p.go(M, null));
let best = [-1, -1];
for (let k = 0; k < cycle.holes.length; k += 1) {
  if (!(rails.holeMass[k] > 1)) continue;
  let fed = 0;
  for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.owner[i] === k && cycle.swallow[i] <= rails.f && cycle.swallow[i] > rails.f - 0.045) fed += 1;
  if (fed > best[1]) best = [k, fed];
}
const k = best[0];
const soft = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
const SPREAD = sides[1].own.spreadAt(M / 60);
const HOME = 1 / SPREAD;
const near = (d, span) => d - span * Math.round(d / span);
function ride(p, from) {
  const own = { rolling: [], 'rest map': [], 'rest near': [] };
  const { rails: r } = p.state.cosmos;
  for (let q = 0; q < 420; q += 1) {
    const s = q / 60;
    const way = s < 1 ? 0 : s < 4 ? soft((s - 1) / 3) : s < 5.5 ? 1 : 1 - soft((s - 5.5) / 1.5);
    const by = soft(way * 2.2);
    const cam = { x: fold(0.5 + near(r.holeX[k] - 0.5, 1) * by, 1), y: fold(0.25 + near(r.holeY[k] - 0.25, 0.5) * by, 0.5), z: HOME * (7 / HOME) ** way };
    const t = process.hrtime.bigint();
    p.go(from + s / 10, cam);
    const ms = Number(process.hrtime.bigint() - t) / 1e6;
    if (q < 6) continue;
    own[s < 1 ? 'rest map' : s >= 4.1 && s < 5.5 ? 'rest near' : 'rolling'].push(ms);
  }
  return own;
}
sides.forEach((p) => ride(p, M));
for (let n = 0; n < PAIRS; n += 1) {
  const got = [];
  for (const side of n % 2 === 0 ? [0, 1] : [1, 0]) got[side] = ride(sides[side], M);
  const row = { N, M, k, watch: sides.every((p) => p.own.watch() === 'real') ? 'real' : 'pretend' };
  for (const kind of KINDS) row[kind] = { was: [mid(got[0][kind]), mid(got[0][kind], 0.95)], now: [mid(got[1][kind]), mid(got[1][kind], 0.95)] };
  console.log(`COST ${JSON.stringify(row)}`);
}
