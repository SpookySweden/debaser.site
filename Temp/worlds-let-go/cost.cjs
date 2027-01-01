// @serial: a stopwatch. What it costs: main and this branch by turns, each ride a page of its own (a process), on the machine's own clock, at a screen's pace, the ground's helper threads as real threads.
//   node Temp/worlds-let-go/cost.cjs [--pairs 2] [--was <commit>] [--size 600x323]     Nothing beside it. Two pairs take some four minutes.
//   node Temp/worlds-let-go/cost.cjs --sum <log> <log> ...                              several machines' pairs put together, and the verdict by the timing rule
// Six worlds, then back to the first two (whose ground is gone by then here, and kept there): ms a picture, step and drawing.
// Both sides run from a folder of their own, whole, their code translated before the first ride: read out of git file by file, main's helpers came so late that the page gave them up (26 December, the rides of that night were void).
// Every ride says whether its helpers lived. THE TIMING RULE (coordinator, 26 December): middle +0.5 ms, one in twenty +0.5 ms, the time over 25 ms +10%, the pictures over 35 ms +10%; none over = PASS; else a miss only if chance gives as much less than 5 times in 100 (six pairs), 10 (twelve).
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync, spawnSync } = require('node:child_process'), { Worker } = require('node:worker_threads'), ROOT = path.join(__dirname, '..', '..');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const LEGS = ['new, flight', 'new, orbit', 'new, down', 'back, flight', 'back, orbit', 'back, down'];
const at = (l, f) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
/** One ride's figures for some of its pictures. */
const figures = (l) => ({ middle: at(l, 0.5), twenty: at(l, 0.95), over25: l.reduce((a, x) => a + Math.max(0, x - 25), 0), over35: l.filter((x) => x > 35).length, worst: at(l, 1), n: l.length });
if (process.argv[2] === '--one') (async () => {
  const K = require('./kit.cjs'), [W, H] = process.argv[3].split('x').map(Number), few = Number(process.argv[4] ?? 6);
  const helpers = { begun: 0, answers: 0, failed: 0 };
  class Shim { constructor() { helpers.begun += 1; this.w = new Worker(path.join(__dirname, '..', 'soft-landing', 'helper.cjs'), { workerData: { which: 'new', plants: [] } }); this.w.on('message', (data) => { helpers.answers += 1; this.onmessage?.({ data }); }); this.w.on('error', (e) => { helpers.failed += 1; this.onerror?.({ message: String(e), preventDefault() {} }); }); this.w.unref(); } postMessage(m, t) { this.w.postMessage(m, t); } terminate() { this.w.terminate(); } }
  const p = await K.open({ W, H, real: true }), pool = p.L('starfieldplus/terrain/bake-thread.ts').createBakePool(() => new Shim(), { idleMs: 60_000 });
  p.L('starfieldplus/terrain/tiles.ts').bakeHand.start = () => pool;
  const list = K.worldsOf(p, few), said = Object.fromEntries(LEGS.map((l) => [l, []])), late = [];
  let next = performance.now();
  const picture = async (into) => {
    // (The next sixtieth of a second, the helpers heard meanwhile.)
    do await new Promise((r) => setTimeout(r, Math.max(0, next - performance.now()))); while (performance.now() < next);
    const from = performance.now(); p.step(); p.draw(); const to = performance.now(); into.push(to - from); next = Math.max(next + K.FRAME, to);
  };
  for (const [n, [k, q]] of [...list, ...list.slice(0, 2)].entries()) {
    const what = n < list.length ? 'new' : 'back';
    p.SIM.goTo(p.g, k, p.values(), q); p.g.visit.seconds = Math.min(p.g.visit.seconds, 3);
    while (p.g.visit.arrive < 1) await picture(said[`${what}, flight`]);
    for (let i = 0; i < 60; i += 1) await picture(said[`${what}, orbit`]);
    for (let i = 0; i < 70; i += 1) { const t = p.g.visit?.terrain; if (t) t.c.lhAim = Math.log(Math.max(0.05, 0.5 * 0.92 ** i)); else p.g.visit.zoom = Math.max(0.05, p.g.visit.zoom * 0.92); await picture(said[`${what}, down`]); const ms = said[`${what}, down`].at(-1); /* (Where on the way down a late one fell: which world, which picture of its 70 (a sixtieth each), how high in the world's radii, how long.) */ if (ms > 35) late.push([what, n, i, t ? +Math.exp(t.c.lh).toFixed(3) : null, Math.round(ms)]); }
  }
  const of = Object.fromEntries([...LEGS.map((l) => [l, figures(said[l])]), ['the whole', figures(LEGS.flatMap((l) => said[l]))]]);
  process.stdout.write(JSON.stringify({ of, late, helpers: { ...helpers, alive: pool.alive() }, gone: p.g.terrain.gone?.size ?? 0 }), () => process.exit(0));
})().catch((e) => { console.error(e); process.exit(1); });
else if (process.argv[2] === '--sum') {
  const said = process.argv.slice(3).flatMap((f) => [...fs.readFileSync(f, 'utf8').matchAll(/PAIR (\{.*\})/g)].map((m) => JSON.parse(m[1])));
  // (A pair with a ride whose helpers died or never answered says nothing: left out, and counted.)
  const lived = (r) => r.helpers.alive && r.helpers.failed === 0 && r.helpers.answers > 0, pairs = said.filter((p) => lived(p.was) && lived(p.now));
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length, rows = [];
  console.log(`${pairs.length} pairs (${said.length - pairs.length} left out: helpers dead or silent); was / now, ms: middle, one in twenty, the time over 25 ms a ride, pictures over 35 a ride; in brackets the difference, and in per cent of was`);
  for (const part of ['the whole', ...Object.keys(pairs[0].was.of).filter((k) => k !== 'the whole')]) {
    const say = [];
    for (const k of ['middle', 'twenty', 'over25', 'over35']) {
      const was = pairs.map((p) => p.was.of[part][k]), now = pairs.map((p) => p.now.of[part][k]), may = k === 'middle' || k === 'twenty' ? 0.5 : 0.1 * mean(was), more = now.map((x, n) => x - was[n]);
      rows.push({ part, k, more, may, by: mean(more) }); say.push(`${mean(was).toFixed(1)} / ${mean(now).toFixed(1)} (${mean(more) >= 0 ? '+' : ''}${mean(more).toFixed(2)}${mean(was) > 0.5 ? `, ${mean(more) >= 0 ? '+' : ''}${((100 * mean(more)) / mean(was)).toFixed(1)}%` : ''})`);
    }
    console.log(`${part.padEnd(13)} ${say.join('   ')}`);
  }
  // One count for all figures of the whole ride and of its legs together, each by its own wobble: how often would chance, turning each pair round or not, give so much over the allowance?
  const over = rows.filter((r) => r.by > r.may), wobble = (l) => { const m = mean(l); return Math.sqrt(l.reduce((a, x) => a + (x - m) ** 2, 0) / Math.max(1, l.length - 1) / l.length) || 1e-9; };
  const most = (turn) => Math.max(...rows.map((r) => { const l = r.more.map((x, n) => (x - r.may) * turn[n]); return mean(l) / wobble(l); }));
  const seen = most(pairs.map(() => 1)), ways = pairs.length <= 12 ? 2 ** pairs.length : 4096; let as = 0, seed = 7;
  // (Up to 12 pairs every way of turning them round; above that, 4,096 ways by dice that are the same each time.)
  const dice = () => ((seed = (seed * 16807) % 2147483647) % 2 === 0 ? -1 : 1);
  for (let w = 0; w < ways; w += 1) if (most(pairs.map((_, n) => (pairs.length <= 12 ? ((w >> n) & 1 ? -1 : 1) : dice()))) >= seen - 1e-9) as += 1;
  // (Six pairs or fewer than twelve: a miss under 5 in 100; twelve, the laptop's most: under 10. More than twelve, GitHub's: a miss only under 5; from 5 to 10 "probably", and 24 pairs more.)
  const chance = as / ways, bar = pairs.length === 12 ? 0.1 : 0.05, miss = over.length > 0 && chance < bar, likely = over.length > 0 && !miss && pairs.length > 12 && chance < 0.1;
  console.log(`over the allowance: ${over.length === 0 ? 'none' : over.map((r) => `${r.part}, ${r.k} +${r.by.toFixed(2)} (${r.may.toFixed(2)} allowed)`).join('; ')}`);
  console.log(`${pairs.length < 6 ? 'TOO FEW PAIRS for a verdict' : over.length === 0 ? 'PASS' : miss ? `MISS (chance ${(100 * chance).toFixed(0)} in 100)` : likely ? `PROBABLY A MISS (chance ${(100 * chance).toFixed(0)} in 100): send 24 pairs more` : `NOT A MISS (chance gives as much ${(100 * chance).toFixed(0)} times in 100)`}`);
} else {
  const pairs = +arg('--pairs', 2), was = arg('--was', 'origin/main'), size = arg('--size', '600x323'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'let-go-cost-'));
  // (Main's own files whole, with these benches beside them, and the same packages.)
  execFileSync('bash', ['-c', 'git -C "$0" archive "$1" app/lib Temp/soft-landing tsconfig.json package.json | tar x -C "$2"', ROOT, was, dir]);
  fs.cpSync(__dirname, path.join(dir, 'Temp/worlds-let-go'), { recursive: true });
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
  const ride = (side, few) => {
    const c = spawnSync(process.execPath, [path.join(side === 'was' ? dir : ROOT, 'Temp/worlds-let-go/cost.cjs'), '--one', size, String(few)], { encoding: 'utf8', maxBuffer: 1e8 });
    if (c.status !== 0) { console.error(c.stderr); process.exit(1); }
    return JSON.parse(c.stdout);
  };
  for (const side of ['was', 'now']) ride(side, 1);
  console.log(`${size}, ${os.cpus()[0].model.trim()}, main is ${execFileSync('git', ['-C', ROOT, 'rev-parse', was], { encoding: 'utf8' }).trim().slice(0, 9)}`);
  for (let n = 0; n < pairs; n += 1) {
    const pair = {};
    for (const side of n % 2 === 0 ? ['was', 'now'] : ['now', 'was']) pair[side] = ride(side, 6);
    console.log(`PAIR ${JSON.stringify(pair)}`);
  }
  fs.rmSync(dir, { recursive: true, force: true });
}
