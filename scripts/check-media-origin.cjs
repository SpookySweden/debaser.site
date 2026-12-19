/*
 * MEDIA's ORIGIN keys (Q19, MEDIA-DESIGN 0.9; run by `npm run checks -- --only check-media-origin`, and in checks:changed): offline rules in app/lib/web/media-origin.ts.
 *   npx tsc app/lib/web/media-origin.ts --outDir Temp/out-media-origin --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - `origin=` reads only the three known words; anything else is ALL
 * - an address gains `origin=` or loses it for ALL, every other parameter and the path untouched
 * - the keys are drawn only for a signed-in reader whose switch is ON; switched off says BROWSER SUGGESTIONS ARE OFF; signed out says nothing
 * - a search reads titles: every word, any case, marks ignored; no words matches all
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const ROOT = join(__dirname, '..');
const o = require(join(ROOT, 'Temp', 'out-media-origin', 'lib', 'web', 'media-origin.js'));
const { ok, same, done } = makeAsserts('MEDIA origin keys');

same(o.originFrom('browsing'), 'browsing', 'browsing is read');
same(o.originFrom('kept'), 'kept', 'kept is read');
same(o.originFrom('media'), 'media', 'media is read');
same(o.originFrom('all'), 'all', 'all is read');
same(o.originFrom('nonsense'), 'all', 'an unknown word is ALL');
same(o.originFrom(null), 'all', 'nothing is ALL');

same(o.withOrigin('/media?q=cats&in=youtube', 'kept'), '/media?q=cats&in=youtube&origin=kept', 'origin joins the address');
same(o.withOrigin('/media?q=cats&origin=kept', 'browsing'), '/media?q=cats&origin=browsing', 'origin is replaced, not doubled');
same(o.withOrigin('/media?q=cats&origin=kept', 'all'), '/media?q=cats', 'ALL takes it out');
same(o.withOrigin('/media?origin=kept', 'all'), '/media', 'ALL on an address with nothing else leaves the plain page');
same(o.withOrigin('/media', 'media'), '/media?origin=media', 'a plain page gains it');

ok(o.originShown(true, true) === true, 'signed in, switch on: keys drawn');
ok(o.originShown(true, false) === false, 'switch off: no keys');
ok(o.originShown(true, null) === false, 'switch not read yet: no keys (nothing flashes)');
ok(o.originShown(false, true) === false, 'signed out: no keys');
same(o.originOffLine(true, false), 'BROWSER SUGGESTIONS ARE OFF', 'switch off says so');
same(o.originOffLine(true, true), null, 'switch on says nothing');
same(o.originOffLine(false, false), null, 'signed out says nothing');
same(o.originOffLine(true, null), null, 'not read yet says nothing');

const words = o.wordsOf('"Café  Tacvba"');
same(words, ['cafe', 'tacvba'], 'words: lower case, no marks, no quotes');
ok(o.matchesWords(['Live at the Café', 'youtube.com'], o.wordsOf('cafe live')) === true, 'every word, any order, marks ignored');
ok(o.matchesWords(['Live at the Café', 'youtube.com'], o.wordsOf('cafe jazz')) === false, 'a missing word does not match');
ok(o.matchesWords(['anything'], []) === true, 'no words matches everything');
ok(o.matchesWords(['A title', 'vimeo.com'], o.wordsOf('vimeo')) === true, 'the site counts too');

/* the filters a card can answer, and the ones it cannot */
const cards = [
  { title: 'Big Buck Bunny', site: 'www.youtube.com', kind: 'video' },
  { title: 'A lighthouse documentary', site: 'vimeo.com', kind: 'video' },
  { title: 'Lighthouse Song', site: 'music.youtube.com', kind: 'music' },
  { title: 'Kept: lighthouse notes', site: 'example.org', kind: 'page' },
];
const ask = (over) => ({ words: [], type: 'all', source: 'all', creators: 0, lang: false, live: false, ...over });
const titles = (list) => list.map((c) => c.title);
const pick = (over) => titles(o.cardsFor(cards, ask(over), (c) => o.kindOfCard(c.kind)));
same(pick({}).length, 4, 'no filter keeps every card');
same(pick({ words: o.wordsOf('lighthouse') }), ['A lighthouse documentary', 'Lighthouse Song', 'Kept: lighthouse notes'], 'the words narrow by title');
same(pick({ type: 'audio' }), ['Lighthouse Song'], 'WHAT KIND audio keeps the songs only');
same(pick({ type: 'video' }), ['Big Buck Bunny', 'A lighthouse documentary'], 'WHAT KIND video keeps the videos only');
same(pick({ type: 'text' }), ['Kept: lighthouse notes'], 'WHAT KIND text keeps the pages only');
same(pick({ type: 'image' }), [], 'a kind no card is keeps none');
same(pick({ source: 'vimeo' }), ['A lighthouse documentary'], 'WHERE FROM keeps the cards from that source');
same(pick({ source: 'youtube', words: o.wordsOf('song') }), ['Lighthouse Song'], 'source, words and kind combine');
/* WHERE FROM is the card's source, by the hosts the source is allowed, not a word in the host; a site may be in more than one source */
const has = (site, source) => o.sourcesOfSite(site).includes(source);
ok(has('archive.org', 'internet_archive'), 'archive.org is INTERNET ARCHIVE');
ok(has('www.youtube.com', 'youtube') && has('music.youtube.com', 'youtube'), 'www. and music. YouTube are YOUTUBE');
ok(has('commons.wikimedia.org', 'wikimedia_commons'), 'commons.wikimedia.org is WIKIMEDIA COMMONS');
ok(has('www.themoviedb.org', 'kino'), 'www.themoviedb.org is KINO (a kept TMDB page is a KINO card)');
ok(has('www.theguardian.com', 'news'), 'www.theguardian.com is NEWS');
ok(has('arxiv.org', 'paper') && has('europepmc.org', 'paper'), 'arxiv.org and europepmc.org are PAPERS');
ok(has('annas-archive.gd', 'anna') && has('annas-archive.pk', 'anna'), "an Anna's Archive mirror is ANNA'S ARCHIVE");
ok(has('openlibrary.org', 'books') && has('standardebooks.org', 'books') && has('4everland.io', 'books'), 'BOOKS keeps openlibrary.org, standardebooks.org and 4everland.io');
same(o.sourcesOfSite('archive.org'), ['internet_archive'], 'archive.org is exactly INTERNET ARCHIVE (AUDIOBOOKS lists it only as its picture host)');
same(o.sourcesOfSite('web.archive.org'), ['internet_archive'], 'web.archive.org is exactly INTERNET ARCHIVE');
same(o.sourcesOfSite('librivox.org'), ['audiobooks'], 'librivox.org is exactly AUDIOBOOKS');
same(o.sourcesOfSite('example.org'), [], 'a site no source claims is in no source');
same(o.sourcesOfSite('notarchive.org'), [], "a host that only ends in another source's name is not that source");
const archiveCards = [{ title: 'A Prelinger film', site: 'archive.org', kind: 'video' }, { title: 'Other', site: 'example.org', kind: 'page' }, { title: 'A Guardian piece', site: 'www.theguardian.com', kind: 'page' }, { title: 'A TMDB page', site: 'www.themoviedb.org', kind: 'page' }];
same(titles(o.cardsFor(archiveCards, ask({ source: 'internet_archive' }), (c) => o.kindOfCard(c.kind))), ['A Prelinger film'], 'INTERNET ARCHIVE keeps the archive.org page (the in: word is not in the host)');
const audioCards = [{ title: 'A Prelinger film', site: 'archive.org', kind: 'video' }, { title: 'A LibriVox reading', site: 'librivox.org', kind: 'page' }];
same(titles(o.cardsFor(audioCards, ask({ source: 'audiobooks' }), (c) => o.kindOfCard(c.kind))), ['A LibriVox reading'], 'AUDIOBOOKS keeps only the LibriVox card, not the archive.org film');
same(titles(o.cardsFor(archiveCards, ask({ source: 'news' }), (c) => o.kindOfCard(c.kind))), ['A Guardian piece'], 'NEWS keeps the Guardian page');
same(titles(o.cardsFor(archiveCards, ask({ source: 'kino' }), (c) => o.kindOfCard(c.kind))), ['A TMDB page'], 'KINO keeps a themoviedb.org card');
/* the reader's own kept pages show, private or not; other people's only when not private */
const pages = [{ id: 'a', private: true, ownerId: 'me', tags: [] }, { id: 'b', private: false, ownerId: 'me', tags: [] }, { id: 'c', private: true, ownerId: 'you', tags: [] }, { id: 'd', private: false, ownerId: 'you', tags: [] }, { id: 'e', private: true, ownerId: 'me', tags: ['OWN WEB'] }, { id: 'f', private: true, ownerId: 'me', tags: ['OWN WEB', 'OWN EYE'] }, { id: 'g', private: false, ownerId: 'you', tags: ['OWN WEB'] }];
same(o.keptVisible(pages, 'me').map((p) => p.id), ['a', 'b', 'd'], 'own KEEP PAGE pages show private or not; another person\'s only when not private; OWN WEB pages, the reader\'s own or not, are their own list: left out');
same(o.keptVisible(pages, null).map((p) => p.id), ['b', 'd'], 'signed out: only the pages that are not private');
/* the result area waits for the browsing read on an ORIGIN page */
ok(o.originHeld('browsing', false, true, null) === true, 'an ORIGIN page waits while the signed-in switch is still being read');
ok(o.originHeld('kept', true, false, null) === true, 'and while the account is still being read');
ok(o.originHeld('browsing', false, true, true) === false, 'it stops waiting once the switch has answered');
ok(o.originHeld('all', true, true, null) === false, 'ALL never waits');
ok(o.originHeld('browsing', false, false, null) === false, 'signed out does not wait for a read that will not come');
for (const [name, over] of [['a creator', { creators: 1 }], ['a language', { lang: true }], ['ON NOW', { live: true }]]) {
  same(pick(over), [], name + ' is a filter a card cannot answer: none, never every card');
  same(o.originUnfit(ask(over)).length, 1, name + ' is named as the filter a card cannot answer');
}
same(o.originUnfit(ask({})), [], 'nothing unfit with no such filter');
same(o.kindOfCard('video') + o.kindOfCard('music') + o.kindOfCard('page'), 'videoaudiotext', 'a card kind maps to the WHAT KIND words');

done();
