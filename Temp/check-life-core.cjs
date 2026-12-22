/**
 * THE LIFTED MINDS (app/lib/life: `core/`, `village.ts`, `tell.ts`; LIFE-LAYER.md card 5). The claims:
 *   1. nine of the game's own ten check scripts pass on the lifted code (`app/lib/life/checks/`; the tenth tests the game's
 *      figure drawing, which stayed there);
 *   2. the steady sums (powers, logs, waves) agree with the built-in ones to 12 digits, and no rule uses the built-in ones;
 *   3. pure: no clock, no Math.random, no page, no network, no time zone anywhere in the code;
 *   4. the same seed is the same village, word for word and event for event, also when two villages take turns in one
 *      program and when the days are cut into odd pieces; another seed is another village;
 *   5. a village lives: everyone eats, nobody dies in the first ten days, every goal has its reason, and a hungry neighbour is
 *      brought food unasked;
 *   6. the telling only says what the minds recorded: each share it tells of is a gave-food event of that minute, by that pair,
 *      and a theft's desperation is the thief's own;
 *   7. nothing outside app/lib/life imports the village, the telling, the core or its data: no page can have grown;
 *   8. the game's borrowed cast is not in the folder.
 * `--plants` breaks the compiled code one way at a time and proves each break is caught.
 *
 *   npx tsc app/lib/life/tell.ts app/lib/life/checks/life.ts app/lib/life/checks/minds.ts app/lib/life/checks/ink.ts app/lib/life/checks/generation.ts app/lib/life/checks/tiers.ts app/lib/life/checks/legends.ts app/lib/life/checks/viewer.ts app/lib/life/checks/dreams.ts app/lib/life/checks/tutorial.ts --outDir Temp/life-core-out --rootDir app/lib/life --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict --types node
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
const compiled = files(OUT, '.js').filter((f) => !f.startsWith(path.join(OUT, 'checks')));

// 1. The game's own checks.
for (const name of GAME_CHECKS) {
  const run = spawnSync(process.execPath, [path.join(OUT, 'checks', `${name}.js`)], { cwd: ROOT, encoding: 'utf8' });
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
  const impure = /Math\.random|Date\.now|new Date\(\)|performance\.|\bwindow\.|\bdocument\.|\bnavigator\.|localStorage|\bfetch\(|setTimeout|setInterval|require\("node:|process\.|getTimezoneOffset|\.getHours\(|\.getFullYear\(|\.toLocale|Intl\./.exec(code);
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

// 6. The telling keeps to the record.
{
  const all = one.events.map((e) => JSON.parse(e));
  const name = new Map(one.village.everyone.map((n) => [n.id, n.data.name.charAt(0) + n.data.name.slice(1).toLowerCase()]));
  const told = one.teller.moments;
  for (const m of told.filter((x) => x.kind === 'share' || x.kind === 'repay'))
    assert.ok(all.some((e) => e.type === 'gave-food' && e.day === m.day && e.time === m.time && name.get(e.actor) === m.who && name.get(e.target) === m.to), `told but not recorded: ${m.text}`);
  const thefts = told.filter((x) => x.kind === 'theft');
  assert.ok(thefts.length > 0, 'village 7 has a theft in its first days');
  for (const m of thefts) {
    const goal = all.filter((e) => e.type === 'goal-added' && e.goal === 'steal' && name.get(e.actor) === m.who && e.day <= m.day).pop();
    const need = /DESPERATE (\d+)%/.exec(goal?.reason ?? '')?.[1];
    assert.ok(need && m.text.includes(` ${need}% desperate`), `${m.text} | the mind said: ${goal?.reason}`);
  }
  console.log(`told: ${told.length} moments, each on the record`);
}

// 7. Nothing on a page.
{
  const outside = ['app', 'public', 'scripts'].flatMap((d) => [...files(path.join(ROOT, d), '.ts'), ...files(path.join(ROOT, d), '.tsx'), ...files(path.join(ROOT, d), '.js')]).filter((f) => !f.startsWith(path.join(ROOT, 'app', 'lib', 'life')));
  const asks = outside.filter((f) => /['"`][^'"`\n]*\blife\/(village|tell|core|data|checks)\b/.test(fs.readFileSync(f, 'utf8')));
  assert.deepEqual(asks.map((f) => path.relative(ROOT, f)), [], 'no page or module outside the folder asks for the minds');
  console.log(`${outside.length} files outside app/lib/life, none imports the minds`);
}

// 8. The cast that stayed behind.
{
  const names = /sonic|hedgehog|devito|family guy|slender|\bmalo\b|scp-?\d|ben drowned|mega blob/i;
  for (const f of [...files(path.join(ROOT, 'app/lib/life'), '.ts'), ...files(path.join(ROOT, 'app/lib/life'), '.json'), ...compiled]) assert.ok(!names.test(fs.readFileSync(f, 'utf8')), `a borrowed character in ${path.basename(f)}`);
  assert.equal(new Set(NAMES).size, NAMES.length);
}
console.log('check-life-core: all good');
}
