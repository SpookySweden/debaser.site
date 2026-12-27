/*
 * The same morning again, with the new laws (app/lib/life; docs/lanes/life/REPORT-six.md):
 *   node scripts/life-again.cjs 17:ROWAN:346 2:ORIN:322 [--before 3] [--after 30] [--out again.json]
 * Each is a village, a name and the day that somebody starved there under LIFE FIVE's laws. The village is lived with those laws (LIFE SIX's two
 * switched off, so it is LIFE FIVE's own, day for day) until a few days before; then they are switched on, and it is told what became of them,
 * what was tried for them, and by whom. The same is run once more with the laws left off, to show that the death is the one that was counted.
 * Pure like life-count.cjs: it compiles the village into a folder of its own and removes it.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fork } = require('node:child_process');

/** [compiled file, from, to]: each of the two laws, behind a switch that is off until it is turned on mid-life. */
const GATED = [
  ['village.js', 'return Math.min(1, Math.max(0, this.raising.bond(', 'return !globalThis.SIX ? 0 : Math.min(1, Math.max(0, this.raising.bond('],
  ['core/sim/Farming.js', 'const kids = this.hooks.raised(npc)', 'const kids = !globalThis.SIX ? 0 : this.hooks.raised(npc)'],
  ['core/sim/HardTimes.js', 'const mine = h.rationed(npc, child ?? undefined);', 'const mine = globalThis.SIX ? h.rationed(npc, child ?? undefined) : null;'],
];

const args = process.argv.slice(2);
const option = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);

if (args[0] === '--one') one(args[1], Number(args[2]), Number(args[3]), args[4], args[5] === 'on');
else all();

function build() {
  const ts = require('typescript');
  const from = path.join(__dirname, '..', 'app', 'lib', 'life');
  const to = fs.mkdtempSync(path.join(os.tmpdir(), 'life-again-'));
  const copy = (dir) => {
    for (const e of fs.readdirSync(path.join(from, dir), { withFileTypes: true })) {
      const file = path.join(dir, e.name);
      if (e.isDirectory()) {
        copy(file);
        continue;
      }
      const text = fs.readFileSync(path.join(from, file), 'utf8');
      const js = file.endsWith('.ts');
      fs.mkdirSync(path.join(to, dir), { recursive: true });
      fs.writeFileSync(path.join(to, js ? file.replace(/\.ts$/, '.js') : file), js ? ts.transpileModule(text, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true } }).outputText : text);
    }
  };
  copy('');
  for (const [file, was, is] of GATED) {
    const code = fs.readFileSync(path.join(to, file), 'utf8');
    if (code.split(was).length !== 2) throw new Error(`"${was}" is in ${file} ${code.split(was).length - 1} times`);
    fs.writeFileSync(path.join(to, file), code.replace(was, () => is));
  }
  return to;
}

function all() {
  const asked = args.filter((a) => /^\d+:/.test(a));
  const built = build();
  const before = option('--before', '3');
  const after = option('--after', '30');
  const left = asked.flatMap((a) => ['off', 'on'].map((how) => ({ a, how })));
  const done = [];
  const total = left.length;
  const next = () => {
    const job = left.shift();
    if (!job) return;
    const child = fork(__filename, ['--one', job.a, before, after, built, job.how]);
    child.on('message', (m) => done.push({ ...m, asked: job.a, how: job.how }));
    child.on('exit', (code) => {
      if (code) process.exitCode = 1;
      next();
      if (done.length === total) {
        fs.rmSync(built, { recursive: true, force: true });
        done.sort((a, b) => asked.indexOf(a.asked) - asked.indexOf(b.asked) || a.how.localeCompare(b.how));
        const out = option('--out');
        if (out) fs.writeFileSync(out, JSON.stringify(done, null, 1));
        for (const d of done) {
          console.log(`${d.asked} laws ${d.how}: ${d.fate}`);
          if (d.how === 'on') for (const line of d.tried) console.log(`    ${line}`);
        }
      }
    });
  };
  for (let i = 0; i < os.cpus().length; i += 1) next();
}

function one(asked, before, after, built, on) {
  const [seed, name, day] = asked.split(':');
  const { Village, DAY_STEPS } = require(path.join(built, 'village.js'));
  const v = new Village(Number(seed));
  const named = (id) => v.everyone.find((n) => n.id === id)?.data.name ?? names.get(id) ?? id;
  const names = new Map();
  const events = [];
  let gone = null;
  v.brain.log.on((e) => {
    if (!globalThis.SIX && on) return;
    events.push({ day: v.clock.day, time: v.clock.timeText(), ...e });
  });
  const removed = v.removeNpc.bind(v);
  let child = null;
  v.removeNpc = (npc, left, cause) => {
    names.set(npc.id, npc.data.name);
    if (npc.data.name === name) {
      // (How it stood when they went: what there still was in the village to eat, and who was fed.)
      const by = npc.carer;
      const f = v.farming;
      const stores = f.stores.map((s) => ({ holds: f.holds(s), seed: Math.floor(s.seed), theirs: by ? f.mayEat(by, s) : false, far: by ? Math.round(Math.hypot(s.x - by.x, s.y - by.y)) : null })).filter((s) => s.holds >= 1);
      const bushes = v.foodSpots.filter((s) => v.hasFood(s) && Math.hypot(s.x - npc.data.x, s.y - npc.data.y) <= 480).length;
      const heart = (n) => Math.round((100 * n.life.value) / Math.max(1, n.life.max));
      gone = { day: v.clock.day, time: v.clock.timeText(), cause, years: npc.years, state: `then: ${by ? `${by.data.name}'s heart ${heart(by)}%` : 'nobody raising them'}; ${bushes} bushes bearing; ${v.everyone.length} people; stores with anything: ${stores.map((s) => `${s.holds}${s.seed ? ` (${s.seed} seed)` : ''}${s.theirs ? ' theirs' : ` ${s.far} px off`}`).join(', ') || 'none'}` };
    }
    removed(npc, left, cause);
  };
  while (v.clock.day < Number(day) - before) v.step(DAY_STEPS);
  child = v.everyone.find((n) => n.data.name === name);
  if (!child) {
    process.send({ fate: `no ${name} there on day ${day - before}${gone ? ` (gone on day ${gone.day}, ${gone.cause})` : ''}`, tried: [] }, () => process.exit(0));
    return;
  }
  const carer = () => child.carer ?? v.everyone.find((n) => child.parents.includes(n.data.name)) ?? null;
  const first = carer();
  globalThis.SIX = on;
  events.length = 0;
  while (v.clock.day < Number(day) + after && !gone) v.step(60);
  const mine = new Set([name, first?.data.name].filter(Boolean));
  const tried = events
    .filter((e) => ['theft', 'gave-food', 'refused-food', 'trade', 'refused-trade', 'broke-ration', 'shared-store', 'turned-away', 'took-in', 'left-alone', 'starving', 'ate-seed', 'leaving', 'set-out'].includes(e.type))
    .filter((e) => e.detail?.for === name || mine.has(named(e.actor)) || mine.has(named(e.target)))
    .map((e) => `day ${e.day} ${e.time} ${e.type} by ${named(e.actor)}${e.target ? ` to ${named(e.target)}` : ''}${typeof e.detail?.for === 'string' ? ` for ${e.detail.for}` : ''}: ${e.reason}`)
    ;
  // (The first of it and the last: what was tried at once, and how it ended.)
  const kept = tried.length > 60 ? [...tried.slice(0, 30), '...', ...tried.slice(-30)] : tried;
  const by = first ? v.everyone.find((n) => n === first) : null;
  const fate = gone
    ? `${name} (${gone.years}) ${gone.cause === 'starved' ? 'starved' : `gone: ${gone.cause}`} on day ${gone.day} ${gone.time}`
    : `${name} (${child.years}) lives, day ${v.clock.day}, a heart ${Math.round((100 * child.life.value) / child.life.max)}% full`;
  process.send({ fate: `${fate}; raised by ${first ? `${first.data.name}${by ? '' : ' (gone since)'}` : 'nobody'}${gone?.state ? `; ${gone.state}` : ''}`, tried: kept }, () => process.exit(0));
}
