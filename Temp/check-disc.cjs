/**
 * THE DISC (docs/disc.md): the record's shape, how it turns, and that everything pressed into it has a place. Pure modules, no browser.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/disc/geometry.ts app/lib/disc/spin.ts app/lib/disc/places.ts app/lib/disc/address.ts --rootDir app --outDir Temp/disc-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 * What it holds:
 *   1. open, the record covers every corner of every phone, its label is exactly the dome, and the deck's record is wider than an upright
 *      screen with its label whole on it;
 *   2. a spot of the record held for a pull stays under the finger all the way;
 *   3. a dial always comes to rest exactly on a notch; an ordinary swipe moves it one or two, a slow short one returns; the small dial never
 *      passes its ends; the same throw gives the same notch at 30, 60 and 120 pictures a second;
 *   4. two sides of eight places; every part's address has a screen in DiscScreen.tsx and is found again at its own place;
 *   5. addresses go onto the record and back; the switch and the queue's answer are never taken;
 *   6. Next still keeps the contexts a screen on the record is given (DiscPage.tsx) where they were.
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const { discAt, discLayout, MODULE_STEP, PART_STEP, zoomTravel } = require('./disc-out/lib/disc/geometry.js');
const { DIAL_FRICTION, RECORD_FRICTION, Spin } = require('./disc-out/lib/disc/spin.js');
const { SIDES, spotOf } = require('./disc-out/lib/disc/places.js');
const { discAddress, isDiscPath, underDisc } = require('./disc-out/lib/disc/address.js');

const ROOT = path.join(__dirname, '..');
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

const PHONES = [[320, 568], [360, 640], [360, 800], [390, 700], [390, 844], [412, 915], [430, 932], [768, 1024], [640, 360], [844, 390], [932, 430]];

check('open: no corner shows the rim, and the label is the dome', () => {
  for (const [w, h] of PHONES) for (const foot of [0, 34]) {
    const l = discLayout(w, h, 0, foot);
    const at = discAt(l, 1);
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) assert.ok(Math.hypot(x - at.x, y - at.y) < l.R * at.z, `${w}x${h}: corner ${x},${y}`);
    assert.ok(Math.abs(l.hub * at.z - l.dial) < 0.01, `${w}x${h}: label ${l.hub * at.z}, dome ${l.dial}`);
    assert.ok(Math.abs(at.y - l.dial - (h - l.dome)) < 0.01, `${w}x${h}: the dome shows ${l.dome}`);
  }
});

check('the deck: wider than an upright screen, its label whole on it, room for the name over it', () => {
  for (const [w, h] of PHONES) {
    const l = discLayout(w, h);
    assert.ok(l.cy + l.hub <= h && l.cx + l.hub <= w && l.cx - l.hub >= 0, `${w}x${h}: label`);
    if (!l.sideways && w < 500) assert.ok(l.R * 2 > w, `${w}x${h}: ${l.R * 2} wide`);
    if (!l.sideways) assert.ok(l.cy - l.R > l.nameHeight + 40, `${w}x${h}: ${Math.round(l.cy - l.R)} over the rim`);
  }
});

check('a pulled spot stays under the finger', () => {
  const l = discLayout(390, 844);
  for (const y of [430, 410, 395]) {
    const travel = zoomTravel(l, 0, y);
    for (const o of [0.1, 0.4, 0.8]) {
      const at = discAt(l, o);
      const spot = at.y + (y - l.cy) * at.z;
      assert.ok(Math.abs(spot - (y + travel * o)) < 0.01, `from ${y} at ${o}: ${spot} against ${y + travel * o}`);
    }
  }
  assert.ok(zoomTravel(l, 0, 500) < 0, 'a pull opens upwards, near the still point too');
});

/** A finger moving at `speed` (radians a second) for `ms`, let go, and the dial left to itself. */
function thrown(step, friction, ends, speed, ms, rate = 60, start = 0) {
  const spin = new Spin(step, friction, ends, start);
  spin.hold(0, 0);
  let t = 0;
  for (; t <= ms; t += 8) spin.move((speed * t) / 1000, t);
  spin.release(t - 8, false);
  const felt = [];
  let frames = 0;
  while (spin.moving && frames < rate * 10) {
    spin.pass(1 / rate, (event) => felt.push(event));
    frames += 1;
  }
  return { spin, felt, seconds: frames / rate };
}

check('always at rest on a notch, and soon', () => {
  for (const speed of [-25, -9, -4, -2, -0.5, 0, 0.7, 3, 8, 22]) {
    const { spin, felt, seconds } = thrown(MODULE_STEP, RECORD_FRICTION, null, speed, 96);
    assert.equal(spin.mode, 'rest', `${speed}`);
    assert.ok(Math.abs(spin.angle + spin.target * MODULE_STEP) < 1e-9 && Number.isInteger(spin.target), `${speed}: ${spin.angle}`);
    assert.equal(felt.filter((each) => each === 'land').length, 1, `${speed}: lands once`);
    assert.ok(seconds < 2, `${speed}: ${seconds} s`);
  }
});

check('an ordinary swipe turns one or two; a slow short one comes back', () => {
  for (const px of [500, 800, 1200]) {
    const ring = thrown(MODULE_STEP, RECORD_FRICTION, null, -px / 252, 96).spin.target;
    assert.ok(ring >= 1 && ring <= 2, `${px} px/s: ${ring}`);
  }
  assert.equal(thrown(MODULE_STEP, RECORD_FRICTION, null, -150 / 252, 96).spin.target, 0);
  const dial = thrown(PART_STEP, DIAL_FRICTION, 7, -500 / 304, 96).spin.target;
  assert.equal(dial, 1);
});

check('the same throw lands on the same notch at any picture rate', () => {
  for (const speed of [-12, -6, -3, 5, 9]) {
    const [a, b, c] = [30, 60, 120].map((rate) => thrown(MODULE_STEP, RECORD_FRICTION, null, speed, 96, rate).spin.target);
    assert.ok(a === b && b === c, `${speed}: ${a} ${b} ${c}`);
  }
});

check('the small dial stops at its ends', () => {
  assert.equal(thrown(PART_STEP, DIAL_FRICTION, 5, -25, 120, 60, 3).spin.target, 4);
  assert.equal(thrown(PART_STEP, DIAL_FRICTION, 5, 25, 120, 60, 1).spin.target, 0);
  const spin = new Spin(PART_STEP, DIAL_FRICTION, 3);
  spin.hold(0, 0);
  spin.move(0.9, 16);
  assert.ok(Math.abs(spin.angle - 0.3) < 1e-9, 'a third past the end');
});

const screens = readFileSync(path.join(ROOT, 'app/components/disc/DiscScreen.tsx'), 'utf8');
const drawn = new Set([...screens.matchAll(/^    case '([a-z]+)':/gm)].map((found) => found[1]));

check('two sides of eight, every part with a screen and found at its own place', () => {
  const keys = new Set();
  for (const side of [0, 1]) {
    assert.equal(SIDES[side].length, 8);
    SIDES[side].forEach((place, index) => {
      assert.ok(!keys.has(place.key), `${place.key} twice`);
      keys.add(place.key);
      assert.ok(place.label.length <= 8, `${place.label}: eight letters fit the screen`);
      assert.ok(place.parts.length >= 1 && place.words.length > 0, place.key);
      place.parts.forEach((part, number) => {
        const [at, search = ''] = part.at.split('?');
        assert.ok(drawn.has(at.split('/')[1]), `${part.at} has no screen`);
        assert.deepEqual(spotOf(at, search), { side, place: index, part: number }, part.at);
      });
      for (const word of place.also ?? []) assert.ok(drawn.has(word), `${word} has no screen`);
    });
  }
});

check('a deeper address stays at its place, on the part it was opened from', () => {
  const from = { side: 0, place: 3, part: 1 };
  assert.deepEqual(spotOf('/thread/x', '', from), from);
  assert.deepEqual(spotOf('/thread/x', ''), { side: 0, place: 3, part: 0 });
  assert.deepEqual(spotOf('/media/book/b', ''), { side: 1, place: 7, part: 0 });
  assert.deepEqual(spotOf('/media', '?q=moon&type=video'), { side: 0, place: 0, part: 1 });
  assert.equal(spotOf('/', ''), null);
  assert.equal(spotOf('/nowhere', ''), null);
});

check('addresses go onto the record and back', () => {
  assert.equal(discAddress('/m'), '/m/disc');
  assert.equal(discAddress('/m?a=b'), '/m/disc?a=b');
  assert.equal(discAddress('/m/queue'), '/m/disc/music?tab=queue');
  assert.equal(discAddress('/m/media?q=a#b'), '/m/disc/media?q=a#b');
  for (const not of ['/m/switch?to=desktop', '/m/disc/media', '/m/nowhere', '/m/thread', '/media', '/mx', '/']) assert.equal(discAddress(not), null, not);
  assert.equal(underDisc('/m/disc'), '/');
  assert.equal(underDisc('/m/disc/thread/x'), '/thread/x');
  assert.ok(isDiscPath('/m/disc') && isDiscPath('/m/disc/a') && !isDiscPath('/m/discover') && !isDiscPath('/m'));
});

check("Next keeps the contexts a screen on the record is given", () => {
  const hooks = readFileSync(require.resolve('next/dist/client/components/navigation.js', { paths: [ROOT] }), 'utf8');
  for (const each of ['SearchParamsContext', 'PathnameContext', 'NavigationPromisesContext', 'AppRouterContext']) assert.ok(hooks.includes(each), each);
  const contexts = readFileSync(require.resolve('next/dist/shared/lib/hooks-client-context.shared-runtime.js', { paths: [ROOT] }), 'utf8');
  for (const each of ['SearchParamsContext', 'PathnameContext', 'NavigationPromisesContext']) assert.ok(contexts.includes(each), each);
});

console.log(`${passed} passed${failed.length > 0 ? `, ${failed.length} FAILED: ${failed.join('; ')}` : ''}`);
process.exit(failed.length > 0 ? 1 : 0);
