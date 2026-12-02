/*
 * LEAGUEBOT 20, R1202-01: BUILD PLANNER by the game minute (app/lib/leaguebot/usual-minute.ts), offline, against
 * made-up games worked out by hand (no real player in them).
 *   npx tsc app/lib/leaguebot/usual-minute.ts app/lib/leaguebot/timescale.ts --rootDir app/lib --outDir Temp/leaguebot-20-usual-minute-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-20-usual-minute.cjs
 *
 * - Luke's "Each sets the other", both directions: LEVEL moved sets GAME MINUTE once to the usual minute for it (the
 *   level kept exactly), GAME MINUTE moved sets LEVEL once to the usual level then (the minute kept exactly); a level
 *   reached between two whole minutes snaps to the nearest one; no data holds the other control and says so; before
 *   the games are read (or with fewer than 3) only the control moved changes
 * - YOUR USUAL at a minute: items held in at least half the games still going, in the order bought, left out from the
 *   end over the usual gold; fewer than 3 games read gives `few`; a minute fewer than 3 games lasted to reads the
 *   latest minute 3 did, and the sentence says so
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const out = path.join(__dirname, 'leaguebot-20-usual-minute-out', 'leaguebot');
const U = require(path.join(out, 'usual-minute.js'));
const T = require(path.join(out, 'timescale.js'));

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

/** A made-up game: `levelAt(m)` the level at each minute 0..duration, gold 400 a minute, the buys given. */
function game(id, duration, levelAt, buys = [], goldAMinute = 400) {
  const frames = [];
  for (let m = 0; m <= duration; m += 1) frames.push({ minute: m, gold: [500 + goldAMinute * m, 0], cs: [0, 0], xp: [T.XP_TO_LEVEL[Math.min(18, levelAt(m))] ?? 0, 0] });
  return { id, win: true, durationSec: duration * 60, frames, buys, skills: [], events: [] };
}
const cap = (n) => Math.min(18, n);
// Four games: the level at a minute and the minute a level is reached, each worked out by hand below.
const G1 = game('g1', 30, (m) => cap(1 + Math.floor(m / 2)));
const G2 = game('g2', 25, (m) => cap(1 + Math.floor(m / 3)));
const G3 = game('g3', 34, (m) => cap(2 + Math.floor(m / 2)));
const G4 = game('g4', 12, (m) => cap(1 + Math.floor(m / 2)));
const FOUR = [G1, G2, G3, G4];
const CHAMP = 'Testchamp';

// --- the two snaps ---
check('the usual level at 10:00 is the median of the games still going (4, 6, 6, 7 -> 6, 4 games)', () => {
  assert.deepEqual(U.usualLevelAt(FOUR, 10), { value: 6, games: 4 });
});
check('the usual minute for level 6 is the median of the first minutes reached (8, 10, 10, 15 -> 10)', () => {
  assert.deepEqual(U.usualMinuteFor(FOUR, 6), { value: 10, games: 4 });
});
check('a level reached between two whole minutes snaps to the nearest one (9, 10, 11, 14 -> 10.5 -> 11)', () => {
  const reach = (m6) => game(`r${m6}`, 20, (m) => (m >= m6 ? 6 : 5));
  assert.deepEqual(U.usualMinuteFor([reach(9), reach(10), reach(11), reach(14)], 6), { value: 11, games: 4 });
});
check('under 3 games there is no usual: at 26:00 only 2 games still going; level 18 reached by none', () => {
  assert.equal(U.usualLevelAt(FOUR, 26), null);
  assert.equal(U.usualMinuteFor(FOUR, 18), null);
});

// --- Luke's "Each sets the other", both directions ---
check('LEVEL moved sets GAME MINUTE once (level 6 -> 10:00), and LEVEL keeps exactly what was set', () => {
  const r = U.moveLevel({ level: 11, minute: 20 }, 6, FOUR, CHAMP);
  assert.deepEqual(r.build, { level: 6, minute: 10 });
  assert.equal(r.line, 'GAME MINUTE 10:00: when you usually reach level 6 on Testchamp (4 games).');
});
check('GAME MINUTE moved sets LEVEL once (10:00 -> level 6), and GAME MINUTE keeps exactly what was set', () => {
  const r = U.moveMinute({ level: 11, minute: 20 }, 10, FOUR, CHAMP);
  assert.deepEqual(r.build, { level: 6, minute: 10 });
  assert.equal(r.line, 'LEVEL 6: your usual level at 10:00 on Testchamp (4 games).');
});
check('no loop: the snapped value moved back through the other control lands where it started', () => {
  // LEVEL 6 -> GAME MINUTE 10:00; GAME MINUTE 10:00 -> LEVEL 6 again: the pair is settled, nothing more to set.
  const a = U.moveLevel({ level: 11, minute: 20 }, 6, FOUR, CHAMP).build;
  const b = U.moveMinute(a, a.minute, FOUR, CHAMP).build;
  assert.deepEqual(b, a);
});
check('no data holds the other control and says so in a line, both directions', () => {
  const up = U.moveLevel({ level: 11, minute: 30 }, 18, FOUR, CHAMP);
  assert.deepEqual(up.build, { level: 18, minute: 30 });
  assert.equal(up.line, 'Fewer than 3 of your games on Testchamp reached level 18, so GAME MINUTE stays at 30:00.');
  const late = U.moveMinute({ level: 11, minute: 20 }, 45, FOUR, CHAMP);
  assert.deepEqual(late.build, { level: 11, minute: 45 });
  assert.equal(late.line, 'Fewer than 3 of your games on Testchamp lasted to 45:00, so LEVEL stays at 11.');
});
check('before the games are read (or with fewer than 3) only the control moved changes, and the line says why', () => {
  assert.deepEqual(U.moveLevel({ level: 11, minute: 20 }, 6, null, CHAMP).build, { level: 6, minute: 20 });
  assert.deepEqual(U.moveMinute({ level: 11, minute: 20 }, 10, null, CHAMP).build, { level: 11, minute: 10 });
  assert.equal(U.moveMinute({ level: 11 }, 10, null, CHAMP).line, 'GAME MINUTE and LEVEL follow each other once your games on Testchamp are read: press YOUR USUAL.');
  assert.deepEqual(U.moveLevel({ level: 11, minute: 20 }, 6, [G1, G2], CHAMP).build, { level: 6, minute: 20 });
  assert.equal(U.moveLevel({ level: 11, minute: 20 }, 6, [G1, G2], CHAMP).line, 'Only 2 of your games on Testchamp could be read minute by minute, so GAME MINUTE and LEVEL stay apart.');
});

// --- YOUR USUAL at a minute ---
// Items: 1 (300, bought first), 2 (450), 3 a finished item made from 1 (1100), 9 a potion (consumable), 7 (2000).
const BOOK = new Map([
  [1, { from: [], completed: false, boots: false, consumable: false, gold: 300 }],
  [2, { from: [], completed: false, boots: false, consumable: false, gold: 450 }],
  [3, { from: [1], completed: true, boots: false, consumable: false, gold: 1100 }],
  [7, { from: [], completed: true, boots: false, consumable: false, gold: 2000 }],
  [9, { from: [], completed: false, boots: false, consumable: true, gold: 50 }],
]);
const buy = (itemId, atSec) => ({ itemId, atSec });
const SHOP = [
  game('s1', 30, (m) => cap(1 + Math.floor(m / 2)), [buy(9, 10), buy(2, 20), buy(1, 30), buy(3, 500), buy(7, 900)]),
  game('s2', 30, (m) => cap(1 + Math.floor(m / 2)), [buy(1, 15), buy(2, 25), buy(3, 600), buy(7, 1000)]),
  game('s3', 30, (m) => cap(1 + Math.floor(m / 2)), [buy(1, 15), buy(9, 16), buy(3, 700)]),
  game('s4', 10, (m) => cap(1 + Math.floor(m / 2)), [buy(2, 30)]),
];
check('at 5:00: items held in at least half the games still going, in the order bought; potions left out', () => {
  const u = U.usualAtMinute(SHOP, 5, BOOK);
  assert.equal(u.kind, 'minute');
  // Held at 300 s: s1 {2,1}, s2 {1,2}, s3 {1}, s4 {2}: 1 in 3 of 4, 2 in 3 of 4 (half is 2). Bought: 1 at 15 s (median
  // of 30, 15, 15), 2 at 25 s (median of 20, 25, 30): 1 first.
  assert.deepEqual(u.items, [1, 2]);
  assert.deepEqual(u.left, []);
  assert.equal(u.going, 4);
  assert.equal(u.gold, 2500);
  assert.equal(u.level, 3);
});
check('at 20:00 the finished item took its part out; the gold cap leaves out from the end', () => {
  // Held at 1200 s (s4 has ended): s1 {2,3,7}, s2 {2,3,7}, s3 {3}: 3 (3 games), 2 (2), 7 (2); bought 2 at 25 s, 3 at
  // 600 s, 7 at 950 s. Usual gold by 20:00: 8,500, so all three fit (3,550).
  const u = U.usualAtMinute(SHOP, 20, BOOK);
  assert.deepEqual(u.items, [2, 3, 7]);
  // With 100 gold a minute (2,500 by 20:00), 2 and 3 fit (1,550) and 7 is left out, as everything after it would be.
  const poor = SHOP.map((g) => game(g.id, g.durationSec / 60, (m) => cap(1 + Math.floor(m / 2)), g.buys, 100));
  const p = U.usualAtMinute(poor, 20, BOOK);
  assert.deepEqual(p.items, [2, 3]);
  assert.deepEqual(p.left, [7]);
  assert.match(U.usualSentence(p, CHAMP), /1 left out: more than your usual gold by then\.$/);
});
check('fewer than 3 games read gives `few`, and the sentence says it falls back to what you finish most', () => {
  const u = U.usualAtMinute(SHOP.slice(0, 2), 10, BOOK);
  assert.deepEqual(u, { kind: 'few', games: 2 });
  assert.equal(U.usualSentence(u, CHAMP), 'Only 2 of your games on Testchamp could be read minute by minute, so this is what you finish most, at any minute.');
});
check('a minute fewer than 3 games lasted to reads the latest minute 3 did, and says so', () => {
  const u = U.usualAtMinute(SHOP, 45, BOOK);
  assert.equal(u.minute, 30);
  assert.equal(u.asked, 45);
  assert.match(U.usualSentence(u, CHAMP), /^Fewer than 3 of your games lasted to 45:00, so this is what you held at 30:00\. At 30:00 on Testchamp you usually held these 3 items \(3 of 4 games still going\), on about 12,500 gold; your usual level then was 16\.$/);
});

console.log(`${passed} passed`);
