/**
 * LIFE WHERE IT CAN BE, the pure part (I:\DEBASER\sessions\thinkers\OMEGA-STRUCTURE\LIFE-LAYER.md card 6, §13.2 and §2;
 * `app/lib/life/where.ts`). Plants first: each plant below is a way the life layer could go wrong, and the claims are the
 * ones that catch them (--plants proves every one is caught). The claims:
 *   1. the sky is room warm (293 K) from 50 to 100 Myr, hotter before, cooler after, and keeps cooling;
 *   2. the ignition: a wet world in a lit system stirs between 200 and 230 Myr, never before 200; a dry world and a world with
 *      no sun never stir; 200 worlds' starts spread through the window (a wave, not all at once);
 *   3. the winnowing: by 300 Myr every small body is still, even a wet lit one; an unfit planet is still; a habitable planet
 *      keeps its glow whole;
 *   4. biospheres: a kept world goes GREEN between 100 and 250 Myr after life could begin (its sun lit, and the ignition), never before; a small body never does;
 *      a world whose sun is swallowed goes BARREN;
 *   5. HOME is GREEN at every age, from 0;
 *   6. the hover words: nothing for a BARREN world, `LIFE: STIRRING` and `LIFE: GREEN`; a well's PROTO-LIFE line from 10 to
 *      200 Myr naming its old hole, and none outside it; the primordials fade slowly from 100 to 200 Myr;
 *   7. pure: no clock, no Math.random, no DOM in the compiled module; the same answers twice; frozen inputs are fine.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/life/where.ts --outDir Temp/life-where-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const BUILT = path.join(__dirname, 'life-where-out');
const PLANTS = {
  // HOME treated like any world (it could go barren).
  'home-not-always': ['    if (w.home)\n', '    if (false)\n'],
  // A small body kept through the winnowing when its facts are habitable.
  'small-kept': ['if (!w.small && habitability(w, years) >= exports.HABIT.line)', 'if (habitability(w, years) >= exports.HABIT.line)'],
  // Every world ignites at the same moment: no wave.
  'all-at-once': ['seeded(w.seed, 1) * exports.WAVE.spread', '0 * exports.WAVE.spread'],
  // A dry world stirs.
  'dry-stirs': ['if (w.water <= 0 || w.litAt === null)', 'if (w.litAt === null)'],
  // GREEN as soon as the sun lights, not "old enough".
  'green-too-soon': ['+ exports.OLD_ENOUGH.least + seeded', '+ 0 + seeded'],
  // A swallowed sun keeps its worlds alive.
  'swallowed-lives': ['(w.outAt == null || years < w.outAt)', 'true'],
  // The sky never cools.
  'sky-flat': ['return exports.WARM.room * Math.pow(exports.WARM.to / t, 2 / 3);', 'return exports.WARM.room;'],
  // A barren world's hover says so.
  'barren-says': ["now.stage === 'BARREN' ? null :", 'false ? null :'],
  // The primordials cut off, with nobody there until typical life.
  'no-fade': ['return rise * left;', 'return years < exports.LIFE_YEARS.protoFadeFrom ? rise : 0;'],
  // Typical life at the old date.
  'old-date': ['igniteFrom: 200e6', 'igniteFrom: 50e6'],
  // The clock read.
  'clock': ['const clamp01 =', 'const NOW = Date.now();\nconst clamp01 ='],
};
if (process.argv.includes('--plants')) {
  let bad = 0;
  for (const [name, [from, to]] of Object.entries(PLANTS)) {
    const dir = path.join(__dirname, `life-where-plant-${name}`);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.cpSync(BUILT, dir, { recursive: true });
    const file = path.join(dir, 'life/where.js');
    const code = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    if (!code.includes(from)) {
      console.log(`NO PLANT TEXT: ${name}`);
      bad += 1;
      continue;
    }
    fs.writeFileSync(file, code.replace(from, to));
    const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, LIFE_WHERE_OUT: dir }, encoding: 'utf8' });
    fs.rmSync(dir, { recursive: true, force: true });
    const caught = run.status !== 0 && /AssertionError/.test(run.stderr);
    console.log(`${caught ? 'caught' : 'MISSED'}: ${name}${caught ? ` (${(run.stderr.match(/AssertionError[^\n]*/) || [''])[0].slice(0, 200)})` : ''}`);
    if (!caught) bad += 1;
  }
  process.exit(bad === 0 ? 0 : 1);
}

const OUT = process.env.LIFE_WHERE_OUT || BUILT;
const FILE = path.join(OUT, 'life/where.js');
const L = require(FILE);
const MYR = 1e6;
let claims = 0;
const claim = (text) => {
  claims += 1;
  console.log(text);
};

// A wet, temperate, thick-aired planet whose sun lit at 100 Myr, with the first suns.
const fit = (seed, more = {}) => ({ seed, litAt: 100 * MYR, water: 0.6, living: 0.7, thick: true, ...more });

// 1. The sky's warmth.
{
  for (const t of [50, 60, 75, 100]) assert.equal(L.skyWarmth(t * MYR), 293, `the sky at ${t} Myr is room warm`);
  assert.ok(L.skyWarmth(10 * MYR) > 293 && L.skyWarmth(1 * MYR) > L.skyWarmth(10 * MYR), 'hotter before the ignition');
  const after = [150, 300, 1000, 13800].map((t) => L.skyWarmth(t * MYR));
  assert.ok(after[0] < 293, `cooler after 100 Myr (${after[0].toFixed(1)} K at 150)`);
  for (let i = 1; i < after.length; i += 1) assert.ok(after[i] < after[i - 1], 'it keeps cooling');
  claim(`the sky: 293 K from 50 to 100 Myr; ${L.skyWarmth(10 * MYR).toFixed(0)} K at 10; ${after[0].toFixed(0)} at 150, ${after[3].toFixed(1)} at 13.8 Gyr`);
}

// 2. The ignition, a wave.
{
  const starts = [];
  for (let s = 1; s <= 200; s += 1) {
    const w = fit(s * 7919);
    assert.equal(L.ignition(w, 199.9 * MYR), 0, 'nothing stirs before 200 Myr');
    const at = L.igniteAt(w);
    assert.ok(at >= 200 * MYR && at <= 230 * MYR, `world ${s} stirs at ${at / MYR} Myr, within 200 to 230`);
    assert.ok(L.ignition(w, at + L.WAVE.rise) === 1 && L.lifeAt(w, at + L.WAVE.rise).stage === 'STIRRING', 'it stirs fully');
    starts.push(at);
    assert.equal(L.ignition({ ...w, water: 0 }, 240 * MYR), 0, 'a dry world never stirs');
    assert.equal(L.ignition({ ...w, litAt: null }, 240 * MYR), 0, 'a world with no sun never stirs');
  }
  const lo = Math.min(...starts) / MYR;
  const hi = Math.max(...starts) / MYR;
  assert.ok(lo < 205 && hi > 225, `the starts spread through the window (${lo.toFixed(1)} to ${hi.toFixed(1)} Myr)`);
  const late = fit(3, { litAt: 240 * MYR });
  assert.equal(L.ignition(late, 239 * MYR), 0, 'a world whose sun lights late waits for it');
  assert.ok(L.ignition(late, 245 * MYR) > 0, 'and stirs once it does');
  claim(`the ignition: 200 wet lit worlds stir from ${lo.toFixed(1)} to ${hi.toFixed(1)} Myr; none before 200; dry and sunless never`);
}

// 3. The winnowing.
{
  let small = 0;
  let unfit = 0;
  for (let s = 1; s <= 100; s += 1) {
    const moon = fit(s, { small: true }); // habitable facts, but small
    assert.ok(L.lifeAt(moon, 240 * MYR).glow > 0, 'a small wet body stirs in the ignition');
    assert.equal(L.lifeAt(moon, 300 * MYR).stage, 'BARREN', `small body ${s} is still by 300 Myr`);
    small += 1;
    const dry = fit(s, { living: 0.05 });
    assert.equal(L.lifeAt(dry, 300 * MYR).stage, 'BARREN', `unfit planet ${s} is still by 300 Myr`);
    unfit += 1;
    const keep = fit(s, { litAt: 110 * MYR });
    assert.equal(L.winnowing(keep, 290 * MYR), 1, 'a habitable planet keeps its glow whole');
    assert.ok(L.lifeAt(keep, 299 * MYR).glow === 1, 'and is lit through the winnowing');
  }
  claim(`the winnowing: ${small} small bodies and ${unfit} unfit planets still by 300 Myr; habitable planets keep their glow`);
}

// 4. Biospheres.
{
  let greens = 0;
  for (let s = 1; s <= 100; s += 1) {
    const w = fit(s);
    const at = L.greenAt(w);
    const from = Math.max(w.litAt, 200 * MYR);
    assert.ok(at >= from + 100 * MYR && at <= from + 250 * MYR, `world ${s} goes green ${(at - from) / MYR} Myr after life could begin there`);
    assert.notEqual(L.lifeAt(w, at - 1).stage, 'GREEN', 'never before');
    assert.equal(L.lifeAt(w, at + 1 * MYR).stage, 'GREEN', 'GREEN once old enough');
    assert.notEqual(L.lifeAt(fit(s, { small: true }), at + 50 * MYR).stage, 'GREEN', 'a small body never goes green');
    const out = fit(s, { outAt: at + 10 * MYR });
    assert.equal(L.lifeAt(out, at + 11 * MYR).stage, 'BARREN', 'a world whose sun is swallowed goes barren');
    greens += 1;
  }
  claim(`biospheres: ${greens} kept worlds go GREEN 100 to 250 Myr after life could begin there; small bodies never; a swallowed sun ends it`);
}

// 5. HOME.
{
  const home = { seed: 1, home: true, litAt: null, water: 0, living: 0, thick: false };
  for (const t of [0, 5, 40, 120, 13800]) assert.equal(L.lifeAt(home, t * MYR).stage, 'GREEN', `HOME is GREEN at ${t} Myr`);
  claim('HOME is GREEN at every age, from 0');
}

// 6. The hover words.
{
  assert.equal(L.lifeLine({ stage: 'BARREN', glow: 0, green: 0 }), null, 'a barren world says nothing');
  assert.equal(L.lifeLine(L.lifeAt(fit(5), 240 * MYR)), 'LIFE: STIRRING');
  assert.equal(L.lifeLine(L.lifeAt(fit(5), 480 * MYR)), 'LIFE: GREEN');
  assert.equal(L.wellLine(20 * MYR, 'Ixi'), 'PROTO-LIFE · THE CODE ASSEMBLES · OF THE OLD HOLE IXI');
  for (const t of [5, 200, 260]) assert.equal(L.wellLine(t * MYR, 'Ixi'), null, `no well line at ${t} Myr`);
  claim(`the hover words: none when barren; "${L.lifeLine(L.lifeAt(fit(5), 240 * MYR))}", "LIFE: GREEN"; the well's line from 10 to 200 Myr`);
  // The primordials: whole until the first suns at 100 Myr, then fading evenly, and gone as typical life begins at 200.
  for (const t of [30, 60, 100]) assert.equal(L.protoLife(t * MYR), 1, `the primordials are whole at ${t} Myr`);
  for (const [t, share] of [[125, 0.75], [150, 0.5], [175, 0.25]]) assert.ok(Math.abs(L.protoLife(t * MYR) - share) < 1e-9, `the primordials have faded to ${share} at ${t} Myr`);
  assert.ok(L.protoLife(199 * MYR) > 0 && L.protoLife(200 * MYR) === 0, 'they are there until typical life begins');
  claim('the primordials: whole to 100 Myr, half gone at 150, gone at 200, when typical life begins');
}

// 7. Pure.
{
  // The code only: its comments say what it does not read.
  const code = fs.readFileSync(FILE, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  for (const bad of ['Date', 'Math.random', 'performance', 'window', 'document', 'localStorage']) {
    assert.ok(!new RegExp(`\\b${bad.replace('.', '\\.')}\\b`).test(code), `the module reads no ${bad}`);
  }
  const w = Object.freeze(fit(42));
  const a = JSON.stringify([60, 120, 210, 260, 480].map((t) => L.lifeAt(w, t * MYR)));
  const b = JSON.stringify([60, 120, 210, 260, 480].map((t) => L.lifeAt(w, t * MYR)));
  assert.equal(a, b, 'the same answers twice');
  claim('pure: no clock, no Math.random, no DOM; the same answers twice, on frozen inputs');
}

console.log(`LIFE WHERE: ${claims} claims held`);
