/*
 * YOUR YOUTUBE in a stream room's queue search (SPEC-up-next.md step 1; Luke, 2026-11-28: "add your youtube to queue
 * search"): the source key, the playlist videos kept (they were only counted before), typing narrows them, and the copy
 * this browser keeps hands them to the queue window. Offline: a fake Google, a fake browser, no database.
 *   npx tsc app/lib/watch/blank-screen.ts app/lib/web/youtube-mine.ts app/lib/web/youtube-link.ts --outDir Temp/out-up-next --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const Module = require('node:module');

const { QUEUE_SOURCES, QUEUE_MINE_SOURCE, queueSearchPlan, withQueueFilter, mineRows } = require('./out-up-next/lib/watch/blank-screen.js');
const { readYouTubeMine } = require('./out-up-next/lib/web/youtube-mine.js');

// --- the browser's half, with its neighbours stood in for (no Supabase, no IndexedDB, no network) ----------------
let session = null;
const database = { auth: { getSession: async () => ({ data: { session } }) } };
const stand = {
  '../supabase/client': { getSupabaseBrowserClient: () => database },
  '../recommender/history': { readHistory: async () => [] },
  '../recommender/watch-summary': { readSummary: async () => null },
  './youtube-related': { relatedNow: async () => [] },
  './youtube-taste': { readAccountTaste: async () => null, saveAccountTaste: async () => {}, forgetAccountTaste: async () => {} },
};
const load = Module._load;
Module._load = function (request, parent, ...rest) {
  if (parent?.filename?.endsWith('youtube-link.js') && request in stand) return stand[request];
  return load.call(this, request, parent, ...rest);
};
const store = () => {
  const held = new Map();
  return { getItem: (key) => held.get(key) ?? null, setItem: (key, value) => void held.set(key, String(value)), removeItem: (key) => void held.delete(key) };
};
global.window = { localStorage: store(), sessionStorage: store() };

const TOKEN = 'ya29.a0AfB_byC-example-token-value';
const PLAYLIST = 'PLexampleplaylist01';
const answer = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const entry = (videoId, title, over = {}) => ({
  snippet: { title, publishedAt: '2026-10-01T00:00:00Z', videoOwnerChannelTitle: 'Cy', description: 'a very long description', resourceId: { videoId }, ...over },
  contentDetails: { videoPublishedAt: '2020-05-05T00:00:00Z' },
});
const asked = [];
const google = async (url) => {
  asked.push(new URL(url));
  const list = new URL(url).searchParams.get('playlistId');
  if (list === 'LL') return answer({ items: [] });
  if (list === PLAYLIST) {
    return answer({
      items: [
        entry('saved111111', 'Rain on a tin roof'),
        entry('saved222222', 'Harbour night'),
        entry('saved111111', 'Rain on a tin roof'),
        entry('saved333333', 'Private video', { videoOwnerChannelTitle: undefined }),
        entry('saved444444', 'Quick one #shorts'),
        entry('not valid id!', 'Bad'),
      ],
    });
  }
  if (new URL(url).pathname.endsWith('/playlists')) return answer({ items: [{ id: PLAYLIST, snippet: { title: 'Mine' } }] });
  return answer({ items: [] });
};

const item = (id, title, creator, day = '2026-01-01') => ({
  id: `youtube:${id}`,
  platform: 'youtube',
  externalId: id,
  kind: 'video',
  url: `https://youtu.be/${id}`,
  canonicalUrl: `https://youtu.be/${id}`,
  title,
  creator,
  embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
  publishedAt: `${day}T00:00:00.000Z`,
  fetchedAt: '2026-11-28T00:00:00.000Z',
});
const lists = {
  liked: [item('liked111111', 'Rain song', 'Ada Lovelace', '2025-01-01'), item('liked222222', 'Cooking rice', 'Bo', '2024-01-01')],
  uploads: [item('newvideo111', 'Old upload', 'Bo', '2026-11-01'), item('newvideo222', 'Newest upload about rain', 'Cy', '2026-11-20')],
  playlistVideos: [item('saved111111', 'Rain on a tin roof', 'Cy', '2020-05-05'), item('liked111111', 'Rain song', 'Ada Lovelace', '2025-01-01'), item('saved555555', 'An audiobook of the sea', 'Dee', '2023-01-01')],
};
const ids = (rows) => rows.map((row) => row.externalId);
const shown = (bar) => ids(mineRows(lists, queueSearchPlan(bar)));

(async () => {
  // 1. The source key, beside YouTube's.
  const labels = QUEUE_SOURCES.map((option) => option.label);
  assert.ok(labels.includes('YOUR YOUTUBE'), 'YOUR YOUTUBE is a SOURCE key');
  assert.equal(labels[labels.indexOf('YOUTUBE') + 1], 'YOUR YOUTUBE', 'right after YOUTUBE');
  assert.equal(QUEUE_SOURCES.find((option) => option.label === 'YOUR YOUTUBE').value, QUEUE_MINE_SOURCE);

  // 2. The bar says it, and it stays while the other keys are pressed. Nothing else is searched.
  const pressed = withQueueFilter('rain', 'in', QUEUE_MINE_SOURCE);
  assert.match(pressed, /\bin:your-youtube\b/, 'written in the bar like any other source');
  const plan = queueSearchPlan(pressed);
  assert.deepEqual([plan.source, plan.words, plan.ask, plan.site], [QUEUE_MINE_SOURCE, 'rain', null, { videos: false, songs: false }], 'only their own: no live search, none of the site files');
  assert.equal(queueSearchPlan(withQueueFilter('', 'in', QUEUE_MINE_SOURCE)).source, QUEUE_MINE_SOURCE, 'pressed on an empty bar');
  assert.equal(queueSearchPlan(`${pressed} tin roof`).words, 'rain tin roof', 'typing after the filter word narrows');
  for (const [key, value] of [['type', 'music'], ['type', 'all'], ['sort', 'newest'], ['vibe', 'on']]) {
    const next = queueSearchPlan(withQueueFilter(pressed, key, value));
    assert.deepEqual([next.source, next.words], [QUEUE_MINE_SOURCE, 'rain'], `${key}:${value} keeps the source and the words`);
  }
  for (const [value, source] of [['all', 'all'], ['youtube', 'youtube'], ['kino', 'kino']]) {
    const bar = withQueueFilter(pressed, 'in', value);
    assert.doesNotMatch(bar, /your/, `in:${value} takes it out`);
    assert.deepEqual([queueSearchPlan(bar).source, queueSearchPlan(bar).words], [source, 'rain']);
  }
  assert.equal(queueSearchPlan('in:your-youtube in:youtube rain').source, 'youtube', 'the last in: wins, as on the archive page');

  // 3. The rows: liked, new and playlists take turns, each video once; typing narrows (as you type, part words too).
  assert.deepEqual(shown('in:your-youtube'), ['liked111111', 'newvideo222', 'saved111111', 'liked222222', 'newvideo111', 'saved555555']);
  assert.deepEqual(shown('in:your-youtube rai'), ['liked111111', 'newvideo222', 'saved111111'], 'a part word, as it is typed');
  assert.deepEqual(shown('in:your-youtube rain tin'), ['saved111111'], 'every word');
  assert.deepEqual(shown('in:your-youtube ada'), ['liked111111'], 'the channel counts as well as the title');
  assert.deepEqual(shown('in:your-youtube from:bo'), ['liked222222', 'newvideo111']);
  assert.deepEqual(shown('in:your-youtube type:books'), ['saved555555'], 'BOOKS: the ones that say audiobook');
  assert.deepEqual(shown('in:your-youtube sort:newest').slice(0, 2), ['newvideo222', 'newvideo111']);
  assert.deepEqual(shown('in:your-youtube sort:oldest').slice(0, 1), ['saved111111']);
  assert.deepEqual(shown('in:your-youtube zzzz'), []);

  // 4. The read keeps the playlists' videos, not just their channels.
  const read = await readYouTubeMine(TOKEN, google, new Date('2026-11-04T00:00:00Z'));
  assert.deepEqual(ids(read.playlistVideos ?? []), ['saved111111', 'saved222222'], 'once each; private, #shorts and bad ids left out');
  assert.equal(read.playlistVideos[0].publishedAt, '2020-05-05T00:00:00.000Z', "the video's own date, not the day it was added");
  assert.equal(read.playlistVideos[0].creator, 'Cy');
  assert.ok(!('description' in read.playlistVideos[0]), 'no descriptions: up to 500 videos are kept in the browser');
  assert.equal(asked.find((url) => url.searchParams.get('playlistId') === PLAYLIST).searchParams.get('part'), 'snippet,contentDetails');

  // 5. The browser: what the route answers is kept for the account and handed to the queue window.
  const link = require('./out-up-next/lib/web/youtube-link.js');
  global.fetch = async () => answer({ ...lists, items: [], likedAt: {}, channels: [], topics: [], playlists: [], evidence: [] });
  session = { user: { id: 'user-1' }, access_token: 'site', provider_token: TOKEN };
  const fresh = await link.readMyLists();
  assert.deepEqual([fresh.state, fresh.fresh], ['ready', true]);
  assert.deepEqual([ids(fresh.liked), ids(fresh.uploads), ids(fresh.playlistVideos)], [ids(lists.liked), ids(lists.uploads), ids(lists.playlistVideos)], 'the playlist videos survive the keeping');
  // Google's hour has passed: the copy kept in this browser.
  session = { user: { id: 'user-1' }, access_token: 'site' };
  const later = await link.readMyLists();
  assert.deepEqual([later.state, ids(later.playlistVideos)], ['ready', ids(lists.playlistVideos)]);
  // Someone else on this browser sees none of it; signed out, nothing; UNLINK forgets.
  session = { user: { id: 'user-2' }, access_token: 'site' };
  const other = await link.readMyLists();
  assert.deepEqual([other.state, other.liked.length, other.playlistVideos.length], ['unlinked', 0, 0]);
  session = null;
  assert.equal((await link.readMyLists()).state, 'signed-out');
  session = { user: { id: 'user-1' }, access_token: 'site' };
  link.forgetYouTube();
  assert.equal((await link.readMyLists()).state, 'unlinked');

  // A copy past its week is not only ignored: whoever looks deletes it (/privacy says so).
  const KEPT = 'debaser.youtube-mine.v1';
  const copy = (at) => JSON.stringify({ user: 'user-1', at, uploads: [], liked: lists.liked, playlistVideos: lists.playlistVideos });
  window.localStorage.setItem(KEPT, copy(Date.now() - 8 * 86_400_000));
  assert.equal((await link.readMyLists()).state, 'unlinked');
  assert.equal(window.localStorage.getItem(KEPT), null, 'the old copy is gone from the browser');
  // Google came back as another account: said to that account, and not held against the owner when they sign back in.
  link.forgetYouTube();
  window.localStorage.setItem(KEPT, copy(Date.now()));
  window.sessionStorage.setItem('debaser.youtube-linker.v1', 'user-1');
  session = { user: { id: 'user-2' }, access_token: 'site', provider_token: TOKEN };
  const wrong = await link.readMyLists();
  assert.deepEqual([wrong.state, wrong.liked.length, wrong.playlistVideos.length], ['wrong-account', 0, 0], "nothing of user-1's for user-2");
  session = { user: { id: 'user-1' }, access_token: 'site' };
  const back = await link.readMyLists();
  assert.deepEqual([back.state, ids(back.liked)], ['ready', ids(lists.liked)], 'signed back in, with no reload');

  // 6. The route leaves Shorts out of the playlists' videos as it does out of the likes (Luke, 2026-11-14: no Shorts).
  const route = require('node:fs').readFileSync('app/api/web/youtube/mine/route.ts', 'utf8');
  assert.match(route, /dropShorts\(mine\.playlistVideos\)/, "the playlists' videos are asked about");
  assert.match(route, /json\(\{ \.\.\.mine, playlistVideos, liked,/, '... and the answer carries the list without them');

  console.log('ok: YOUR YOUTUBE in queue search: the key, the playlist videos, typing narrows, and the kept copy');
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
