/*
 * What a QUEUE result row says, by kind (QUEUE overhaul Q2; run by `npm run checks -- --only check-queue-row-facts`): app/lib/web/queue-row-facts.ts.
 *   npx tsc app/lib/web/queue-row-facts.ts --outDir Temp/out-queue-row-facts --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - a book reads BOOK, its author with BY, its editions and a free scan; never a length
 * - a song reads SONG (AUDIOBOOK / PODCAST by where it is from), its artist and its length; never editions
 * - a video reads VIDEO, its channel and its length; a live says LIVE
 * - a picture reads PICTURE; a reading result its own kind word (PAPER, NEWS, LONG READ, TECH, else ARTICLE)
 * - nothing is made up: a missing creator or length is simply not said
 * - the kind is the one MEDIA's card reads (card-kind.ts)
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const OUT = join(__dirname, '..', 'Temp', 'out-queue-row-facts', 'lib', 'web');
const f = require(join(OUT, 'queue-row-facts.js'));
const k = require(join(OUT, 'card-kind.js'));
const { ok, same, done } = makeAsserts('QUEUE row facts');

const item = (over) => ({ id: 'x:1', platform: 'youtube', externalId: '1', kind: 'video', url: 'https://x', canonicalUrl: 'https://x', title: 'T', ...over });

const book = f.queueRowFacts(item({ platform: 'books', kind: 'text', creator: 'Bram Stoker', book: { editions: 1920, scan: true }, durationSeconds: 99 }));
same(book.kindWord, 'BOOK', 'a book reads BOOK');
same(book.who, { name: 'Bram Stoker', by: true }, 'its author reads BY');
same(book.facts, ['1920 EDITIONS', 'FREE SCAN'], 'its facts are editions and a free scan, never a length');
same(f.queueRowFacts(item({ platform: 'books', kind: 'text', book: { editions: 1 } })).facts, ['1 EDITION'], 'one edition is singular');
same(f.queueRowFacts(item({ platform: 'internet_archive', kind: 'text', creator: 'A' })).kindWord, 'BOOK', 'an Archive text is a book (the card reads it the same way)');

const song = f.queueRowFacts(item({ platform: 'soundcloud', kind: 'audio', creator: 'The Shore', durationSeconds: 245 }));
same(song.kindWord, 'SONG', 'a recording reads SONG');
same(song.who, { name: 'The Shore', by: false }, 'its artist reads plain');
same(song.facts, ['4:05'], 'its fact is its length');
same(f.queueRowFacts(item({ platform: 'audiobooks', kind: 'audio', durationSeconds: 3723 })).kindWord, 'AUDIOBOOK', 'LibriVox is an AUDIOBOOK');
same(f.queueRowFacts(item({ platform: 'audiobooks', kind: 'audio', durationSeconds: 3723 })).facts, ['1:02:03'], 'an hour reads h:mm:ss');
same(f.queueRowFacts(item({ platform: 'podcast', kind: 'audio' })).kindWord, 'PODCAST', 'a podcast reads PODCAST');

const video = f.queueRowFacts(item({ platform: 'youtube', kind: 'video', creator: 'A Channel', durationSeconds: 600 }));
same(video.kindWord, 'VIDEO', 'a video reads VIDEO');
same(video.who, { name: 'A Channel', by: false }, 'its channel reads plain');
same(video.facts, ['10:00'], 'its fact is its length');
same(f.queueRowFacts(item({ live: true, durationSeconds: 100 })).facts, ['LIVE'], 'a live says LIVE, not a length');

same(f.queueRowFacts(item({ platform: 'openverse', kind: 'image', creator: 'Someone' })).kindWord, 'PICTURE', 'a picture reads PICTURE');
same(f.queueRowFacts(item({ platform: 'paper', kind: 'text', creator: 'A. Author' })).kindWord, 'PAPER', 'a paper reads PAPER');
same(f.queueRowFacts(item({ platform: 'news', kind: 'text' })).kindWord, 'NEWS', 'news reads NEWS');
same(f.queueRowFacts(item({ platform: 'longread', kind: 'text' })).kindWord, 'LONG READ', 'a long read reads LONG READ');
same(f.queueRowFacts(item({ platform: 'wikimedia_commons', kind: 'text' })).kindWord, 'ARTICLE', 'any other text is an ARTICLE');

same(f.queueRowFacts(item({ creator: '   ' })).who, null, 'a blank creator is not said');
same(f.queueRowFacts(item({})).facts, [], 'no length, nothing said');
same(f.queueRowFacts(item({ durationSeconds: Infinity })).facts, [], 'an infinite length is no length (not Infinity:NaN:NaN)');
same(f.queueRowFacts(item({ durationSeconds: NaN })).facts, [], 'a length that is not a number is no length');
same(f.queueRowFacts(item({ durationSeconds: 0.4 })).facts, [], 'under a second is no length (not 0:00)');
same(f.queueRowFacts(item({ durationSeconds: 1 })).facts, ['0:01'], 'a second is a length');

// The words when a search fails or finds nothing: a filter is mentioned only when one is on; a reason that already advises is not doubled.
same(f.failedWords('THE ARCHIVE DID NOT ANSWER.', 0), 'THE ARCHIVE DID NOT ANSWER. TRY AGAIN.', 'no filter on: try again, no filter talk');
same(f.failedWords('THE ARCHIVE DID NOT ANSWER.', 2), 'THE ARCHIVE DID NOT ANSWER. TRY AGAIN, OR TAKE A FILTER OFF.', 'a filter on: take it off is said');
same(f.failedWords('NO ANSWER. TRY AGAIN IN A MINUTE.', 1), 'NO ANSWER. TRY AGAIN IN A MINUTE.', 'a reason that already ends in advice is left alone');
same(f.emptyWords(0), 'NOTHING FOUND. TRY OTHER WORDS.', 'nothing found, no filter on');
same(f.emptyWords(1), 'NOTHING FOUND. TRY OTHER WORDS, OR TAKE A FILTER OFF (THE CHIPS ABOVE).', 'nothing found, a filter on');

// The kind word and the platform word are shown once when they are the same.
same(f.platformWord('PODCAST', 'Podcast'), null, 'the same word as the kind is not said twice');
same(f.platformWord('VIDEO', 'Internet Archive'), 'Internet Archive', 'a different platform word is shown');
ok(k.cardKind(item({ platform: 'books', kind: 'text' })) === 'book' && k.cardKind(item({ platform: 'youtube' })) === 'video', 'the kind is MEDIA\'s card rule (card-kind.ts)');

done();
