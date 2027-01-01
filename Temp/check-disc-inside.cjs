/**
 * Inside a place of THE DISC (docs/disc.md): when a finger brings the record back, and when it never does. Pure rules, no browser.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/disc/geometry.ts app/lib/disc/way-back.ts --rootDir app --outDir Temp/disc-inside-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 * What it holds: nothing of the record is on an open place; the place's head stays under the finger that pulls it, and the record is whole when
 * it has come down; down brings it wherever the finger is, and no other direction does; let go of halfway it goes either way; a page asks for
 * more than its head, and a quick flick on a page is never enough. Drawn and touched for real: scripts/drive-disc-inside.cjs.
 */
const assert = require('node:assert/strict');
const { discAt, discLayout, pullTravel } = require('./disc-inside-out/lib/disc/geometry.js');
const { bringsRecord, isPullBack } = require('./disc-inside-out/lib/disc/way-back.js');

const PHONES = [[320, 568], [360, 640], [390, 844], [412, 915], [430, 932], [844, 390]];
let passed = 0;
const failed = [];
function check(name, run) {
  try {
    run();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (error) {
    failed.push(name);
    console.log(`  FAIL  ${name}\n        ${error.message}`);
  }
}

check('open: no rim in the corners, no label at the foot', () => {
  for (const [w, h] of PHONES) for (const foot of [0, 34]) {
    const l = discLayout(w, h, 0, foot);
    const at = discAt(l, 1);
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) assert.ok(Math.hypot(x - at.x, y - at.y) < l.R * at.z, `${w}x${h}: corner ${x},${y}`);
    assert.ok(at.y - l.hub * at.z > h, `${w}x${h}: the label shows ${h - at.y + l.hub * at.z}`);
  }
});

check('the head stays under the finger that pulls it, all the way to the record', () => {
  for (const [w, h] of PHONES.filter((each) => each[0] < each[1])) {
    const l = discLayout(w, h);
    for (const y of [20, 50, 100]) {
      const travel = pullTravel(l, 1, y);
      for (const o of [0.9, 0.5, 0.1]) {
        const at = discAt(l, o);
        const spot = at.y + ((y - l.oy) * at.z) / l.near;
        assert.ok(Math.abs(spot - (y + travel * (o - 1))) < 0.01, `${w}x${h} from ${y} at ${o}: ${spot} against ${y + travel * (o - 1)}`);
      }
      assert.ok(y - travel < h * 0.72, `${w}x${h}: the whole way ends at ${y - travel}`);
    }
  }
});

check('down brings the record, wherever the finger is', () => {
  for (const [w, h] of PHONES) {
    const l = discLayout(w, h);
    for (let y = 10; y < h; y += 10) for (const o of [1, 0.7]) assert.ok(pullTravel(l, o, y) < -100, `${w}x${h} at ${y}: ${pullTravel(l, o, y)}`);
  }
});

check('only a movement that is clearly down', () => {
  for (const [dx, dy] of [[0, 9], [5, 9], [-7, 12]]) assert.equal(isPullBack(dx, dy), true, `${dx},${dy}`);
  for (const [dx, dy] of [[0, -9], [9, 0], [9, 9], [-12, 9], [0, 0]]) assert.equal(isPullBack(dx, dy), false, `${dx},${dy}`);
});

check('let go of halfway: either way', () => {
  for (const from of ['head', 'page']) {
    assert.equal(bringsRecord(from, 0.95, 0), false, `${from}: a little way`);
    assert.equal(bringsRecord(from, 0.5, 0), true, `${from}: halfway`);
    assert.equal(bringsRecord(from, 0.6, 2), false, `${from}: thrown back up`);
  }
  assert.equal(bringsRecord('head', 0.95, -2), true, 'the head, flicked');
});

check('a page asks for more than its head, and a flick alone is not enough', () => {
  assert.equal(bringsRecord('head', 0.78, 0), true);
  assert.equal(bringsRecord('page', 0.78, 0), false);
  assert.equal(bringsRecord('page', 0.4, -1), true, 'pulled');
  assert.equal(bringsRecord('page', 0.4, -9), false, 'thrown, as one throws a page to get to its top');
});

console.log(`${passed} passed${failed.length > 0 ? `, ${failed.length} FAILED: ${failed.join('; ')}` : ''}`);
process.exit(failed.length > 0 ? 1 : 0);
