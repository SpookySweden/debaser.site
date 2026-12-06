/*
 * R1130-68 push 2 (SPEC-character-everywhere.md): the day's greeting and mood of a character (run from the root):
 *   npx tsc app/lib/character/daily.ts --outDir Temp/character-daily-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *   node Temp/check-character-daily.cjs
 *
 * What this holds:
 *   1. the same person on the same Stockholm day gets the same greeting and mood, at any hour of that day;
 *   2. the day turns at Stockholm's midnight (winter and summer time), not at the reader's or UTC's;
 *   3. the next day is different for most people, and on one day people differ from each other;
 *   4. every answer is a motion the strip has; a motion it lacks plays its older stand-in (MOTION_FALLBACK);
 *   5. over many person-days every greeting turns up and none takes over;
 *   6. the mood words are the kind list only, and each goes with its greeting;
 *   7. (push 3) the companion greets on the first page of each Stockholm day, once per person per browser.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, 'character-daily-out');
const find = (tail) => {
  for (const base of [OUT, path.join(OUT, 'character'), path.join(OUT, 'lib', 'character'), path.join(OUT, 'app', 'lib', 'character')]) {
    const file = path.join(base, tail);
    if (fs.existsSync(file)) return file;
  }
  throw new Error(`not compiled: ${tail} (run the header's npx tsc line)`);
};
const { dailyFor, stockholmDay, MOOD_WORDS } = require(find('daily.js'));
const { MOTION_IDS } = require(find('motion.js'));

let failures = 0;
function part(name, run) {
  try {
    run();
    console.log(`ok   ${name}`);
  } catch (error) {
    failures += 1;
    console.log(`FAIL ${name}\n     ${error && error.message ? error.message.split('\n').join('\n     ') : error}`);
  }
}

const people = Array.from({ length: 300 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`);
const day = (iso) => new Date(iso);
const GOES_WITH = {
  WAVE: ['CHEERFUL', 'FRIENDLY'], HOP: ['BOUNCY', 'RESTLESS'], TURN: ['CURIOUS', 'DREAMY'],
  DANCE: ['PLAYFUL', 'BREEZY'], SIT: ['THOUGHTFUL', 'COSY'], SLEEP: ['SLEEPY', 'DREAMY'],
};

part('1. same person, same Stockholm day: the same answer at any hour', () => {
  for (const person of people.slice(0, 50)) {
    // 2026-12-05 in Stockholm (UTC+1) runs from 2026-12-04T23:00Z to 2026-12-05T22:59Z.
    const early = dailyFor(person, day('2026-12-04T23:00:30Z'));
    const noon = dailyFor(person, day('2026-12-05T11:00:00Z'));
    const late = dailyFor(person, day('2026-12-05T22:59:30Z'));
    assert.deepEqual(early, noon, person);
    assert.deepEqual(noon, late, person);
    assert.equal(noon.day, '2026-12-05');
  }
});

part('2. the day turns at Stockholm\'s midnight, winter and summer', () => {
  assert.equal(stockholmDay(day('2026-12-05T22:59:59Z')), '2026-12-05', 'winter: 23:59 in Stockholm');
  assert.equal(stockholmDay(day('2026-12-05T23:00:01Z')), '2026-12-06', 'winter: 00:00 in Stockholm');
  assert.equal(stockholmDay(day('2026-07-01T21:59:59Z')), '2026-07-01', 'summer: 23:59 in Stockholm');
  assert.equal(stockholmDay(day('2026-07-01T22:00:01Z')), '2026-07-02', 'summer: 00:00 in Stockholm');
});

part('3. the next day differs for most people; people differ on one day', () => {
  const changed = people.filter((p) => dailyFor(p, day('2026-12-05T12:00:00Z')).greeting !== dailyFor(p, day('2026-12-06T12:00:00Z')).greeting).length;
  assert.ok(changed / people.length >= 0.6, `only ${changed} of ${people.length} changed greeting overnight`);
  const today = new Set(people.map((p) => dailyFor(p, day('2026-12-05T12:00:00Z')).greeting));
  assert.ok(today.size >= 5, `only ${today.size} different greetings among ${people.length} people today`);
});

part('4. every answer is a motion the strip has; a missing one plays its stand-in', () => {
  for (let d = 0; d < 30; d += 1) {
    const at = new Date(Date.UTC(2026, 11, 1 + d, 12));
    for (const person of people.slice(0, 40)) {
      const daily = dailyFor(person, at);
      assert.ok(MOTION_IDS.includes(daily.motion), `${daily.motion} is not a motion`);
    }
  }
  // A strip without the newer motions (`has` says no to every extra one) still gets one it has.
  const core = new Set(['stand', 'idle', 'walk', 'dance1', 'dance2', 'dance3', 'wave', 'hop', 'turn', 'sit', 'sleep']);
  for (const person of people.slice(0, 40)) assert.ok(core.has(dailyFor(person, day('2026-12-05T12:00:00Z'), (m) => core.has(m)).motion));
});

part('5. over many person-days every greeting turns up and none takes over', () => {
  const counts = {};
  let total = 0;
  for (let d = 0; d < 20; d += 1) {
    for (const person of people) {
      const g = dailyFor(person, new Date(Date.UTC(2026, 11, 1 + d, 12))).greeting;
      counts[g] = (counts[g] ?? 0) + 1;
      total += 1;
    }
  }
  assert.deepEqual(Object.keys(counts).sort(), Object.keys(GOES_WITH).sort(), JSON.stringify(counts));
  for (const [g, n] of Object.entries(counts)) assert.ok(n / total < 0.3, `${g} is ${Math.round((100 * n) / total)}%`);
});

part('6. the mood words are the kind list, each going with its greeting', () => {
  const kind = new Set(Object.values(GOES_WITH).flat());
  assert.ok(MOOD_WORDS.every((word) => kind.has(word)), JSON.stringify(MOOD_WORDS));
  for (const person of people) {
    const daily = dailyFor(person, day('2026-12-05T12:00:00Z'));
    assert.ok(GOES_WITH[daily.greeting].includes(daily.mood), `${daily.greeting} with ${daily.mood}`);
  }
});

part('7. the companion greets on the first page of each Stockholm day, once', () => {
  const { greetsNow, takeTodaysGreeting, GREETED_KEY } = require(find('daily.js'));
  assert.equal(typeof greetsNow, 'function', 'greetsNow is missing');
  assert.equal(greetsNow(null, day('2026-12-05T12:00:00Z')), true, 'never greeted: yes');
  assert.equal(greetsNow('2026-12-05', day('2026-12-05T22:59:00Z')), false, 'same Stockholm day: no');
  assert.equal(greetsNow('2026-12-05', day('2026-12-05T23:01:00Z')), true, 'after Stockholm midnight: yes');
  // The store: first page yes, the next page that day no, another person yes, the next day yes again.
  const box = new Map();
  const store = { getItem: (k) => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, String(v)) };
  const noon = day('2026-12-05T11:00:00Z');
  assert.equal(takeTodaysGreeting('p1', noon, store), true, 'first page');
  assert.equal(takeTodaysGreeting('p1', day('2026-12-05T20:00:00Z'), store), false, 'second page that day');
  assert.equal(takeTodaysGreeting('p2', noon, store), true, 'another person in the same browser');
  assert.equal(takeTodaysGreeting('p1', day('2026-12-06T08:00:00Z'), store), true, 'the next day');
  assert.ok(box.has(GREETED_KEY));
  // A store that refuses or holds rubbish never throws; one that refuses to write greets nobody (no greeting on every page).
  const refusing = { getItem: () => { throw new Error('no'); }, setItem: () => { throw new Error('no'); } };
  assert.equal(takeTodaysGreeting('p1', noon, refusing), false, 'refusing store');
  const rubbish = { getItem: () => '{not json', setItem: () => undefined };
  assert.equal(takeTodaysGreeting('p1', noon, rubbish), true, 'rubbish store reads as never greeted');
});

console.log(failures === 0 ? '\nALL PASS' : `\n${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
