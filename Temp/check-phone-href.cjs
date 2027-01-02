/**
 * Where a desktop link goes on the phone (SPEC-android-app.md step 8; app/lib/phone/phone-href.ts): the table PhoneLinks
 * asks on every tap inside a desktop card the phone mounts. Pure, held against phone-href.ts itself.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/phone/phone-href.ts --rootDir app --outDir Temp/phone-href-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 * What it holds:
 *   1. a post, a reply and a tag on the board go to the phone's post, the board (which finds the reply) and the board
 *      narrowed to the tag, whatever else the address says;
 *   2. the plain board, a tag pick and the phone's sorts go to /m/forum with their words; a window over the board
 *      the board's own words the phone does not offer (`?view=wall`, a sort it lacks) stay on the desktop page;
 *   3. other built places follow the proxy's rule (MEDIA's search, STREAM's ROOMS, the front door, ACCOUNT);
 *   3b. USERS and a profile (9a): /users and /profile/<id>, plain only;
 *   4. a letter (`?letter=<id>`, 8c) on any desktop page goes to /m/letters/<id>, REPORTS (`?reports=1`, 8d) to /m/reports,
 *      the DESK (`?desk`, 11a) to /m/desk, a room (`?watch=<id>`, 11a; not `new`) to /m/room/<id>, a room's own link (`?join=`) to /m/room/join,
 *      the ARCADE (`?arcade`, `?invite=<id>`, `?challenge=<id>&game=<id>`, 11b) to /m/arcade with the same words, MY MUSIC
 *      (`?music`, not VANITY) and the QUEUES (`?queues`) to MY MUSIC's tabs, SEARCH (`?search`) to /m/search with its
 *      words (R1201-18's last piece, window-words.ts, the same table the proxy asks);
 *   5. nothing that is not this site's own page is taken: another site, mailto:, /api, a file, an /m address, junk.
 */
const assert = require('node:assert/strict');
const { phoneHref, phoneThreadHref } = require('./phone-href-out/lib/phone/phone-href.js');
const { ARCADE_DEFAULT_GAME } = require('./phone-href-out/lib/games/arcade-window.js');

// Tapped on a phone post's screen, as PhoneLinks asks (window.location.href).
const PAGE = 'https://debaser.site/m/thread/here';
const at = (href) => phoneHref(href, PAGE);
let passed = 0;
const failed = [];
function check(name, run) {
  try {
    run();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (error) {
    failed.push(name);
    console.log(`  FAIL  ${name}\n        ${error.message}`);
  }
}

check('a post, a reply and a tag on the board', () => {
  assert.equal(at('/forum#thread-abc'), '/m/thread/abc');
  assert.equal(at('https://debaser.site/forum#thread-abc'), '/m/thread/abc', 'a full address on this site');
  assert.equal(at('/forum?music=1#thread-abc'), '/m/thread/abc', 'the post wins over a window word');
  assert.equal(at('/forum#thread-a%20b'), '/m/thread/a%20b', 'decoded, then encoded once');
  assert.equal(at('/forum#comment-c1'), '/m/forum#comment-c1', 'the board finds the reply');
  assert.equal(at('/forum#tag-lore'), '/m/forum?tags=lore');
  assert.equal(at('/forum#tag-user%3Alore'), '/m/forum?tags=user%3Alore');
  assert.equal(phoneThreadHref('t1', 'c 2'), '/m/thread/t1#comment-c%202');
});
check('the board itself: plain, its four tabs, tags and all six sorts go on (14b); unknown tabs and sorts stay', () => {
  assert.equal(at('/forum'), '/m/forum');
  assert.equal(at('/forum?tags=lore,art&match=all'), '/m/forum?tags=lore,art&match=all');
  assert.equal(at('/forum?sort=top&t=month'), '/m/forum?sort=top&t=month');
  assert.equal(at('/forum?view=feed'), '/m/forum?view=feed');
  for (const on of ['/forum?view=gallery', '/forum?view=streams', '/forum?view=activity', '/forum?sort=title', '/forum?sort=tags', '/forum?sort=replies']) {
    assert.equal(at(on), `/m${on}`, on);
  }
  for (const away of ['/forum?music=vanity', '/forum?view=wall', '/forum?sort=random', '/forum?layout=desktop']) {
    assert.equal(at(away), null, away);
  }
});
check('other built places follow the proxy rule', () => {
  assert.equal(at('/media?q=moon'), '/m/media?q=moon');
  // A room (11a): its window over any page is the phone's room screen; one not on yet, or a private room's link, is not.
  assert.equal(at('/media?watch=x'), '/m/room/x');
  assert.equal(at('/forum?watch=r%201'), '/m/room/r%201');
  assert.equal(at('/forum?watch=new&media=m1'), null, 'a room not on yet');
  // Changed on purpose 2027-01-02: a room's own link has its phone screen.
  assert.equal(at('/forum?watch=r1&join=' + 'a'.repeat(32)), '/m/room/join?join=' + 'a'.repeat(32), "a room's own link");
  assert.equal(at('/forum?join=' + 'a'.repeat(32) + '&search=1'), '/m/room/join?join=' + 'a'.repeat(32), "a room's own link beside another window word");
  assert.equal(at('/forum?watch=new&media=m1&music=1'), null, 'a room not on yet beside another window word');
  assert.equal(at('/api/x?watch=r1'), null, 'an API address');
  assert.equal(at('/stream'), '/m/stream');
  assert.equal(at('/stream?tab=canvases'), null);
  assert.equal(at('/'), '/m');
  assert.equal(at('/account'), '/m/account');
  assert.equal(at('/users/someone'), null, 'not an address the desktop has');
  // PEOPLE (9a): USERS and a profile, plain only; a `?letter=` over a profile is still the letter's own screen (below).
  assert.equal(at('/users'), '/m/users', 'USERS (9a)');
  assert.equal(at('/profile/someone'), '/m/profile/someone', 'a profile (9a)');
  assert.equal(at('/profile/someone#profile-comments'), '/m/profile/someone#profile-comments', 'its comments, # kept');
  assert.equal(at('/profile/a%20b'), '/m/profile/a%20b', 'the id as written');
  assert.equal(at('/profile/someone?x=1'), null, 'a word a profile does not read stays the desktop page');
  assert.equal(at('/profile/someone/x'), null, 'only one part');
  assert.equal(at('/comms'), '/m/comms', 'COMMS (8c)');
  assert.equal(at('/comms/x'), null, 'only the plain address');
  assert.equal(at('/comms?x=1'), null, 'and no words');
  // LETTERS (8c): a letter's address on any desktop page is its phone screen; a broken id is left alone.
  assert.equal(at('/forum?letter=abc-1'), '/m/letters/abc-1', 'a letter over the board');
  assert.equal(at('/profile/someone?letter=abc-1'), '/m/letters/abc-1', 'a letter over a profile');
  assert.equal(at('/recommendations?tab=sent&letter=abc-1#x'), '/m/letters/abc-1', 'with other words');
  assert.equal(at('/forum?letter=a%2Fb'), null, 'an id the desktop would not open');
  assert.equal(at('/m/letters/abc-1'), null, 'already a phone address');
  // Pages only (review, 2026-12-04): an API or file address carrying the word keeps its own job.
  assert.equal(at('/api/x?letter=abc-1'), null, 'an API address');
  assert.equal(at('/assets/x.png?letter=abc-1'), null, 'a file');
  assert.equal(at('/_next/static/x?letter=abc-1'), null, 'a build file');
  // REPORTS (8d): the bell's report alert (`?reports=1`) on any desktop page is the moderators' screen; pages only.
  assert.equal(at('/forum?reports=1'), '/m/reports', 'the alert over the board');
  assert.equal(at('/profile/someone?reports=1'), '/m/reports', 'over a profile');
  assert.equal(at('/api/x?reports=1'), null, 'an API address');
  // YOUR DESK (11a): the DESK window's word (`?desk`, any value, as deskRequested reads it) on any page is its screen.
  assert.equal(at('/forum?desk=1'), '/m/desk', 'the desk over the board');
  assert.equal(at('/profile/someone?desk=yes'), '/m/desk', 'over a profile');
  assert.equal(at('/api/x?desk=1'), null, 'an API address');
  // The ARCADE (11b): the window's three ways in, on any page, are its screen asked the same thing.
  assert.equal(at('/forum?arcade=1'), '/m/arcade', 'the floor');
  assert.equal(at('/forum?invite=i%201'), '/m/arcade?invite=i%201', 'one invitation (the bell)');
  assert.equal(at('/profile/x?challenge=u1&game=paddle-duel'), '/m/arcade?challenge=u1&game=paddle-duel', 'a challenge');
  assert.equal(at('/forum?challenge=u1&game=nonsense'), '/m/arcade?challenge=u1&game=' + ARCADE_DEFAULT_GAME, 'a game the arcade lacks: its first');
  assert.equal(at('/forum?invite='), null, 'an empty invitation says nothing');
  assert.equal(at('/api/x?arcade=1'), null, 'an API address');
  // MY MUSIC and the QUEUES (R1201-18): their windows are MY MUSIC's tabs on the phone; VANITY is not on the phone.
  assert.equal(at('/forum?music=1'), '/m/music?tab=mine', 'MY MUSIC over the board');
  assert.equal(at('/profile/someone?music=mine'), '/m/music?tab=mine', 'over a profile');
  assert.equal(at('/comms?music=1'), '/m/music?tab=mine', 'over COMMS');
  assert.equal(at('/forum?music=vanity'), null, 'VANITY');
  assert.equal(at('/forum?queues=1'), '/m/music?tab=queue', 'the QUEUES');
  assert.equal(at('/forum?queues=radio'), '/m/music?tab=radio', 'RADI-OH');
  assert.equal(at('/forum?queues=playlists'), '/m/music?tab=lists', 'PLAYLISTS');
  // SEARCH (R1201-18): `?search=1` opens it empty, other words are the search.
  assert.equal(at('/forum?search=1'), '/m/search', 'SEARCH, empty');
  assert.equal(at('/forum?search=moon'), '/m/search?q=moon', 'SEARCH with its words');
  assert.equal(at('/media?q=cats&search=moon%20river'), '/m/search?q=moon%20river', "SEARCH's words, not MEDIA's");
  assert.equal(at('/api/x?search=1'), null, 'an API address');
  // Only the window's own values cross.
  assert.equal(at('/forum?letter=abc-1&utm_source=x'), '/m/letters/abc-1', 'a junk word dropped');
});
check('only this site’s own pages are taken', () => {
  for (const away of ['https://example.com/forum#thread-x', 'http://debaser.site/forum#thread-x', 'mailto:a@b.c', '/api/web/brief', '/m/forum', '/m/thread/x', '/assets/x.png', 'javascript:void(0)', '#', '', '?x=1', '#comment-c1', 'http://[bad']) {
    assert.equal(at(away), null, JSON.stringify(away));
  }
});

if (failed.length > 0) {
  console.log(`check-phone-href: ${failed.length} FAILED, ${passed} passed`);
  process.exit(1);
}
console.log(`check-phone-href: ${passed} passed`);
