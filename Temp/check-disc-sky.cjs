/**
 * THE SKY behind the record (docs/disc.md, "The sky"): what it means by a finger, where OMEGA's hole and border are, and that it takes
 * nothing heavy onto a phone. Pure modules, no browser. (The hand, the keys and the stillness: scripts/drive-disc-sky.cjs.)
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/disc/sky.ts app/lib/disc/sky-run.ts app/lib/disc/sky-site.ts app/lib/disc/sky-omega.ts --rootDir app --outDir Temp/disc-sky-out --module commonjs --target es2022 --moduleResolution node --skipLibCheck
 *
 * What it holds:
 *   1. only a finger that comes down over the record and goes up is the sky's; up there sideways changes it and down comes back;
 *   2. OMEGA: OPEN is black to its edge, nothing is lit past the record's edge, and it is one hole; up in the sky the border is farther out,
 *      and there too nothing lies beyond it;
 *   3. a hand on the record drags round what circles there; the same moment drawn twice is the same picture (it can stand still);
 *   4. no sky paints over the record; in light the site's own skies are black alone, over the place's colour; every sky draws something;
 *   5. none of the megabytes of STARFIELDPLUS or CYCLICAL OMEGA is taken along, and the sky never tells the record anything;
 *   6. a sky put away while its code was still on its way never writes on the record again; one put on goes up and sideways by a finger;
 *   7. where each place is a record of its own it goes by what the hand did, not by the ring; while a hand has the song it goes by the hand;
 *      and it is painted over neither of two records going by;
 *   8. the record mounts it by one line, and without ?sky=1 nothing of it is loaded.
 */
const assert = require('node:assert/strict');
const { readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const { discLayout } = require('./disc-sky-out/lib/disc/geometry.js');
const { SKIES, sinkOf, skyBeside, skyMove } = require('./disc-sky-out/lib/disc/sky.js');
const { dimmed, goingRound, omegaScene, pressed } = require('./disc-sky-out/lib/disc/sky-omega.js');
const { inkScene, linesScene, starsScene } = require('./disc-sky-out/lib/disc/sky-site.js');
const { DYES, pixelFromHex } = require('./disc-sky-out/lib/backdrops/engine.js');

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

const css = readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8');
const palette = Object.fromEntries(DYES.map((name) => [name, pixelFromHex(new RegExp(`--dye-${name}:\\s*(#\\w+)`).exec(css)?.[1] ?? '#ffffff')]));
const BLACK = 0xff000000;
const PHONES = [[390, 844], [360, 640]];
const quiet = { hears: true, loud: 0.5, bass: 0.5, beat: 0, struck: false };
function view([w, h], more = {}) {
  const at = discLayout(w, h);
  const look = more.look ?? 0;
  const [x, y] = [at.cx, at.cy + (more.sunk ? sinkOf(at) * look : 0)];
  return { w, h, x, y, records: [{ x, y }], R: at.R, hub: at.hub, deckR: at.R, deckHub: at.hub, look, near: 0, turn: 0, speed: 0, light: false, ink: palette.daffodil, palette, share: 1, words: null, ...more };
}
function drawn(scene, seen, frames = 2, heard = quiet, last = 1 / 30) {
  const [w, h] = [Math.ceil(seen.w / scene.cell), Math.ceil(seen.h / scene.cell)];
  const pixels = new Uint32Array(w * h);
  for (let n = 0; n < frames; n += 1) scene.draw(pixels, w, h, seen, heard, n === frames - 1 ? last : 1 / 30);
  return { pixels, w, h, cell: scene.cell };
}
/** Every lit cell, by how far it is from the hole's middle in CSS pixels. */
const litAt = ({ pixels, w, cell }, seen) => [...pixels].flatMap((p, n) => (p === 0 || p === BLACK ? [] : [Math.hypot((n % w) + 0.5 - seen.x / cell, Math.floor(n / w) + 0.5 - seen.y / cell) * cell]));

check('only a finger over the record that goes up is the sky\'s', () => {
  assert.equal(skyMove(false, false, 2, -12), 'raise');
  for (const [over, dx, dy] of [[true, 0, -12], [false, 12, -2], [false, -12, 3], [false, 0, 12], [false, 10, -10]]) assert.equal(skyMove(false, over, dx, dy), null, `${over} ${dx} ${dy}`);
});
check('up there: sideways another, down the record, its edge still the record', () => {
  assert.equal(skyMove(true, false, 12, 2), 'side');
  assert.equal(skyMove(true, false, 1, 12), 'lower');
  assert.equal(skyMove(true, true, 12, 2), 'record');
  assert.equal(skyMove(true, true, 1, -12), 'lower');
  let key = SKIES[0].key;
  for (let n = 0; n < SKIES.length; n += 1) key = skyBeside(key, 1);
  assert.equal(key, SKIES[0].key);
  assert.equal(skyBeside(SKIES[0].key, -1), 'omega');
});
check('the sunk record leaves its edge to the hand', () => {
  for (const [w, h] of PHONES) {
    const at = discLayout(w, h);
    const left = h - (at.cy - at.R + sinkOf(at));
    assert.ok(left >= 60 && left <= h * 0.2, `${w}x${h}: ${left} px`);
  }
});
check('the border: nothing is ever seen past it, all keeps its order, and the light is out before it', () => {
  let last = 0;
  for (let d = 1; d < 5000; d += 7) {
    const seen = pressed(d, 120);
    assert.ok(seen > last && seen < 120, `${d} at ${seen}`);
    last = seen;
  }
  assert.ok(Math.abs(pressed(20, 120) - 20) < 0.1);
  assert.equal(dimmed(120, 120), 0);
  assert.equal(dimmed(40, 120), 1);
});
for (const size of PHONES) {
  check(`OMEGA on the record, ${size.join('x')}: black in OPEN, lit on the grooves, nothing past the edge`, () => {
    const seen = view(size);
    const picture = drawn(omegaScene(), seen);
    const lit = litAt(picture, seen);
    assert.ok(lit.length > 400, `${lit.length} lit cells`);
    assert.ok(Math.min(...lit) >= seen.hub - 1, `lit ${Math.min(...lit)} from the middle, the hole is ${seen.hub}`);
    assert.ok(Math.max(...lit) <= seen.R, `lit ${Math.max(...lit)}, the edge is ${seen.R}`);
    assert.ok(lit.filter((d) => d > seen.R * 0.83).length < lit.length * 0.12, 'the names\' own ring stays clear');
    const { pixels, w, cell } = picture;
    pixels.forEach((p, n) => {
      const d = Math.hypot((n % w) + 0.5 - seen.x / cell, Math.floor(n / w) + 0.5 - seen.y / cell) * cell;
      if (d < seen.hub - cell) assert.equal(p, BLACK);
      if (d > seen.R + cell) assert.equal(p, 0);
    });
  });
  check(`OMEGA up in the sky, ${size.join('x')}: far more to see, the same hole, and a border`, () => {
    const seen = view(size, { look: 1 });
    const lit = litAt(drawn(omegaScene(), seen), seen);
    assert.ok(lit.filter((d) => d > seen.R).length > 500, `${lit.filter((d) => d > seen.R).length} lit cells beyond the record`);
    assert.ok(Math.min(...lit) >= seen.hub - 1);
    assert.ok(Math.max(...lit) <= Math.max(seen.R * 1.5, seen.y) + 2, 'nothing beyond the border');
  });
}
check('a hand drags round what circles there, and the same moment is the same picture', () => {
  const one = omegaScene();
  const at = (turn) => drawn(one, view(PHONES[0], { turn }), 1, quiet, 0).pixels;
  const [a, b, c] = [at(0), at(0.4), at(0)];
  assert.deepEqual(a, c);
  assert.notDeepEqual(a, b);
});
check('between two workings-out what circles is turned on as OMEGA itself turns it', () => {
  const hole = require('./disc-sky-out/lib/backdrops/cyclical/one-hole.js');
  const at = (clock) => {
    hole.DOTS.n = 0;
    hole.gasInto({ x: 0, y: 0, r: 32, plane: { ax: 1, ay: 0, az: 0, bx: 0, by: 0.97, bz: 0.24 }, feast: 0.4 }, 5, clock, [BLACK, BLACK, BLACK]);
    return Array.from({ length: hole.DOTS.n }, (_, n) => [Math.hypot(hole.DOTS.x[n], hole.DOTS.y[n]) / 32, Math.atan2(hole.DOTS.y[n], hole.DOTS.x[n])]);
  };
  const [one, two] = [at(20_000), at(20_000.02)];
  for (const rho of [1.5, 2, 2.5, 2.75, 3]) {
    const rates = one.flatMap(([d, a], n) => (two[n] === undefined || Math.abs(d - rho) > 0.12 || Math.abs(two[n][0] - d) > 0.05 ? [] : [Math.atan2(Math.sin(two[n][1] - a), Math.cos(two[n][1] - a)) / 0.02])).sort((a, b) => a - b);
    const middle = rates[rates.length >> 1];
    assert.ok(Math.abs(goingRound(rho) / middle - 1) < 0.15, `${rho} discs out: ${goingRound(rho)} against OMEGA's ${middle}`);
  }
});
check('every sky draws, never over the record, and in light the site\'s own are black alone', () => {
  for (const [name, scene] of [['starfield', starsScene], ['mystify', linesScene], ['fluid', inkScene]]) {
    assert.ok(litAt(drawn(scene(), view(PHONES[0], { look: 1, sunk: true }), 40), view(PHONES[0])).length > 60, name);
    const on = drawn(scene(), view(PHONES[0]), 40);
    const at = view(PHONES[0]);
    on.pixels.forEach((p, n) => p !== 0 && assert.ok(Math.hypot((n % on.w) + 0.5 - at.x / on.cell, Math.floor(n / on.w) + 0.5 - at.y / on.cell) * on.cell >= at.R, `${name} paints over the record`));
    const light = drawn(scene(), view(PHONES[0], { look: 1, sunk: true, light: true }), 40).pixels;
    assert.ok(light.some((p) => p === BLACK) && light.every((p) => p === 0 || p === BLACK), `${name} in light`);
  }
});

const ours = [...readdirSync(path.join(ROOT, 'app/lib/disc')).filter((name) => name.startsWith('sky')).map((name) => `app/lib/disc/${name}`), ...readdirSync(path.join(ROOT, 'app/components/disc/sky')).filter((name) => name.endsWith('.tsx')).map((name) => `app/components/disc/sky/${name}`)];
check('each place a record of its own: it goes by the hand, not by the ring', () => {
  const { askOf } = require('./disc-sky-out/lib/disc/sky.js');
  const engine = { layout: discLayout(390, 844), o: 0, ring: { angle: 3, speed: 2 }, alive: false, handed: 7, records: [{ x: 0, y: 0 }] };
  assert.deepEqual([askOf(engine).turn, askOf(engine).speed], [3, 2]);
  engine.alive = true;
  assert.deepEqual([askOf(engine).turn, askOf(engine).speed], [7, null]);
});
check('while a hand has the song the sky goes by the hand', () => {
  const { SkyEar } = require('./disc-sky-out/lib/disc/sky-ear.js');
  const ear = new SkyEar();
  let beats = 0;
  let most = 0;
  // Three times there and back within a second and a half.
  for (let n = 0; n < 45; n += 1) {
    const heard = ear.byHand(9 * Math.sin((n / 45) * Math.PI * 6), 1 / 30);
    beats += heard.struck ? 1 : 0;
    most = Math.max(most, heard.loud);
    assert.ok(heard.hears);
  }
  assert.equal(beats, 5);
  assert.ok(most > 0.8, String(most));
  for (let n = 0; n < 30; n += 1) ear.byHand(0, 1 / 30);
  assert.ok(ear.heard.loud < 0.02, 'a hand that lies still is silence');
  const { goesByHand } = require('./disc-sky-out/lib/disc/sky-ear.js');
  assert.deepEqual([['scratch', true], ['settle', true], ['scratch', false], ['settle', false], ['off', true], [undefined, true]].map(([state, song]) => goesByHand(state, song)), [true, true, true, false, false, false], 'a video let go no longer has the sky');
});
check('two records going by, and painted over neither', () => {
  const at = view(PHONES[0]);
  const records = [{ x: at.x - 150, y: at.y }, { x: at.x + 376, y: at.y }];
  for (const scene of [starsScene, linesScene, inkScene]) {
    const on = drawn(scene(), { ...at, records }, 30);
    on.pixels.forEach((p, n) => p !== 0 && records.forEach((each) => assert.ok(Math.hypot((n % on.w) + 0.5 - each.x / on.cell, Math.floor(n / on.w) + 0.5 - each.y / on.cell) * on.cell >= at.R)));
  }
});
check('in light nothing is drawn behind the small names beside the record', () => {
  const at = view(PHONES[0], { light: true });
  const top = at.y - at.R;
  const words = { x0: 0, y0: 0, x1: at.w, y1: top + 46, name: top - 118, small: top - 14 };
  for (const [name, scene] of [['starfield', starsScene], ['mystify', linesScene], ['fluid', inkScene]]) {
    const inRow = (on) => on.pixels.reduce((n, p, i) => n + (p !== 0 && Math.abs(Math.floor(i / on.w) * on.cell - top - 2) < 11 ? 1 : 0), 0);
    // (Loud and with a drum on every fifth picture, or there may be nothing there to be kept away.)
    const loud = (n) => ({ hears: true, loud: 1, bass: 1, beat: 1, struck: n % 5 === 0 });
    const run = (on, seen, n) => drawn(on, seen, 1, loud(n));
    let without = 0;
    const one = scene();
    const other = scene();
    for (let n = 0; n < 240; n += 1) {
      without += inRow(run(one, at, n));
      assert.equal(inRow(run(other, { ...at, words }, n)), 0, name);
    }
    assert.ok(without > 20, `${name}: ${without}, so this says nothing`);
  }
});
check('nothing heavy comes along', () => {
  for (const file of ours)
    for (const [, from] of readFileSync(path.join(ROOT, file), 'utf8').matchAll(/(?:from|import\()\s*'([^']+)'/g))
      if (/backdrops\//.test(from)) assert.match(from, /backdrops\/(engine|knobs|(fluid|mystify|starfield)\/(def|sim)|cyclical\/one-hole)$/, `${file} takes ${from}`);
  const hole = readFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical/one-hole.ts'), 'utf8');
  for (const [, from] of hole.matchAll(/^(?:import|export)[^;]*from '([^']+)'/gm)) assert.match(from, /^(\.\.\/engine|\.\/one-hole-[\w-]+)$/, `one-hole.ts now takes ${from}: is it still light enough for a phone?`);
});
check('the sky tells the record nothing', () => {
  for (const file of ours) assert.doesNotMatch(readFileSync(path.join(ROOT, file), 'utf8'), /\b(?:engine|ask)\.(?:turnBy|turnTo|open|close|ring\.\w+\s*=|layout\s*=|o\s*=[^=])/, file);
});
check('one line mounts it, and it is loaded only when asked for', () => {
  const shell = readFileSync(path.join(ROOT, 'app/components/disc/DiscShell.tsx'), 'utf8');
  assert.equal(shell.match(/<DiscSky\b/g)?.length, 1);
  const gate = readFileSync(path.join(ROOT, 'app/components/disc/sky/DiscSky.tsx'), 'utf8');
  assert.match(gate, /dynamic\(\(\) => import\('\.\/SkyLayer'\)/);
  assert.doesNotMatch(gate, /import (?!type)[^;]*'\.\/SkyLayer'/);
});

/** The smallest stand-in for a page that a sky can run on. */
function page() {
  const heard = {};
  let frames = [];
  let now = 1000;
  class Node { closest() { return null; } }
  const made = () => Object.assign(new Node(), { dataset: {}, style: { kept: {}, setProperty(k, v) { this.kept[k] = v; }, getPropertyValue(k) { return this.kept[k] ?? ''; }, removeProperty(k) { delete this.kept[k]; } }, append() {}, remove() {}, getContext: () => ({ putImageData() {} }), addEventListener() {}, removeEventListener() {} });
  Object.assign(globalThis, {
    Element: Node,
    ImageData: class { constructor(w, h) { this.data = { buffer: new ArrayBuffer(w * h * 4) }; } },
    ResizeObserver: class { observe() {} disconnect() {} },
    PointerEvent: class { constructor(type, more) { Object.assign(this, more, { type }); } },
    document: { createElement: made, addEventListener() {}, removeEventListener() {}, hidden: false, documentElement: { dataset: {} } },
    window: { requestAnimationFrame: (run) => frames.push(run), cancelAnimationFrame: () => { frames = []; }, getComputedStyle: () => ({ getPropertyValue: () => '#ffffff' }) },
  });
  const root = Object.assign(made(), {
    addEventListener: (type, run) => (heard[type] ??= []).push(run),
    removeEventListener: (type, run) => { heard[type] = heard[type].filter((each) => each !== run); },
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    setPointerCapture() {},
    dispatchEvent: (event) => heard[event.type]?.forEach((run) => run(event)),
  });
  const tick = (n = 1) => { for (; n > 0; n -= 1) { now += 16; const due = frames; frames = []; due.forEach((run) => run(now)); } };
  const point = (type, x, y) => heard[type].forEach((run) => run({ type, isTrusted: true, pointerId: 1, pointerType: 'touch', target: new Node(), clientX: x, clientY: y, timeStamp: now, stopImmediatePropagation() {}, preventDefault() {} }));
  const swipe = (from, to) => {
    point('pointerdown', ...from);
    for (let n = 1; n <= 9; n += 1) { tick(); point('pointermove', from[0] + ((to[0] - from[0]) * n) / 9, from[1] + ((to[1] - from[1]) * n) / 9); }
    point('pointerup', ...to);
    tick(60);
  };
  return { root, made, tick, swipe, waiting: () => frames.length };
}
const later = [];
const checkLater = (name, run) => later.push([name, run]);
checkLater('put away while its code was on its way, a sky stays away; one put on goes up, sideways and down by a finger', async () => {
  const { SkyRun } = require('./disc-sky-out/lib/disc/sky-run.js');
  const { askOf } = require('./disc-sky-out/lib/disc/sky.js');
  const { root, made, tick, swipe, waiting } = page();
  const engine = { layout: discLayout(390, 844), o: 0, ring: { angle: 0, speed: 0 }, alive: true, handed: 0, records: [{ x: 0, y: 0 }] };
  const told = [];
  const on = () => new SkyRun(made(), root, askOf(engine), () => ({ element: null, playing: false }), { onLook: (up) => told.push(up), onSky: (key) => told.push(key), onWanted() {}, onHears() {} }, false, { key: 'starfield', on: true });
  const first = on();
  tick();
  first.stop();
  await new Promise((done) => setTimeout(done, 60));
  tick(3);
  assert.equal(waiting(), 0, 'it still asks for frames');
  assert.equal(root.dataset.sky, undefined, 'it still writes on the record');
  const run = on();
  await new Promise((done) => setTimeout(done, 60));
  tick(3);
  assert.ok(waiting() === 1, `${waiting()} loops`);
  swipe([195, 169], [203, 17]);
  assert.equal(root.dataset.skyLook, 'up');
  swipe([312, 422], [98, 422]);
  assert.equal(root.dataset.sky, 'mystify');
  swipe([195, 354], [195, 607]);
  assert.equal(root.dataset.skyLook, 'down');
  assert.deepEqual(told, [true, 'mystify', false]);
  assert.ok(waiting() === 1, `${waiting()} loops`);
  run.stop();
});

(async () => {
  for (const [name, run] of later) {
    try {
      await run();
      passed += 1;
      console.log(`  ok  ${name}`);
    } catch (error) {
      failed.push(name);
      console.log(`  FAIL  ${name}\n        ${error.message}`);
    }
  }
  console.log(`${passed} passed, ${failed.length} failed`);
  process.exit(failed.length === 0 ? 0 : 1);
})();
