/*
 * UP NEXT's three cards (SPEC-up-next.md step 3; Luke, 2026-11-28: "for now up next will present three options once the
 * queue in a stream has ended"): when they show, and which three. Offline: pure rules, no browser, no database.
 *   npx tsc app/lib/watch/up-next-pick.ts app/lib/watch/up-next-series.ts --outDir Temp/out-up-next-picks --rootDir app --module commonjs --target es2022 --lib es2022,dom,dom.iterable --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');

const { cardsAllowed, endedEntry, endingTold, playedKeys, playedSet, pickCards, rotated, titleWords } = require('./out-up-next-picks/lib/watch/up-next-pick.js');
const { followsOn, offerableEpisodes, showOrder, loneEpisodeAllowed } = require('./out-up-next-picks/lib/watch/up-next-series.js');

let passed = 0;
function check(name, fn) {
  fn();
  passed += 1;
  console.log(`ok  ${name}`);
}

const video = { src: 'https://www.youtube.com/watch?v=aaaaaaaaaaa', linkKind: 'youtube', title: 'a video', youtubeCategory: '22' };
const song = { src: '/assets/audio/sleep-static/tape.mp3', linkKind: 'audio', title: 'tape' };
const podcast = { src: '/api/web/audio/podcast/hpr.4500/0', linkKind: 'audio', title: 'HPR 4500' };
const book = { ref: 'books:OL1W', inReader: true };
const audiobook = { src: '/api/web/audio/audiobooks/59/0', linkKind: 'audio', title: 'Chapter 1' };

const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
const card = (job, ref, clues, more = {}) => ({ job, ref, clues, title: 'a thing', maker: 'someone', picture: null, why: '', add: { kind: 'link', link: { url: ref, kind: 'youtube', title: ref } }, ...more });
const nothing = { played: new Set(), barred: new Set(), recentMakers: [] };
const refs = (cards) => cards.map((one) => one.ref);

check('formats never mix: after a video only videos, after a song only music, and so on', () => {
  const all = [video, song, podcast, book, audiobook];
  for (const ended of all) {
    const offered = all.flatMap((clues, at) => ['carry', 'like', 'else'].map((job) => card(job, `thing:${at}-${job}`, clues)));
    const cards = pickCards(ended, offered, nothing);
    assert.equal(cards.length, 3);
    for (const one of cards) assert.equal(one.clues, ended);
  }
});

check('one card a job, in order; a job with nothing good leaves two, never filled by another job', () => {
  const cards = pickCards(video, [card('else', 'e:1', video), card('carry', 'c:1', video), card('carry', 'c:2', video), card('like', 'l:1', song), card('else', 'e:2', video)], nothing);
  assert.deepEqual(refs(cards), ['c:1', 'e:1']);
  assert.deepEqual(pickCards(video, [], nothing), []);
});

check('the same thing is never two cards', () => {
  const cards = pickCards(video, [card('carry', yt('aaaaaaaaaaa'), video), card('like', 'https://youtu.be/aaaaaaaaaaa', video), card('like', yt('bbbbbbbbbbb'), video)], nothing);
  assert.deepEqual(refs(cards), [yt('aaaaaaaaaaa'), yt('bbbbbbbbbbb')]);
});

check('nothing played in the last 30 days, except the next unplayed one under CARRY ON', () => {
  const played = playedSet(['https://youtu.be/aaaaaaaaaaa', '/api/web/audio/podcast/hpr.1/0', 'file:f1']);
  const offered = [card('carry', yt('aaaaaaaaaaa'), video), card('like', yt('aaaaaaaaaaa'), video), card('else', 'file:f1', video)];
  assert.deepEqual(pickCards(video, offered, { ...nothing, played }), []);
  const next = pickCards(video, [card('carry', yt('aaaaaaaaaaa'), video, { nextUnplayed: true }), card('like', yt('aaaaaaaaaaa'), video, { nextUnplayed: true })], { ...nothing, played });
  assert.deepEqual(next.map((one) => one.job), ['carry']);
  // The WEB item and the address it plays at are one thing.
  assert.deepEqual(pickCards(podcast, [card('like', 'podcast:hpr.1', podcast)], { ...nothing, played }), []);
});

check('an episode file counts against its whole item, not against the other episodes', () => {
  const one = 'https://archive.org/download/show/ep1.mp4';
  const two = 'https://archive.org/download/show/ep2.mp4';
  const played = playedSet([one]);
  assert.deepEqual(refs(pickCards(video, [card('like', 'internet_archive:show', video), card('like', two, video)], { ...nothing, played })), [two]);
  assert.equal(playedKeys('https://archive.org/embed/show').own, 'internet_archive:show');
});

check('a BARR’d song is never offered, CARRY ON included', () => {
  const barred = playedSet(['/assets/audio/a.mp3']);
  const offered = [card('carry', '/assets/audio/a.mp3', song, { nextUnplayed: true }), card('like', '/assets/audio/b.mp3', song)];
  assert.deepEqual(refs(pickCards(song, offered, { ...nothing, barred })), ['/assets/audio/b.mp3']);
});

check('a maker just had a lot of comes lower in LIKE THIS and is left out of SOMETHING ELSE', () => {
  const offered = [
    card('like', 'l:ken', video, { maker: 'Ken' }),
    card('like', 'l:cy', video, { maker: 'Cy' }),
    card('else', 'e:ken', video, { maker: 'ken ' }),
    card('else', 'e:new', video, { maker: 'New' }),
  ];
  assert.deepEqual(refs(pickCards(video, offered, { ...nothing, recentMakers: ['Ken', 'Ken'] })), ['l:cy', 'e:new']);
});

check('a story show nobody started offers episode one only; started, the next one', () => {
  const episodes = (...played) => [1, 2, 3, 4].map((number) => ({ number, played: played.includes(number) }));
  const order = showOrder({ tmdbShowType: 'Scripted', genres: ['Drama'] });
  assert.equal(order, 'story');
  assert.deepEqual(offerableEpisodes(order, episodes()).map((e) => e.number), [1]);
  assert.deepEqual(offerableEpisodes(order, episodes(1, 2)).map((e) => e.number), [3]);
  assert.equal(loneEpisodeAllowed(order, 'Some Show Episode 7', false), false);
});

check('a show like Regular Show may offer any episode', () => {
  const order = showOrder({ tmdbShowType: 'Scripted', genres: ['Animation', 'Comedy', 'Family'], keywords: ['sitcom'], episodeMinutes: 11, language: 'en' });
  assert.equal(order, 'any');
  const episodes = [1, 2, 3].map((number) => ({ number, played: number === 1 }));
  assert.deepEqual(offerableEpisodes(order, episodes).map((e) => e.number), [2, 3]);
  assert.equal(loneEpisodeAllowed(order, 'Regular Show Episode 7', false), true);
});

check('PLAY FOR YOU, repeat or following: no cards', () => {
  const off = { radio: false, loop: false, following: false };
  assert.equal(cardsAllowed(off), true);
  for (const key of Object.keys(off)) assert.equal(cardsAllowed({ ...off, [key]: true }), false, key);
});

const entry = (id, over = {}) => ({ id, roomId: 'r', position: 0, inQueue: true, mediaItemId: null, link: { url: yt('aaaaaaaaaaa'), kind: 'youtube', title: id }, series: null, addedBy: 'u', addedAt: '2026-11-01T00:00:00Z', playedAt: null, playIndex: null, ...over });
const done = (id, index, over = {}) => entry(id, { playedAt: `2026-11-01T0${index}:00:00Z`, playIndex: index, ...over });
const read = (queue, room = {}) => ({ room: { currentEntryId: null, endedAt: null, clearedAt: null, origin: 'stream', ...room }, queue });

check('a queue has ended: black, nothing waiting, and something has played here', () => {
  assert.equal(endedEntry(read([done('a', 0), done('b', 1)])).id, 'b');
  assert.equal(endedEntry(read([])), null, 'a room that never played');
  assert.equal(endedEntry(read([done('a', 0), entry('next')])), null, 'something waits in the queue');
  assert.equal(endedEntry(read([done('a', 0)], { currentEntryId: 'a' })), null, 'still on screen');
  assert.equal(endedEntry(read([done('a', 0)], { clearedAt: '2026-11-02T00:00:00Z' })), null, 'cleared by STORE AND START BLANK');
  assert.equal(endedEntry(read([done('a', 0)], { endedAt: '2026-11-02T00:00:00Z' })), null, 'a closed room');
  // Somebody's own list is not the queue.
  assert.equal(endedEntry(read([done('a', 0), entry('mine', { inQueue: false })])).id, 'a');
});

check('outside CARRY ON no episode from the middle of a story; a feed of any episodes may', () => {
  const offered = [card('carry', 'c', video, { title: 'Show Episode 7', nextUnplayed: true }), card('like', 'l7', video, { title: 'Show Episode 7' }), card('like', 'l1', video, { title: 'Show Episode 1' }), card('else', 'e', video, { title: 'Show Season 2 Episode 1' })];
  assert.deepEqual(refs(pickCards(video, offered, nothing)), ['c', 'l1']);
  assert.deepEqual(refs(pickCards(podcast, [card('like', 'p', podcast, { title: 'Ep. 40' })], nothing)), []);
  assert.deepEqual(refs(pickCards(podcast, [card('like', 'p', podcast, { title: 'Ep. 40', itunesType: 'episodic' })], nothing)), ['p']);
  assert.deepEqual(refs(pickCards(song, [card('like', 's', song, { title: 'Suite Part 2' })], nothing)), ['s']);
});

check('LIKE THIS looks for the telling words of the last titles; the rotation is steady', () => {
  assert.deepEqual(titleWords(['The Hexham Tapes (Official Video)', 'Hexham heads, part 2', 'of a 1999 episode']), ['hexham', 'tapes', 'heads']);
  assert.deepEqual(titleWords(['Episode 4']), []);
  const list = [1, 2, 3, 4, 5];
  assert.deepEqual(rotated(list, 'row-a'), rotated(list, 'row-a'));
  assert.deepEqual([...rotated(list, 'row-a')].sort(), list);
  assert.notDeepEqual(rotated(list, 'row-b'), rotated(list, 'row-c'));
  assert.deepEqual(rotated([], 'x'), []);
});

check('a YouTube video YouTube said nothing about is not offered: it may be music', () => {
  const untold = { ...video, youtubeCategory: undefined };
  assert.deepEqual(pickCards(video, [card('like', 'youtube:bbbbbbbbbbb', untold), card('else', yt('ccccccccccc'), untold)], nothing), []);
  assert.deepEqual(refs(pickCards(video, [card('like', 'youtube:bbbbbbbbbbb', { ...video, youtubeCategory: '' })], nothing)), ['youtube:bbbbbbbbbbb']);
});

check('an ending that cannot say its format gets no cards', () => {
  assert.equal(endingTold({ ...video, youtubeCategory: null }), false);
  assert.equal(endingTold(video), true);
  const player = { src: 'https://archive.org/embed/some-item', linkKind: 'embed', title: 'x' };
  assert.equal(endingTold(player, null), false);
  assert.equal(endingTold(player, 'audio'), true);
  assert.equal(endingTold({ src: 'https://archive.org/download/show/ep1.mp4', linkKind: 'file', title: 'x' }, null), true);
  assert.equal(endingTold(song), true);
});

check('played under the address a room queued it at is played, and BARR’d, and twice', () => {
  const clip = { src: 'https://vimeo.com/12', linkKind: 'vimeo', title: 'a clip' };
  const offered = [card('like', 'vimeo:12', clip, { alsoAt: 'https://vimeo.com/12' })];
  const had = playedSet(['https://vimeo.com/12']);
  assert.equal(pickCards(video, offered, nothing).length, 1);
  assert.deepEqual(pickCards(video, offered, { ...nothing, played: had }), []);
  assert.deepEqual(pickCards(video, offered, { ...nothing, barred: had }), []);
  assert.equal(pickCards(video, [...offered, card('else', 'https://vimeo.com/12', clip)], nothing).length, 1);
});

check('CARRY ON from the same maker never starts mid-story; the very next numbered one may, and comes first', () => {
  const seven = card('carry', 'c:7', video, { title: 'Show Episode 7: The Cave' });
  assert.deepEqual(pickCards(video, [seven], nothing), []);
  assert.deepEqual(refs(pickCards(video, [{ ...seven, follows: true }], nothing)), ['c:7']);
  assert.deepEqual(refs(pickCards(video, [card('carry', 'c:plain', video), { ...seven, follows: true }], nothing)), ['c:7']);
  assert.deepEqual(pickCards(video, [{ ...seven, follows: true }], { ...nothing, played: playedSet(['c:7']) }), []);
  assert.equal(followsOn('Show Episode 6: The Lake', 'Show Episode 7: The Cave'), true);
  assert.equal(followsOn('Show S01E06', 'Show S01E07'), true);
  assert.equal(followsOn('Show Episode 6', 'Other Episode 7'), false);
  assert.equal(followsOn('Show Episode 6', 'Show Episode 8'), false);
  assert.equal(followsOn('Show S01E06', 'Show S02E07'), false);
  assert.equal(followsOn('A film', 'Another film'), false);
});

console.log(`${passed} up-next pick checks passed`);
