/*
 * MEDIA's default feed, version 2 (SPEC-media-feed-v2.md; Luke, 2026-11-17: "All A"): the profile and the ranker.
 *   npx tsc app/lib/web/feed-rank.ts app/lib/web/feed-profile.ts app/lib/web/title-words.ts app/lib/web/feed-mix.ts app/lib/web/feed-fold.ts --outDir Temp/out-media-feed-rank --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --strictNullChecks
 *
 * Runs on a saved copy of the real stream (scripts/fixtures/web/feed-v2/stream-2026-11-17.json, public metadata only) with
 * a seeded person like Luke (invented rows in the spirit of his: science explainers played on YouTube, LibriVox, Blender, a
 * skip, old gaming subscriptions, a stray liking for one PeerTube channel), a friend, and a visitor.
 *
 * - words from titles; a played row with no words still teaches; LESS, NOT FOR ME, skips; the profile's out-list
 * - nothing played, finished or skipped in 30 days; NOT FOR ME gone; at most 1 per creator a screen and the next screen
 *   without them; at most 4 per site; 3 new and 2 reading places; at most 2 people's picks; a sent row on screen one
 * - a quantum reading row because of the quantum videos played; why-lines from the fixed templates only, no scores out
 * - a visitor or new person: the balanced sampler (2 per site), no YOUR YOUTUBE
 * - holds still: a late source changes no block already drawn; the same all day, different tomorrow
 * - the page: draws once the history and sign-in are read (no 2.5 s timer on them), drops a confirmed Short, re-ranks on
 *   YouTube's answer
 */
const { join } = require('node:path');
const { readFileSync } = require('node:fs');

const OUT = join(__dirname, 'out-media-feed-rank', 'lib', 'web');
const { rankFeed, fitOf, BLOCK_ROLES, BLOCK_SIZE } = require(join(OUT, 'feed-rank.js'));
const { buildProfile, itemWords, COLD_BELOW } = require(join(OUT, 'feed-profile.js'));
const { titleWords, foldWord } = require(join(OUT, 'title-words.js'));

process.exitCode = 1;
let count = 0;
const fail = (message) => {
  console.log(`FAIL ${message}`);
  process.exit(1);
};
const ok = (condition, message) => {
  if (!condition) fail(message);
  count += 1;
};
const same = (a, b, message) => ok(JSON.stringify(a) === JSON.stringify(b), `${message}\n  got  ${JSON.stringify(a)}\n  want ${JSON.stringify(b)}`);

const NOW = Date.parse('2026-11-17T09:00:00Z');
const DAY = 86_400_000;
const ago = (days) => new Date(NOW - days * DAY).toISOString();

/* ------------------------------------------------------------------ the stream, as saved on 2026-11-17 */
const STREAM = require(join(__dirname, '..', 'scripts', 'fixtures', 'web', 'feed-v2', 'stream-2026-11-17.json')).rows.map((row) => ({
  ...row,
  url: '',
  canonicalUrl: '',
  fetchedAt: ago(0),
  thumbnailUrl: row.thumbnail ? `https://example.org/${row.id}.jpg` : undefined,
}));
ok(STREAM.length >= 200, `the saved stream is there (${STREAM.length} rows)`);
const byId = new Map(STREAM.map((row) => [row.id, row]));
const LIGHTNING = 'internet_archive:lightningconductor_2611_librivox';
const GREASE = 'youtube:xJmovF_l1fY';
const MEDIAEVAL = 'internet_archive:mediaevalfrance_2611_librivox';
const RUST = 'youtube:FbA2Jn-ItMY';
const STAPLEDON = 'internet_archive:lastandfirstmen_2611_librivox';
for (const id of [LIGHTNING, GREASE, MEDIAEVAL, RUST, STAPLEDON]) ok(byId.has(id), `the fixture holds ${id}`);

let n = 0;
const made = (platform, extra = {}) => {
  n += 1;
  return { id: `${platform}:made${n}`, platform, externalId: `made${n}`, kind: 'video', url: '', canonicalUrl: '', title: `Made row ${n}`, publishedAt: ago(1), fetchedAt: ago(0), thumbnailUrl: 'https://example.org/t.jpg', ...extra };
};
const lane = (rows, fromBlock = 0) => ({ rows, fromBlock });

/* ------------------------------------------------------------------ title words */
same(titleWords("Blackbody Radiation and Wien's Law"), ['blackbody', 'radiation', 'wien'], 'title words: lower case, short and common words out');
same(titleWords('HPR4769: Laptop Computer Woes, or How I Learned to'), ['laptop', 'computer', 'woes', 'learned'], 'numbers never become words; short words stay as they are');
ok(foldWord('mechanics') === 'mechanic' && foldWord('stories') === 'story' && foldWord('physics') === 'physic' && foldWord('glass') === 'glass', 'folding meets singular and plural on both sides');
ok(titleWords('The Official Video - Full Episode Live Stream').length === 0, 'platform words teach nothing');
const words = itemWords({ title: 'I finally saw quantum mechanics with my own eyes', tags: ['Quantum Physics'] });
ok(words.get('quantum physic') === 1 && words.get('quantum') === 0.5 && words.get('mechanic') === 0.5, "an item's own tag counts in full, its parts and its title's words half");

/* ------------------------------------------------------------------ the seeded person (like Luke) */
const history = [
  { kind: 'media', ref: 'youtube:q1', title: 'I finally saw quantum mechanics with my own eyes', maker: 'Physics Explained', words: [], action: 'played', firstAt: ago(1), lastAt: ago(1) },
  { kind: 'media', ref: 'youtube:q2', title: 'Compton Effect and Quantum Wavelength', maker: 'The Chem Tutor', words: [], action: 'played', firstAt: ago(2), lastAt: ago(2) },
  { kind: 'media', ref: 'youtube:q3', title: 'Blackbody Radiation and Quantum Physics', maker: 'The Chem Tutor', words: [], action: 'finished', firstAt: ago(5), lastAt: ago(2) },
  { kind: 'media', ref: 'youtube:q4', title: 'Every Level of Consciousness', maker: 'Aperture Mind', words: [], action: 'played', firstAt: ago(3), lastAt: ago(3) },
  { kind: 'media', ref: MEDIAEVAL, title: 'Mediaeval France', maker: 'George Joseph Gustave Masson', words: ['french history', 'medieval era', 'audiobook'], action: 'played', firstAt: ago(4), lastAt: ago(4) },
  { kind: 'media', ref: LIGHTNING, title: 'The Lightning Conductor', maker: 'Charles Norris Williamson; Alice Muriel Williamson', words: [], action: 'played', firstAt: ago(1), lastAt: ago(1) },
  { kind: 'media', ref: GREASE, title: 'Grease Pencil + Performance | Blender Today LIVE #293', maker: 'Blender', words: [], action: 'skipped', firstAt: ago(1), lastAt: ago(1) },
  { kind: 'media', ref: 'youtube:mHrHLqQj7Ts', title: 'Making of: The Blender Open Movies Exhibition', maker: 'Blender', words: ['3d animation', 'documentary'], action: 'played', firstAt: ago(6), lastAt: ago(6) },
  { kind: 'media', ref: RUST, title: 'I Tested CIA Torture Methods on Rust Players', maker: 'Joey', words: [], action: 'not_for_me', firstAt: ago(2), lastAt: ago(2) },
  { kind: 'thread', ref: 't1', title: 'Favourite physics explainers', maker: '', words: [], action: 'read', firstAt: ago(2), lastAt: ago(2) },
  { kind: 'book', ref: 'books:OL1W', title: 'Dune', maker: 'Frank Herbert', words: [], action: 'read', firstAt: ago(3), lastAt: ago(3) },
];
const SIGNALS = {
  history,
  // The stray liking from his diagnosis: an earlier open of one Linux Experiment video in this browser.
  browser: { tags: {}, creators: { 'The Linux Experiment': 2 }, platforms: { peertube: 1 } },
  youtube: {
    channels: ['PewDiePie', 'The Yogscast', 'ashens', 'Civilization'].map((name) => ({ name, outside: 1 })),
    topics: ['Entertainment', 'Video game culture', 'Role-playing video game'],
    playlists: [],
    imported: [],
  },
  presetWords: [],
  letters: [],
  recommended: [],
  queued: [{ ref: 'youtube:room1', title: 'Quantum field theory in a room' }],
  closeness: [{ id: 'p-sweden', closeness: 12 }, { id: 'p-demzou', closeness: 3 }],
  now: NOW,
};
const profile = buildProfile(SIGNALS);

/* ------------------------------------------------------------------ the profile */
ok((profile.words.quantum ?? 0) > 3, `played videos with no words still teach their titles' words (quantum ${profile.words.quantum})`);
ok((profile.makers['the chem tutor'] ?? 0) > (profile.makers['physics explained'] ?? 0), 'finishing counts more than playing');
ok(profile.out.has(LIGHTNING) && profile.out.has(GREASE) && profile.out.has(MEDIAEVAL) && profile.out.has(RUST), 'played, skipped and NOT FOR ME rows are out');
ok((profile.makers.joey ?? 0) < 0, 'NOT FOR ME counts against its maker');
ok((profile.words.physic ?? 0) > 0 && (profile.words.physic ?? 0) < (profile.words.quantum ?? 0), 'a board thread teaches weakly');
ok((profile.words.entertainment ?? 0) === 0.5, 'a YouTube topic counts little: they are broad');
ok(profile.closeness.get('p-sweden') === 1 && profile.closeness.get('p-demzou') === 0.25, 'closeness: the closest person 1');
ok(profile.evidence >= COLD_BELOW, 'a person with a history is not cold');
const replay = buildProfile({ ...SIGNALS, history: [{ ...history[1], firstAt: ago(9), lastAt: ago(2) }] });
const once = buildProfile({ ...SIGNALS, history: [history[1]] });
ok(replay.makers['the chem tutor'] > once.makers['the chem tutor'], 'a replay (first and last time over a day apart) counts more');
const less = buildProfile({ ...SIGNALS, history: [...history, { kind: 'maker', ref: 'blender', title: 'Blender', maker: 'Blender', words: [], action: 'less', firstAt: ago(0), lastAt: ago(0) }] });
ok(less.makers.blender <= -6, 'SHOW LESS FROM THIS CHANNEL sinks its maker');

/* ------------------------------------------------------------------ the inputs */
const READING = [
  { kind: 'longread', item: made('longread', { kind: 'text', outlet: 'QUANTA MAGAZINE', creator: 'E. Writer', title: 'A New Twist in Quantum Entanglement', tags: ['physics'] }) },
  { kind: 'longread', item: made('longread', { kind: 'text', outlet: 'AEON', creator: 'F. Writer', title: 'Why we garden', tags: [] }) },
  { kind: 'paper', item: made('paper', { kind: 'text', outlet: 'ARXIV', creator: 'A. Author', title: 'Gradient tricks for language models', tags: ['artificial intelligence'] }) },
  { kind: 'paper', item: made('paper', { kind: 'text', outlet: 'BIORXIV', creator: 'D. Author', title: 'Mouse cortex mapping', tags: ['neuroscience'] }) },
  ...['BBC NEWS', 'NPR', 'DW'].map((outlet, i) => ({ kind: 'news', item: made('news', { kind: 'text', outlet, title: `Election result ${i}` }) })),
  ...['HACKER NEWS', 'HACKADAY'].map((outlet, i) => ({ kind: 'tech', item: made('tech', { kind: 'text', outlet, creator: `SITE ${i}`, title: `A small tool ${i}` }) })),
];
const QUANTA = READING[0].item.id;
const SHELF = [
  made('youtube', { creator: 'PewDiePie', title: 'Minecraft hardcore day 400' }),
  made('youtube', { creator: 'The Yogscast', title: 'Jingle Jam live' }),
  made('youtube', { creator: 'Physics Explained', title: 'Why quantum tunnelling breaks intuition' }),
  made('youtube', { creator: 'The Chem Tutor', title: 'Photoelectric Effect and Quantum Energy' }),
  made('youtube', { creator: 'Space Time', title: 'What is quantum gravity' }),
];
const DISCOVER = [
  made('internet_archive', { creator: 'Prelinger Archives', title: 'The Atom and You', tags: ['science documentary', 'quantum physics', 'atomic age'] }),
  made('internet_archive', { creator: 'BBC Archive', title: 'Castles of medieval France', tags: ['medieval era', 'castles', 'documentary'] }),
  made('internet_archive', { creator: 'Old Time Radio', title: 'X Minus One: The Map', tags: ['radio drama', 'science fiction'] }),
  made('openverse', { creator: 'NASA', title: 'Saturn from Cassini', tags: ['space', 'astronomy'] }),
];
const PEOPLE = [
  { item: byId.get(STAPLEDON), people: [{ id: 'p-sweden', name: 'sweden' }], how: 'sent' },
  { item: made('peertube', { creator: 'Blender Studio', title: 'Wing It! making of', tags: ['3d animation'] }), people: [{ id: 'p-demzou', name: 'Demzou' }], how: 'recommended' },
  { item: made('internet_archive', { creator: 'Anon Maker', title: 'A public pick' }), people: [{ id: 'anon:1', name: 'ANON' }], how: 'recommended' },
  { item: made('youtube', { creator: 'Room Friend', title: 'Queued in the room' }), people: [{ id: 'p-sweden', name: 'sweden' }], how: 'queued' },
];
function input(over = {}) {
  return {
    pool: STREAM,
    youtube: lane(SHELF),
    reading: lane(READING),
    discover: lane(DISCOVER),
    people: [lane(PEOPLE)],
    visitor: false,
    readingOpens: {},
    profile,
    dropped: () => false,
    now: NOW,
    ...over,
  };
}
const ids = (rows) => rows.map((row) => row.item.id);
const blocks = (rows) => Array.from({ length: Math.ceil(rows.length / BLOCK_SIZE) }, (_, i) => rows.slice(i * BLOCK_SIZE, (i + 1) * BLOCK_SIZE));
const makerOf = (row) => (row.item.creator ?? '').trim().toLowerCase();

const feed = rankFeed(input());
const first = feed.slice(0, 12);
// The table is printed only when asked (FEED_TABLE=1): a failing check's own words then come first in the runner's summary.
const SHOW = process.env.FEED_TABLE === '1' ? console.log : () => undefined;
SHOW('  first 12 for the seeded person:');
for (const row of first) SHOW(`    ${row.lane.padEnd(7)} ${String(row.item.platform).padEnd(16)} ${(row.item.creator ?? '').slice(0, 24).padEnd(24)} ${row.item.title.slice(0, 40).padEnd(40)} | ${row.why}`);

/* ------------------------------------------------------------------ what stays out */
for (const id of [LIGHTNING, GREASE, MEDIAEVAL, RUST]) ok(!feed.some((row) => row.item.id === id), `${id} (played, skipped or NOT FOR ME) is nowhere in the feed`);
ok(new Set(ids(feed)).size === feed.length, 'no row twice');

/* ------------------------------------------------------------------ variety */
const linux = (rows) => rows.filter((row) => row.item.creator === 'The Linux Experiment').length;
ok(linux(first) <= 1, `The Linux Experiment at most once on screen one (${linux(first)}), whatever this browser once opened`);
blocks(feed).forEach((rows, b) => {
  const makers = rows.map(makerOf).filter(Boolean);
  ok(new Set(makers).size === makers.length, `screen ${b + 1}: one row per creator (${makers.join(' / ')})`);
  const sites = {};
  for (const row of rows) sites[row.item.platform] = (sites[row.item.platform] ?? 0) + 1;
  // The site limit gives way only when nothing else is left to fill a place (the stream is mostly one site, so later screens may).
  if (b < 3) ok(Object.values(sites).every((value) => value <= 4), `screen ${b + 1}: at most 4 per site (${JSON.stringify(sites)})`);
  ok(rows.filter((row) => row.lane === 'people').length <= 2, `screen ${b + 1}: at most 2 people's picks`);
  // Sitting out gives way only deep in the feed, when nothing else is left.
  if (b > 0 && b < 8) {
    const before = new Set(blocks(feed)[b - 1].map(makerOf).filter(Boolean));
    ok(!rows.some((row) => before.has(makerOf(row))), `screen ${b + 1}: no creator from the screen before`);
  }
});
ok(first[3].lane === 'reading' && first[9].lane === 'reading' && first.filter((row) => row.lane === 'reading').length === 2, 'two reading places, 4 and 10, never side by side');
same(BLOCK_ROLES.filter((role) => role === 'new').length, 3, '3 new places in 12 (decision 1A)');
/* DISCOVERY (phase 4): the feed's assumption is the roles of the 12 places. */
const { rolesFor } = require(join(OUT, 'feed-rank.js'));
same(['balanced', 'familiar', 'new'].map((one) => rolesFor(one).filter((role) => role === 'new').length), [3, 1, 6], 'the three assumptions give 3, 1 and 6 new places in 12');
ok(['balanced', 'familiar', 'new'].every((one) => rolesFor(one).length === BLOCK_SIZE && rolesFor(one)[3] === 'reading' && rolesFor(one)[9] === 'reading' && rolesFor(one)[4] === 'live'), 'every assumption keeps the 12 places, the reading places 4 and 10 and the LIVE place 5');
const newPlaces = (assumption) => rankFeed(input({ roles: rolesFor(assumption) })).slice(0, BLOCK_SIZE).filter((row) => row.lane === 'new').length;
// A DISCOVER find is `new` wherever it is placed, so LIKE WHAT I PLAY can still show some: it never shows more than BALANCED, and SOMETHING NEW shows more.
const [nBalanced, nFamiliar, nNew] = ['balanced', 'familiar', 'new'].map(newPlaces);
ok(nFamiliar <= nBalanced && nBalanced === 3 && nNew >= 6 && nNew > nBalanced, `the ranker fills the first screen by the assumption (new rows: balanced ${nBalanced}, like what I play ${nFamiliar}, something new ${nNew})`);
same(rankFeed(input({ roles: rolesFor('balanced') })).map((row) => row.item.id), feed.map((row) => row.item.id), 'BALANCED is the feed as it was: the same rows in the same order');
// The default is byte-for-byte today's feed: this fingerprint (rows, lanes, why-lines, screens) was taken from main before the assumptions existed (ff9ae3e6).
const fingerprint = (rows) => [require('node:crypto').createHash('sha1').update(JSON.stringify(rows.map((row) => [row.item.id, row.lane, row.why, row.block]))).digest('hex'), rows.length];
same(fingerprint(feed), ['ef4db7ee23895715eddb7b55deaaa4cd0b9d00ae', 184], 'with roles omitted the feed is exactly what it was before the assumptions (fingerprint taken from main)');
same(fingerprint(rankFeed(input({ roles: rolesFor('balanced') }))), ['ef4db7ee23895715eddb7b55deaaa4cd0b9d00ae', 184], 'and BALANCED is that same feed');
// The same for a person with nothing to go on, a signed-out visitor, and a row turned down, each fingerprinted on main (ff9ae3e6) before the assumptions existed.
const coldNow = buildProfile({ ...SIGNALS, history: [], browser: { tags: {}, creators: {}, platforms: {} }, youtube: null, closeness: [] });
const visitorNow = (roles) => rankFeed(input({ profile: coldNow, visitor: true, roles, people: [lane(PEOPLE.filter((row) => row.how === 'recommended').map((row) => ({ ...row, people: [{ id: 'anon:x', name: 'ANON' }] })))] }));
for (const [name, make, want] of [
  ['a signed-out visitor', (roles) => visitorNow(roles), ['65b2896f3f6256e4b4c79dd5dbb325c50caf11aa', 177]],
  ['a person with nothing to go on', (roles) => rankFeed(input({ profile: coldNow, roles })), ['8e5bf51b75ca04fb3a094274f3c24c5f58198b9f', 185]],
]) {
  same(fingerprint(make(undefined)), want, `${name}: with roles omitted the feed is what it was on main`);
  same(fingerprint(make(rolesFor('balanced'))), want, `${name}: and BALANCED is that same feed`);
}
ok([2, 6, 11].every((place) => first[place].lane === 'new'), `places 3, 7 and 12 are new to the person (${[2, 6, 11].map((place) => first[place].lane)})`);
ok([2, 6, 11].every((place) => fitOf(first[place].item, profile) < 1 || DISCOVER.some((row) => row.id === first[place].item.id)), 'a new place holds something that does not fit yet, or a DISCOVER find');

/* ------------------------------------------------------------------ relevance */
const sent = first.find((row) => row.item.id === STAPLEDON);
ok(sent !== undefined && sent.lane === 'people' && sent.why === 'SWEDEN SENT YOU THIS' && sent.people[0].id === 'p-sweden', 'a row sent personally is on screen one, saying who sent it, with their face');
ok(first.some((row) => row.item.id === QUANTA && /^BECAUSE YOU (PLAYED|FINISHED) .*QUANTUM/.test(row.why)), 'the quantum long read is on screen one, because of the quantum videos played');
ok(first.some((row) => row.item.creator === 'Physics Explained' || row.item.creator === 'The Chem Tutor'), 'a new video from a channel the person plays here is on screen one');
const pew = feed.findIndex((row) => row.item.creator === 'PewDiePie');
const tutor = feed.findIndex((row) => row.item.creator === 'The Chem Tutor');
ok(tutor >= 0 && (pew === -1 || tutor < pew), 'what the person plays here beats a subscription they never play here');

/* ------------------------------------------------------------------ why-lines */
const TEMPLATE = /^(BECAUSE YOU (PLAYED|FINISHED|READ|OPENED|WANTED MORE LIKE) .+|FROM A CHANNEL YOU WATCH|MORE FROM .+|FITS .+|PICKED FOR TODAY|NEW: NEAR .+|NEW TO YOU|TODAY'S NEWS|A NEW PAPER|A LONG READ FOR TODAY|IN TECH TODAY|.+ SENT YOU THIS|SENT TO YOU|QUEUED IN A ROOM YOU JOINED|RECOMMENDED HERE|ON NOW|.+ RECOMMENDED THIS)$/;
for (const row of feed.slice(0, 48)) ok(TEMPLATE.test(row.why), `why-line in plain words from the fixed list: "${row.why}"`);
for (const row of feed.slice(0, 48)) {
  const own = `${row.why}`.replace(/^BECAUSE YOU \S+ /, '').replace(/^(MORE FROM|FITS|NEW: NEAR) /, '');
  ok(!/\d/.test(own) || history.some((h) => h.title.toUpperCase().startsWith(own.replace(/\.\.\.$/, ''))) || /\d/.test(row.item.creator ?? ''), `no number in a why-line except inside a title: "${row.why}"`);
}
{
  // Found in review: a pick whose person came with a blank name read " RECOMMENDED THIS".
  const blank = rankFeed(input({ people: [lane([{ item: made('peertube', { creator: 'Blank Name Maker', title: 'A pick by a blank name' }), people: [{ id: 'p-blank', name: '' }], how: 'recommended' }])] }));
  const row = blank.find((one) => one.item.creator === 'Blank Name Maker');
  ok(row !== undefined && row.why === 'RECOMMENDED HERE', `a person with no name is not named (${row && row.why})`);
}
ok(feed.every((row) => Object.keys(row).every((key) => ['item', 'lane', 'why', 'block', 'kind', 'people'].includes(key))), 'nothing but the row, its lane, its why and its people leaves the ranker (no scores)');

/* ------------------------------------------------------------------ visitor and new person: the sampler */
const coldProfile = buildProfile({ ...SIGNALS, history: [], browser: { tags: {}, creators: {}, platforms: {} }, youtube: null, closeness: [] });
ok(coldProfile.evidence < COLD_BELOW, 'nothing to go on is cold');
const visitorFeed = rankFeed(input({ profile: coldProfile, visitor: true, people: [lane(PEOPLE.filter((row) => row.how === 'recommended').map((row) => ({ ...row, people: [{ id: 'anon:x', name: 'ANON' }] })))] }));
ok(!visitorFeed.some((row) => row.lane === 'youtube'), 'a visitor gets no YOUR YOUTUBE rows');
blocks(visitorFeed).slice(0, 3).forEach((rows, b) => {
  const sites = {};
  for (const row of rows) if (row.lane !== 'reading') sites[row.item.platform] = (sites[row.item.platform] ?? 0) + 1;
  ok(Object.values(sites).every((value) => value <= 2) && Object.keys(sites).length >= 4, `sampler screen ${b + 1}: at most 2 per site, 4 sites or more (${JSON.stringify(sites)})`);
});
ok(visitorFeed.slice(0, 12).filter((row) => row.lane === 'reading').length === 2, 'the sampler keeps its 2 reading rows');
ok(visitorFeed.slice(0, 12).every((row) => ['PICKED FOR TODAY', 'RECOMMENDED HERE', "TODAY'S NEWS", 'A NEW PAPER', 'A LONG READ FOR TODAY', 'IN TECH TODAY', 'ON NOW'].includes(row.why)), 'a visitor is told no one\'s name and no history');
ok(visitorFeed.slice(0, 12).filter((row) => row.lane !== 'reading' && row.item.thumbnailUrl).length >= 9, 'the sampler puts pictured rows first');

/* ------------------------------------------------------------------ NOT FOR ME pressed now, Shorts, duplicates */
const pressed = first[0].item.id;
const after = rankFeed(input({ dropped: (item) => item.id === pressed }));
same(fingerprint(after), ['05bce3854089bb94bcdf62daedcb1786573c0cb6', 184], 'a row turned down: the feed is what it was on main (fingerprint taken before the assumptions)');
same(fingerprint(rankFeed(input({ dropped: (item) => item.id === pressed, roles: rolesFor('balanced') }))), ['05bce3854089bb94bcdf62daedcb1786573c0cb6', 184], 'and BALANCED is that same feed');
ok(!after.some((row) => row.item.id === pressed), 'NOT FOR ME pressed this visit takes the row out at once');
const short = made('youtube', { creator: 'Physics Explained', title: 'Quantum in 30 seconds', durationSeconds: 30 });
const long = made('youtube', { creator: 'Physics Explained', title: 'Quantum in 30 minutes', durationSeconds: 1800 });
const shorts = rankFeed(input({ youtube: lane([short, long, ...SHELF.filter((row) => row.creator !== 'Physics Explained')]) }));
ok(shorts.findIndex((row) => row.item.id === long.id) < shorts.findIndex((row) => row.item.id === short.id) || !shorts.some((row) => row.item.id === short.id), 'a YouTube Short sinks below the same channel\'s full video');
const twice = rankFeed(input({ youtube: lane([STREAM[5], ...SHELF]) }));
ok(twice.filter((row) => row.item.id === STREAM[5].id).length <= 1, 'a row in two sources shows once');

/* ------------------------------------------------------------------ holds still */
same(ids(rankFeed(input())), ids(feed), 'the same visit gives the same list');
for (const late of ['discover', 'people', 'youtube', 'reading']) {
  const before = rankFeed(input({ [late]: late === 'people' ? [] : null }));
  const later = rankFeed(input({ [late]: late === 'people' ? [lane(PEOPLE, 2)] : lane(input()[late].rows, 2) }));
  same(ids(later.slice(0, 24)), ids(before.slice(0, 24)), `${late} arriving late (from screen 3) changes nothing on screens 1 and 2`);
}
{
  // Found in the mock drive: a small stream ran out before DISCOVER answered, the feed ended, and the late source never joined.
  const small = { pool: STREAM.slice(0, 6), youtube: null, people: [] };
  const early = rankFeed(input({ ...small, discover: null }));
  const lastBlock = early.length === 0 ? 0 : early[early.length - 1].block + 1;
  const joined = rankFeed(input({ ...small, discover: lane(DISCOVER, lastBlock) }));
  same(ids(joined.slice(0, early.length)), ids(early), 'a short feed: what was drawn stays put when a late source arrives');
  ok(joined.slice(early.length).some((row) => DISCOVER.some((one) => one.id === row.item.id)) && joined.slice(early.length).every((row) => row.block >= lastBlock), 'and the late source joins below it, even though the stream had run out');
}
/* ------------------------------------------------------------------ lives (SPEC-live-streams.md, merged 2026-11-17) */
{
  const LIVES = [
    made('twitch', { creator: 'Physics Explained', title: 'Live: quantum questions answered', live: true }),
    made('twitch', { creator: 'Physics Explained', title: 'A second stream from the same channel', live: true }),
    made('youtube', { creator: 'Space Live', title: 'Rocket launch live', live: true }),
    made('twitch', { creator: 'Speedrunner', title: 'Any% world record attempts', live: true }),
  ];
  const opened = { ...LIVES[2] };
  const withLives = rankFeed(input({ live: lane(LIVES), profile: buildProfile({ ...SIGNALS, history: [...history, { kind: 'media', ref: opened.id, title: opened.title, maker: 'Space Live', words: [], action: 'played', firstAt: ago(1), lastAt: ago(1) }] }) }));
  const screens = blocks(withLives);
  ok(screens.slice(0, 3).every((rows) => rows[4].lane === 'live'), `place 5 of each screen is LIVE while lives last (${screens.slice(0, 3).map((rows) => rows[4].lane)})`);
  ok(screens.every((rows) => rows.filter((row) => row.lane === 'live').length <= 1), 'at most one live a screen');
  ok(withLives.some((row) => row.item.id === opened.id), 'a live is offered even though its channel was played lately');
  ok(withLives.filter((row) => row.lane === 'live' && row.item.creator === 'Physics Explained').length >= 1 && screens.every((rows) => rows.filter((row) => row.item.creator === 'Physics Explained').length <= 1), 'a live keeps to one row per creator a screen');
  ok(withLives.filter((row) => row.lane === 'live').every((row) => TEMPLATE.test(row.why)), 'a live says why in plain words');
  const noLives = rankFeed(input());
  ok(noLives[4].lane !== 'live', 'with no lives, place 5 is like what you play');
  const turnedDown = rankFeed(input({ live: lane(LIVES), dropped: (item) => item.id === LIVES[0].id }));
  ok(!turnedDown.some((row) => row.item.id === LIVES[0].id), 'a live turned down (NOT FOR ME) stays out');
  const before = rankFeed(input({ live: null }));
  const later = rankFeed(input({ live: lane(LIVES, 2) }));
  same(ids(later.slice(0, 24)), ids(before.slice(0, 24)), 'lives arriving late (from screen 3) change nothing on screens 1 and 2');
}

ok(feed.every((row, i) => i === 0 || row.block >= feed[i - 1].block), 'rows carry their screen, in order');
ok(blocks(feed).slice(0, -1).every((rows, b) => rows.every((row) => row.block === b)), 'every screen but the last is a whole 12');

const tomorrow = rankFeed(input({ now: NOW + DAY, profile: buildProfile({ ...SIGNALS, now: NOW + DAY }) }));
ok(JSON.stringify(ids(tomorrow.slice(0, 12))) !== JSON.stringify(ids(first)), 'tomorrow is a different list');

/* ------------------------------------------------------------------ BROWSER folded in (R1201-19, feed-fold.ts) */
{
  const Fd = require(join(OUT, 'feed-fold.js'));
  const rowsOf = (blocks, size = 12) => Array.from({ length: blocks * size }, (_, i) => ({ id: `r${i}`, block: Math.floor(i / size) }));
  const lane = (n, prefix, fromBlock = 0) => ({ cards: Array.from({ length: n }, (_, i) => `${prefix}${i}`), fromBlock });
  const shape = (folded) => folded.map((entry) => (entry.kind === 'feed' ? '.' : entry.kind === 'browsed' ? 'B' : 'K')).join('');
  const screens = (folded) => {
    const out = [];
    for (const entry of folded) {
      const block = entry.kind === 'feed' ? entry.row.block : entry.block;
      (out[block] ??= []).push(entry);
    }
    return out;
  };
  const rows = rowsOf(4);
  const folded = Fd.foldFeed(rows, lane(8, 'b'), lane(8, 'k'));
  // 1. The places: the feed's own five, a browsed card 6th, a kept page 10th, the second browsed 13th; the first two always the feed's.
  same(shape(screens(folded)[0]), '.....B...K..B..', 'a screen: browsed 6th and 13th, kept 10th');
  // 2. At most 2 browsed and 1 kept a screen, never two browsed side by side.
  ok(screens(folded).every((screen) => screen.filter((e) => e.kind === 'browsed').length <= Fd.BROWSED_A_SCREEN && screen.filter((e) => e.kind === 'kept').length <= 1), 'at most 2 browsed and 1 kept a screen');
  ok(!/BB/.test(shape(folded)), 'never two browsed cards side by side');
  // 3. At most 6 of each in all, newest (first given) first.
  same(folded.filter((e) => e.kind === 'browsed').map((e) => e.card), ['b0', 'b1', 'b2', 'b3', 'b4', 'b5'], 'six browsed cards in all, in their order');
  ok(rowsOf(8).length > 0 && Fd.foldFeed(rowsOf(8), lane(9, 'b'), lane(9, 'k')).filter((e) => e.kind === 'kept').length === Fd.KEPT_IN_ALL, 'six kept pages in all');
  // 4. Every feed row is there once, in the ranker's order.
  same(folded.filter((e) => e.kind === 'feed').map((e) => e.row.id), rows.map((r) => r.id), 'the feed keeps its own rows and order');
  // 5. Holds still: a lane that answers late joins from the screen after the last drawn; what is drawn does not move.
  const before = Fd.foldFeed(rows, null, null);
  const late = Fd.foldFeed(rows, lane(4, 'b', 2), null);
  same(late.slice(0, 24), before.slice(0, 24), 'a late lane leaves the screens already drawn as they were');
  ok(screens(late)[2].some((e) => e.kind === 'browsed'), 'and joins on the next screen');
  // 6. A short feed still shows them, at the end of its last screen.
  same(shape(Fd.foldFeed(rowsOf(1, 3), lane(3, 'b'), lane(2, 'k'))), '...BKB', 'a feed of three rows: its owed cards after them, in their order (never two browsed side by side)');
  same(shape(Fd.foldFeed(rowsOf(1, 7), lane(3, 'b'), lane(2, 'k'))), '.....B..KB', 'a feed of seven: the kept page and the second browsed card at its end');
  same(shape(Fd.foldFeed([], lane(3, 'b'), lane(2, 'k'))), '', 'no feed, nothing folded');
  // 7. Not twice: a card already in the feed (the same link, or the same video by its own id) is left out.
  const keys = Fd.feedKeys([{ url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=3', platform: 'youtube', externalId: 'aqz-KE-bpKQ' }, { url: 'https://Example.org/a/', platform: 'reading', externalId: 'x' }]);
  same(
    Fd.notInFeed(['https://youtu.be/aqz-KE-bpKQ', 'https://m.youtube.com/shorts/aqz-KE-bpKQ', 'http://example.org/a#top', 'https://example.org/b', 'https://youtu.be/zzzzzzzzzzz'], keys, (link) => [link]),
    ['https://example.org/b', 'https://youtu.be/zzzzzzzzzzz'],
    'the same video or link is not folded in twice',
  );
  same(['https://vimeo.com/76979871', 'https://www.youtube.com/live/aqz-KE-bpKQ', 'https://example.org/v=aqz-KE-bpKQ', 'nonsense'].map(Fd.videoKey), ['vimeo:76979871', 'youtube:aqz-KE-bpKQ', null, null], 'a video is known by its own id');
}

/* ------------------------------------------------------------------ R1201-19 (ii): the choosing */
{
  const R = require(join(OUT, 'feed-rank.js'));
  same([R.COLD_JITTER, R.THIN_WORDS, R.THIN_AFTER, R.DISCOVER_MAX], [0.3, 40, 2, 2], 'the choosing: jitter at most 0.3 cold, thin under 40 characters, thin from screen 3, at most 2 DISCOVER');
  // A thin card: no picture and under 40 characters of title and description together.
  ok(R.isThin({ title: 'Ep 12' }) && !R.isThin({ title: 'Ep 12', thumbnailUrl: 'https://example.org/t.jpg' }) && !R.isThin({ title: 'Ep 12', description: 'A long talk about the history of radio drama' }), 'thin: no picture and hardly any words');
  // One video once: the same video by its own id however it is linked, PeerTube's across instances.
  const key = (url, extra = {}) => R.sameKeyOf({ id: url, platform: 'web', externalId: '', url, canonicalUrl: '', ...extra });
  ok(key('https://www.youtube.com/watch?v=aqz-KE-bpKQ&t=3') === key('https://youtu.be/aqz-KE-bpKQ'), 'a YouTube video is one key however it is linked');
  ok(R.sameKeyOf({ id: 'youtube:aqz-KE-bpKQ', platform: 'youtube', externalId: 'aqz-KE-bpKQ', url: '', canonicalUrl: '' }) === key('https://youtu.be/aqz-KE-bpKQ'), 'a saved YouTube row with no link is known by its id');
  const tube = (url) => key(url, { platform: 'peertube' });
  ok(tube('https://tube.example/w/9c9de5e8-0a1b-4c2d') === tube('https://other.example/videos/watch/9c9de5e8-0a1b-4c2d'), 'a PeerTube video is one key on every instance');
  // Found in review: two pages on other sites whose address merely looks like PeerTube's are not one video.
  ok(key('https://a.example/w/long-article-slug') !== key('https://b.example/w/long-article-slug'), 'a page on another site with a /w/ address is not taken for a PeerTube video');
  // Found in review: a bare site address is shared by every row that gives it, so it is no row's key.
  ok(R.sameKeyOf({ id: 'web:1', platform: 'web', externalId: '', url: 'https://news.example/story-1', canonicalUrl: 'https://news.example/' }) === key('https://news.example/story-1') && key('https://news.example') === 'id:https://news.example', 'a bare site address is passed over for the page, else the row id');
  ok(key('u') === 'id:u' && key('not a link') === 'id:not a link', 'a link that is not an address is no key either (rows given a stand-in link stay apart)');
  ok(key('https://vimeo.com/76979871') === 'video:vimeo:76979871', 'a Vimeo video is known by its id');
  ok(key('https://Example.org/a/') === key('http://example.org/a#top') && key('https://example.org/a') !== key('https://example.org/b'), 'otherwise by its link');
  ok(R.sameKeyOf({ id: 'x:1', platform: 'x', externalId: '', url: '', canonicalUrl: '' }) === 'id:x:1', 'and with no link by its row id');

  // One video once in the feed: the same video saved twice and in YOUR YOUTUBE and DISCOVER (different rows, different links).
  const VID = 'Qw3rTy-uI0p';
  const copies = [
    made('youtube', { externalId: VID, url: `https://www.youtube.com/watch?v=${VID}`, creator: 'Physics Explained', title: 'Quantum tunnelling, the full story' }),
    made('internet_archive', { url: `https://youtu.be/${VID}`, creator: 'An Uploader', title: 'Quantum tunnelling (mirror)' }),
    made('peertube', { url: `https://tube.example/w/${VID}`, creator: 'Someone Else', title: 'Quantum tunnelling again' }),
  ];
  const tubeA = made('peertube', { url: 'https://tube.example/w/abcdEFGH1234', creator: 'Blender Fan', title: 'Blender quantum shader tour' });
  const tubeB = made('peertube', { url: 'https://other.example/videos/watch/abcdEFGH1234', creator: 'Blender Fan 2', title: 'Blender quantum shader tour' });
  const once = rankFeed(input({ pool: [...STREAM, copies[1], tubeA], youtube: lane([copies[0], ...SHELF]), discover: lane([tubeB, ...DISCOVER]) }));
  const seen = (ids) => once.filter((row) => ids.includes(row.item.id)).length;
  ok(seen(copies.slice(0, 2).map((c) => c.id)) === 1, `a video in YOUR YOUTUBE and saved under another link shows once (${seen(copies.slice(0, 2).map((c) => c.id))})`);
  ok(seen([tubeA.id, tubeB.id]) === 1, `a PeerTube video saved from one instance and found on another shows once (${seen([tubeA.id, tubeB.id])})`);

  // Thin cards are kept off the first two screens, moved later and not taken out: for the seeded person and a new one.
  const coldOf = (now) => buildProfile({ ...SIGNALS, now, history: [], browser: { tags: {}, creators: {}, platforms: {} }, youtube: null, closeness: [] });
  const cold = rankFeed(input({ profile: coldOf(NOW) }));
  for (const [who, rows] of [['the seeded person', feed], ['a new person', cold]]) {
    const thin = rows.map((row, i) => (row.lane !== 'reading' && !/SENT (YOU THIS|TO YOU)$/.test(row.why) && R.isThin(row.item) ? i : -1)).filter((i) => i >= 0);
    ok(thin.length > 0 && thin[0] >= R.THIN_AFTER * BLOCK_SIZE, `${who}: no thin card on screens 1 and 2, and they are still there later (from place ${thin[0] + 1}, ${thin.length} of them)`);
  }

  // Found in review: a row sent personally is on screen one even when it is thin (decision 2A comes first).
  {
    const bare = made('web', { kind: 'link', title: 'look', thumbnailUrl: undefined, url: 'https://friend.example/look' });
    const rows = rankFeed(input({ people: [lane([{ item: bare, people: [{ id: 'p-sweden', name: 'sweden' }], how: 'sent' }, ...PEOPLE.slice(1)])] }));
    const at = rows.findIndex((row) => row.item.id === bare.id);
    ok(R.isThin(bare) && at >= 0 && at < BLOCK_SIZE && rows[at].why === 'SWEDEN SENT YOU THIS', `a thin row sent personally is still on screen one (place ${at + 1})`);
  }

  // Nothing to go on: the jitter only breaks ties, so a new person's first two screens mostly hold from one day to the next.
  let kept = 0;
  const keep = (a, b) => {
    const s = new Set(a.slice(0, 24).filter((r) => r.lane !== 'reading').map((r) => r.item.id));
    return b.slice(0, 24).filter((r) => r.lane !== 'reading' && s.has(r.item.id)).length;
  };
  for (let d = 1; d <= 7; d += 1) kept += keep(cold, rankFeed(input({ profile: coldOf(NOW + d * DAY), now: NOW + d * DAY })));
  ok(kept / 7 >= 9, `a new person's first two screens: at least 9 rows kept a day over a week (${(kept / 7).toFixed(1)}; 7.9 before R1201-19 (ii))`);
  ok(JSON.stringify(ids(rankFeed(input({ profile: coldOf(NOW + DAY), now: NOW + DAY })).slice(0, 12))) !== JSON.stringify(ids(cold.slice(0, 12))), 'and still a little different tomorrow');

  // The NEW places: at most 2 DISCOVER cards a screen, however many DISCOVER has; the third goes to a site new to the screen.
  // (Topics the seeded person has no history with, so they are not "like what you play" and only the NEW places take them.)
  const TOPICS = ['pottery', 'knitting', 'sailing', 'beekeeping', 'calligraphy', 'origami'];
  const many = Array.from({ length: 24 }, (_, i) => made(i % 2 ? 'internet_archive' : 'openverse', { creator: `Discover Maker ${i}`, title: `${TOPICS[i % TOPICS.length]} film ${i}`, tags: [TOPICS[i % TOPICS.length]] }));
  const manyIds = new Set(many.map((row) => row.id));
  const flooded = rankFeed(input({ discover: lane(many) }));
  const screens = blocks(flooded).slice(0, 4);
  // The NEW places are BLOCK_ROLES' 'new' places (3rd, 7th, 12th) while every place before them is filled (reading 4th and 10th).
  const NEW_AT = BLOCK_ROLES.map((role, i) => (role === 'new' ? i : -1)).filter((i) => i >= 0);
  const READING_AT = BLOCK_ROLES.map((role, i) => (role === 'reading' ? i : -1)).filter((i) => i >= 0);
  const newDiscover = (rows) => {
    ok(rows.length === BLOCK_SIZE && READING_AT.every((i) => rows[i].lane === 'reading'), 'the screen is whole, its places where BLOCK_ROLES puts them');
    return NEW_AT.filter((i) => manyIds.has(rows[i].item.id)).length;
  };
  const counts = screens.map(newDiscover);
  ok(counts.every((c) => c <= R.DISCOVER_MAX) && counts.filter((c) => c === R.DISCOVER_MAX).length >= 3, `at most 2 DISCOVER cards in a screen's NEW places when DISCOVER has plenty (${counts})`);
  // And when the saved stream has no site left to bring (it holds YouTube alone), still only 2: the third is a saved row.
  const narrow = blocks(rankFeed(input({ pool: STREAM.filter((row) => row.platform === 'youtube'), discover: lane(many) }))).slice(0, 3);
  const narrowCounts = narrow.map(newDiscover);
  ok(narrowCounts.every((c) => c <= R.DISCOVER_MAX) && narrowCounts.includes(R.DISCOVER_MAX), `with no new site to bring, still at most 2 DISCOVER cards in the NEW places (${narrowCounts})`);
  screens.forEach((rows, b) => {
    const third = rows[11];
    const before = new Set(rows.slice(0, 11).filter((row) => row.lane !== 'reading').map((row) => row.item.platform));
    ok(third !== undefined && !manyIds.has(third.item.id) && !before.has(third.item.platform), `screen ${b + 1}: the third NEW place is from the saved stream, a site not yet on the screen (${third && third.item.platform}; on it: ${[...before]})`);
  });
}

/* ------------------------------------------------------------------ the page */
{
  {
    // R1201-19: no row of BROWSER above the feed; its cards are folded among it, marked in words.
    const page = readFileSync(join(__dirname, '..', 'app', 'components', 'WebStream.tsx'), 'utf8');
    // R1201-12: the fold lives in the shared feed hook (app/lib/web/use-ranked-feed.ts), which the page calls.
    const hook = readFileSync(join(__dirname, '..', 'app', 'lib', 'web', 'use-ranked-feed.ts'), 'utf8');
    ok(!/<BrowsedLane/.test(page) && /useRankedFeed\(/.test(page) && /foldFeed\(feedRows, browsedLane, keptLane\)/.test(hook), 'MEDIA folds BROWSER into the feed, with no row above it');
    ok(/<KeptPagesLane key=\{shown\.query\} search=\{shown\.query\} \/>/.test(page) && /\{shown\.kind === 'search' && shown\.filters\.live !== true/.test(page), 'kept pages a search finds stay under the search');
    ok(/mark: 'FROM YOUR BROWSING'/.test(page) && /mark: 'KEPT IN BROWSER'/.test(page) && /data-fold-mark/.test(page), 'each folded card says in words where it is from');
  }
  // R1201-12: the page's default feed is ranked in the shared hook it calls (useRankedFeed), the phone's too.
  const page = readFileSync(join(__dirname, '..', 'app', 'components', 'WebStream.tsx'), 'utf8');
  const feed = readFileSync(join(__dirname, '..', 'app', 'lib', 'web', 'use-ranked-feed.ts'), 'utf8');
  ok(/useRankedFeed\(/.test(page), 'the page takes its default feed from the shared hook (useRankedFeed)');
  const call = feed.match(/rankFeed<WebStreamItem>\(\{[\s\S]*?\r?\n {4}\}\);[\s\S]{0,400}?\r?\n {2}\}, \[([^\]]*)\]\);/);
  ok(call !== null, 'the page ranks the default feed with rankFeed');
  ok(call && /dropped: \(item\) => [^\n]*hiddenShortNow\(item\)/.test(call[0]), 'the feed drops a Short YouTube has confirmed (hiddenShortNow)');
  ok(call && /\bshortsSeen\b/.test(call[1]), 'and ranks again when YouTube answers (shortsSeen)');
  ok(!/setTimeout\(\(\) => setMixGate\(true\), 2500\)/.test(page + feed), 'the first screen no longer gives up on the history after 2.5 seconds');
  ok(/mixGate[^\n]*history !== null/.test(feed) || /history !== null[^\n]*mixGate/.test(feed), 'the first screen waits for the history');
}

console.log(`check-media-feed-rank: ${count} passed`);
process.exitCode = 0;
