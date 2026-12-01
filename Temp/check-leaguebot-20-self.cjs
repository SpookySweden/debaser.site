/*
 * LEAGUEBOT 20, the parts that need only the games LEAGUEBOT already loads (SPEC-leaguebot-20.md, features 13, 18, 20), offline, against numbers worked out by hand. No real person's name or Riot ID: the games are made here.
 *   npx tsc app/lib/leaguebot/notebook/notes.ts app/lib/leaguebot/improve/goals.ts app/lib/leaguebot/improve/bests.ts --rootDir app/lib --outDir Temp/leaguebot-20-self-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule --strict
 *   node Temp/check-leaguebot-20-self.cjs
 *
 * - 13 MATCHUP NOTEBOOK: a note survives a reload; one a champion; trimmed to 280; a corrupt stored value and a bad entry
 *   are dropped; the mock site has its own; remove; copy all as text
 * - 18 GOALS: a game ticks or doesn't only if it was played after the goal was set; the run; the text bar and its words;
 *   kind words; three at most; a corrupt stored value dropped; a game with no number is neither
 * - 20 TODAY, AND PERSONAL BESTS: today's games one line each; the day's LP change; records per champion; NEW BEST only
 *   when the newest game holds the record outright with three games behind it; CS at 10 and gold at 15 from opened games
 */
const assert = require('node:assert/strict');
const path = require('node:path');

const out = path.join(__dirname, 'leaguebot-20-self-out', 'leaguebot');
const N = require(path.join(out, 'notebook', 'notes.js'));
const G = require(path.join(out, 'improve', 'goals.js'));
const B = require(path.join(out, 'improve', 'bests.js'));

let passed = 0;
const check = (label, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${label}`);
};

const HOUR = 3600 * 1000;
const T0 = Date.UTC(2026, 10, 20, 12);
let serial = 0;
/** A made-up game. `ago`: hours before T0. */
const game = (ago, over = {}) => ({
  id: `G${++serial}`, version: '16_23', at: T0 - ago * HOUR, durationSec: 1800, win: true, championId: 103, lane: 'MID',
  kills: 8, deaths: 3, assists: 10, cs: 210, gold: 12000, damage: 24000, vision: 30, killParticipation: 60,
  items: [], spells: [], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [], ...over,
});
const WIN = {};
const LOSS = { win: false, kills: 4, deaths: 6, assists: 5, cs: 180, gold: 10500, damage: 18000, killParticipation: 50 };
const NAMES = { 103: 'Ahri', 89: 'Leona', 238: 'Zed' };
const nameOf = (id) => NAMES[id] ?? `Champion ${id}`;
const memory = () => {
  const kept = new Map();
  return { getItem: (k) => (kept.has(k) ? kept.get(k) : null), setItem: (k, v) => void kept.set(k, String(v)), removeItem: (k) => void kept.delete(k), kept };
};

// --- 13 MATCHUP NOTEBOOK ---
check('notebook: a note survives a reload; one a champion; newest first; the mock site has its own', () => {
  const storage = memory();
  const book = N.createNotebook(storage, N.notesKey('supabase'));
  assert.equal(book.save(238, '  respect   level 6\n and his   shadow ', 1000), true);
  assert.equal(book.save(89, 'do not walk up at level 2', 2000), true);
  assert.equal(book.save(238, 'respect level 6', 3000), true);
  const again = N.createNotebook(storage, N.notesKey('supabase'));
  assert.deepEqual(again.list(), [{ championId: 238, text: 'respect level 6', savedAt: 3000 }, { championId: 89, text: 'do not walk up at level 2', savedAt: 2000 }]);
  assert.equal(again.get(89).text, 'do not walk up at level 2');
  assert.equal(again.get(103), null);
  assert.deepEqual(N.createNotebook(storage, N.notesKey('mock')).list(), []);
  assert.notEqual(N.notesKey('mock'), N.notesKey('supabase'));
});
check('notebook: spaces tidied, cut at 280 letters, an empty note refused, remove', () => {
  const storage = memory();
  const book = N.createNotebook(storage, 'k');
  assert.equal(N.cleanNote('  a \n\n b  '), 'a b');
  assert.equal(book.save(103, 'x'.repeat(400), 1), true);
  assert.equal(book.get(103).text.length, 280);
  assert.equal(book.save(89, '   ', 2), false);
  assert.equal(book.save(0, 'no champion', 2), false);
  assert.equal(book.remove(89), false);
  assert.equal(book.remove(103), true);
  assert.deepEqual(book.list(), []);
  assert.equal(N.roomLeft('respect level 6'), '265 OF 280 LETTERS LEFT');
  assert.equal(N.roomLeft('x'.repeat(290)), '10 LETTERS OVER: THE END WILL BE CUT OFF');
});
check('notebook: a corrupt stored value is nothing; a bad entry in a good list is dropped', () => {
  const storage = memory();
  for (const bad of ['{not json', '"a string"', '{"championId":103,"text":"an object, not a list"}', 'null', '42']) {
    storage.setItem('k', bad);
    assert.deepEqual(N.createNotebook(storage, 'k').list(), [], bad);
  }
  storage.setItem('k', JSON.stringify([{ championId: 103, text: 'kept', savedAt: 5 }, { championId: 'Zed', text: 'bad id' }, { championId: 89 }, null, 7, { championId: 238, text: 12 }]));
  assert.deepEqual(N.createNotebook(storage, 'k').list(), [{ championId: 103, text: 'kept', savedAt: 5 }]);
});
check('notebook: copy all as text, champions by name', () => {
  const notes = [{ championId: 238, text: 'respect level 6', savedAt: 3 }, { championId: 103, text: 'dodge the charm', savedAt: 1 }];
  assert.equal(N.notesAsText(notes, nameOf), 'MATCHUP NOTEBOOK (2 notes)\nAGAINST AHRI: dodge the charm\nAGAINST ZED: respect level 6');
  assert.equal(N.notesAsText([], nameOf), 'MATCHUP NOTEBOOK: no notes yet.');
});

// --- 18 GOALS ---
// Set at T0 - 4.5 hours: the games 4, 3, 2, 1 and 0 hours ago count (five), the ones before don't.
const SET_AT = T0 - 4.5 * HOUR;
const goalGames = [
  game(0, { deaths: 2 }), game(1, { deaths: 5 }), game(2, { deaths: 7 }), game(3, { deaths: 4 }), game(4, { deaths: 9 }),
  game(5, { deaths: 1 }), game(6, { deaths: 8 }), game(7, { deaths: 3 }),
];
const deathsGoal = { id: 'd', kind: 'deathsMax', target: 5, setAt: SET_AT };

check('goals: only games played after the goal was set count; ticked, not this game, the run, the bar', () => {
  const p = G.goalProgress(deathsGoal, [...goalGames].reverse());
  assert.equal(p.text, '5 deaths or fewer');
  assert.deepEqual(p.games.map((g) => g.ticked), [true, true, false, true, false]);
  assert.deepEqual([p.ticked, p.missed, p.run], [3, 2, 2]);
  assert.equal(p.bar, '[-#-##     ]');
  assert.equal(p.barWords, 'not this game, ticked, not this game, ticked, ticked');
  assert.equal(p.words, 'TICKED LAST GAME · 2 IN A ROW · 3 OF 5 SINCE YOU SET IT');
  // The three games before it was set: 1, 8 and 3 deaths: two would have ticked.
  assert.deepEqual(p.before, { ticked: 2, of: 3 });
});
check('goals: kind words when the last game did not tick it; no game yet says how the games before would have done', () => {
  const missed = G.goalProgress({ ...deathsGoal, target: 1 }, goalGames);
  assert.equal(missed.words, 'NOT THIS GAME · 0 OF 5 SINCE YOU SET IT');
  assert.ok(!/FAIL|BAD|WORSE/.test(missed.words));
  const fresh = G.goalProgress({ ...deathsGoal, setAt: T0 + HOUR }, goalGames);
  assert.equal(fresh.bar, '[          ]');
  assert.equal(fresh.words, 'NO GAME SINCE YOU SET THIS. IN THE 8 GAMES BEFORE, IT WOULD HAVE BEEN TICKED 5 TIMES.');
  assert.equal(G.goalProgress({ ...deathsGoal, setAt: T0 + HOUR }, []).words, 'NO GAME SINCE YOU SET THIS.');
});
check('goals: each kind measures the game; a game with no vision score neither ticks nor misses', () => {
  const g = game(0, { cs: 195, kills: 5, deaths: 4, assists: 9, vision: 45, killParticipation: 55 });
  const value = (kind) => G.goalKind(kind).measure(g);
  // 195 CS in 30 minutes = 6.5; vision 45 / 30 = 1.5; (5 + 9) / 4 = 3.5
  assert.deepEqual([value('deathsMax'), value('csMin'), value('visionMin'), value('kpMin'), value('kdaMin')], [4, 6.5, 1.5, 55, 3.5]);
  assert.equal(G.goalKind('csMin').met(6.5, 6.5), true);
  assert.equal(G.goalKind('csMin').met(6.4, 6.5), false);
  const blind = G.goalProgress({ id: 'v', kind: 'visionMin', target: 1, setAt: 0 }, [game(0, { vision: null }), game(1, { vision: 45 })]);
  assert.deepEqual(blind.games.map((x) => x.ticked), [null, true]);
  assert.deepEqual([blind.ticked, blind.missed, blind.run, blind.bar], [1, 0, 1, '[#?        ]']);
  assert.equal(G.goalProgress(deathsGoal, [game(0, { deaths: 0, durationSec: 200 })]).games.length, 0, 'a remade game is not counted');
});
check('goals: the sentence first', () => {
  const cs = { id: 'c', kind: 'csMin', target: 7, setAt: SET_AT };
  const both = [G.goalProgress(deathsGoal, goalGames), G.goalProgress(cs, goalGames)];
  assert.equal(G.goalsHeadline(both), 'Last game ticked all 2 of your goals.');
  assert.equal(G.goalsHeadline([G.goalProgress(deathsGoal, goalGames), G.goalProgress({ ...cs, target: 9 }, goalGames)]), 'Last game ticked 1 of your 2 goals.');
  assert.equal(G.goalsHeadline([G.goalProgress({ ...cs, target: 9 }, goalGames)]), "Last game didn't tick your goal.", 'one goal, not ticked: never "0 of your 1 goals"');
  assert.equal(G.goalsHeadline([]), 'No goals yet. Set up to 3: each game you play after that ticks them, or doesn\'t.');
  assert.equal(G.goalsHeadline([G.goalProgress({ ...deathsGoal, setAt: T0 + HOUR }, goalGames)]), '1 goal set. Your next game is the first to count.');
});
check('goals: kept in the browser; three at most; the same kind replaces and starts afresh; a corrupt value is nothing', () => {
  const storage = memory();
  const store = G.createGoalStore(storage, G.goalsKey('supabase'));
  assert.equal(store.set('deathsMax', 5, 100), 'set');
  assert.equal(store.set('csMin', 7.26, 200), 'set');
  assert.equal(store.set('kdaMin', 99, 300), 'set');
  assert.equal(store.set('kpMin', 50, 400), 'full');
  assert.equal(store.set('deathsMax', 4, 500), 'set');
  const again = G.createGoalStore(storage, G.goalsKey('supabase')).list();
  assert.deepEqual(again.map((g) => [g.kind, g.target, g.setAt]), [['csMin', 7.5, 200], ['kdaMin', 8, 300], ['deathsMax', 4, 500]]);
  assert.equal(store.remove(again[0].id), true);
  assert.equal(store.list().length, 2);
  assert.deepEqual(G.createGoalStore(storage, G.goalsKey('mock')).list(), []);
  // Each player's goals under their own key: two players looked up in one browser never share them.
  assert.notEqual(G.goalsKey('mock', 'euw:Tin Whistle#OAK'), G.goalsKey('mock', 'euw:Brass Button#ELM'));
  assert.equal(G.goalsKey('mock', 'euw:Tin Whistle#OAK'), G.goalsKey('mock', ' EUW:tin whistle#oak '));
  assert.ok(G.goalsKey('supabase', 'euw:Tin Whistle#OAK').startsWith(`${G.goalsKey('supabase')}:`));
  for (const bad of ['{not json', '"a string"', '{"kind":"csMin"}', 'null']) {
    storage.setItem('k', bad);
    assert.deepEqual(G.createGoalStore(storage, 'k').list(), [], bad);
  }
  storage.setItem('k', JSON.stringify([{ id: 'a', kind: 'csMin', target: 7, setAt: 1 }, { id: 'b', kind: 'wardBefore10', target: 1, setAt: 1 }, { id: 'c', kind: 'csMin', target: 8, setAt: 2 }, { id: 'd', kind: 'kpMin', target: 'lots', setAt: 1 }]));
  assert.deepEqual(G.createGoalStore(storage, 'k').list(), [{ id: 'a', kind: 'csMin', target: 7, setAt: 1 }]);
});

// --- 20 TODAY, AND PERSONAL BESTS ---
const DAY = { start: T0 - 12 * HOUR, end: T0 + 12 * HOUR };
check('today: the day\'s games one line each, newest first; games from other days are not in it', () => {
  const games = [game(1, { kills: 7, deaths: 2, assists: 9, cs: 222, durationSec: 1865 }), game(3, { ...LOSS, championId: 238 }), game(30, WIN), game(2, { durationSec: 120 })];
  const t = B.today(games, DAY, nameOf);
  assert.deepEqual([t.games, t.wins], [2, 1]);
  // 222 CS in 31:05 = 222 / 31.083 = 7.14 -> 7.1
  assert.deepEqual(t.lines.map((l) => l.text), ['WON · AHRI · 7/2/9 · 7.1 CS A MINUTE · 31:05', 'LOST · ZED · 4/6/5 · 6.0 CS A MINUTE · 30:00']);
  assert.equal(t.headline, 'Today: 2 games, 1 won, 1 lost.');
  assert.equal(t.lp, null);
  assert.equal(B.today([game(30, WIN)], DAY, nameOf).headline, 'No ranked game today yet.');
});
check('today: the day\'s LP change from the rank history, with a sign and a word; a rank change in words; nothing when it can\'t say', () => {
  const iso = (ago) => new Date(T0 - ago * HOUR).toISOString();
  const pt = (ago, lp, tier = 'GOLD', division = 2) => ({ at: iso(ago), tier, division, lp });
  assert.equal(B.lpToday([pt(40, 30), pt(20, 41), pt(5, 60), pt(1, 73)], DAY.start, DAY.end), '▲ +32 LP TODAY');
  assert.equal(B.lpToday([pt(20, 41), pt(1, 23)], DAY.start, DAY.end), '▼ -18 LP TODAY');
  assert.equal(B.lpToday([pt(20, 41), pt(1, 41)], DAY.start, DAY.end), '= NO LP CHANGE TODAY');
  assert.equal(B.lpToday([pt(20, 90), pt(1, 12, 'GOLD', 1)], DAY.start, DAY.end), 'RANK CHANGED TODAY: GOLD 2 TO GOLD 1');
  assert.equal(B.lpToday([pt(1, 12)], DAY.start, DAY.end), null);
  assert.equal(B.lpToday([pt(20, 12)], DAY.start, DAY.end), null);
  assert.equal(B.today([game(1)], DAY, nameOf, [pt(20, 41), pt(0.5, 62)]).lp, '▲ +21 LP TODAY');
});
// Ahri: four games. The newest (0 hours ago) has the most kills; an older one has the fewest deaths.
const ahri = [
  game(0, { kills: 14, deaths: 4, cs: 240, gold: 13500 }),
  game(50, { kills: 9, deaths: 1, cs: 255, gold: 13500 }),
  game(60, { kills: 14 - 3, deaths: 5 }),
  game(70, { kills: 6, deaths: 0, durationSec: 900, cs: 120, gold: 6000, damage: 9000, vision: 10 }),
];
check('bests: the record of each kind on a champion, from the game that set it', () => {
  const b = B.bestsFor(103, [...ahri, game(5, { championId: 238, kills: 30 })]);
  const of = (key) => b.bests.find((x) => x.key === key);
  assert.equal(b.games, 4);
  assert.deepEqual([of('kills').text, of('kills').gameId, of('kills').title, of('kills').sample], ['14', ahri[0].id, 'MOST KILLS', 'IN 4 GAMES']);
  // Fewest deaths counts games of 20 minutes or more: the 15-minute game with 0 deaths is out, so it is 1.
  assert.deepEqual([of('deaths').text, of('deaths').gameId, of('deaths').sample], ['1', ahri[1].id, 'IN 3 GAMES']);
  // 255 CS in 30 minutes = 8.5 (the 15-minute game made 8.0)
  assert.deepEqual([of('cs').text, of('cs').gameId], ['8.5', ahri[1].id]);
  // 13,500 gold in 30 minutes = 450, reached first by the older game: the newest only equals it.
  assert.deepEqual([of('gold').text, of('gold').gameId], ['450', ahri[1].id]);
});
check('bests: NEW BEST only when the newest game holds the record outright, with three games behind it', () => {
  const b = B.bestsFor(103, ahri);
  assert.deepEqual(b.bests.filter((x) => x.isNew).map((x) => x.key), ['kills']);
  assert.equal(b.newBests, 1);
  assert.equal(B.bestsFor(103, ahri.slice(0, 2)).newBests, 0, 'two games are too few to call anything new');
  assert.equal(B.bestsHeadline(B.allBests(ahri), nameOf, ahri), 'New best on Ahri in your last game: MOST KILLS (14).');
  // A plain newest game that sets nothing.
  const older = [game(0.5, { kills: 1, deaths: 9, assists: 1, cs: 100, gold: 8000, damage: 10000, vision: 5 }), ...ahri.slice(1)];
  assert.equal(B.bestsHeadline(B.allBests(older), nameOf, older), 'No new best in your last game on Ahri. Your records on 1 champion are below.');
  assert.equal(B.bestsHeadline([], nameOf, []), 'No games read yet: your records appear once your games are loaded.');
});
check('bests: every champion played, most games first; a remade game sets no record', () => {
  const all = B.allBests([...ahri, game(5, { championId: 238, kills: 30 }), game(6, { championId: 238, kills: 99, durationSec: 100 })]);
  assert.deepEqual(all.map((c) => [c.championId, c.games]), [[103, 4], [238, 1]]);
  assert.equal(all[1].bests.find((x) => x.key === 'kills').text, '30');
  assert.equal(all[1].newBests, 0);
});
check('bests: most CS at 10 and most gold at 15, from the games opened minute by minute', () => {
  const frames = (cs10, gold15, last) => Array.from({ length: last + 1 }, (_, minute) => ({ minute, gold: [minute === 15 ? gold15 : minute * 400, 0], cs: [minute === 10 ? cs10 : minute * 7, 0], xp: [0, 0] }));
  const opened = [{ id: 'A', frames: frames(82, 6100, 30) }, { id: 'B', frames: frames(91, 5800, 12) }, { id: 'C', frames: frames(70, 6900, 25) }];
  assert.deepEqual(B.minuteBests(opened), [
    { key: 'csAt10', label: 'CS', title: 'MOST CS AT 10 MINUTES', value: 91, gameId: 'B', sample: 'IN 3 OPENED GAMES' },
    // game B ended at 12 minutes: it has no minute 15
    { key: 'goldAt15', label: 'Gold', title: 'MOST GOLD AT 15 MINUTES', value: 6900, gameId: 'C', sample: 'IN 2 OPENED GAMES' },
  ]);
  assert.deepEqual(B.minuteBests([]), []);
});

console.log(`\n${passed} checks passed`);
