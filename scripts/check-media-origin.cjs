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
const ask = (over) => ({ words: [], type: 'all', sourceWord: 'all', creators: 0, lang: false, live: false, ...over });
const titles = (list) => list.map((c) => c.title);
const pick = (over) => titles(o.cardsFor(cards, ask(over), (c) => o.kindOfCard(c.kind)));
same(pick({}).length, 4, 'no filter keeps every card');
same(pick({ words: o.wordsOf('lighthouse') }), ['A lighthouse documentary', 'Lighthouse Song', 'Kept: lighthouse notes'], 'the words narrow by title');
same(pick({ type: 'audio' }), ['Lighthouse Song'], 'WHAT KIND audio keeps the songs only');
same(pick({ type: 'video' }), ['Big Buck Bunny', 'A lighthouse documentary'], 'WHAT KIND video keeps the videos only');
same(pick({ type: 'text' }), ['Kept: lighthouse notes'], 'WHAT KIND text keeps the pages only');
same(pick({ type: 'image' }), [], 'a kind no card is keeps none');
same(pick({ sourceWord: 'vimeo' }), ['A lighthouse documentary'], 'WHERE FROM keeps the cards from that site');
same(pick({ sourceWord: 'youtube', words: o.wordsOf('song') }), ['Lighthouse Song'], 'source, words and kind combine');
for (const [name, over] of [['a creator', { creators: 1 }], ['a language', { lang: true }], ['ON NOW', { live: true }]]) {
  same(pick(over), [], name + ' is a filter a card cannot answer: none, never every card');
  same(o.originUnfit(ask(over)).length, 1, name + ' is named as the filter a card cannot answer');
}
same(o.originUnfit(ask({})), [], 'nothing unfit with no such filter');
same(o.kindOfCard('video') + o.kindOfCard('music') + o.kindOfCard('page'), 'videoaudiotext', 'a card kind maps to the WHAT KIND words');

done();
