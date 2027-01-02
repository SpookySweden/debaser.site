// @serial: a stopwatch. What a landed piece costs: the commit before it and the commit with it, by turns, each ride a process of its own, on this machine's own clock, at a screen's pace, the ground's helpers as real threads.
//   node Temp/land-rides/ride.cjs --was <commit> --now <commit> --kind worlds|wheel [--pairs 2] [--size 600x323]     Nothing beside it.
//      --on onetime|pace|seas|bysun: the second copy with that switch turned on (the same commit twice: what the switch itself costs); --on both: turned on in both (two commits that have it)
//   node Temp/worlds-let-go/cost.cjs --sum <log> <log> ...      the verdict by the timing rule (it reads the legs out of the logs)
// `worlds`: WORLDS LET GO's ride (six worlds flown to, orbited, gone down to, two again). `wheel`: EVEN WHEEL's own places, rolled in and out again at four a second.
// Both sides run from a folder of their own (that commit's app/lib), the benches being these ones on both.
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { execFileSync, spawnSync } = require('node:child_process'), { Worker } = require('node:worker_threads'), ROOT = path.join(__dirname, '..', '..');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const at = (l, f) => { const s = [...l].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * f))]; };
const figures = (l) => ({ middle: at(l, 0.5), twenty: at(l, 0.95), over25: l.reduce((a, x) => a + Math.max(0, x - 25), 0), over35: l.filter((x) => x > 35).length, worst: at(l, 1), n: l.length });
const STAGES = ['web', 'door', 'suns', 'world', 'low', 'ground'], FRAME = 1000 / 60;

if (process.argv[2] === '--wheel') (async () => {
  const K = require('../even-wheel/kit.cjs'), [W, H] = process.argv[3].split('x').map(Number), stages = STAGES.slice(0, Number(process.argv[4] ?? STAGES.length));
  const real = globalThis.performance, now = real.now.bind(real), helpers = { begun: 0, answers: 0, failed: 0 }, said = {};
  class Shim { constructor() { helpers.begun += 1; this.w = new Worker(path.join(__dirname, '..', 'soft-landing', 'helper.cjs'), { workerData: { which: 'new', plants: [] } }); this.w.on('message', (data) => { helpers.answers += 1; this.onmessage?.({ data }); }); this.w.on('error', (e) => { helpers.failed += 1; this.onerror?.({ message: String(e), preventDefault() {} }); }); this.w.unref(); } postMessage(m, t) { this.w.postMessage(m, t); } terminate() { this.w.terminate(); } }
  let alive = true;
  for (const stage of stages) {
    // (The place is come to on the kit's own clock and with no helpers, as the lane's benches do; timed on the real one, with them.)
    const me = K.place(K.ROOT, stage, { w: W, h: H });
    performance.now = now;
    const pool = me.L('starfieldplus/terrain/bake-thread.ts').createBakePool(() => new Shim(), { idleMs: 60_000 });
    me.L('starfieldplus/terrain/tiles.ts').bakeHand.start = () => pool;
    const times = K.HANDS.four(me);
    let next = now();
    for (const way of ['in', 'out']) {
      const into = (said[`${stage}, ${way}`] = []), n = Math.ceil((times[times.length - 1] + 1.2) * 60);
      for (let k = 0, done = 0; k < n; k += 1) {
        while (done < times.length && times[done] <= k / 60 + 1e-6) { me.act(`wheel-${way}`); done += 1; }
        do await new Promise((r) => setTimeout(r, Math.max(0, next - now()))); while (now() < next);
        const from = now(); into.push(me.picture()); next = Math.max(next + FRAME, from);
      }
    }
    alive &&= pool.alive();
  }
  const of = Object.fromEntries([...Object.entries(said).map(([k, v]) => [k, figures(v)]), ['the whole', figures(Object.values(said).flat())]]);
  process.stdout.write(JSON.stringify({ of, helpers: { ...helpers, alive } }), () => process.exit(0));
})().catch((e) => { console.error(e); process.exit(1); });
else {
  const pairs = +arg('--pairs', 2), was = arg('--was'), is = arg('--now'), kind = arg('--kind', 'worlds'), size = arg('--size', '600x323');
  if (!was || !is || !['worlds', 'wheel'].includes(kind)) throw new Error('--was <commit> --now <commit> --kind worlds|wheel');
  const dirs = {};
  for (const [side, commit] of [['was', was], ['now', is]]) {
    const dir = (dirs[side] = fs.mkdtempSync(path.join(os.tmpdir(), `land-ride-${side}-`)));
    // (By git alone: a worker need not have a shell or tar.)
    const git = (a, input) => execFileSync('git', ['-C', ROOT, ...a], { input, maxBuffer: 1 << 30 });
    const names = git(['ls-tree', '-r', '--name-only', commit, '--', 'app/lib', 'tsconfig.json', 'package.json']).toString().split('\n').filter(Boolean);
    const out = git(['cat-file', '--batch'], names.map((n) => `${commit}:${n}\n`).join(''));
    for (let o = 0, i = 0; i < names.length; i += 1) {
      const end = out.indexOf(10, o), bytes = Number(out.subarray(o, end).toString().split(' ')[2]), to = path.join(dir, names[i]);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to, out.subarray(end + 1, end + 1 + bytes));
      o = end + 2 + bytes;
    }
    if ((side === 'now' && arg('--on') === 'onetime') || arg('--on') === 'both') { const f = path.join(dir, 'app/lib/backdrops/starfieldplus/world-pace.ts'), t = fs.readFileSync(f, 'utf8'), a = 'ONE_TIME = { on: false'; if (t.split(a).length !== 2) throw new Error('the switch is not there'); fs.writeFileSync(f, t.replace(a, 'ONE_TIME = { on: true')); }
    if (side === 'now' && arg('--on') === 'bysun') { const f = path.join(dir, 'app/lib/backdrops/starfieldplus/terrain/by-sun-switch.ts'), t = fs.readFileSync(f, 'utf8'), a = 'BY_SUN = { on: false'; if (t.split(a).length !== 2) throw new Error('the switch is not there'); fs.writeFileSync(f, t.replace(a, 'BY_SUN = { on: true')); }
    if (side === 'now' && arg('--on') === 'seas') { const f = path.join(dir, 'app/lib/backdrops/starfieldplus/terrain/grown/seas-switch.ts'), t = fs.readFileSync(f, 'utf8'), a = '= { seas: false }'; if (t.split(a).length !== 2) throw new Error('the switch is not there'); fs.writeFileSync(f, t.replace(a, '= { seas: true }')); }
    if (side === 'now' && arg('--on') === 'pace') for (const [name, a, b] of [['world-pace.ts', 'ONE_TIME = { on: false', 'ONE_TIME = { on: true'], ['shared-pace.ts', 'PACE = { on: false', 'PACE = { on: true']]) { const f = path.join(dir, 'app/lib/backdrops/starfieldplus', name), t = fs.readFileSync(f, 'utf8'); if (t.split(a).length !== 2) throw new Error(`the switch is not there: ${name}`); fs.writeFileSync(f, t.replace(a, b)); }
    for (const bench of ['soft-landing', 'worlds-let-go', 'even-wheel', 'no-hitch', 'land-rides']) fs.cpSync(path.join(ROOT, 'Temp', bench), path.join(dir, 'Temp', bench), { recursive: true });
    fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'), 'junction');
  }
  const ride = (side, short) => {
    const how = kind === 'worlds' ? ['Temp/worlds-let-go/cost.cjs', '--one', size, short ? '1' : '6'] : ['Temp/land-rides/ride.cjs', '--wheel', size, short ? '2' : String(STAGES.length)];
    const c = spawnSync(process.execPath, [path.join(dirs[side], how[0]), ...how.slice(1)], { encoding: 'utf8', maxBuffer: 1e8, timeout: 10 * 60_000 });
    if (c.status !== 0) { console.error(c.stderr || `a ride ended with ${c.status} ${c.signal}`); process.exit(1); }
    return JSON.parse(c.stdout);
  };
  try {
    const began = Date.now();
    for (const side of ['was', 'now']) ride(side, true);
    const short = (c) => execFileSync('git', ['-C', ROOT, 'rev-parse', c], { encoding: 'utf8' }).trim().slice(0, 9);
    console.log(`${kind}, ${size}, ${os.cpus()[0].model.trim()}, was ${short(was)}, now ${short(is)}${arg('--on') ? `, ${arg('--on')} on` : ''}`);
    for (let n = 0; n < pairs; n += 1) {
      const pair = {};
      for (const side of n % 2 === 0 ? ['was', 'now'] : ['now', 'was']) pair[side] = ride(side, false);
      console.log(`PAIR ${JSON.stringify(pair)}`);
      console.log(`  (pair ${n + 1} done after ${Math.round((Date.now() - began) / 1000)} s)`);
    }
  } finally {
    // (The link first: removing the folder must never reach through it.)
    for (const dir of Object.values(dirs)) { try { fs.unlinkSync(path.join(dir, 'node_modules')); } catch { fs.rmdirSync(path.join(dir, 'node_modules')); } fs.rmSync(dir, { recursive: true, force: true }); }
  }
}
