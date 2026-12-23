/*
 * The twenty villages, counted (app/lib/life; docs/lanes/life/REPORT-five.md):
 *   node scripts/life-count.cjs --out counts.json                 the twenty, three years each, every law on
 *   node scripts/life-count.cjs --off alone --out no-alone.json   ...with one law switched off (OFF below)
 *   node scripts/life-count.cjs --seeds 88,2 --years 1            some of them, fewer years
 *   node scripts/life-count.cjs --table counts.json               prints a count as a table
 * Pure like life-year.cjs: it compiles the village into a folder of its own, runs one village to a process (as many at once as
 * there are processors) and removes the folder. A law is switched off in the compiled copy, never in the code itself.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { fork } = require('node:child_process');

const SEEDS = [...Array.from({ length: 19 }, (_, i) => i + 1), 88];
const FARM = 'core/sim/Farming.js';
/** law: [compiled file, from, to][]. `home` is no law but a mend (whoever strays knows the way home). With all
 * seven off the villages live LIFE FOUR's years, day for day. */
const OFF = {
  alone: [['core/sim/Brain.js', 'return this.minds.get(who)?.alone ?? 0;', 'return 0;'], [FARM, 'this.hooks.spoke(by);', '']],
  leaving: [[FARM, 'this.roads(l, here);', ''], [FARM, 'return l && this.last(npc, l) ?', 'return false ?']],
  stranger: [['village.js', 'this.population.stranger = () => this.farming.stranger();', ''], [FARM, 'this.coldWas(l, mine, hangs / this.meal);', '']],
  lesson: [[FARM, ' * this.mind(npc).lesson)', ')'], [FARM, 'if (says.length < 2 || !says.includes(npc))', 'if (true)'], [FARM, 'Math.min(2, Math.max(1, m.lesson))', '1']],
  ground: [[FARM, 'const worked = this.strips((p) => p.by === s && p.broken && this.handsOf(p, goers) > 0.5);', 'const worked = [];']],
  home: [[FARM, '|| this.homeAt(npc, s)', '']],
  calendar: [['village.js', ', (s, share) => this.farming.dateOver(s, share))', ')']],
};

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

if (option('--one')) one(Number(option('--one')), Number(option('--years')), option('--built'));
else if (option('--table')) table(JSON.parse(fs.readFileSync(option('--table'), 'utf8')));
else all();

function build(off) {
  const ts = require('typescript');
  const from = path.join(__dirname, '..', 'app', 'lib', 'life');
  const to = fs.mkdtempSync(path.join(os.tmpdir(), 'life-count-'));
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
  for (const law of off) {
    if (!OFF[law]) throw new Error(`no such law: ${law} (${Object.keys(OFF).join(', ')})`);
    for (const [file, was, is] of OFF[law]) {
      const code = fs.readFileSync(path.join(to, file), 'utf8');
      if (code.split(was).length !== 2) throw new Error(`${law}: "${was}" is in ${file} ${code.split(was).length - 1} times`);
      fs.writeFileSync(path.join(to, file), code.replace(was, () => is));
    }
  }
  return to;
}

function all() {
  const seeds = option('--seeds')?.split(',').map(Number) ?? SEEDS;
  const years = Number(option('--years') ?? 3);
  const off = option('--off')?.split(',') ?? [];
  const out = option('--out');
  const built = build(off);
  const done = [];
  const left = [...seeds];
  const began = Date.now();
  const next = () => {
    const seed = left.shift();
    if (seed === undefined) return;
    const child = fork(__filename, ['--one', String(seed), '--years', String(years), '--built', built]);
    child.on('message', (m) => done.push(m));
    child.on('exit', (code) => {
      if (code) process.exitCode = 1;
      process.stderr.write(`village ${seed}${code ? ' FAILED' : ''} (${done.length} of ${seeds.length}, ${Math.round((Date.now() - began) / 1000)} s)\n`);
      if (done.length + left.length < seeds.length && code) process.stderr.write(`no count of village ${seed}\n`);
      next();
      if (!left.length && done.length === seeds.length && !all.said) {
        all.said = true;
        fs.rmSync(built, { recursive: true, force: true });
        done.sort((a, b) => a.seed - b.seed);
        if (out) fs.writeFileSync(out, JSON.stringify({ off, years, villages: done }));
        table({ off, years, villages: done });
      }
    });
  };
  for (let i = 0; i < Math.max(1, Number(option('--at-once') ?? os.cpus().length)); i += 1) next();
}

// One village's years: what is counted is read off its events and its book, and changes nothing in it.
function one(seed, years, built) {
  const { Village, DAY_STEPS, VILLAGE } = require(path.join(built, 'village.js'));
  const v = new Village(seed);
  const events = {};
  const starved = [];
  const ways = {};
  const goals = new Map();
  const log = [];
  let own = 0; // thefts from a store by somebody with one of their own
  v.brain.log.on((e) => {
    if (e.type === 'goal-added') goals.set(e.actor, [...(goals.get(e.actor) ?? []).slice(-7), `${v.clock.timeText()} ${e.goal}: ${e.reason}`]);
    if (e.type === 'goal-added' || e.type === 'goal-dropped' || e.type === 'memory') return;
    events[e.type] = (events[e.type] ?? 0) + 1;
    if (['sent-on', 'arrived', 'set-out', 'stays-on', 'parted', 'claimed'].includes(e.type)) {
      const key = `${e.type}: ${e.reason}`;
      ways[key] = (ways[key] ?? 0) + 1;
      log.push({ day: v.clock.day, type: e.type, reason: e.reason, who: v.everyone.find((n) => n.id === e.actor)?.data.name, people: v.everyone.length, detail: e.detail });
    }
  });
  const reach = VILLAGE.tiles * 16;
  const removed = v.removeNpc.bind(v);
  v.removeNpc = (npc, left, cause) => {
    if (cause === 'starved') {
      const f = v.farming;
      const bushes = v.foodSpots.filter((s) => v.hasFood(s) && Math.abs(s.x - npc.data.x) <= reach && Math.abs(s.y - npc.data.y) <= reach);
      const mine = f.stores.filter((s) => f.mayEat(npc, s) && f.holds(s) >= 1);
      const others = f.stores.filter((s) => !f.mayEat(npc, s) && f.holds(s) >= 1);
      starved.push({
        day: v.clock.day, time: v.clock.timeText(), name: npc.data.name, years: npc.years, bushes: bushes.length,
        nearest: bushes.length ? Math.round(Math.min(...bushes.map((s) => Math.hypot(s.x - npc.x, s.y - npc.y)))) : null,
        own: mine.map((s) => ({ grain: Math.round(s.grain), dried: Math.round(s.dried), seed: Math.round(s.seed), far: Math.round(Math.hypot(s.x - npc.x, s.y - npc.y)) })),
        others: others.map((s) => Math.round(f.holds(s))), asleep: npc.asleep, carer: npc.carer?.data.name ?? null, journey: !!npc.journey, goals: goals.get(npc.id) ?? [],
      });
    }
    removed(npc, left, cause);
  };
  const people = [v.everyone.length];
  const winters = [];
  let hour = 0;
  const alone = { days: 0, most: 0, now: 0 };
  for (let day = 1; day <= years * 365; day += 1) {
    v.step(DAY_STEPS);
    if (day % 365 === 0) people.push(v.everyone.length);
    const d = new Date(v.clock.now);
    if (d.getUTCMonth() === 0 && d.getUTCDate() === 15) winters.push(v.farming.stock().days);
    if (v.everyone.length === 1) {
      alone.days += 1;
      alone.now += 1;
      alone.most = Math.max(alone.most, alone.now);
    } else alone.now = 0;
    hour += v.everyone.length;
  }
  process.send({
    seed, climate: v.farming.climateOf(v.farming.lands[0]), people, winters, lived: hour / 365, alone, events, ways, log, starved, stats: v.population.stats, farm: v.farming.stats, thefts: v.hardTimes.stats.stolen + v.hardTimes.stats.stolenStash, own,
    book: Object.fromEntries(Object.entries(v.farming.book).map(([k, n]) => [k, Math.round(n)])),
    left: v.everyone.map((n) => ({ name: n.data.name, years: n.years, alone: v.brain.alone?.(n) ?? null })),
  }, () => process.exit(0));
}

function table({ off, years, villages }) {
  const sum = (f) => villages.reduce((a, v) => a + (f(v) ?? 0), 0);
  const mid = (f) => {
    const all = villages.map(f).sort((a, b) => a - b);
    const m = all.length >> 1;
    return `(${all[0]}, ${all.length % 2 ? all[m] : (all[m - 1] + all[m]) / 2}, ${all[all.length - 1]})`;
  };
  const say = (what, n) => console.log(`${what}: ${n}`);
  console.log(`${villages.length} villages, ${years} years${off.length ? `, without: ${off.join(', ')}` : ''}`);
  for (let y = 0; y <= years; y += 1) say(`people after ${y}`, `${sum((v) => v.people[y])} ${mid((v) => v.people[y])}`);
  say('ended with nobody / one / three or fewer', [0, 1, 3].map((n) => villages.filter((v) => (n < 3 ? v.people[years] === n : v.people[years] <= 3)).length).join(' / '));
  for (const k of ['starved', 'born', 'arrived', 'sentOn', 'crowded', 'left', 'old']) say(k, sum((v) => v.stats[k]));
  say('went out of the world', sum((v) => v.stats.gone.left ?? 0) + sum((v) => v.stats.gone.hungry ?? 0));
  say('starved for each year lived', (sum((v) => v.stats.starved) / sum((v) => v.lived)).toFixed(2));
  say('thefts', sum((v) => v.thefts));
  say('sown / reaped / dried', ['sown', 'reaped', 'dried'].map((k) => sum((v) => v.book[k])).join(' / '));
  say('days somebody lived there alone', `${sum((v) => v.alone.days)}, the longest ${Math.max(...villages.map((v) => v.alone.most))}`);
  for (let w = 0; w < (villages[0].winters.length ?? 0); w += 1) say(`days of food, midwinter ${w + 1}`, mid((v) => v.winters[w]));
  say('lost half or more in the first year', villages.filter((v) => v.people[1] <= v.people[0] / 2).length);
  const ways = {};
  for (const v of villages) for (const [k, n] of Object.entries(v.ways)) ways[k] = (ways[k] ?? 0) + n;
  for (const k of Object.keys(ways).sort()) say(`  ${k}`, ways[k]);
  const fed = villages.flatMap((v) => v.starved.filter((s) => s.bushes || s.own.length).map((s) => ({ seed: v.seed, ...s })));
  say('starved with food in reach', fed.length);
  for (const s of fed) console.log(`  village ${s.seed}, day ${s.day} ${s.time}: ${s.name} (${s.years}), ${s.bushes} bushes bearing (nearest ${s.nearest} px), own store ${JSON.stringify(s.own)}${s.asleep ? ', asleep' : ''}${s.carer ? `, raised by ${s.carer}` : ''}${s.journey ? ', on the road' : ''}; ${s.goals.slice(-2).join(' | ')}`);
  console.log('| Village | People | Born, came, starved, left | Midwinter |\n|---|---|---|---|');
  for (const v of villages) console.log(`| ${v.seed} | ${v.people.join(', ')} | ${v.stats.born}, ${v.stats.arrived}, ${v.stats.starved}, ${(v.stats.gone.left ?? 0) + (v.stats.gone.hungry ?? 0)} | ${v.winters.join(', ')} |`);
}
