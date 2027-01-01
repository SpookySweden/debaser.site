/*
 * THE MAP AT REST, two or more versions of the web's threads on one computer, by turns, every cell of every picture compared: 600 x 323, DETAIL HIGH, CYCLE 10, the real stopwatch, a picture each 16.67 ms as on a page.
 *   node Temp/map-at-rest/ride.cjs <universe> <minute> [--sides old,new] [--rounds 2] [--old <commit>] [--holes] [--fault late|specks]
 * old: `darkmatter.ts` as it was at that commit. new: this tree's, with no helper. new2: the same again (the control). hand: this tree's with its helper, a real thread.
 * A stretch is four of the threads' rhythms (388 pictures), so that none holds more of them than another. --holes: ONE BLACK HOLE on.
 */
'use strict';
process.env.WATCH ??= 'real';
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const kit = require('../black-holes/kit.cjs');
const L = require('../THE-VIEW/load.cjs');
const args = process.argv.slice(2);
const opt = (n, or) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : or);
const [N, M] = args.slice(0, 2).map(Number);
const SIDES = opt('sides', 'old,new').split(','), ROUNDS = Number(opt('rounds', 2)), OLD = opt('old', '322429785097f9919bafbbd469ae85057dccf656'), FAULT = opt('fault', null), HOLES = args.includes('--holes');
// (The page's own warming up, in bites of 4 ms, is over after some 500 pictures: none of it in the count.)
const [WARM, STRETCH] = [600, 388];
const DARK = 'cyclical/darkmatter.ts';
const at = (v, u) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(u * v.length))];
const mean = (v) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const now = () => performance.now();
// (When memory was cleared, and for how long.)
const cleared = [];
new (require('node:perf_hooks').PerformanceObserver)((list) => { for (const e of list.getEntries()) cleared.push([e.startTime, e.startTime + e.duration]); }).observe({ entryTypes: ['gc'] });
const breathe = () => new Promise((go) => setImmediate(go));
function oldText() {
  const git = (...a) => execFileSync('git', a, { cwd: L.REPO, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'ignore'] });
  const show = () => git('show', `${OLD}:app/lib/backdrops/${DARK}`);
  try { return show(); } catch { git('fetch', '--depth', '1', 'origin', OLD); return show(); }
}
function hash(px) { let h = 2166136261; for (let i = 0; i < px.length; i += 1) h = Math.imul(h ^ px[i], 16777619); return h >>> 0; }
(async () => {
  const today = fs.readFileSync(path.join(L.REPO, 'app/lib/backdrops', DARK), 'utf8');
  const sides = [];
  for (const name of SIDES) {
    L.borrow(DARK, name === 'old' ? oldText() : today);
    const p = kit.page(HOLES, N, M - 0.2);
    const help = name === 'hand' ? require('./thread.cjs').start(p.own.lib, { fault: FAULT }) : null;
    p.go(M, { x: 0.5, y: 0.25, z: 1 / p.own.spreadAt(M / 60) });
    sides.push({ name, p, help, q: 0, rows: [], from: [], marks: new Map() });
  }
  let next = now();
  async function rest(side, n, keep) {
    const { V, clock, moment, palette } = side.p.own;
    const { state, values, env, px } = side.p;
    for (let k = 0; k < n; k += 1) {
      next = Math.max(next + 1000 / 60, now());
      while (now() < next) { if (next - now() > 3) await new Promise((go) => setTimeout(go, 1)); else await breathe(); }
      clock.now = moment(N, (M + side.q / 600) / 60, 10);
      const a = now();
      V.surveyEngine.step(state, values, env);
      px.fill(0);
      V.surveyEngine.render(state, values, px, palette, env);
      const ms = now() - a;
      if (keep) { side.rows.push(ms); side.from.push(a); }
      side.marks.set(side.q, hash(px));
      side.q += 1;
    }
  }
  for (const side of sides) await rest(side, WARM, false);
  for (let r = 0; r < ROUNDS; r += 1) for (const side of r % 2 === 0 ? sides : [...sides].reverse()) await rest(side, STRETCH, true);
  const tag = `RIDE ${N}:${M}${HOLES ? ' holes' : ''}`;
  console.log(`${tag} on ${os.cpus()[0].model}, ${os.cpus().length} threads, node ${process.version}, watch ${sides[0].p.own.watch()}`);
  for (const s of sides) {
    const per = Array.from({ length: ROUNDS }, (_, r) => s.rows.slice(r * STRETCH, (r + 1) * STRETCH));
    console.log(`${tag} ${s.name}: ${s.rows.length} pictures: middle ${at(s.rows, 0.5).toFixed(2)}, mean ${mean(s.rows).toFixed(2)}, 19 in 20 under ${at(s.rows, 0.95).toFixed(2)}, 99 in 100 ${at(s.rows, 0.99).toFixed(2)}, longest ${Math.max(...s.rows).toFixed(2)}; over 18.5 ${s.rows.filter((v) => v > 18.5).length}; round by round ${per.map((v) => `${at(v, 0.5).toFixed(1)}/${at(v, 0.95).toFixed(1)}`).join(' ')}`);
  }
  // What the dear pictures have in common: the helper at work beside them, memory cleared in them, where in the stretch they stand (eighths of it).
  await new Promise((go) => setTimeout(go, 50));
  const meets = (spans, a, b) => spans.some(([c, d]) => c < b && d > a), inIt = (spans, a, b) => spans.reduce((t, [c, d]) => t + Math.max(0, Math.min(b, d) - Math.max(a, c)), 0);
  for (const s of sides) {
    const work = s.help === null ? [] : s.help.seen.map((one) => [one.from, one.from + one.over]);
    const all = s.rows.map((ms, i) => ({ ms, beside: meets(work, s.from[i], s.from[i] + ms), gc: inIt(cleared, s.from[i], s.from[i] + ms), part: Math.floor(((i % STRETCH) * 8) / STRETCH), round: Math.floor(i / STRETCH) }));
    const dear = all.filter((p) => p.ms > 18.5), told = (v) => `${v.length} pictures, middle ${at(v.map((p) => p.ms), 0.5)?.toFixed(1)}, 19 in 20 under ${at(v.map((p) => p.ms), 0.95)?.toFixed(1)}`;
    console.log(`${tag} ${s.name}, the ${dear.length} over 18.5: the helper beside ${dear.filter((p) => p.beside).length}, memory cleared over 2 ms in ${dear.filter((p) => p.gc > 2).length}, by eighths ${Array.from({ length: ROUNDS }, (_, r) => Array.from({ length: 8 }, (_, e) => dear.filter((p) => p.round === r && p.part === e).length).join(' ')).join(' | ')}`);
    if (work.length) console.log(`${tag} ${s.name}, with the helper beside: ${told(all.filter((p) => p.beside))}; without: ${told(all.filter((p) => !p.beside))}`);
  }
  const [first] = sides;
  let bad = 0;
  for (const s of sides.slice(1)) {
    let other = 0, firstAt = -1;
    for (const [q, mark] of s.marks) if (first.marks.get(q) !== mark) { other += 1; if (firstAt < 0) firstAt = q; }
    bad += other;
    console.log(`${tag} ${s.name} beside ${first.name}: ${other} of ${s.marks.size} pictures another${other ? ` (the first at ${firstAt})` : ''}`);
    if (s.help !== null) console.log(`${tag} ${s.help.said()}`);
  }
  // (A planted fault is there to be seen.)
  process.exit(FAULT === null ? Number(bad > 0) : Number(bad === 0));
})().catch((e) => { console.error(e); process.exit(1); });
