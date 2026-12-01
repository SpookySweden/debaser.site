/*
 * LEAGUEBOT 20, where features 13 and 14 sit on the page (SPEC-leaguebot-20.md, push 4): MET BEFORE as LIVE and REVIEW
 * show it, drawn to markup from made-up games and read. (The arithmetic is Temp/check-leaguebot-20-pair.cjs, each panel
 * alone is Temp/check-leaguebot-20-pair-render.cjs and -self-render.cjs, the notebook's place on STATS is
 * Temp/check-leaguebot-render.cjs. A game on LIVE and an opened game in REVIEW need a browser: the drive.)
 *   npx tsc app/components/LeagueMet.tsx app/components/LeagueLive.tsx app/components/LeagueReview.tsx app/components/LeagueDuo.tsx --rootDir app --outDir Temp/leaguebot-20-mount-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule --strict
 *   node Temp/check-leaguebot-20-mount.cjs
 *
 * - MET BEFORE is one block: your record against each ENEMY champion, then the players of this game you have met, both
 *   from the same games (the history the window already holds: nobody is asked)
 * - names and icons come from Riot's data when the window has it; a champion not in it keeps a plain stand-in and no
 *   picture; with no data at all there is no picture anywhere
 * - REVIEW leaves the game being read out of "before"
 * - nothing of it is drawn before there is a game: LIVE with no game and REVIEW's list show no MET BEFORE and no note
 *
 * And feature 16's asking half, COMPARE WITH ANOTHER PLAYER (its place on STATS is Temp/check-leaguebot-render.cjs, the
 * table itself is Temp/check-leaguebot-20-pair-render.cjs):
 * - what is typed is read before anybody is asked: nothing, not a Riot ID, and the player already here are each refused
 *   in words
 * - the other player's games come through ONE look-up; nobody found, no games, the look-up's own refusal and anything
 *   unexpected each end in words, never in a table; the game list is filled out only when the look-up says it is short
 * - before a press: one box, one key, one line of words, no table
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const el = React.createElement;
const root = path.join(__dirname, '..');
const LeagueMet = require('./leaguebot-20-mount-out/components/LeagueMet.js').default;
const LeagueLive = require('./leaguebot-20-mount-out/components/LeagueLive.js').default;
const LeagueReview = require('./leaguebot-20-mount-out/components/LeagueReview.js').default;
const LeagueDuo = require('./leaguebot-20-mount-out/components/LeagueDuo.js').default;
const { readOther, loadOther } = require('./leaguebot-20-mount-out/lib/leaguebot/compare/duo-ask.js');
const { computeStats } = require('./leaguebot-20-mount-out/lib/leaguebot/stats.js');

let passed = 0;
const check = (label, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${label}`);
};
const text = (markup) => markup.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/&#x27;|&apos;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const count = (markup, re) => (markup.match(re) ?? []).length;
const rowOf = (markup, key) => text(new RegExp(`<tr[^>]*data-met-champion="${key}"[^>]*>(.*?)</tr>`).exec(markup)?.[1] ?? '');
const pages = [];
const draw = (node) => {
  const markup = renderToStaticMarkup(node);
  pages.push(markup);
  return markup;
};

// --- made-up people and games (no real name, no real id) ---
const DAY = 24 * 3600 * 1000;
const T0 = Date.UTC(2026, 10, 20, 12);
const ME = { name: 'Tin Whistle', tag: 'OAK' };
const meIn = { championId: 103, name: 'Tin Whistle', tag: 'OAK', lane: 'MID', team: 100 };
const game = (n, days, win, players) => ({
  id: `G${n}`, version: '16_23', at: T0 - days * DAY, durationSec: 1800, win, championId: 103, lane: 'MID',
  kills: 8, deaths: 3, assists: 10, cs: 210, gold: 12000, damage: 24000, vision: 30, killParticipation: 60,
  items: [], spells: [], runes: [], primaryStyle: null, subStyle: null, team: 100, players: [meIn, ...players],
});
const them = (championId, name, tag, team = 200) => ({ championId, name, tag, lane: null, team });
const history = [
  game(1, 1, true, [them(238, 'Moss Kettle', 'TEA1'), them(89, 'Stranger', 'ONE')]),
  game(2, 2, true, [them(238, 'Stranger', 'TWO')]),
  game(3, 3, true, [them(238, 'Stranger', 'TWO')]),
  game(4, 4, true, [them(238, 'Stranger', 'TWO')]),
  game(5, 5, false, [them(238, 'Stranger', 'TWO'), them(89, 'Stranger', 'ONE')]),
  game(6, 6, false, [them(238, 'Stranger', 'TWO')]),
  game(7, 7, true, [them(22, 'Moss Kettle', 'TEA1', 100)]),
];
// The game being looked at: he is on team 100 with Ashe; Zed, Leona and Garen are against him.
const players = [{ ...meIn }, them(22, 'Quiet Harbour', 'SEA', 100), them(238, 'Moss Kettle', 'TEA1'), them(89, 'Paper Lantern', 'OWL'), them(86, 'Low Tide', 'EBB')];
const icon = (name) => `https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/${name}.png`;
const data = {
  patch: '16.23.1',
  champions: new Map([[103, { name: 'Ahri', alias: 'Ahri', icon: icon('Ahri') }], [238, { name: 'Zed', alias: 'Zed', icon: icon('Zed') }], [89, { name: 'Leona', alias: 'Leona', icon: icon('Leona') }]]),
  items: new Map(), spells: new Map(), runes: new Map(),
};
const props = { history, me: ME, players, myTeam: 100, data };

check('MET BEFORE is one block: the champions, then the players, each with its one sentence first', () => {
  const page = draw(el(LeagueMet, props));
  assert.equal(count(page, /data-leaguebot-met=/g), 1);
  assert.equal(count(page, /data-met-champions=/g), 1);
  assert.equal(count(page, /data-met-players=/g), 1);
  assert.ok(page.indexOf('data-met-champions=') < page.indexOf('data-met-players='), 'the champions come first');
  assert.equal(count(page, /data-met-headline=/g), 2, 'one sentence each');
  assert.match(text(page), /^You have played against 2 of these 3 champions in your last 7 games\./);
  assert.match(text(page), /1 player in this game was in your last 7 games\./);
});

check('both read the SAME games: the enemy champions of this game only, and the player met with and against', () => {
  const page = draw(el(LeagueMet, props));
  assert.equal(count(page, /data-met-champion="/g), 3, 'Zed, Leona and Garen: not his own team');
  assert.equal(rowOf(page, 238), 'ZED 6 ▲ 4 WINS, 2 LOSSES · 67% WON');
  assert.equal(rowOf(page, 89), 'LEONA 2 FEW GAMES · 1 WIN, 1 LOSS');
  assert.equal(count(page, /data-met-player="/g), 1);
  assert.match(text(page), /Moss Kettle#TEA1 \(Zed\): WITH YOU 1 GAME \(YOU WON 1, LOST 0\) · AGAINST YOU 1 GAME \(YOU WON 1, LOST 0\)/);
});

check("names and icons from Riot's data; a champion not in it keeps a stand-in and no picture; no data, no picture", () => {
  const page = draw(el(LeagueMet, props));
  assert.equal(rowOf(page, 86), 'CHAMPION 86 0 NOT MET');
  const imgs = page.match(/<img[^>]*>/g) ?? [];
  assert.ok(imgs.length >= 2, 'Zed and Leona wear their icon');
  for (const img of imgs) assert.match(img, /src="https:\/\/ddragon\.leagueoflegends\.com\/cdn\/16\.23\.1\/img\/champion\/(Zed|Leona|Ahri)\.png"/);
  const bare = draw(el(LeagueMet, { ...props, data: null }));
  assert.equal(count(bare, /<img/g), 0);
  assert.equal(rowOf(bare, 238), 'CHAMPION 238 6 ▲ 4 WINS, 2 LOSSES · 67% WON');
});

check('REVIEW: the game being read is not "before"', () => {
  const page = draw(el(LeagueMet, { ...props, exceptGameId: 'G1' }));
  assert.match(text(page), /^You have played against 2 of these 3 champions in your last 6 games\./);
  assert.equal(rowOf(page, 238), 'ZED 5 ▲ 3 WINS, 2 LOSSES · 60% WON');
  assert.equal(rowOf(page, 89), 'LEONA 1 FEW GAMES · 0 WINS, 1 LOSS');
  assert.match(text(page), /Moss Kettle#TEA1 \(Zed\): WITH YOU 1 GAME \(YOU WON 1, LOST 0\) · LAST TIME/, 'the game against him was the one being read');
});

check('no games read: the two sentences and no table, no list', () => {
  const page = draw(el(LeagueMet, { ...props, history: [] }));
  assert.equal(count(page, /data-met-headline=/g), 2);
  assert.equal(count(page, /data-met-table=|data-met-list=/g), 0);
});

check('nothing before there is a game: LIVE with no game and the list in REVIEW show no MET BEFORE and no note', () => {
  const matches = JSON.parse(fs.readFileSync(path.join(root, 'app/lib/leaguebot/fixtures/player-matches.json'), 'utf8'));
  const who = { name: 'MOCK PLAYER', tag: 'EUW' };
  const live = draw(el(LeagueLive, { id: who, region: 'EUW', data, matches }));
  assert.match(text(live), /NOT IN A GAME RIGHT NOW/);
  assert.ok(!/data-leaguebot-met|data-note=|MET BEFORE/.test(live));
  const review = draw(el(LeagueReview, { id: who, region: 'EUW', matches, matchesSource: 'U.GG', data }));
  assert.ok(!/data-leaguebot-met|data-note=|MET BEFORE/.test(review));
});

// --- feature 16: COMPARE WITH ANOTHER PLAYER ---
const OTHER = { name: 'Brass Button', tag: 'ELM' };

check('COMPARE reads what is typed before anybody is asked: three refusals in words, then the Riot ID', () => {
  assert.deepEqual(readOther('   ', ME), { ok: false, said: 'TYPE A RIOT ID FIRST: NAME#TAG.' });
  assert.deepEqual(readOther('Brass Button', ME), { ok: false, said: 'THAT IS NOT A RIOT ID. IT LOOKS LIKE NAME#TAG.' });
  assert.deepEqual(readOther('tin whistle#oak', ME), { ok: false, said: 'THAT IS THE PLAYER ALREADY HERE. TYPE SOMEBODY ELSE.' });
  assert.deepEqual(readOther(' Brass Button#ELM ', ME), { ok: true, id: OTHER });
});

check('COMPARE before a press: one box, one key, one line of words, and no table', () => {
  const page = draw(el(LeagueDuo, { me: ME, region: 'EUW', stats: computeStats(history), nameOf: (id) => `Champion ${id}` }));
  assert.equal(count(page, /<input[^>]*data-duo-id=/g), 1);
  assert.match(page, /<input[^>]*placeholder="Name#TAG"/, 'the box shows the shape of a Riot ID, nobody real');
  assert.equal(count(page, /<button[^>]*data-duo-compare=/g), 1);
  assert.match(text(page), /THE OTHER PLAYER'S RIOT ID \(EUW\)/, 'the box says which server is asked');
  assert.match(text(/<p[^>]*role="status"[^>]*>(.*?)<\/p>/.exec(page)[1]), /^TYPE ANOTHER PLAYER'S RIOT ID AND PRESS COMPARE\. .* ASKED FOR ONCE, ON THAT PRESS, AND KEPT NOWHERE\.$/);
  assert.ok(!/<table|data-two-players/.test(page), 'nothing is set side by side before a press');
});

check('every page: no drawing by code, every key a real button', () => {
  assert.ok(pages.length >= 8);
  for (const page of pages) {
    assert.ok(!/<svg|<canvas|style="|<path|background-image/.test(page), 'no drawing by code');
    assert.ok(!/(text|bg|w|h|p|m)-\[[^\]]+\]/.test(page), 'no bracketed sizes');
    for (const key of page.match(/<button[^>]*>/g) ?? []) assert.match(key, /type="button"/);
  }
});

// The asking itself, with a pretend look-up (nobody is asked by a check).
const answerOf = (matches, notFound = false) => ({ profile: null, profileSource: null, matches, matchesSource: 'U.GG', notFound, notes: [], uggTrouble: null });
const depsOf = (over) => {
  const calls = { lookUp: [], fill: 0 };
  const deps = {
    lookUp: async (id, region) => {
      calls.lookUp.push(`${region}:${id.name}#${id.tag}`);
      return answerOf(history);
    },
    wantsFill: () => false,
    fill: async (answer) => {
      calls.fill += 1;
      return answer;
    },
    ...over,
  };
  return { deps, calls };
};
const later = async (label, fn) => {
  await fn();
  passed += 1;
  console.log(`ok - ${label}`);
};

(async () => {
  await later('COMPARE asks ONCE, on the server it was given, and gives back the label, the games and their numbers', async () => {
    const { deps, calls } = depsOf({});
    const loaded = await loadOther(OTHER, 'EUW', deps);
    assert.deepEqual(calls, { lookUp: ['EUW:Brass Button#ELM'], fill: 0 }, 'one look-up, and no filling when it is not wanted');
    assert.equal(loaded.ok, true);
    assert.equal(loaded.label, 'Brass Button#ELM');
    assert.equal(loaded.games, 7);
    assert.equal(loaded.stats.all.games, 7);
    assert.equal(loaded.stats.all.wins, 5);
  });

  await later('COMPARE: nobody found, no games, the look-up turning it away and anything unexpected each end in words', async () => {
    const nobody = await loadOther(OTHER, 'EUW', depsOf({ lookUp: async () => answerOf(null, true) }).deps);
    assert.deepEqual(nobody, { ok: false, said: 'NOBODY CALLED Brass Button#ELM PLAYS ON EUW. CHECK THE SPELLING AND THE TAG AFTER THE #.' });
    for (const empty of [[], null]) {
      const none = await loadOther(OTHER, 'EUW', depsOf({ lookUp: async () => answerOf(empty) }).deps);
      assert.deepEqual(none, { ok: false, said: 'Brass Button#ELM HAS NO RANKED SOLO GAMES TO SET BESIDE YOURS.' });
    }
    const refusal = Object.assign(new Error('Too many look-ups. Try again in a minute.'), { name: 'LookupError' });
    const refused = await loadOther(OTHER, 'EUW', depsOf({ lookUp: async () => Promise.reject(refusal) }).deps);
    assert.deepEqual(refused, { ok: false, said: 'Too many look-ups. Try again in a minute.' }, "the look-up's own words are passed on");
    const broke = await loadOther(OTHER, 'EUW', depsOf({ lookUp: async () => Promise.reject(new TypeError('x is undefined')) }).deps);
    assert.deepEqual(broke, { ok: false, said: 'Something went wrong. Try again in a minute.' }, 'nothing technical reaches the page');
  });

  await later('COMPARE fills the game list out only when the look-up says it is short; a failed fill keeps what came first', async () => {
    const short = depsOf({ lookUp: async () => answerOf(history.slice(0, 2)), wantsFill: () => true, fill: async () => answerOf(history) });
    const filled = await loadOther(OTHER, 'EUW', short.deps);
    assert.equal(filled.ok && filled.games, 7, 'the filled list is the one counted');
    const failing = depsOf({ lookUp: async () => answerOf(history.slice(0, 2)), wantsFill: () => true, fill: async () => Promise.reject(new Error('turned away')) });
    const kept = await loadOther(OTHER, 'EUW', failing.deps);
    assert.equal(kept.ok && kept.games, 2, 'the two games that did come are still compared');
  });

  await later("COMPARE's fill is the game list ALONE: the second player's LP over time is never asked for", async () => {
    // The mock site's own answers (no network): a player U.GG turned away, 2 games and no LP points from the server.
    const { fillGames, fillHistory } = require('./leaguebot-20-mount-out/lib/leaguebot/client.js');
    const short = { ...answerOf(history.slice(0, 2)), uggTrouble: 'blocked', profile: { riotId: OTHER, region: 'EUW', ranks: [], pastSeasons: [], lpHistory: [], lpFrom: null } };
    const games = await fillGames(short, OTHER, 'EUW');
    assert.ok(games.matches.length > 2, 'the game list is filled out');
    assert.deepEqual(games.profile.lpHistory, [], 'and LP over time is left as it came');
    assert.equal(games.profile.lpFrom, null);
    const both = await fillHistory(short, OTHER, 'EUW');
    assert.ok(both.profile.lpHistory.length > 0, "the search box's own fill does ask for LP: the two are not the same door");
    const duoSource = fs.readFileSync(path.join(root, 'app/components/LeagueDuo.tsx'), 'utf8');
    assert.ok(/fill: fillGames\b/.test(duoSource) && !/fillHistory/.test(duoSource), 'and COMPARE is wired to the game-list door');
  });

  console.log(`\nLEAGUEBOT 20, MET BEFORE where it sits and COMPARE's asking: ${passed} checks passed`);
})().catch((failure) => {
  console.error(failure);
  process.exit(1);
});
