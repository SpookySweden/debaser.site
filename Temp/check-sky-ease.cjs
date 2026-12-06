/*
 * STARFIELDPLUS-4 steps 5a and 6 (R1201-14; SPEC-backgrounds.md "Step 5" and "Step 6"): a slow machine's sky steps down once,
 * quietly (app/lib/ui/sky-ease.ts), and the idle tour's waits and holds (app/lib/ui/idle-tour.ts). Pure, plus a server render
 * of their two components (both draw nothing).
 *   npx tsc app/components/SkyEase.tsx app/components/IdleTour.tsx --rootDir app --outDir Temp/sky-ease-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *   node Temp/check-sky-ease.cjs
 * What they do in a browser (the step-down on a slow renderer, nothing saved; tours sent, stopped by a touch, held by a
 * playing video) is proven by scripts/drive-starfield-default.cjs, parts D and E.
 */
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function stub(path, exports) {
  const resolved = require.resolve(path);
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
}
stub('./sky-ease-out/components/MusicPlayerProvider.js', {
  default: ({ children }) => children,
  useMusicPlayer: () => ({ playing: false }),
});

const ease = require('./sky-ease-out/lib/ui/sky-ease.js');
const idle = require('./sky-ease-out/lib/ui/idle-tour.js');
const SkyEase = require('./sky-ease-out/components/SkyEase.js').default;
const IdleTour = require('./sky-ease-out/components/IdleTour.js').default;

/** Feeds readings every 500 ms from `from` to `to` at `steps` a second; returns the state and the steps taken. */
function feed(state, { from, to, steps, most = 60, hidden = false, every = 500, rested = false }) {
  const taken = [];
  for (let at = from; at <= to; at += every) {
    // `rested`: the sky rested just before the first of these readings.
    const next = ease.easeStep(state, { at, steps, most, hidden, rested: rested && at === from });
    state = next.state;
    if (next.step !== null) taken.push([at, next.step]);
  }
  return { state, taken };
}

// A fast machine never steps down.
assert.deepEqual(feed(ease.EASE_START, { from: 0, to: 60000, steps: 60 }).taken, [], '60 steps a second: nothing');
assert.deepEqual(feed(ease.EASE_START, { from: 0, to: 60000, steps: 52 }).taken, [], '52 steps a second: nothing');
// A slow one: not in the warm-up, then once 3 s slow; then again after a fresh warm-up; then never more.
{
  const { taken } = feed(ease.EASE_START, { from: 0, to: 60000, steps: 20 });
  assert.equal(taken.length, 2, `two steps in all: ${JSON.stringify(taken)}`);
  assert.deepEqual(taken[0], [ease.EASE_WARM_MS + ease.EASE_SLOW_MS, 1], 'the first after the warm-up and 3 s slow');
  assert.deepEqual(taken[1], [taken[0][0] + ease.EASE_WARM_MS + ease.EASE_SLOW_MS, 2], 'the second after a fresh warm-up and 3 s slow');
}
// Slow only for moments (under 3 s at a time) never steps.
{
  let state = ease.EASE_START;
  const taken = [];
  for (let at = 0; at <= 60000; at += 500) {
    const next = ease.easeStep(state, { at, steps: at % 4000 < 2500 ? 20 : 60, most: 60, hidden: false, rested: false });
    state = next.state;
    if (next.step !== null) taken.push(at);
  }
  assert.deepEqual(taken, [], 'slow for 2.5 s at a time: nothing');
}
// A real rest (covered or hidden) starts the slow time and the warm-up again.
{
  let { state } = feed(ease.EASE_START, { from: 0, to: 7000, steps: 20 });
  const after = feed(state, { from: 9000, to: 11500, steps: 20, rested: true });
  assert.deepEqual(after.taken, [], 'after a rest the warm-up starts again');
  const unrested = feed(state, { from: 9000, to: 11500, steps: 20 });
  assert.equal(unrested.taken.length, 1, 'the same late reading with no rest is only slow: it steps');
}
// A very slow page (a reading every 2 s, a frame or so a second) still steps down: late readings are not rests.
{
  const { taken } = feed(ease.EASE_START, { from: 0, to: 60000, steps: 2, every: 2000 });
  assert.equal(taken.length, 2, `a reading every 2 s at 2 steps a second: two steps ${JSON.stringify(taken)}`);
}
// A hidden tab never steps.
{
  const hidden = feed(ease.EASE_START, { from: 0, to: 60000, steps: 20, hidden: true });
  assert.deepEqual(hidden.taken, [], 'a hidden tab never steps');
}
// A sky whose own rate is low (30 a second) counts slow only under five sixths of it.
assert.deepEqual(feed(ease.EASE_START, { from: 0, to: 60000, steps: 28, most: 30 }).taken, [], '28 of 30: nothing');
assert.equal(feed(ease.EASE_START, { from: 0, to: 60000, steps: 20, most: 30 }).taken.length, 2, '20 of 30: slow');

// The knobs: half the systems (to tens, never under 60), then a dot one bigger (never over 8).
assert.deepEqual(ease.easedKnobs(0, { systems: 320, cell: 3 }), {});
assert.deepEqual(ease.easedKnobs(1, { systems: 320, cell: 3 }), { systems: 160 });
assert.deepEqual(ease.easedKnobs(2, { systems: 320, cell: 3 }), { systems: 160, cell: 4 });
assert.deepEqual(ease.easedKnobs(1, { systems: 70, cell: 3 }), { systems: 60 });
assert.deepEqual(ease.easedKnobs(1, { systems: 40, cell: 3 }), { systems: 40 }, 'never more systems than the reader has');
assert.deepEqual(ease.easedKnobs(2, { systems: 320, cell: 8 }), { systems: 160, cell: 8 });

// The idle tour's waits: Luke's 3 minutes and the 60 s; a drive's own, 1 s or more.
assert.deepEqual(idle.idleWaits(null), { first: 180000, again: 60000 });
assert.deepEqual(idle.idleWaits('3000'), { first: 3000, again: 3000 });
assert.deepEqual(idle.idleWaits('1'), { first: 180000, again: 60000 }, 'a drive key that is no wait: the real ones');
assert.deepEqual(idle.idleWaits('yes'), { first: 180000, again: 60000 });
// Due: 3 minutes after the last touch; then 60 s after each tour; a touch starts it all again.
const W = { first: 180000, again: 60000 };
assert.equal(idle.idleDue({ now: 179999, touched: 0, lastTour: null, ...W }), false);
assert.equal(idle.idleDue({ now: 180000, touched: 0, lastTour: null, ...W }), true);
assert.equal(idle.idleDue({ now: 239999, touched: 0, lastTour: 180000, ...W }), false, 'not again before 60 s');
assert.equal(idle.idleDue({ now: 240000, touched: 0, lastTour: 180000, ...W }), true, 'again at 60 s');
assert.equal(idle.idleDue({ now: 240000, touched: 200000, lastTour: 180000, ...W }), false, 'a touch after the tour: the 3 minutes again');
assert.equal(idle.idleDue({ now: 380000, touched: 200000, lastTour: 180000, ...W }), true);
// Held by each thing on its own.
const clear = { hidden: false, gate: false, reduced: false, otherSky: false, playing: false };
assert.equal(idle.idleHeld(clear), false);
for (const key of Object.keys(clear)) assert.equal(idle.idleHeld({ ...clear, [key]: true }), true, `held while ${key}`);

// Both components draw nothing on the server.
assert.equal(renderToStaticMarkup(React.createElement(SkyEase)), '');
assert.equal(renderToStaticMarkup(React.createElement(IdleTour)), '');

console.log('sky ease + idle tour: a slow sky steps down twice at most, after warm-ups and 3 s slow, never hidden; the idle waits, the 60 s, the holds; both draw nothing');
