/**
 * TRUE WHERE IT CAN BE (docs/lanes/show-and-true/), on the code the corner runs:
 *   1. the sky's temperature at six ages: about 10 billion K at one second, 2.4 million at a year, 74,000 at 1,000 years, 2,900 at
 *      380,000 years, 84 at the first suns (100 million years), 2.7 today (13.8 billion);
 *   2. it only falls up to THE TURN and only rises after it, while there is an age to read it by; from the shrink on it says `SKY —`;
 *   3. the corner's line in words;
 *   4. `NOT TO SCALE` stands beside WIDTH from the opening until the first suns, and at no other time.
 * `--plants`: each plant must be seen red. Run: node Temp/check-sky-temperature.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const read = (name) => fs.readFileSync(path.join(DIR, name), 'utf8').replace(/\r\n/g, '\n');
const plantAt = (name, from, to) => {
  const text = read(name);
  assert.ok(text.includes(from), `the plant's line is there: ${from}`);
  const file = path.join(require('node:os').tmpdir(), `plant-${process.pid}-${Math.random().toString(36).slice(2)}.ts`);
  fs.writeFileSync(file, text.replace(from, () => to));
  return loadTs(file, path.join(DIR, name));
};

function run(T = loadTs(path.join(DIR, 'sky-temperature.ts')), R = loadTs(path.join(DIR, 'readout.ts'))) {
  const C = loadTs(path.join(DIR, 'cosmology.ts'));
  const Y = loadTs(path.join(DIR, 'cycle.ts'));
  const YEAR_S = loadTs(path.join(DIR, '..', 'shared', 'time-scale.ts')).YEAR_S;
  const SIX = [
    [1 / YEAR_S, 1e10, '10 BILLION'],
    [1, 2.4e6, '2.4 MILLION'],
    [1_000, 74_000, '73,000'],
    [380_000, 2_900, '2,900'],
    [100e6, 84, '84'],
    [13.8e9, 2.7, '2.7'],
  ];
  for (const [years, about, words] of SIX) {
    const k = T.skyKelvinAtYears(years);
    assert.ok(Math.abs(k / about - 1) < 0.06, `1: at ${years} years about ${about} K (${k.toPrecision(4)})`);
    assert.equal(T.kelvinFigure(k), words, `1: said as ${words}`);
  }
  // The hot soup's first second (a millionth of one, 20 millionths): textbook figures, about 6 and 1.7 trillion K.
  for (const [seconds, about] of [[1e-6, 6e12], [20e-6, 1.6e12]]) assert.ok(Math.abs(T.skyKelvinAtYears(seconds / YEAR_S) / about - 1) < 0.15, `1: at ${seconds} s about ${about} K (${T.skyKelvinAtYears(seconds / YEAR_S).toPrecision(3)})`);
  assert.equal(T.kelvinFigure(T.skyKelvinAtYears(0)), '6.4 TRILLION', '3: the youngest figure');
  let was = T.skyKelvinAt(0);
  for (let f = 0.001; f < C.MEASURED.goneFrom; f += 0.0005) {
    const k = T.skyKelvinAt(f);
    if (f <= C.WIDTH.turn) assert.ok(k <= was * 1.000001, `2: falling at ${f} (${was} to ${k})`);
    if (f > C.WIDTH.turn + 0.0005) assert.ok(k >= was * 0.999999, `2: rising at ${f} (${was} to ${k})`);
    was = k;
  }
  assert.ok(T.skyKelvinAt(Y.STILL_FROM) > 2 * T.skyKelvinAt(C.WIDTH.turn), '2: much warmer drawn in');
  assert.equal(T.skyLine(0.95), 'SKY —', '2: no age, no temperature');
  assert.equal(T.skyLine(0), 'SKY OVER 6.4 TRILLION K', '3: before the first claim, OVER');
  assert.equal(T.skyLine(0.25), 'SKY 84 K', '3: the first suns');
  assert.equal(T.skyLine(C.fOfYears(13.8e9)), 'SKY 2.7 K', '3: today');

  const at = (f) => Y.CYCLE_EPOCH + (5 + f) * 3_600_000;
  const meters = [{ id: 'scale', value: 0 }];
  for (const [f, marked] of [[0.002, true], [0.05, true], [0.2, true], [0.2499, true], [0.2501, false], [0.4, false], [0.7, false]]) {
    const line = R.widthReadout(at(f), 60, meters);
    assert.equal(line.endsWith(' · NOT TO SCALE'), marked, `4: at ${f}: ${line}`);
  }
}

if (process.argv.includes('--plants')) {
  const plants = {
    'no correction for the first seconds': () => run(plantAt('sky-temperature.ts', ' * Math.min(1, 0.75 * seconds ** 0.0625)', '')),
    'a wrong temperature today': () => run(plantAt('sky-temperature.ts', 'SKY_NOW_K = 2.7255', 'SKY_NOW_K = 3.5')),
    'it goes on cooling as it draws in': () => run(plantAt('sky-temperature.ts', 'if (f <= WIDTH.turn) return', 'return')),
    'NOT TO SCALE is never said': () => run(undefined, plantAt('readout.ts', 'return toScale(f) ? line :', 'return true ? line :')),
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
console.log('check-sky-temperature: all passed (six ages, the turn, NOT TO SCALE until the first suns)');
