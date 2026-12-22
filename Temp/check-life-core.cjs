/**
 * THE LIFTED MINDS (app/lib/life: `core/`, `village.ts`, `tell.ts`; LIFE-LAYER.md card 5). The claims:
 *   1. nine of the game's own ten check scripts pass on the lifted code (`scripts/life-checks/`; the tenth tests the game's
 *      figure drawing, which stayed there);
 *   2. the steady sums (powers, logs, waves) agree with the built-in ones to 12 digits, and no rule uses the built-in ones;
 *   3. pure: no clock, no Math.random, no page, no network, no time zone anywhere in the code;
 *   4. the same seed is the same village, word for word and event for event, also when two villages take turns in one
 *      program and when the days are cut into odd pieces; another seed is another village;
 *   5. a village lives: everyone eats, nobody dies in the first ten days, every goal has its reason, and a hungry neighbour is
 *      brought food unasked;
 *   6. the telling only says what the minds recorded: every moment of every kind has its event or note, of that minute and those
 *      people; a theft's desperation is the thief's own; the ordinary day is that person's goals; a hatred names its worst
 *      grievance first; and the dead are forgotten (nobody stays in a band with them);
 *   7. nothing outside app/lib/life imports the village, the telling, the core or its data: no page can have grown;
 *   8. the game's borrowed cast is not in the folder.
 * `--plants` breaks the compiled code one way at a time and proves each break is caught.
 *
 *   npx tsc app/lib/life/tell.ts app/lib/life/core/sim/DreamReader.ts app/lib/life/core/sim/dreamMath.ts app/lib/life/core/sim/inkMath.ts app/lib/life/core/sim/legends.ts app/lib/life/core/sim/tierMath.ts app/lib/life/core/sim/Tutorial.ts app/lib/life/core/viewer/compare.ts --outDir Temp/life-core-out --rootDir app/lib/life --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict --types node
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn, spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const BUILT = path.join(__dirname, 'life-core-out');
const GAME_CHECKS = ['life', 'minds', 'ink', 'generation', 'tiers', 'legends', 'viewer', 'dreams', 'tutorial'];

/** name: [compiled file, from, to] */
const PLANTS = {
  'game-check': ['core/sim/tierMath.js', 'return k / (', 'return k * ('],
  'steady-sine': ['core/sim/steady.js', '(2 * i * (2 * i + 1))', '(2 * i * (2 * i + 2))'],
  'built-in-power': ['core/sim/Crowding.js', '(0, steady_1.pow)(', 'Math.pow('],
  'clock-read': ['village.js', 'this.worldTime += ', 'Date.now(); this.worldTime += '],
  'unseeded-roll': ['core/sim/Rng.js', 'return (t >>> 0) / 4294967296;', 'return Math.random();'],
  'shared-dice': ['village.js', '(0, worldRandom_1.setWorldRandomState)(this.rolls);', ''],
  'no-share': ['core/sim/Brain.js', "!off('share')", "false && !off('share')"],
  'heart-too-big': ['village.js', 'const HEART = 26;', 'const HEART = 90;'],
  'reason-lost': ['core/sim/MindLog.js', '{ id: this.next++, ...e }', "{ id: this.next++, ...e, reason: '' }"],
  'mildest-first': ['tell.js', 'all.reverse()', 'all'],
  'band-with-the-dead': ['village.js', 'this.hardTimes.forget(npc);', ''],
  'made-up-moment': ['tell.js', "this.plates.push({ day, to, by: who, fed: false });", "this.plates.push({ day, to, by: who, fed: false }); this.add('refused', to, who, 'made up');"],
  'made-up-day': ['tell.js', 'goal: e.goal, reason: e.reason', "goal: 'repay', reason: 'NOBODY GAVE ME BERRIES'"],
  'made-up-need': ['tell.js', '${need}% desperate', '${need + 1}% desperate'],
  'borrowed-name': ['village.js', "'TOVA'", "'SONIC'"],
};
if (process.argv.includes('--plants')) {
  const left = Object.entries(PLANTS);
  let bad = 0;
  const next = () => {
    const one = left.shift();
    if (!one) return;
    const [name, [file, from, to]] = one;
    const dir = path.join(__dirname, `life-core-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const code = fs.readFileSync(path.join(dir, file), 'utf8').replace(/\r\n/g, '\n');
    const planted = code.replace(from, () => to);
    fs.writeFileSync(path.join(dir, file), planted);
    let said = '';
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, LIFE_CORE_OUT: dir }, stdio: ['ignore', 'ignore', 'pipe'] });
    run.stderr.on('data', (d) => (said += d));
    run.on('close', (status) => {
      const caught = planted !== code && status !== 0 && /AssertionError/.test(said);
      console.log(`${planted === code ? 'NO PLANT TEXT' : caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(said.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 170)})` : ` ${said.slice(0, 200)}`}`);
      if (!caught) bad += 1;
      process.exitCode = bad === 0 ? 0 : 1;
      fs.rmSync(dir, { recursive: true, force: true });
      next();
    });
  };
  for (let i = 0; i < 3; i += 1) next();
} else {
  check();
}

function check() {
const OUT = path.resolve(process.env.LIFE_CORE_OUT || BUILT);
const files = (dir, ext) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name), ext) : e.name.endsWith(ext) ? [path.join(dir, e.name)] : []));
const bare = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const compiled = files(OUT, '.js');

// 1. The game's own checks.
for (const name of GAME_CHECKS) {
  const run = spawnSync(process.execPath, [path.join(ROOT, 'scripts/life-checks', `${name}.cjs`)], { cwd: ROOT, env: { ...process.env, LIFE_CORE_OUT: OUT }, encoding: 'utf8' });
  assert.equal(run.status, 0, `the game's check "${name}" fails: ${(run.stdout + run.stderr).slice(-400)}`);
}
console.log(`the game's checks: ${GAME_CHECKS.length} pass`);

// 2. The steady sums.
{
  const S = require(path.join(OUT, 'core/sim/steady.js'));
  const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)), `${what}: ${a}, not ${b}`);
  for (let i = -400; i <= 400; i += 1) {
    const x = i / 13;
    near(S.sin(x), Math.sin(x), `sin ${x}`);
    near(S.cos(x), Math.cos(x), `cos ${x}`);
    near(S.exp(x), Math.exp(x), `exp ${x}`);
    if (i > 0) near(S.log(x), Math.log(x), `log ${x}`);
    if (i > 0) near(S.pow(x, 0.37), x ** 0.37, `pow ${x}`);
    near(S.pow(0.5, x), 0.5 ** x, `half to ${x}`);
    near(S.hypot(x, 3), Math.hypot(x, 3), `hypot ${x}`);
  }
  assert.equal(S.pow(0, 0), 1);
  assert.equal(S.log(0), -Infinity);
}

// 2 and 3. What the code may not call.
for (const f of compiled) {
  const code = bare(fs.readFileSync(f, 'utf8'));
  const what = path.relative(OUT, f);
  const curved = /Math\.(sin|cos|tan|exp|log|pow|hypot|atan2?|cbrt|log2|log10)\b|[\w)\]]\s*\*\*\s*[\w(]/.exec(code);
  assert.equal(curved, null, `${what} uses a built-in curve: ${curved?.[0]}`);
  const impure = /Math\.random|Date\.now|new Date\(\)|performance\.|\bwindow\.|\bdocument\.|\bnavigator\.|localStorage|\bfetch\(|setTimeout|setInterval|require\("node:|process\.|getTimezoneOffset|\.get(Hours|Minutes|Day|Date|Month|FullYear)\(|new Date\([^()]*,|\.toLocale|localeCompare|Intl\./.exec(code);
  assert.equal(impure, null, `${what} is not pure: ${impure?.[0]}`);
}
console.log(`steady sums right to 12 digits; ${compiled.length} files pure`);

// 4. The same seed, the same village.
const { Village, NAMES } = require(path.join(OUT, 'village.js'));
const { Teller } = require(path.join(OUT, 'tell.js'));
const live = (seed) => {
  const village = new Village(seed);
  const teller = new Teller(village);
  const events = [];
  village.brain.log.on((e) => events.push(JSON.stringify({ day: village.clock.day, time: village.clock.timeText(), ...e })));
  return { village, teller, events };
};
const DAYS = 12;
const one = live(7);
const two = live(7);
const other = live(11);
for (let d = 0; d < DAYS; d += 1) {
  one.village.step(1440);
  // (The same day in odd pieces, with another village living its own day in between.)
  two.village.step(700);
  other.village.step(1440);
  two.village.step(740);
}
assert.equal(two.events.length, one.events.length, 'as many events');
assert.deepEqual(two.events, one.events, 'the same seed gives the same events, whoever else lives in between');
assert.equal(two.teller.text(), one.teller.text(), 'and the same telling');
assert.notDeepEqual(other.events.slice(0, 50), one.events.slice(0, 50), 'another seed is another village');
assert.notEqual(other.teller.text(), one.teller.text());
console.log(`village 7 twice, ${DAYS} days: ${one.events.length} events alike; village 11 is another place`);

// 5. It lives.
for (const { village, events } of [one, other]) {
  const all = events.map((e) => JSON.parse(e));
  assert.ok(village.everyone.length >= 5, `village ${village.seed} has its people (${village.everyone.length})`);
  assert.ok(!all.some((e) => e.type === 'gone' && e.day <= 10), `village ${village.seed}: nobody dies or leaves in its first ten days`);
  assert.ok(all.filter((e) => e.type === 'goal-added').every((e) => e.reason.length > 3), 'every goal has its reason');
  for (const npc of village.everyone) assert.ok(all.some((e) => e.type === 'goal-added' && e.goal === 'eat' && e.actor === npc.id), `${npc.data.name} went to eat`);
}
// A hungry neighbour with nothing, beside someone with food to spare who likes to share: they are brought some, unasked.
{
  const { village, events } = live(88);
  village.step(240);
  const [giver, hungry] = village.everyone;
  giver.values = { ...village.social.valuesOf(giver), SHARING: 90 };
  let shared = null;
  for (let i = 0; i < 180 && !shared; i += 1) {
    while (hungry.pouch.takeFood());
    hungry.life.change(Math.round(hungry.life.max * 0.4) - hungry.life.value);
    hungry.place(giver.x + 30, giver.y);
    giver.life.change(giver.life.max - giver.life.value);
    if (!giver.pouch.hasFood) giver.pouch.add('berries');
    village.step(1);
    shared = events.map((e) => JSON.parse(e)).find((e) => e.type === 'goal-added' && e.goal === 'share' && e.actor === giver.id && e.target === hungry.id);
  }
  assert.ok(shared, 'somebody with food to spare sets out to feed a hungry neighbour, unasked');
  assert.match(shared.reason, /IS GOING HUNGRY$/);
}
console.log('they live: all eat, none dies in ten days, and a hungry neighbour is fed unasked');

// 6. The telling keeps to the record. (Someone is made to starve, a child is born and food is refused, so those are told too.)
{
  const { village, teller, events } = one;
  const [first, second, third] = village.everyone;
  first.band = second.band = first.id;
  village.population.starved(first);
  assert.equal(second.band, null, 'nobody stays in a band with the dead');
  const child = village.population.devChild(second, third);
  assert.ok(child, 'a child is born');
  const birth = teller.moments.find((m) => m.kind === 'born');
  const lowered = (n) => n.charAt(0) + n.slice(1).toLowerCase();
  assert.ok(birth && [second, third].every((p) => birth.text.includes(lowered(p.data.name))), 'a birth names both its parents');
  if (!third.pouch.hasFood) third.pouch.add('berries');
  assert.equal(village.social.askFor(second, third, 0), false, 'somebody asks for food and is told no');
  const all = events.map((e) => JSON.parse(e));
  const low = (n) => n.charAt(0) + n.slice(1).toLowerCase();
  const name = new Map([first, ...village.everyone].map((n) => [n.id, low(n.data.name)]));
  const EVENT = { share: 'gave-food', repay: 'gave-food', refused: 'refused-food', born: 'born', gone: 'gone', arrived: 'arrived', band: 'band', insult: 'insult' };
  const NOTE = { love: /^(.+) and (.+) fell in love$/, hate: /^(.+) NOW HATES (.+)$/, theft: /^(.+) STOLE \w+ FROM (.+?) \(/ };
  const kinds = new Set();
  for (const m of teller.moments) {
    kinds.add(m.kind);
    const pair = !['born', 'gone', 'arrived'].includes(m.kind);
    const found = EVENT[m.kind]
      ? all.some((e) => e.type === EVENT[m.kind] && e.day === m.day && e.time === m.time && name.get(e.actor) === m.who && (!pair || name.get(e.target) === m.to))
      : village.notes.some((n) => {
          const who = NOTE[m.kind]?.exec(n.text);
          return who && n.day === m.day && low(who[1]) === m.who && low(who[2]) === m.to;
        });
    assert.ok(found, `told but not recorded: ${m.kind}: ${m.text}`);
    if (m.kind !== 'theft') continue;
    const goal = all.filter((e) => e.type === 'goal-added' && e.goal === 'steal' && name.get(e.actor) === m.who && e.day <= m.day).pop();
    const need = /DESPERATE (\d+)%/.exec(goal?.reason ?? '')?.[1];
    assert.ok(need && m.text.includes(` ${need}% desperate`), `${m.text} | the mind said: ${goal?.reason}`);
  }
  for (const k of ['theft', 'gone', 'born', 'refused']) assert.ok(kinds.has(k), `the days told hold a ${k} (${[...kinds].join(', ')})`);
  const text = teller.text();
  const [, who, date] = /## One ordinary day: (.+), (\d+) March/.exec(text);
  const { errand } = require(path.join(OUT, 'tell.js'));
  const errands = [...text.slice(text.indexOf('## One ordinary day')).matchAll(/^- \*\*(\d\d:\d\d)\*\* (.+)$/gm)];
  assert.ok(errands.length > 2, 'the ordinary day has its errands');
  for (const [, time, line] of errands) {
    const goals = all.filter((e) => e.type === 'goal-added' && e.day === Number(date) && e.time === time && name.get(e.actor) === who);
    assert.ok(goals.some((e) => errand(e) === line), `${who} at ${time}: "${line}"; the mind said: ${goals.map((e) => `${e.goal}, ${e.reason}`).join(' / ')}`);
  }
  // The worst grievance comes first.
  const now = village.clock.elapsed;
  second.memories.forget(third);
  second.memories.add(third, 'wokeMe', -1, now);
  second.memories.add(third, 'stoleFromMe', -6, now);
  assert.match(teller.because(second, third, -1, 1), /had stolen food from/, 'a hatred names its worst grievance first');
  console.log(`told: ${teller.moments.length} moments (${[...kinds].join(', ')}), each on the record; an ordinary day of ${errands.length} errands too`);
}

// 7. Nothing on a page.
{
  const outside = ['app', 'public', 'scripts'].flatMap((d) => [...files(path.join(ROOT, d), '.ts'), ...files(path.join(ROOT, d), '.tsx'), ...files(path.join(ROOT, d), '.js')]).filter((f) => !f.startsWith(path.join(ROOT, 'app', 'lib', 'life')));
  const asks = outside.filter((f) => /['"`][^'"`\n]*\blife\/(village|tell|core|data)\b/.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(asks.map((f) => path.relative(ROOT, f)), [], 'no page or module outside the folder asks for the minds');
  console.log(`${outside.length} files outside app/lib/life, none imports the minds`);
}

// 8. The cast that stayed behind.
{
  const names = /sonic|hedgehog|devito|family guy|slender|\bmalo\b|scp-?\d|ben drowned|mega blob/i;
  for (const f of [...files(path.join(ROOT, 'app/lib/life'), '.ts'), ...files(path.join(ROOT, 'app/lib/life'), '.json'), ...files(path.join(ROOT, 'scripts/life-checks'), '.cjs'), ...compiled]) assert.ok(!names.test(fs.readFileSync(f, 'utf8')), `a borrowed character in ${path.basename(f)}`);
  assert.equal(new Set(NAMES).size, NAMES.length);
}
console.log('check-life-core: all good');
}
