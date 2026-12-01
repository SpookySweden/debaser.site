/*
 * LEAGUEBOT 20 on screen, features 14 and 16 (SPEC-leaguebot-20.md, push 4): each panel drawn to markup from made-up
 * games and people, and read. (The arithmetic is Temp/check-leaguebot-20-pair.cjs. Pressing SWAP, changing the list and
 * the keyboard need a real browser: the drive, once the panels are mounted.)
 *   npx tsc app/components/LeagueMetChampions.tsx app/components/LeagueMetPlayers.tsx app/components/LeagueTwoPlayers.tsx app/lib/leaguebot/stats.ts --rootDir app --outDir Temp/leaguebot-20-pair-render-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --strict
 *   node Temp/check-leaguebot-20-pair-render.cjs
 *
 * - 14 the champions: one sentence first; a row an ENEMY champion (never his own team's); the sign with its words; FEW
 *   GAMES with no per cent on screen; NOT MET; Riot's icon only when the window hands an address, and then decorative
 * - 14 the players: one quiet sentence; a line a player met, with and against in words; the note that the match was by
 *   name and tag only when it was; nobody met draws the sentence and no list
 * - 16: one sentence first; ONE table at a time, starting on ALL GAMES, the list offering every shared champion and
 *   lane; both players named in the head; every row a sign with MORE / LESS or = SAME or FEW GAMES in words; stat words
 *   through the one seam; champions only one plays named; the words NOT A RANKING; never BETTER or WORSE
 * - every panel: no drawing by code (no svg, canvas, inline style), every key a real button, every field labelled
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const OUT = path.join(__dirname, 'leaguebot-20-pair-render-out');
const C = (name) => require(path.join(OUT, 'components', `${name}.js`)).default;
const MetChampions = C('LeagueMetChampions');
const MetPlayers = C('LeagueMetPlayers');
const TwoPlayers = C('LeagueTwoPlayers');
const S = require(path.join(OUT, 'lib', 'leaguebot', 'stats.js'));

let passed = 0;
const check = (label, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${label}`);
};
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const count = (markup, re) => (markup.match(re) ?? []).length;
const inside = (markup, attr) => text(new RegExp(`<p[^>]*${attr}[^>]*>(.*?)</p>`).exec(markup)?.[1] ?? '');
const rowOf = (markup, attr, key) => text(new RegExp(`<tr[^>]*${attr}="${key}"[^>]*>(.*?)</tr>`).exec(markup)?.[1] ?? '');
const pages = [];
const draw = (node) => {
  const markup = renderToStaticMarkup(node);
  pages.push(markup);
  return markup;
};

const DAY = 24 * 3600 * 1000;
const T0 = Date.UTC(2026, 10, 20, 12);
const NAMES = { 103: 'Ahri', 89: 'Leona', 238: 'Zed', 86: 'Garen', 22: 'Ashe' };
const nameOf = (id) => NAMES[id] ?? `Champion ${id}`;
const iconOf = (id) => `https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/${id}.png`;

// --- made-up people and games ---
const ME = { name: 'Tin Whistle', tag: 'OAK' };
const meIn = { championId: 103, name: 'Tin Whistle', tag: 'OAK', lane: 'MID', team: 100 };
const game = (n, days, win, players, over = {}) => ({
  id: `G${n}`, version: '16_23', at: T0 - days * DAY, durationSec: 1800, win, championId: 103, lane: 'MID',
  kills: 8, deaths: 3, assists: 10, cs: 210, gold: 12000, damage: 24000, vision: 30, killParticipation: 60,
  items: [], spells: [], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [meIn, ...players], ...over,
});
const them = (championId, name, tag, team = 200, over = {}) => ({ championId, name, tag, lane: null, team, ...over });
const history = [
  game(1, 1, true, [them(238, 'Moss Kettle', 'TEA1'), them(89, 'Stranger', 'ONE')]),
  game(2, 2, true, [them(238, 'Stranger', 'TWO')]),
  game(3, 3, true, [them(238, 'Old Name', 'OLD', 200, { id: 'P-77' })]),
  game(4, 4, true, [them(238, 'Stranger', 'TWO')]),
  game(5, 5, false, [them(238, 'Stranger', 'TWO'), them(89, 'Stranger', 'ONE')]),
  game(6, 6, false, [them(238, 'Stranger', 'TWO')]),
  game(7, 7, true, [them(22, 'Moss Kettle', 'TEA1', 100)]),
];
// The live game: he is on team 100 with Ashe; Zed, Leona and Garen are against him.
const players = [
  { ...meIn },
  them(22, 'Quiet Harbour', 'SEA', 100),
  them(238, 'Moss Kettle', 'TEA1'),
  them(89, 'New Name', 'NEW', 200, { id: 'P-77' }),
  them(86, 'Paper Lantern', 'OWL'),
];

// --- 14, the champions ---
const champs = draw(el(MetChampions, { history, players, myTeam: 100, nameOf, iconOf }));

check('14 champions: one sentence first, then a row an ENEMY champion and none for his own team', () => {
  assert.equal(inside(champs, 'data-met-headline'), 'You have played against 2 of these 3 champions in your last 7 games. Most often Zed: 4 wins, 2 losses in 6 games.');
  assert.ok(champs.indexOf('data-met-headline') < champs.indexOf('<table'));
  assert.deepEqual([...champs.matchAll(/data-met-champion="(\d+)"/g)].map((m) => m[1]), ['238', '89', '86']);
});

check('14 champions: the sign with its words; FEW GAMES and no per cent; NOT MET', () => {
  assert.equal(rowOf(champs, 'data-met-champion', 238), 'ZED 6 ▲ 4 WINS, 2 LOSSES · 67% WON');
  assert.equal(rowOf(champs, 'data-met-champion', 89), 'LEONA 2 FEW GAMES · 1 WIN, 1 LOSS');
  assert.equal(rowOf(champs, 'data-met-champion', 86), 'GAREN 0 NOT MET');
  assert.ok(text(champs).includes('UNDER 5 GAMES THERE IS NO PERCENTAGE'));
});

check("14 champions: Riot's icon only when the window hands an address, decorative beside the name; none drawn without", () => {
  assert.equal(count(champs, /<img /g), 3);
  assert.equal(count(champs, /<img [^>]*alt=""/g), 3);
  assert.ok(champs.includes('src="https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/238.png"'));
  const bare = draw(el(MetChampions, { history, players, myTeam: 100, nameOf }));
  assert.equal(count(bare, /<img /g), 0);
  assert.equal(rowOf(bare, 'data-met-champion', 238), 'ZED 6 ▲ 4 WINS, 2 LOSSES · 67% WON');
});

check('14 champions: no games read draws the sentence and no table', () => {
  const none = draw(el(MetChampions, { history: [], players, myTeam: 100, nameOf }));
  assert.equal(inside(none, 'data-met-headline'), 'No games read yet, so there is no record against these champions.');
  assert.equal(count(none, /<table/g), 0);
});

// --- 14, the players ---
const met = draw(el(MetPlayers, { history, me: ME, players, nameOf, iconOf, now: T0 }));

check('14 players: one quiet sentence, then a line a player met: with and against in words, and the last time', () => {
  assert.equal(inside(met, 'data-met-headline'), '2 players in this game were in your last 7 games.');
  assert.ok(!/<p[^>]*text-heading[^>]*data-met-headline/.test(met), 'the players line is quiet: the small text, not a heading');
  assert.equal(count(met, /<li /g), 2);
  const lines = [...met.matchAll(/<li [^>]*>(.*?)<\/li>/g)].map((m) => text(m[1]));
  assert.deepEqual(lines, [
    'Moss Kettle#TEA1 (Zed): WITH YOU 1 GAME (YOU WON 1, LOST 0) · AGAINST YOU 1 GAME (YOU WON 1, LOST 0) · LAST TIME YESTERDAY: AGAINST YOU ON ZED, YOU WON',
    'New Name#NEW (Leona): AGAINST YOU 1 GAME (YOU WON 1, LOST 0) · LAST TIME 3 DAYS AGO: AGAINST YOU ON ZED, YOU WON',
  ]);
});

check('14 players: how each was matched is marked; the name-and-tag note shows only when a line was matched that way', () => {
  assert.deepEqual([...met.matchAll(/data-met-player="([^"]+)"/g)].map((m) => m[1]), ['riot-id', 'id']);
  assert.ok(inside(met, 'data-met-by').startsWith('MATCHED BY THE WHOLE RIOT ID (NAME AND TAG TOGETHER)'));
  const byId = draw(el(MetPlayers, { history, me: ME, players: [players[3]], nameOf, now: T0 }));
  assert.equal(count(byId, /data-met-by/g), 0);
  assert.equal(count(byId, /<li /g), 1);
});

check('14 players: nobody met draws the sentence and no list; the reviewed game is not "before"', () => {
  const none = draw(el(MetPlayers, { history, me: ME, players: [players[0], players[1], players[4]], nameOf, now: T0 }));
  assert.equal(inside(none, 'data-met-headline'), 'Nobody in this game was in your last 7 games.');
  assert.equal(count(none, /<ul|<li /g), 0);
  const review = draw(el(MetPlayers, { history, me: ME, players: [players[2]], nameOf, exceptGameId: 'G1', now: T0 }));
  assert.ok(text(review).includes('Moss Kettle#TEA1 (Zed): WITH YOU 1 GAME (YOU WON 1, LOST 0) · LAST TIME 7 DAYS AGO: WITH YOU ON ASHE, YOU WON'));
});

// --- 16 TWO PLAYERS SIDE BY SIDE ---
let serial = 0;
const plain = (over = {}) => ({
  id: `S${++serial}`, version: '16_23', at: T0 - serial * 3600000, durationSec: 1800, win: true, championId: 103, lane: 'MID',
  kills: 8, deaths: 3, assists: 10, cs: 210, gold: 12000, damage: 24000, vision: 30, killParticipation: 60,
  items: [], spells: [], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [], ...over,
});
const many = (n, over, wins = n) => Array.from({ length: n }, (_, i) => plain({ ...over, win: i < wins }));
const A = { label: 'Tin Whistle#OAK', stats: S.computeStats([...many(10, {}, 6), ...many(6, { championId: 89, lane: 'SUPPORT' }, 3), ...many(2, { championId: 238 })]) };
const B = { label: 'Brass Button#ELM', stats: S.computeStats([...many(8, { kills: 5, deaths: 6, cs: 180, vision: null }, 4), ...many(3, { championId: 89, lane: 'SUPPORT', vision: null }), ...many(5, { championId: 86, lane: 'TOP', vision: null })]) };
const duo = draw(el(TwoPlayers, { a: A, b: B, nameOf, iconOf }));

check('16: one sentence first, then ONE table, starting on ALL GAMES; the list offers every shared champion and lane', () => {
  assert.equal(inside(duo, 'data-duo-headline'), 'Tin Whistle#OAK (18 games) and Brass Button#ELM (16 games) have 2 champions and 2 lanes in common. Most games on both sides: Ahri, 10 and 8.');
  assert.ok(duo.indexOf('data-duo-headline') < duo.indexOf('<table'));
  assert.equal(count(duo, /<table/g), 1);
  assert.ok(duo.includes('data-duo-table="all"'));
  assert.deepEqual([...duo.matchAll(/<option value="([^"]+)"[^>]*>(.*?)<\/option>/g)].map((m) => [m[1], text(m[2])]), [
    ['all', 'ALL GAMES (18 AND 16)'],
    ['champion:103', 'AHRI (10 AND 8)'],
    ['champion:89', 'LEONA (6 AND 3)'],
    ['lane:MID', 'MID LANE (12 AND 8)'],
    ['lane:SUPPORT', 'SUPPORT LANE (6 AND 3)'],
  ]);
  assert.ok(/<option[^>]*value="all"[^>]*selected/.test(duo));
});

check('16: both players named in the head with their games; every row has both numbers and a sign with a word', () => {
  const head = text(/<thead>(.*?)<\/thead>/.exec(duo)[1]);
  assert.equal(head, 'STAT A: TIN WHISTLE#OAK · 18 GAMES B: BRASS BUTTON#ELM · 16 GAMES A HAS');
  assert.equal(count(duo, /data-duo-row=/g), 10);
  assert.equal(rowOf(duo, 'data-duo-row', 'deaths'), 'DEATHS 3.0 4.5 ▼ -1.5 LESS');
  assert.equal(rowOf(duo, 'data-duo-row', 'vision'), 'VISION A MINUTE 1.00 - NO NUMBER');
  assert.equal(rowOf(duo, 'data-duo-row', 'assists'), 'ASSISTS 10.0 10.0 = SAME');
  for (const m of duo.matchAll(/<td[^>]*data-duo-word[^>]*>(.*?)<\/td>/g)) assert.ok(/^(▲ \+\S+( MIN)? MORE|▼ -\S+( MIN)? LESS|= SAME|NO NUMBER)$/.test(text(m[1])), text(m[1]));
});

check('16: stat words go through the one seam; champions only one plays are named; the words NOT A RANKING', () => {
  // Main's LeagueStat: Riot's icon before kills, KDA, CS, gold and vision; the five Riot has no icon for keep their word alone.
  assert.equal(count(duo, /data-stat-icon="shown"/g), 5);
  assert.match(duo, /<tr[^>]*data-duo-row="kills"[^>]*><th[^>]*><span[^>]*data-stat-icon="shown"[^>]*><img [^>]*kills\.png"[^>]*alt=""/);
  assert.match(duo, /<tr[^>]*data-duo-row="deaths"[^>]*><th[^>]*>DEATHS<\/th>/);
  assert.equal(inside(duo, 'data-duo-only="a"'), 'ONLY TIN WHISTLE#OAK PLAYS: ZED');
  assert.equal(inside(duo, 'data-duo-only="b"'), 'ONLY BRASS BUTTON#ELM PLAYS: GAREN');
  assert.ok(text(duo).includes('NOT A RANKING OF TWO PLAYERS'));
  assert.ok(!/BETTER|WORSE|SCORE|RATING/.test(text(duo)));
});

check('16: a thin side is FEW GAMES on every row with no sign on screen; a side with no games draws the sentence alone', () => {
  const thin = draw(el(TwoPlayers, { a: A, b: { label: 'Thin Ice#ICE', stats: S.computeStats(many(3, { kills: 1 })) }, nameOf }));
  const words = [...thin.matchAll(/<td[^>]*data-duo-word[^>]*>(.*?)<\/td>/g)].map((m) => text(m[1]));
  assert.deepEqual(words, Array(10).fill('FEW GAMES'));
  assert.ok(!/[▲▼]/.test(thin));
  assert.ok(inside(thin, 'data-duo-headline').endsWith('Few games: a side needs 5 before the two are set against each other.'));
  const empty = draw(el(TwoPlayers, { a: A, b: { label: 'Nobody#NIL', stats: S.computeStats([]) }, nameOf }));
  assert.equal(inside(empty, 'data-duo-headline'), 'No games read for Nobody#NIL yet, so there is nothing to set side by side.');
  assert.equal(count(empty, /<table|<select|<button/g), 0);
});

// --- every panel ---
check('every panel: no drawing by code, every key a real button, every field labelled', () => {
  for (const markup of pages) {
    assert.ok(!/<svg|<canvas|style="/.test(markup), 'no svg, canvas or inline style');
    for (const m of markup.matchAll(/<button([^>]*)>/g)) assert.ok(/type="button"/.test(m[1]), `a key without type=button: ${m[0]}`);
    for (const m of markup.matchAll(/<select[^>]*id="([^"]+)"/g)) assert.ok(markup.includes(`for="${m[1]}"`), `a list without a label: ${m[1]}`);
    assert.equal(count(markup, /<select/g), count(markup, /<select[^>]*id="/g));
    for (const m of markup.matchAll(/<img ([^>]*)>/g)) assert.ok(/src="https:\/\/(ddragon\.leagueoflegends\.com|raw\.communitydragon\.org)\//.test(m[1]), `a picture not from Riot's own server: ${m[0]}`);
  }
});

console.log(`${passed} checks passed: LEAGUEBOT 20 on screen, features 14 and 16.`);
