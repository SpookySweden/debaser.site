/**
 * WHAT IS REAL (docs/lanes/show-and-true/), on the card's own words:
 *   1. no number is typed in `real-words.ts` (nor a number word in digits): every one is read from where the engine reads it;
 *   2. each of the engine's numbers, changed, changes the card (the cycle's length, the turn, the widest, the ages, the years a
 *      cycle stands for, the zoom);
 *   3. three columns, the foot line word for word, nothing under a column claiming more than it lists.
 * `--plants`: each plant must be seen red. Run: node Temp/check-what-is-real.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const FILE = path.join(DIR, 'real-words.ts');
const SOURCE = fs.readFileSync(FILE, 'utf8').replace(/\r\n/g, '\n');
const PANEL = fs.readFileSync(path.join(__dirname, '..', 'app', 'components', 'backdrops', 'WhatIsReal.tsx'), 'utf8');

const bare = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/[^\n]*/g, '$1');
/** The two numbers of plain indexing, which say nothing on the card. */
const code = (text) => bare(text).replace(/\.length - 1\b/g, '').replace(/ > 0\b/g, '').replace(/firstSuns\[0\]/g, 'firstSuns[]');

function run(source = SOURCE) {
  const typed = code(source).match(/\d[\d.,_]*/g);
  assert.equal(typed, null, `1: a number is typed in: ${typed}`);
  assert.ok(!/\b(MILLION|BILLION|THOUSAND)\b/.test(bare(source)), '1: a size is typed in words');

  const file = path.join(os.tmpdir(), `real-${process.pid}-${Math.random().toString(36).slice(2)}.ts`);
  fs.writeFileSync(file, source);
  const W = loadTs(file, FILE);
  const card = (minutes = 60) => JSON.stringify(W.realColumns(minutes));
  const columns = W.realColumns(60);
  assert.deepEqual(columns.map((c) => c.title), ['COMPUTED', 'CHOSEN', 'DRAWN'], '3: three columns');
  assert.equal(W.REAL_FOOT, "THE OPENING'S SIZES ARE A RACE TO BE READ, NOT A MEASUREMENT.", '3: the foot');

  const C = loadTs(path.join(DIR, 'cosmology.ts'));
  const Y = loadTs(path.join(DIR, 'cycle.ts'));
  const F = loadTs(path.join(DIR, 'fate.ts'));
  const Ww = loadTs(path.join(DIR, 'width-words.ts'));
  const changes = [
    ['the turn', C.WIDTH, 'turn', 0.5],
    ['the widest', C.WIDTH, 'widest', 5],
    ['the width at POINT B', Ww, 'POINT_B_LY', 12e9],
    ['an age', C.AGES[5], 1, 2e7],
    ['the first suns', C.AGES[C.AGES.length - 1], 0, 0.3],
    ['the years in a cycle', F, 'YEARS_PER_CYCLE', 250e9],
    ['the zoom', Y, 'ZOOM_LN', Math.log(32)],
  ];
  for (const [name, holder, key, to] of changes) {
    const was = holder[key];
    const before = card();
    holder[key] = to;
    const after = card();
    holder[key] = was;
    assert.notEqual(after, before, `2: ${name} changed and the card did not`);
  }
  assert.ok(card().includes(loadTs(path.join(DIR, 'soup.ts')).SOUP.on ? 'AGES IT IS ANCHORED TO: 0.000001 SECONDS, 0.00002 SECONDS, 3 MINUTES, 380,000 YEARS' : 'AGES IT IS ANCHORED TO: 1 SECOND, 1 YEAR, 1,000 YEARS, 380,000 YEARS'), '2: the ages as the clock is anchored');
  assert.notEqual(card(90), card(60), '2: the cycle length changed and the card did not');
  const drawn = (oneIn) => W.realColumns(60, oneIn)[2].lines.join(' / ');
  assert.ok(drawn(2).includes('SHOWS ONE GALAXY IN 2') && drawn(4).includes('ONE GALAXY IN 4') && !drawn().includes('ONE GALAXY IN'), '2: fewer galaxies drawn, and the card does not say how many (or says it of them all)');
  const grown = (larger) => W.realColumns(60, undefined, larger)[2].lines.join(' / ').includes('ONE SIZE LARGER ON THIS COMPUTER');
  assert.ok(grown(true) && !grown(false), '2: the dots grew, and the card does not say so (or says it when they did not)');
  assert.ok(card().includes('36 MINUTES IN') && card().includes('93 BILLION'), '2: today it turns at minute 36 and is widest at 93 billion');
  assert.equal(bare(PANEL).match(/>[^<{}]*\d[^<{}]*</), null, '1: a number typed in the panel');
}

if (process.argv.includes('--plants')) {
  const sub = (from, to) => {
    assert.ok(SOURCE.includes(from), `the plant's line is there: ${from}`);
    return SOURCE.replace(from, () => to);
  };
  const plants = {
    'a typed width': sub('${widthFigure(POINT_B_LY * WIDTH.widest)}', '93 BILLION'),
    'a typed turn': sub('${minuteOf(WIDTH.turn, minutes)}', '36 MINUTES IN'),
    'a typed cycle length': sub('${Math.round(minutes)} MINUTES', '60 MINUTES'),
  };
  let missed = 0;
  for (const [name, plant] of Object.entries(plants)) {
    try {
      run(plant);
      console.log(`NOT CAUGHT: ${name}`);
      missed += 1;
    } catch (error) {
      console.log(`caught: ${name} (${error.message.split('\n')[0]})`);
    }
  }
  process.exit(missed === 0 ? 0 : 1);
}

run();
console.log('check-what-is-real: all passed (no typed number; seven engine numbers move the card)');
