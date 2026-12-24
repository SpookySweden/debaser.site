/**
 * WHOLE NUMBERS (docs/lanes/show-and-true/BRIEF-2.md, 3): years from 10 up say no `.0` (`10 MILLION`, `100 BILLION`); `9.8`,
 * `20.2` and `1.0` stay. On the ages (`ageWords`: corner and card), a galaxy's years (`yearsOf`) and the card itself.
 * `--plants`: each plant must be seen red. Run: node Temp/check-whole-numbers.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const planted = (name, from, to) => {
  const text = fs.readFileSync(path.join(DIR, name), 'utf8').replace(/\r\n/g, '\n');
  assert.ok(text.includes(from), `the plant's line is there: ${from}`);
  const file = path.join(os.tmpdir(), `plant-${process.pid}-${Math.random().toString(36).slice(2)}.ts`);
  fs.writeFileSync(file, text.replace(from, () => to));
  return loadTs(file, path.join(DIR, name));
};

function run({ C = loadTs(path.join(DIR, 'cosmology.ts')), F = loadTs(path.join(DIR, 'fate.ts')), R = loadTs(path.join(DIR, 'real-words.ts')) } = {}) {
  const want = [[10e6, '10 MILLION'], [100e6, '100 MILLION'], [100e9, '100 BILLION'], [9.8e9, '9.8 BILLION'], [20.2e9, '20.2 BILLION'], [1e6, '1.0 MILLION'], [9.96e6, '10 MILLION']];
  for (const [years, words] of want) {
    assert.equal(C.ageWords(years), `${words} YEARS`, `an age of ${years}`);
    assert.equal(F.yearsOf(Math.min(years, F.YEARS_MOST)), F.yearsOf(Math.min(years, F.YEARS_MOST)).replace(/\b(\d\d+)\.0 /, '$1 '), `a galaxy's ${years}`);
  }
  assert.equal(F.yearsOf(50e9), '50 BILLION YEARS', "a galaxy's fifty billion");
  const card = JSON.stringify(R.realColumns(60));
  assert.doesNotMatch(card, /\d\d\.0 (MILLION|BILLION)/, `the card: ${card}`);
  assert.ok(card.includes('100 BILLION YEARS A CYCLE'), 'the card says 100 BILLION');
}

if (process.argv.includes('--plants')) {
  const plants = {
    'ages say .0 again': () => run({ C: planted('cosmology.ts', "n.toFixed(1).replace(/^(\\d\\d+)\\.0$/, '$1')", 'n.toFixed(1)') }),
    'every .0 dropped, 1.0 too': () => run({ C: planted('cosmology.ts', '/^(\\d\\d+)\\.0$/', '/^(\\d+)\\.0$/') }),
    "a galaxy's years say .0 again": () => run({ F: planted('fate.ts', "n.toFixed(1).replace(/^(\\d\\d+)\\.0$/, '$1')", 'n.toFixed(1)') }),
  };
  let missed = 0;
  for (const [name, plant] of Object.entries(plants)) {
    try {
      plant();
      console.log(`NOT CAUGHT: ${name}`);
      missed += 1;
    } catch (error) {
      console.log(`caught: ${name} (${error.message.split('\n')[0]})`);
    }
  }
  process.exit(missed === 0 ? 0 : 1);
}

run();
console.log('check-whole-numbers: all passed (10, 100 and 100 BILLION; 9.8, 20.2 and 1.0 stay)');
