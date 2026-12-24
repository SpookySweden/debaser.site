/*
 * UP NEXT's AUTOPLAY (SPEC-up-next.md; Luke, 2026-11-30: "Switch, countdown, on"): the countdown starts only with the
 * switch ON, where a press would PLAY, on the device that plays the room, for an ending you were there for; once
 * stopped it stays stopped for that ending. The switch starts ON and follows the account.
 * Offline: pure rules, no browser, no database.
 *   npx tsc app/lib/watch/up-next-auto.ts app/lib/watch/up-next-bar.ts app/lib/watch/up-next-pick.ts app/lib/watch/up-next-series.ts app/lib/settings/settings-bus.ts --outDir Temp/out-up-next-auto --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const auto = require('./out-up-next-auto/lib/watch/up-next-auto.js');
const { barRanOutAt, noteBarRanOut } = require('./out-up-next-auto/lib/watch/up-next-bar.js');
const { SYNCED_KEYS } = require('./out-up-next-auto/lib/settings/settings-bus.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

const may = { on: true, keyKind: 'play', leads: true, ranOutAt: 1000, now: 2000, cards: 3, stopped: false };

check('on, a PLAY key, the playing device, an ending just now: it counts down ten seconds', () => {
  assert.equal(auto.mayCountDown(may), true);
  assert.equal(auto.AUTOPLAY_SECONDS, 10);
  assert.equal(auto.secondsLeft(10_000, 0), 10);
  assert.equal(auto.secondsLeft(10_000, 9_001), 1);
  assert.equal(auto.secondsLeft(10_000, 10_000), 0);
  assert.equal(auto.secondsLeft(10_000, 12_000), 0);
});

check('switched off: no countdown', () => {
  assert.equal(auto.mayCountDown({ ...may, on: false }), false);
});

check('only where a press would PLAY: not ADD, not a guest, not somebody who may not add', () => {
  for (const keyKind of ['add', 'login', null]) assert.equal(auto.mayCountDown({ ...may, keyKind }), false, String(keyKind));
});

check('only on the device that plays the room', () => {
  assert.equal(auto.mayCountDown({ ...may, leads: false }), false);
});

check('only for an ending you were there for: not one it found, not a stale one', () => {
  assert.equal(auto.mayCountDown({ ...may, ranOutAt: null }), false);
  assert.equal(auto.mayCountDown({ ...may, now: may.ranOutAt + auto.RAN_OUT_FOR_MS }), false);
  assert.equal(auto.mayCountDown({ ...may, now: may.ranOutAt + auto.RAN_OUT_FOR_MS - 1 }), true);
});

check('nothing to play: no countdown', () => {
  assert.equal(auto.mayCountDown({ ...may, cards: 0 }), false);
});

check('stopped once, an ending stays stopped; the next ending is its own', () => {
  assert.equal(auto.autoplayStopped('room:a:1:me'), false);
  auto.stopAutoplay('room:a:1:me');
  assert.equal(auto.autoplayStopped('room:a:1:me'), true);
  assert.equal(auto.autoplayStopped('room:a:2:me'), false);
  assert.equal(auto.mayCountDown({ ...may, stopped: true }), false);
});

check('it starts ON, and only a stored 0 is off', () => {
  assert.equal(auto.autoplayOnFrom(null), true);
  assert.equal(auto.autoplayOnFrom('1'), true);
  assert.equal(auto.autoplayOnFrom('0'), false);
});

check('the switch follows the account, under the key the switch writes', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'lib', 'watch', 'use-up-next-auto.ts'), 'utf8');
  const written = /AUTOPLAY_KEY = '([^']+)'/.exec(source);
  assert.equal(SYNCED_KEYS.upNextAutoplay, written && written[1]);
});

check('the bar says when it ran out, and forgets it when something plays again', () => {
  assert.equal(barRanOutAt(), null);
  const before = Date.now();
  noteBarRanOut('song');
  assert.ok(barRanOutAt() >= before);
  noteBarRanOut(null);
  assert.equal(barRanOutAt(), null);
});

/* ---- a pick that will not take, or will not play (Luke, 2026-12-24) ---- */
(async () => {
  const picks = [{ ref: 'file:one' }, { ref: 'youtube:abcdefghijk', alsoAt: 'https://youtu.be/abcdefghijk' }, { ref: 'file:three' }];
  const tried = [];
  const took = await auto.pressInTurn(picks, async (card) => {
    tried.push(card.ref);
    if (card.ref === 'file:one') throw new Error('THAT ONE PLAYS IN A LIVE ROOM ONLY.');
    return 'QUEUED';
  });
  check('a press that fails goes on to the next pick', () => {
    assert.deepEqual(tried, ['file:one', 'youtube:abcdefghijk']);
    assert.deepEqual([took.card.ref, took.words, took.rest.map((card) => card.ref)], ['youtube:abcdefghijk', 'QUEUED', ['file:three']]);
  });
  await assert.rejects(auto.pressInTurn(picks, async (card) => Promise.reject(new Error(card.ref))), /file:one/);
  check('when none takes, the first failure is the one said', () => undefined);

  const row = (link, mediaItemId = null) => ({ link: link === null ? null : { url: link }, mediaItemId });
  check('a queue row is known as the pick that put it there, by its file or its address', () => {
    assert.equal(auto.isThatPick(row(null, 'one'), picks[0]), true);
    assert.equal(auto.isThatPick(row('https://www.youtube.com/watch?v=abcdefghijk'), picks[1]), true);
    assert.equal(auto.isThatPick(row(null, 'two'), picks[0]), false);
  });
  auto.noteAutoStarted(picks[0], picks.slice(1));
  check('what will not play gives way to the next, then the third, then nothing', () => {
    assert.equal(auto.autoFallback(row(null, 'another')), null);
    assert.equal(auto.autoFallback(row(null, 'one')).ref, 'youtube:abcdefghijk');
    assert.equal(auto.autoFallback(row('https://youtu.be/abcdefghijk')).ref, 'file:three');
    assert.equal(auto.autoFallback(row(null, 'three')), null);
    assert.equal(auto.autoFallback(row(null, 'three')), null);
  });
  auto.noteAutoStarted(picks[0], picks.slice(1));
  auto.autoPlayed(row(null, 'one'));
  check('once it has played, a later failure is not the countdown\'s to answer', () => {
    assert.equal(auto.autoFallback(row(null, 'one')), null);
  });
  console.log(`${passed} checks passed`);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
