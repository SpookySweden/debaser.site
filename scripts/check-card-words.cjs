/*
 * The words line of a media card, one rule for MEDIA's page card and the dock MEDIA WINDOW's card (MEDIA redesign phase 6, l2-mediawindow-1):
 * app/lib/web/card-words.ts. Run by `npm run checks -- --only check-card-words`.
 *   npx tsc app/lib/web/card-words.ts --outDir Temp/out-card-words --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node
 *
 * - a book leads with BOOK, then its author, then where it is from, then its age
 * - a paper / news / long read / tech link leads with its kind (its platform's name) and its outlet is not said twice
 * - any other document leads with ARTICLE
 * - a video, a recording and a picture lead with nothing (the picture says it): creator, source, age
 * - the source is never the same word as the kind word (PODCAST PODCAST), a missing creator or a bad date is simply not said
 * - a live thing says LIVE where the age would be
 */
const { join } = require('node:path');
const { makeAsserts } = require('./web-search-check-kit.cjs');

const OUT = join(__dirname, '..', 'Temp', 'out-card-words', 'lib', 'web');
const w = require(join(OUT, 'card-words.js'));
const k = require(join(OUT, 'card-kind.js'));
const { ok, same, done } = makeAsserts('card words');

const NOW = Date.parse('2026-12-19T12:00:00Z');
const item = (over) => ({ id: 'x:1', platform: 'youtube', externalId: '1', kind: 'video', url: 'https://x', canonicalUrl: 'https://x', title: 'T', publishedAt: '2024-12-01T12:00:00Z', ...over });
const line = (over) => w.cardWordsLine(item(over), NOW);

const book = line({ platform: 'books', kind: 'text', creator: 'Bram Stoker' });
same(book.slice(0, 2), ['BOOK', 'Bram Stoker'], 'a book leads with BOOK, then its author');
same(book[book.length - 1], '2 yr', 'and ends with its age');
ok(book.length === 4, `book: kind, author, source, age (${JSON.stringify(book)})`);

const paper = line({ platform: 'paper', kind: 'text', creator: 'A. Author', outlet: 'Nature' });
same(paper[0], 'PAPER', 'a paper leads with PAPER (its platform name)');
ok(paper.includes('Nature') && !paper.includes('PAPER', 1), 'its outlet is said once and the kind word is not repeated as the source');
same(line({ platform: 'news', kind: 'text' })[0], 'NEWS', 'news leads with NEWS');
same(line({ platform: 'news', kind: 'text' }).filter((x) => x === 'NEWS').length, 1, 'NEWS is not said again as the source');
same(line({ platform: 'wikimedia_commons', kind: 'text' })[0], 'ARTICLE', 'any other document leads with ARTICLE');

const video = line({ platform: 'youtube', kind: 'video', creator: 'A Channel' });
same(video[0], 'A Channel', 'a video leads with its channel, no kind word');
ok(!video.includes('VIDEO'), 'the picture says it is a video');
same(line({ platform: 'internet_archive', kind: 'audio', creator: 'The Shore' })[0], 'The Shore', 'a recording leads with its artist');
same(line({ platform: 'openverse', kind: 'image' }).includes('IMAGE'), false, 'a picture says no kind word');

const pod = line({ platform: 'podcast', kind: 'audio', creator: 'Mock Host' });
same(pod.filter((x) => x.toUpperCase() === 'PODCAST').length <= 1, true, 'PODCAST is never said twice');

same(line({ creator: undefined, publishedAt: 'not a date' }).length, 1, 'no creator and no date: only the source is said');
const live = line({ live: true, creator: 'Streamer' });
same(live[live.length - 1], '● LIVE', 'a live thing says LIVE in place of the age');
ok(!live.includes('2 yr'), 'and no age beside it');
same(w.cardWordsLine(item({ creator: '   ' }), NOW).includes('   '), false, 'a blank creator is not said');
same(w.cardKindWord(item({ platform: 'books', kind: 'text' })), 'BOOK', 'cardKindWord is the lead word alone');
same(w.cardKindWord(item({})), null, 'a video has none');

// The PAGE's kind words, fixed from the card code before this function took them over (kind-bodies.tsx kindWordOf: a book 'BOOK'; an article
// 'ARTICLE', or its platform's name when it is a reading result; a video, a recording and a picture none). The page must not change.
const PAGE_WORDS = [
  [{ platform: 'books', kind: 'text' }, 'BOOK'],
  [{ platform: 'ipfs', kind: 'text' }, 'BOOK'],
  [{ platform: 'standard_ebooks', kind: 'text' }, 'BOOK'],
  [{ platform: 'anna', kind: 'text' }, 'BOOK'],
  [{ platform: 'internet_archive', kind: 'text' }, 'BOOK'],
  [{ platform: 'paper', kind: 'text' }, 'PAPER'],
  [{ platform: 'news', kind: 'text' }, 'NEWS'],
  [{ platform: 'longread', kind: 'text' }, 'LONG READ'],
  [{ platform: 'tech', kind: 'text' }, 'TECH'],
  [{ platform: 'wikimedia_commons', kind: 'text' }, 'ARTICLE'],
  [{ platform: 'youtube', kind: 'video' }, null],
  [{ platform: 'peertube', kind: 'video' }, null],
  [{ platform: 'podcast', kind: 'audio' }, null],
  [{ platform: 'audiobooks', kind: 'audio' }, null],
  [{ platform: 'openverse', kind: 'image' }, null],
];
for (const [over, word] of PAGE_WORDS) {
  const i = item(over);
  same(w.cardKindWord(i), word, `the page's kind word for ${over.platform}/${over.kind} is ${word}`);
  same(w.kindWordFor(k.cardKind(i), i), word, `kindWordFor, as the page's body calls it, says the same for ${over.platform}`);
}

/* l2-polish-1: one rule for the page and the dock. */
// S1: the names (creator, source) the page's CardWords and the dock's line both read come from ONE function.
const names = (over) => w.cardNames(item(over));
same(names({ creator: '   ' }).creator, null, 'a blank creator is not a creator (the page used to draw an empty one)');
same(names({ creator: '  Bram  ', platform: 'books', kind: 'text' }).creator, 'Bram', 'a creator is trimmed');
same(names({ platform: 'paper', kind: 'text', outlet: 'Paper' }).from, null, 'a source that is the kind word in other letters is not said again (Paper under PAPER)');
same(names({ platform: 'paper', kind: 'text', outlet: 'Nature' }).from, 'Nature', 'a reading result says its outlet');
same(names({ platform: 'youtube', kind: 'video' }).from, 'YOUTUBE', 'a video says its platform');
// S2: a creator that is the source is not said twice.
same(names({ platform: 'youtube', kind: 'video', creator: 'YouTube' }).from, null, 'creator YouTube on YOUTUBE: the source is not said again');
same(line({ platform: 'youtube', kind: 'video', creator: 'youtube' }).filter((x) => x.toUpperCase() === 'YOUTUBE').length, 1, 'YOUTUBE is said once in the line');
same(line({ platform: 'internet_archive', kind: 'video', creator: 'Internet Archive' }).filter((x) => x.toUpperCase() === 'INTERNET ARCHIVE').length, 1, 'a channel named like its platform is said once');
// S1: the line is built from the same names.
const sample = item({ platform: 'youtube', kind: 'video', creator: 'A Channel' });
const n = w.cardNames(sample);
same(w.cardWordsLine(sample, NOW).slice(0, 2), [n.creator, n.from], 'cardWordsLine says what cardNames says, in order');
// S3: a date in the future has no age (a scheduled stream is not "1 min" old).
same(line({ publishedAt: '2026-12-20T12:00:00Z' }).includes('1 min'), false, 'tomorrow does not read 1 min');
same(line({ publishedAt: '2026-12-20T12:00:00Z' }).length, 2 - 1, 'a future date says no age: creator-less, only the source is left');
same(line({ publishedAt: '2026-12-19T12:00:30Z' }).includes('1 min'), true, 'half a minute ahead (clock skew) still reads 1 min');
// S5: what keeps its whole width at a narrow size is decided here, not by a pattern in the drawing: the kind word first, the age or LIVE last.
const parts = w.cardWordsParts(item({ platform: 'books', kind: 'text', creator: 'Bram Stoker' }), NOW);
same(parts.map((p) => p.whole), [true, false, false, true], 'book: BOOK and the age keep their width; author and source give way');
const livep = w.cardWordsParts(item({ live: true, creator: 'Streamer' }), NOW);
same(livep.map((p) => p.whole), [false, false, true], 'live: the LIVE mark keeps its width');
same(w.cardWordsParts(item({ creator: 'A', publishedAt: 'x' }), NOW).some((p) => p.whole), false, 'no age, no kind word: nothing is protected');
same(w.cardWordsParts(item({ platform: 'books', kind: 'text' }), NOW).map((p) => p.text), w.cardWordsLine(item({ platform: 'books', kind: 'text' }), NOW), 'the parts say what the line says');

// YouTube's ages come to us as "12 months ago", dated that many 30-day months (365-day years) back: the card says them back in the
// same units, exactly on the border and after it, and a thing from anywhere else keeps the calendar's months.
const DAY = 86_400_000;
const ago = (days, over = {}) => line({ publishedAt: new Date(NOW - days * DAY).toISOString(), ...over }).at(-1);
same([7, 14, 30, 60, 360, 365, 730].map((days) => ago(days)), ['7 d', '14 d', '1 mo', '2 mo', '12 mo', '1 yr', '2 yr'], 'YouTube: 1 and 2 weeks, 1, 2 and 12 months, 1 and 2 years, each as YouTube said it');
same([ago(359), ago(364), ago(59)], ['11 mo', '12 mo', '1 mo'], 'and a day short of the border is still the one before');
same([60, 360, 365].map((days) => ago(days, { platform: 'internet_archive' })), ['1 mo', '11 mo', '11 mo'], 'another source keeps the calendar\'s months');

done();
