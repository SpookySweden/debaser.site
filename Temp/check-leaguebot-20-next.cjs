/*
 * LEAGUEBOT 20, features 17 and 19 (SPEC-leaguebot-20.md, push 5): HABITS and ONE THING FOR THE NEXT GAME, offline,
 * against numbers worked out by hand from made-up opened games (Temp/leaguebot-20-next-fixture.cjs: no real person).
 *   npx tsc app/lib/leaguebot/improve/habits.ts app/lib/leaguebot/improve/one-thing.ts app/lib/leaguebot/improve/opened.ts app/lib/leaguebot/improve/goals.ts --rootDir app/lib --outDir Temp/leaguebot-20-next-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict
 *   node Temp/check-leaguebot-20-next.cjs
 *
 * - 17 HABITS: when he dies most (five-minute bands), where (in words), deaths with over 1,000 gold unspent, his usual
 *   first ward, first trip back and CS at 10, each with what it rests on; the newest game against the usual with a sign
 *   AND a word; FEW GAMES under five whole games (no sign, nothing stands out); the one habit that stands out by the
 *   fixed rule (largest share past both floors; a late first ward; else nothing); no item prices says so; a game with
 *   no whole-game data is not counted for deaths; a game handed in twice counts once
 * - 19 ONE THING: his own goal first (three counted games, the newest not ticked, under half ticked; the least ticked of
 *   several); else the habit that stands out; ONE sentence with its numbers; nothing when the numbers are thin; after
 *   the next game, whether it happened, read from the FIRST real game after it was kept; a habit needs that game opened;
 *   kept in the browser for that player only; a corrupt stored value is nothing
 * - the opened games are read back from the browser's review store with each game's time, and nobody is asked
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const F = require('./leaguebot-20-next-fixture.cjs');

const out = path.join(__dirname, 'leaguebot-20-next-out', 'leaguebot');
const H = require(path.join(out, 'improve', 'habits.js'));
const O = require(path.join(out, 'improve', 'one-thing.js'));
const G = require(path.join(out, 'improve', 'goals.js'));
const P = require(path.join(out, 'improve', 'opened.js'));
const R = require(path.join(out, 'review-store.js'));

let passed = 0;
const check = (label, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${label}`);
};
const { DAY, T0, J, book, six } = F;
const row = (result, key) => result.rows.find((r) => r.key === key);
const cells = (r) => [r.usual, r.basis, r.last, r.word];

// --- 17 HABITS ---
const usual = H.habits(six, book);

check('17: six whole games, 17 deaths; when and where he dies most, each with what it rests on and the newest game beside it', () => {
  assert.deepEqual([usual.games, usual.wholeGames, usual.few, usual.deaths], [6, 6, false, 17]);
  assert.deepEqual(cells(row(usual, 'deathBand')), ['10:00 TO 15:00', '7 OF 17 DEATHS (41%)', '1 DEATH THEN', '= SAME AS USUAL']);
  assert.deepEqual(cells(row(usual, 'deathPlace')), ['THEIR BOTTOM-SIDE JUNGLE', '7 OF 17 DEATHS (41%)', '2 DEATHS THERE', '▲ +0.8 MORE THAN USUAL']);
  assert.deepEqual(usual.bands.map((b) => `${b.words} · ${b.deaths}`), ['0:00 TO 5:00 · 0', '5:00 TO 10:00 · 3', '10:00 TO 15:00 · 7', '15:00 TO 20:00 · 3', '20:00 TO 25:00 · 1', '25:00 TO 30:00 · 1', '30:00 TO 35:00 · 2']);
});

check('17: deaths with over 1,000 gold unspent, from the pocket main works out (gold earned less what the items cost)', () => {
  assert.deepEqual(cells(row(usual, 'unspent')), ['47%', '8 OF 17 DEATHS (47%)', '2 DEATHS', '▲ +0.7 MORE THAN USUAL']);
  assert.equal(row(usual, 'unspent').title, 'DEATHS WITH OVER 1,000 GOLD UNSPENT (ABOUT)');
  const g1 = H.gameHabits(six[0], book);
  assert.deepEqual(g1.deaths.map((d) => [d.atSec, d.band, d.place, d.pocket]), [[420, 1, 'their bottom-side jungle', 1500], [780, 2, 'their bottom-side jungle', 1500], [1500, 5, 'mid lane, your side', 200]]);
  assert.equal(H.unspentDeaths(g1), 2);
});

check('17: the usual first ward, first trip back and CS at 10; EARLIER / LATER / MORE in words with the sign', () => {
  // First wards 1:35, 2:30, 2:00, none, 3:20, 2:10: the median of five is 2:10. His own cleared ward and the enemy's ward are not his placements.
  assert.deepEqual(cells(row(usual, 'firstWard')), ['2:10', 'MEDIAN OF 5 GAMES · NO WARD IN 1', '1:35', '▼ -0:35 EARLIER THAN USUAL']);
  // First backs 5:30, 5:00, 4:30, 5:00, 6:00, 4:00: the median is 5:00. The start item at 0:10 is not a trip back.
  assert.deepEqual(cells(row(usual, 'firstBack')), ['5:00', 'MEDIAN OF 6 GAMES', '5:30', '▲ +0:30 LATER THAN USUAL']);
  // CS at 10: 70, 62, 60, 64, 58, 64: 63 on average.
  assert.deepEqual(cells(row(usual, 'csAt10')), ['63', 'AVERAGE OF 6 GAMES', '70', '▲ +7 MORE THAN USUAL']);
  assert.deepEqual(usual.rows.map((r) => r.key), ['deathBand', 'deathPlace', 'unspent', 'firstWard', 'firstBack', 'csAt10']);
});

check('17: the one habit that stands out is the largest share past both floors, said in one sentence first', () => {
  assert.deepEqual(usual.standout, { key: 'unspent', count: 8, of: 17 });
  assert.equal(usual.headline, 'The habit that stands out: in 8 of your 17 deaths (47%) you were carrying over 1,000 gold, about, over your last 6 opened games.');
  assert.deepEqual(usual.rows.filter((r) => r.stands).map((r) => r.key), ['unspent']);
});

check('17: without item prices the unspent row says so, and the next largest share stands out (a tie goes to WHEN before WHERE)', () => {
  const bare = H.habits(six, null);
  assert.deepEqual(cells(row(bare, 'unspent')), ['-', 'NO ITEM PRICES YET', '-', 'NO NUMBER']);
  assert.deepEqual(bare.standout, { key: 'deathBand', band: 2, count: 7, of: 17 });
  assert.equal(bare.headline, 'The habit that stands out: 7 of your 17 deaths (41%) came between 10:00 and 15:00, over your last 6 opened games.');
});

check('17: under five whole games every row is FEW GAMES with no sign, and nothing stands out', () => {
  const few = H.habits(six.slice(0, 4), book);
  assert.deepEqual([few.wholeGames, few.few, few.standout], [4, true, null]);
  assert.equal(few.headline, 'Few games: 4 opened games carry the whole game, and habits need 5.');
  for (const r of few.rows) assert.equal(r.word, 'FEW GAMES', r.key);
  assert.ok(!/[▲▼=]/.test(JSON.stringify(few.rows.map((r) => r.word))));
  assert.equal(row(few, 'deathBand').usual, '10:00 TO 15:00'); // the numbers still stand, unsigned
  assert.equal(H.habits([], book).headline, 'No opened games yet: each game you open in REVIEW is read here for your habits.');
});

check('17: a game with no whole-game data is not read for deaths or wards; a game handed in twice counts once', () => {
  const thin = { at: T0 - 0.5 * DAY, review: F.review('G0', { whole: false, backs: [200], cs10: 80 }) };
  const r = H.habits([thin, ...six, six[2]], book);
  assert.deepEqual([r.games, r.wholeGames, r.deaths], [7, 6, 17]);
  // The newest game is the thin one: it has a first back and CS at 10, and no deaths to set against the usual.
  assert.deepEqual([row(r, 'firstBack').last, row(r, 'csAt10').last, row(r, 'deathBand').last, row(r, 'deathBand').word], ['3:20', '80', '-', 'NO NUMBER']);
});

check('17: nothing stands out says so; a late usual first ward stands out when no count does; one place can', () => {
  const calm = H.habits(F.plainSix(), book);
  assert.deepEqual([calm.standout, calm.headline], [null, 'Nothing stands out over your last 6 opened games.']);
  const late = H.habits(F.plainSix({ wards: [240] }), book);
  assert.deepEqual(late.standout, { key: 'firstWard', sec: 240, games: 6 });
  assert.equal(late.headline, 'The habit that stands out: your first ward usually goes down at 4:00, over your last 6 opened games.');
  const there = H.habits(F.plainSix((i) => ({ deaths: [[i * 300 + 100, 'P', J]] })), book);
  assert.deepEqual(there.standout, { key: 'deathPlace', place: 'their bottom-side jungle', count: 6, of: 6 });
  assert.equal(there.headline, 'The habit that stands out: 6 of your 6 deaths (100%) were in their bottom-side jungle, over your last 6 opened games.');
});

check('17: no score of ours anywhere', () => {
  assert.ok(!/SCORE|RATING|GRADE|RANKED AS|BETTER PLAYER/i.test(JSON.stringify(usual)));
});

// --- 19 ONE THING ---
const HOUR = 3600 * 1000;
const SET = T0 - 10 * HOUR;
const deathsGoal = { id: 'deathsMax-1', kind: 'deathsMax', target: 5, setAt: SET };
// Four games since the goal was set, newest first: 7, 4, 8 and 9 deaths. Ticked once.
const since = [F.match('A4', T0 - 1 * HOUR, { deaths: 7 }), F.match('A3', T0 - 2 * HOUR, { deaths: 4 }), F.match('A2', T0 - 3 * HOUR, { deaths: 8 }), F.match('A1', T0 - 4 * HOUR, { deaths: 9 })];
const progress = (goal, games) => G.goalProgress(goal, games);

check('19: his own goal comes first, in ONE sentence with the numbers it rests on', () => {
  const thing = O.pickThing([progress(deathsGoal, since)], usual);
  assert.deepEqual([thing.from, thing.kind, thing.target], ['goal', 'deathsMax', 5]);
  assert.equal(thing.sentence, 'Next game, go for your own goal, 5 deaths or fewer: it was ticked in 1 of the 4 games since you set it.');
  assert.equal(thing.sentence.split(/[.!?](\s|$)/).filter((s) => s && s.trim()).length, 1, 'one sentence');
});

check('19: a goal with under three games, ticked last game, or ticked half the time is not picked: the habit is', () => {
  const habit = 'Next game, go back and spend before a fight when you hold over 1,000 gold: in 8 of your 17 deaths over your last 6 opened games you were carrying that much, about.';
  assert.equal(O.pickThing([progress(deathsGoal, since.slice(0, 2))], usual).sentence, habit);
  // Two games, NEITHER ticked (7 and 8 deaths): only the floor of three games keeps this goal from being picked.
  assert.equal(O.pickThing([progress(deathsGoal, [since[0], since[2]])], usual).sentence, habit, 'two games are too few to pick a goal from');
  assert.equal(O.pickThing([progress(deathsGoal, since.slice(1))], usual).sentence, habit); // the newest (4 deaths) ticked it
  assert.equal(O.pickThing([progress({ ...deathsGoal, target: 7 }, [F.match('B1', T0 - HOUR, { deaths: 8 }), ...since.slice(0, 3)])], usual).sentence, habit); // 7, 4 tick; 8, 8 don't: half
  assert.equal(O.pickThing([], usual).sentence, habit);
  assert.deepEqual([O.pickThing([], usual).from, O.pickThing([], usual).key], ['habit', 'unspent']);
});

check('19: of several goals the one ticked least often; a tie goes to the one set first', () => {
  const kda = { id: 'kdaMin-1', kind: 'kdaMin', target: 8, setAt: SET + 1 }; // never ticked (KDA 6 or less in every game)
  assert.equal(O.pickThing([progress(deathsGoal, since), progress(kda, since)], usual).kind, 'kdaMin');
  const cs = { id: 'csMin-1', kind: 'csMin', target: 10, setAt: SET - 1 }; // never ticked either, set earlier
  assert.equal(O.pickThing([progress(kda, since), progress(cs, since)], usual).kind, 'csMin');
});

check('19: each habit has its own one sentence', () => {
  assert.equal(O.pickThing([], H.habits(six, null)).sentence, 'Next game, take extra care from 10:00 to 15:00: 7 of your 17 deaths over your last 6 opened games came then.');
  assert.equal(O.pickThing([], H.habits(F.plainSix({ wards: [240] }), book)).sentence, 'Next game, place your first ward before 3:00: it usually goes down at 4:00 over your last 6 opened games.');
  assert.equal(O.pickThing([], H.habits(F.plainSix((i) => ({ deaths: [[i * 300 + 100, 'P', J]] })), book)).sentence, 'Next game, take extra care in their bottom-side jungle: 6 of your 6 deaths over your last 6 opened games were there.');
});

check('19: when the numbers are thin it says nothing', () => {
  assert.equal(O.pickThing([], H.habits(six.slice(0, 4), book)), null);
  assert.equal(O.pickThing([], H.habits(F.plainSix(), book)), null);
  assert.equal(O.pickThing([], null), null);
  assert.equal(O.pickThing([progress(deathsGoal, since.slice(0, 2))], null), null);
});

const kept = (thing, setAt = T0) => ({ who: 'euw:Tin Whistle#OAK', setAt, thing });
const goalThing = O.pickThing([progress(deathsGoal, since)], usual);

check('19: after the next game, whether it happened: the FIRST real game after it was kept, with its number', () => {
  assert.deepEqual(O.thingVerdict(kept(goalThing), since, [], book), { state: 'waiting', gameId: null, text: 'KEPT FOR YOUR NEXT GAME.' });
  const next = F.match('N1', T0 + HOUR, { deaths: 4 });
  assert.deepEqual(O.thingVerdict(kept(goalThing), [next, ...since], [], book), { state: 'happened', gameId: 'N1', text: '# IT HAPPENED: DEATHS 4' });
  // A later game with fewer deaths does not rewrite the next game's answer; a remade game in between is not "the next game".
  const games = [F.match('N3', T0 + 3 * HOUR, { deaths: 1 }), F.match('N2', T0 + 2 * HOUR, { deaths: 7 }), F.match('N0', T0 + HOUR, { deaths: 0, durationSec: 200 }), ...since];
  assert.deepEqual(O.thingVerdict(kept(goalThing), games, [], book), { state: 'not', gameId: 'N2', text: '- NOT THIS GAME: DEATHS 7' });
  const vision = { from: 'goal', kind: 'visionMin', target: 1, sentence: 'x' };
  assert.equal(O.thingVerdict(kept(vision), [F.match('N1', T0 + HOUR, { vision: null })], [], book).state, 'unread');
});

check('19: a habit is read from the next game once it is opened in REVIEW; until then it says so', () => {
  const next = F.match('N1', T0 + HOUR);
  const unspent = O.pickThing([], usual);
  assert.deepEqual(O.thingVerdict(kept(unspent), [next], six, book), { state: 'unread', gameId: 'N1', text: 'OPEN YOUR NEXT GAME IN REVIEW TO SEE WHETHER IT HAPPENED.' });
  const open = (deaths, over = {}) => [{ at: T0 + HOUR, review: F.review('N1', { deaths, ...over }) }, ...six];
  assert.equal(O.thingVerdict(kept(unspent), [next], open([[700, 'P', J]]), book).text, '# IT HAPPENED: NO DEATH WITH OVER 1,000 GOLD UNSPENT');
  assert.equal(O.thingVerdict(kept(unspent), [next], open([[700, 'R', J], [900, 'P', J]]), book).text, '- NOT THIS GAME: 1 DEATH WITH OVER 1,000 GOLD UNSPENT');
  assert.equal(O.thingVerdict(kept(unspent), [next], open([[700, 'R', J]]), null).state, 'unread'); // no item prices: the pocket can't be read
  assert.equal(O.thingVerdict(kept(unspent), [next], open([], { whole: false }), book).state, 'unread');
  const band = O.pickThing([], H.habits(six, null));
  assert.equal(O.thingVerdict(kept(band), [next], open([[700, 'P', J], [880, 'P', J], [1000, 'P', J]]), book).text, '- NOT THIS GAME: 2 DEATHS FROM 10:00 TO 15:00');
  assert.equal(O.thingVerdict(kept(band), [next], open([[1000, 'P', J]]), book).text, '# IT HAPPENED: NO DEATH FROM 10:00 TO 15:00');
  const place = { from: 'habit', key: 'deathPlace', place: 'their bottom-side jungle', sentence: 'x' };
  assert.equal(O.thingVerdict(kept(place), [next], open([[1000, 'P', J]]), book).text, '- NOT THIS GAME: 1 DEATH IN THEIR BOTTOM-SIDE JUNGLE');
  assert.equal(O.thingVerdict(kept(place), [next], open([[1000, 'P', F.M]]), book).text, '# IT HAPPENED: NO DEATH IN THEIR BOTTOM-SIDE JUNGLE');
  const ward = { from: 'habit', key: 'firstWard', sec: 180, sentence: 'x' };
  assert.equal(O.thingVerdict(kept(ward), [next], open([], { wards: [95] }), book).text, '# IT HAPPENED: FIRST WARD AT 1:35');
  assert.equal(O.thingVerdict(kept(ward), [next], open([], { wards: [240] }), book).text, '- NOT THIS GAME: FIRST WARD AT 4:00');
  assert.equal(O.thingVerdict(kept(ward), [next], open([], { wards: [] }), book).text, '- NOT THIS GAME: NO WARD PLACED');
});

check('19: kept in the browser for that player only; a corrupt value is nothing; the mock site has its own', () => {
  const storage = F.memory();
  const store = O.createThingStore(storage, O.thingKey('supabase'));
  assert.equal(store.get('euw:Tin Whistle#OAK'), null);
  assert.equal(store.keep('euw:Tin Whistle#OAK', goalThing, T0), true);
  assert.deepEqual(O.createThingStore(storage, O.thingKey('supabase')).get('euw:Tin Whistle#OAK'), { who: 'euw:Tin Whistle#OAK', setAt: T0, thing: goalThing });
  assert.equal(store.get('euw:Brass Button#ELM'), null);
  assert.equal(O.createThingStore(storage, O.thingKey('mock')).get('euw:Tin Whistle#OAK'), null);
  assert.notEqual(O.thingKey('mock'), O.thingKey('supabase'));
  store.clear();
  assert.equal(store.get('euw:Tin Whistle#OAK'), null);
  for (const bad of ['{not json', '[]', '{"who":"a","setAt":1}', '{"who":"a","setAt":1,"thing":{"from":"goal","kind":"nope","target":5,"sentence":"x"}}', '{"who":"a","setAt":1,"thing":{"from":"habit","key":"deathBand","band":"2","sentence":"x"}}', '{"who":"a","setAt":-1,"thing":{"from":"habit","key":"unspent","sentence":"x"}}']) {
    storage.setItem(O.thingKey('supabase'), bad);
    assert.equal(store.get('a'), null, bad);
  }
  storage.setItem(O.thingKey('supabase'), '{"who":"a","setAt":1,"thing":{"from":"habit","key":"unspent","sentence":"x","extra":"dropped"}}');
  assert.deepEqual(store.get('a'), { who: 'a', setAt: 1, thing: { from: 'habit', key: 'unspent', sentence: 'x' } });
});

// --- the opened games, from the browser's own review store ---
check('opened games: read back from the review store with each game\'s time, newest first; an unopened game is not in the list', () => {
  const storage = F.memory();
  const id = { name: 'Tin Whistle', tag: 'OAK' };
  R.keepReview(storage, R.REVIEWS_KEY, R.reviewKey('euw', 'Tin Whistle', 'OAK', 'G2'), six[1].review);
  R.keepReview(storage, R.REVIEWS_KEY, R.reviewKey('euw', 'Tin Whistle', 'OAK', 'G1'), six[0].review);
  R.keepReview(storage, R.REVIEWS_KEY, R.reviewKey('euw', 'Brass Button', 'ELM', 'G3'), six[2].review);
  const matches = [F.match('G3', T0 - 3 * DAY), F.match('G2', T0 - 2 * DAY), F.match('G1', T0 - 1 * DAY)];
  const got = P.openedGames(storage, 'supabase', 'euw', id, matches);
  assert.deepEqual(got.map((g) => [g.review.id, g.at]), [['G1', T0 - DAY], ['G2', T0 - 2 * DAY]]);
  assert.deepEqual(P.openedGames(storage, 'mock', 'euw', id, matches), []);
  assert.deepEqual(P.openedGames(null, 'supabase', 'euw', id, matches), []);
});

console.log(`${passed} checks passed: LEAGUEBOT 20, features 17 and 19 (habits, one thing for the next game).`);
