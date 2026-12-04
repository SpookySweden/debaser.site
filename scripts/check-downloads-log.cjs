/*
 * The DOWNLOADS window's list (SPEC-downloads-playlists.md part 4, card R1201-44; Luke, 2026-12-01: "also for downloads
 * give a downloads tab accessable with ctrl j, and on the side bar"):
 *   npx tsc app/lib/downloads/download-log.ts app/lib/downloads/downloads-window.ts --outDir Temp/out-downloads-log --rootDir app --module commonjs --target es2022 --lib es2022,dom --skipLibCheck --esModuleInterop --moduleResolution node --resolveJsonModule
 *
 * - newest first, at most 500 lines, the oldest dropped; FETCH AGAIN takes its old line's place, never a second copy
 * - × clears one line and CLEAR ALL every line, without changing the list it was given
 * - a kept copy is read back as well-formed lines only, newest first, at most 500
 * - a line says where from and as what, a refusal keeps its one plain line, and opens its title searched on MEDIA
 * - the window opens from `?downloads=1` and shutting it spends that address
 * Per account (another account's list reads as nothing) is KEPT's rule (`app/lib/kept/kept.ts`), proved in a browser by
 * `scripts/drive-downloads.cjs`, with Ctrl+J.
 */
const { join } = require('node:path');

const OUT = join(__dirname, '..', 'Temp', 'out-downloads-log', 'lib', 'downloads');
const log = require(join(OUT, 'download-log.js'));
const slot = require(join(OUT, 'downloads-window.js'));

process.exitCode = 1;
let passed = 0;
const fail = (message) => {
  console.log(`FAIL ${message}`);
  process.exit(1);
};
const ok = (condition, message) => {
  if (!condition) fail(message);
  passed += 1;
};
const same = (a, b, message) => ok(JSON.stringify(a) === JSON.stringify(b), `${message} (got ${JSON.stringify(a)})`);

const again = (title = 'A Film', platform = 'internet_archive', choice = 'video') => ({ platform, externalId: 'film_1', kind: 'video', title, choice });
const at = (minute) => new Date(Date.UTC(2026, 11, 4, 12, minute));
const line = (n) => log.lineFor(again(`Film ${n}`), { state: 'sent', name: `film-${n}.mp4` }, at(n % 60), `id-${n}`);

/* --- newest first, the cap ------------------------------------------------------------------------------ */

same(log.DOWNLOAD_LOG_CAP, 500, 'the cap is 500');
let list = [];
for (let n = 1; n <= 3; n += 1) list = log.addLine(list, line(n));
same(list.map((one) => one.id), ['id-3', 'id-2', 'id-1'], 'newest first');
let full = [];
for (let n = 1; n <= 501; n += 1) full = log.addLine(full, line(n));
same([full.length, full[0].id, full[499].id, full.some((one) => one.id === 'id-1')], [500, 'id-501', 'id-2', false], 'at most 500, the oldest dropped');
const before = JSON.stringify(list);
const replaced = log.addLine(log.removeLine(list, 'id-2'), log.lineFor(again('Film 2'), { state: 'sent', name: 'film-2.mp4' }, at(9), 'id-2b'));
same(replaced.map((one) => one.id), ['id-2b', 'id-3', 'id-1'], 'FETCH AGAIN takes its old line\'s place, on top');
same(log.addLine(list, line(2)).map((one) => one.id), ['id-2', 'id-3', 'id-1'], 'the same line twice is one line');
same(JSON.stringify(list), before, 'adding never changes the list given');

/* --- × and CLEAR ALL ------------------------------------------------------------------------------------ */

same(log.removeLine(list, 'id-2').map((one) => one.id), ['id-3', 'id-1'], '× clears that line only');
same(log.removeLine(list, 'nope').length, 3, '× of a line not there changes nothing');
same(JSON.stringify(list), before, '× never changes the list given');

/* --- a kept copy read back ------------------------------------------------------------------------------ */

same(log.cleanList(null), [], 'nothing kept reads as no lines');
same(log.cleanList('a string'), [], 'a broken copy reads as no lines');
same(log.cleanList([{ id: 'x' }, null, 7, line(5), { ...line(6), state: 'maybe' }, line(7)]).map((one) => one.id), ['id-7', 'id-5'], 'only well-formed lines, newest first');
same(log.cleanList(full.concat([line(502)])).length, 500, 'a kept copy over the cap reads as 500');

/* --- what a line says --------------------------------------------------------------------------------- */

const sent = log.lineFor(again('  Night of the Living Dead  '), { state: 'sent', name: 'night.mp4' }, at(1), 'a');
same([sent.title, sent.from, sent.as, sent.state, sent.words, sent.again.choice], ['Night of the Living Dead', 'INTERNET ARCHIVE', 'VIDEO', 'sent', undefined, 'video'], 'a sent line');
same(log.lineFor(again('Book', 'books', 'book'), { state: 'sent', name: 'book.epub' }, at(1), 'b').as, 'EPUB', 'a book as EPUB');
same(log.lineFor(again('Audiobook', 'audiobooks', 'audio'), { state: 'sent', name: 'whole.zip' }, at(1), 'c').as, 'ZIP', 'a whole audiobook as ZIP');
same(log.lineFor(again('Song', 'podcast', 'audio'), { state: 'sent', name: 'ep.mp3' }, at(1), 'd').from, 'PODCAST', 'where from, as the reader reads it');
const refused = log.lineFor(again('Busy', 'internet_archive', 'audio'), { state: 'refused', words: 'BUSY: TRY AGAIN.' }, at(1), 'e');
same([refused.state, refused.words, refused.as], ['refused', 'BUSY: TRY AGAIN.', 'AUDIO'], 'a refusal keeps its one plain line');
same(log.lineFor(again('   '), { state: 'sent', name: 'x.ogv' }, at(1), 'f').title, 'UNTITLED', 'no title says UNTITLED');
same(log.openHref({ title: 'Rock & Roll / 1950?' }), '/media?q=Rock%20%26%20Roll%20%2F%201950%3F', 'a line opens its title searched on MEDIA');
const now = new Date(2026, 11, 4, 18, 30);
same(log.whenWords(new Date(2026, 11, 4, 9, 5).toISOString(), now), 'TODAY 09:05', 'when: today');
same(log.whenWords(new Date(2026, 10, 30, 23, 59).toISOString(), now), '30.11 23:59', 'when: another day');
same(log.whenWords('not a date', now), '', 'when: a broken date says nothing');

/* --- the window's address ----------------------------------------------------------------------------- */

same(slot.DOWNLOADS_HREF, '/forum?downloads=1', 'the shelf key\'s address');
same([slot.downloadsRequested('?downloads=1'), slot.downloadsRequested('?history=1'), slot.downloadsAddressSpentByClose('?tab=x&downloads=1')], [true, false, true], '?downloads=1 opens it, and shutting spends it');
same(slot.downloadsWindowState().open, false, 'shut at first');
slot.toggleDownloads();
same(slot.downloadsWindowState().open, true, 'a press opens it');
slot.toggleDownloads();
same(slot.downloadsWindowState().open, false, 'a second press shuts it');

console.log(`check-downloads-log: all ${passed} passed`);
process.exitCode = 0;
