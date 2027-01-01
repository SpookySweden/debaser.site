/**
 * Series play on (SPEC-stream-series.md, 2027-01-01): a KINO season or whole series as one block, and the next episode by itself.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/watch/series.ts app/lib/web/embed-time.ts app/lib/web/tmdb.ts app/lib/watch/own-screen.ts app/lib/watch/rules.ts app/lib/watch/links.ts app/lib/ui/floating-player.ts app/lib/web/server-picks.ts --rootDir app/lib --outDir Temp/series-play-on-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop
 *
 * The player messages below are the ones VidLink and VidSrc really sent, in a real browser, on 2027-01-01.
 */
const assert = require('node:assert/strict');

const series = require('./series-play-on-out/watch/series.js');
const time = require('./series-play-on-out/web/embed-time.js');
const { toDetails } = require('./series-play-on-out/web/tmdb.js');
const { floatingForLink } = require('./series-play-on-out/watch/own-screen.js');
const { queueRefusal } = require('./series-play-on-out/watch/links.js');
const { takesOrders } = require('./series-play-on-out/ui/floating-player.js');
const { upcoming } = require('./series-play-on-out/watch/rules.js');
const picks = require('./series-play-on-out/web/server-picks.js');

let claims = 0;
const claim = (what, test) => {
  test();
  claims += 1;
  console.log(`ok  ${what}`);
};

const SEASONS = [
  { season: 0, episodes: 4 },
  { season: 1, episodes: 2 },
  { season: 2, episodes: 3 },
  { season: 3, episodes: 5 },
];
const name = (e) => `S${e.season}E${e.episode}`;

claim('a season is its episodes only', () => assert.deepEqual(series.showEpisodes(SEASONS, undefined, 2).map(name), ['S2E1', 'S2E2', 'S2E3']));
claim('the whole series runs over the seasons, specials left out', () => assert.deepEqual(series.showEpisodes(SEASONS, [3, 5]).map(name).slice(0, 4), ['S1E1', 'S1E2', 'S2E1', 'S2E2']));
claim('nothing after the last episode shown', () => assert.deepEqual(series.showEpisodes(SEASONS, [2, 2]).map(name), ['S1E1', 'S1E2', 'S2E1', 'S2E2']));

claim('the specials come only when picked', () => {
  assert.deepEqual(series.showEpisodes(SEASONS, undefined, 0).map(name), ['S0E1', 'S0E2', 'S0E3', 'S0E4']);
  assert.equal(series.showEpisodes(SEASONS, [3, 5]).some((e) => e.season === 0), false);
});

// A media server's show: ALL, or only the picked season.
const held = { type: 'tv', tmdbId: 7, copies: [{ server: 'alpha', episodes: [[0, 1], [2, 1], [1, 2], [1, 1]] }] };
const pairs = (pick) => picks.allEpisodes(held, 'alpha', pick).map(([s, e]) => `${s}.${e}`);
claim('a server: THE SEASON is that season, ALL leaves the specials out', () => {
  assert.deepEqual(pairs({ all: 'season', season: 1 }), ['1.1', '1.2']);
  assert.deepEqual(pairs({ all: 'season', season: 0 }), ['0.1']);
  assert.deepEqual(pairs({ all: true, season: 1 }), ['1.1', '1.2', '2.1']);
  assert.equal(picks.pickedLine(held, { all: 'season', season: 1, whole: false }, 'alpha'), 'SEASON 1: 2 EPISODES');
});

claim('TMDB answers keep the last episode shown', () => assert.deepEqual(toDetails({ name: 'X', last_episode_to_air: { season_number: 3, episode_number: 4 } }, 'tv').lastAired, [3, 4]));

const links = series.kinoSeriesLinks('vidlink', 1396, series.showEpisodes(SEASONS, [2, 3]));
claim('each episode is a link a queue takes', () => {
  assert.equal(links.length, 5);
  assert.equal(links[2].url, 'https://vidlink.pro/tv/1396/2/1');
  assert.equal(links[2].title, 'S2E1');
  for (const source of ['vidlink', 'vidsrc', 'nontongo']) for (const link of series.kinoSeriesLinks(source, 1396, [{ season: 1, episode: 1 }])) assert.equal(queueRefusal(link), null);
});

// One block in a queue, as `addSeriesToQueue` writes it: one place, one series id, numbered.
const queue = links.map((link, index) => ({ id: `e${index}`, roomId: 'r', position: 1, inQueue: true, mediaItemId: null, link, series: { id: 'S', title: 'X', episode: index + 1 }, addedBy: 'me', addedAt: '2027-01-01T00:00:00.000Z', playedAt: null, playIndex: null }));
claim('the block plays in order, over the end of a season', () => {
  const order = upcoming([...queue].reverse()).map((entry) => entry.link.title);
  assert.deepEqual(order, ['S1E1', 'S1E2', 'S2E1', 'S2E2', 'S2E3']);
});

const vidlink = (currentTime, duration) => JSON.stringify({ type: 'PLAYER_EVENT', data: { event: 'timeupdate', currentTime, duration, mtmdbId: 1396, mediaType: 'tv', season: '1', episode: '1' } });
const vidsrc = (player_status, player_progress, player_duration) => ({ type: 'PLAYER_EVENT', data: { player_info: { tmdb: '1396', season: 1, episode: 1 }, player_status, player_progress, player_duration } });

claim('VidLink: its time reaching its length is the end (it says no "ended")', () => {
  assert.equal(time.readTimeMessage('vidlink', vidlink(3500.12, 3500.338503)), 'ended');
  assert.deepEqual(time.readTimeMessage('vidlink', vidlink(3486.15, 3500.338503)), { seconds: 3486.15 });
});
claim('VidSrc: "completed" is the end, playing near it is not', () => {
  assert.equal(time.readTimeMessage('vidsrc', vidsrc('completed', 3479.9, 3480)), 'ended');
  assert.deepEqual(time.readTimeMessage('vidsrc', vidsrc('playing', 3477.7, 3480)), { seconds: 3477.7 });
});
claim('a clip of a few seconds ending is no episode ending', () => {
  assert.notEqual(time.readTimeMessage('vidlink', vidlink(5, 5)), 'ended');
  assert.notEqual(time.readTimeMessage('vidsrc', vidsrc('completed', 5, 5)), 'ended');
});
claim('other messages from those players say nothing', () => {
  assert.equal(time.readTimeMessage('vidsrc', { type: 'PLAYER_TITLE', title: 'X' }), null);
  assert.equal(time.readTimeMessage('vidlink', '{"type":"sr"}'), null);
});
claim('only their own addresses are listened to; NontonGo says nothing', () => {
  assert.equal(time.embedTimeSource('https://vidlink.pro/tv/1/1/1'), 'vidlink');
  assert.equal(time.embedTimeSource('https://vidsrc.sh/embed/tv/1/1/1'), 'vidsrc');
  assert.equal(time.embedTimeSource('https://www.nontongo.win/embed/tv/1/1/1'), null);
  assert.equal(time.embedTimeSource('https://vidlink.pro.example.com/tv/1/1/1'), null);
});

claim('an end is believed only after the player was seen playing: a watched episode reopening at its end runs nothing', () => {
  const resumed = time.playedEnough();
  assert.equal([0, 0.02, 3500.12, 3500.2].map(resumed).includes(true), false);
  const watching = time.playedEnough();
  assert.equal([3480, 3481, 3482, 3483, 3484, 3485, 3486, 3487, 3488, 3489, 3490, 3491].map(watching).pop(), true);
  const fiveAtATime = time.playedEnough();
  assert.equal([3457.4, 3462.5, 3467.5].map(fiveAtATime).pop(), true);
});

claim('your own screen hears them and offers no keys they cannot obey', () => {
  const screen = floatingForLink(links[0], 'own:e0', 'https://debaser.site');
  assert.equal(screen.player.timeFrom, 'vidlink');
  assert.equal(takesOrders(screen), false);
});

claim('only the leading host moves a series on', () => {
  assert.equal(series.playerMovesSeries(true, true, queue[0]), true);
  assert.equal(series.playerMovesSeries(false, true, queue[0]), false);
  assert.equal(series.playerMovesSeries(true, false, queue[0]), false);
  assert.equal(series.playerMovesSeries(true, true, { series: null }), false);
});

claim('PLAY ON off holds at the end inside a series only', () => {
  assert.equal(series.holdsAtEnd(queue[0], queue[1], false), true);
  assert.equal(series.holdsAtEnd(queue[0], queue[1], true), false);
  assert.equal(series.holdsAtEnd(queue[4], { series: null }, false), false);
  assert.equal(series.holdsAtEnd(queue[4], undefined, false), false);
});

claim('two failures in a row stop the series; one does not', () => {
  const one = series.noteEpisodeFailed(null, 'S');
  assert.equal(one.stop, false);
  assert.equal(series.noteEpisodeFailed(one.run, 'S').stop, true);
  assert.equal(series.noteEpisodeFailed(one.run, 'OTHER').stop, false);
});

console.log(`\n${claims} claims held`);
