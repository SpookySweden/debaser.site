/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * FORUM on the phone as one page (docs/phone.md, "FORUM, one page"), driven as a phone against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-forum-one-page.cjs --part <look|ways|write|rest|sizes> [--theme dark|default]
 *   look    pictures: the top with the cover, the foot line, far down the page; nothing new; a first visit
 *   ways    the foot line goes and comes, the cover's lines glide, back to the same spot, one post's address, a stranger, FIND
 *   write   an answer, a half-written one over a reload, a new post with a picture, what is read stays read
 *   rest    a pin, a tag, what waits, a letter, a report, a moderator's keys, a stream's record, the dots, a video over the foot line
 *   sizes   360, 390, 412, 430: nothing sideways, 44 px to touch, words 18 px and more
 */
const { join } = require('node:path');
const { phone, until, sleep, ok, look, sheetOf, sideways, results, errors, PART, findChrome, chromium } = require('./drive-disc.cjs');

const PICTURE = join(__dirname, '..', 'assets', 'concepts', 'concept-sheet-01.png');
const SHEET = { src: '/assets/concepts/concept-sheet-01.png', alt: 'A figure study in colour', width: 1200, height: 1600 };
const HOUR = 3600000;
const ago = (hours) => new Date(Date.now() - hours * HOUR).toISOString();
const PEOPLE = { tess: 'TESS', birke: 'BIRKE', oda: 'ODA', juno: 'JUNO', 'drive-c': 'DRIVE C', long: 'BARTHOLOMEW OF THE LONG HARBOUR' };
const by = (id) => ({ id, displayName: PEOPLE[id] });
const says = (post, list) => list.map(([who, hours, body, more = {}], i) => ({ id: `${post}-a${i + 1}`, threadId: post, body, author: by(who), createdAt: ago(hours), tags: [], ...more }));
const WALK = ['I walked it on Sunday. Two hours, and my feet knew it.', 'Is the bridge open again?', 'Yes, since spring.', 'Then I come too.'];
const made = (id, who, hours, title, body, comments = [], more = {}) => ({ id, title, body, author: by(who), createdAt: ago(hours), anchor: { kind: 'board', id: 'board-general', label: 'GENERAL BOARD', href: '/forum' }, tags: [], comments: says(id, comments), origin: 'user', ...more });
const THREADS = [
  made('lights', 'tess', 3, 'The tram lights were on last night', 'No tram has gone down that street for eleven years. At ten past two the signal at the corner went green, and went red again.\n\nHas anybody else seen it?', [['birke', 2, 'Yes. Twice. I thought it was me.'], ['oda', 1, 'Same time both nights?', { parentId: 'lights-a1' }], ['birke', 0.4, 'Ten past two. I wrote it on my hand.', { parentId: 'lights-a2' }]]),
  made('mine', 'drive-c', 90, 'Which film on Friday?', 'Something with rain in it.', [['tess', 80, 'The one with the lift.'], ['oda', 5, 'I bring the soup.']]),
  made('figure', 'juno', 26, 'Figure study, first colours', 'The coat is still wrong.', [], { media: SHEET, tags: [{ id: 'user:study', kind: 'user', label: 'STUDY' }] }),
  made('walk', 'oda', 75, 'The long way round the harbour', 'Who has walked the whole of it?', Array.from({ length: 40 }, (_, i) => [['tess', 'birke', 'juno'][i % 3], 70 - i, WALK[i % 4]])),
  made('song', 'oda', 100, 'This one, with the windows open', 'Wait for the second half.', [['tess', 96, 'Played it three times.']], { track: { src: '/drive-audio/song-1.wav', title: 'DRIVE SONG 1', credit: 'THE DRIVE', tags: [], length: '2:00' } }),
  made('one', 'birke', 170, 'Film on Friday?', 'Film on Friday?'),
  made('word', 'oda', 340, 'Words that are longer than the thing they name', 'Donaudampfschifffahrtsgesellschaftskapitän is the man who steers a boat. **Keep** going, as on https://example.test/words.', [['birke', 330, 'Fussbodenschleifmaschinenverleih.']]),
  made('longname', 'long', 400, 'A post by somebody with a long name', 'Some have more name than others.', [['birke', 390, 'I can see that.'], ['long', 380, 'You are not the first to say so.', { parentId: 'longname-a1' }], ['oda', 379.5, 'Nor the last.', { parentId: 'longname-a2' }]]),
  ...Array.from({ length: 45 }, (_, i) => made(`old-${i + 1}`, 'juno', 1000 + i * 24, `An older post, number ${45 - i}`, 'Some words from a while ago, long enough to be read.')),
  made('room', 'tess', 4, 'A stream last night', 'Somebody was live.', [], { anchor: { kind: 'board', id: 'watch:abc', label: 'STREAM', href: '/stream' } }),
];
/** Everything read five hours ago and more; `lights`, `mine` and `figure` have something new. */
const MARKS = { walk: ago(30), song: ago(30), one: ago(30), word: ago(30), mine: ago(30), longname: ago(30) };

const post = (id) => `[data-fp-post="${id}"]`;
const field = (id) => `[data-fp-field="${id}"]`;
const topOf = (page, what) => page.evaluate((each) => Math.round(document.querySelector(each)?.getBoundingClientRect().top ?? -9999), what);
const far = (page) => page.evaluate(() => Math.round(document.querySelector('.disc-page[data-up]').scrollTop));
const jump = (page, top) => page.evaluate((to) => document.querySelector('.disc-page[data-up]').scrollTo({ top: to, behavior: 'instant' }), top);
/** What must never move: the head stands at the top of the screen and the page fills it. */
const inPlace = (page) => page.evaluate(() => [document.querySelector('.disc-head').getBoundingClientRect().top, document.querySelector('.disc-page[data-up]').getBoundingClientRect().top, window.scrollY].map(Math.round).join());
/** The foot line as an eye sees it: in sight, or gone under the edge. */
const footIn = (page) => page.evaluate(() => { const r = document.querySelector('[data-disc-foot]').getBoundingClientRect(); return r.top < innerHeight - 30 && Math.abs(r.bottom - innerHeight) < 2; });

async function ready(browser, size = {}, { marks = MARKS, at = '/m/disc/forum', wait = '[data-disc-foot]', pins = [], moderation = null, more = [], elsewhere = null } = {}) {
  const all = await phone(browser, size);
  await all.context.addInitScript(([threads, read, me, pins, moderation, elsewhere]) => {
    if (window.location.protocol !== 'http:' || window.localStorage.getItem('drive.forum') !== null) return;
    window.localStorage.setItem('drive.forum', '1');
    window.localStorage.setItem('debaser.disc.returned.v1', '1');
    window.localStorage.setItem('debaser.forum.ugc.v2', JSON.stringify({ version: 2, pins, threads }));
    window.localStorage.setItem('debaser.forum.read.v1', JSON.stringify({ version: 1, accounts: { [me]: read } }));
    if (moderation !== null) window.localStorage.setItem('debaser.moderation.mock.v1', JSON.stringify(moderation));
    if (elsewhere !== null) window.localStorage.setItem('debaser.user-settings.mock.v1', JSON.stringify({ [me]: { settings: {}, read_marks: elsewhere } }));
  }, [[...more, ...THREADS], marks, size.signedIn === false ? 'guest' : 'drive-c', pins, moderation, elsewhere]);
  await all.go(at);
  await all.page.waitForSelector(wait);
  await sleep(1200);
  return all;
}

/** What comes in while one reads waits on a key; a video stands on the foot line. */
async function waitsAndVideo(page) {
  const names = () => page.locator('[data-fp-post] .fp-title').allTextContents();
  // Eleven minutes in another part: on coming back it is a new look, settled without the post that is hidden.
  const part = (label) => page.locator('.disc-part', { hasText: new RegExp(`^${label}$`) }).tap();
  const before = (await page.locator('[data-fp-row]').count());
  await until(async () => (await far(page)) === 0, 2000);
  await page.evaluate((each) => document.querySelector(each).scrollIntoView({ block: 'end', behavior: 'instant' }), `${post('mine')} .fp-writer`);
  await sleep(1600);
  await part('GALLERY');
  await until(async () => /view=gallery/.test(page.url()), 5000);
  await sleep(1200);
  await page.evaluate(() => { const real = Date.now.bind(Date); Date.now = () => real() + 11 * 60000; });
  await part('POSTS');
  await page.waitForSelector('[data-fp-row]');
  await sleep(1500);
  ok('after ten minutes away it is a new look, from the top: what one had read is no news', before === 3 && (await page.locator('[data-fp-row]').count()) < 3 && (await far(page)) < 3, `${before} then ${await page.locator('[data-fp-row]').count()}, at ${await far(page)}`);
  ok('(the hidden post is not there yet)', !(await names()).includes('Written while you read'));
  await page.evaluate((each) => document.querySelector(each).scrollIntoView({ behavior: 'instant', block: 'center' }), field('walk'));
  await page.fill(field('walk'), 'I come too, on Sunday.');
  await sleep(400);
  const spot = await far(page);
  await page.evaluate(() => { window.localStorage.setItem('debaser.moderation.mock.v1', JSON.stringify({ hidden: {} })); window.dispatchEvent(new StorageEvent('storage', { key: 'debaser.moderation.mock.v1' })); });
  ok('what comes in while one reads waits on a key, and nothing moves', (await until(async () => (await page.locator('[data-fp-waiting]').textContent({ timeout: 500 })) === '1 NEW', 8000)) === true && Math.abs((await far(page)) - spot) < 3 && !(await names()).includes('Written while you read'), `${spot} ${await far(page)}`);
  await jump(page, 0);
  await sleep(400);
  await look(page, 'one-16-waiting');
  await jump(page, spot);
  await page.locator('[data-fp-waiting]').evaluate((key) => key.click());
  ok('the key brings it, at the top', (await until(async () => (await far(page)) < 3 && (await page.locator('[data-fp-row] strong').allTextContents()).includes('Written while you read'), 6000)) === true, `${await far(page)} ${(await page.locator('[data-fp-row] strong').allTextContents()).join('|')}`);

  await page.evaluate(() => { const box = document.createElement('div'); box.id = 'video-stand-in'; box.style.height = '120px'; document.querySelector('.disc-video').append(box); });
  const edges = () => page.evaluate(() => [document.querySelector('#video-stand-in').getBoundingClientRect().bottom, document.querySelector('.disc-page[data-up] .disc-foot').getBoundingClientRect().top, innerHeight].map(Math.round));
  await sleep(400);
  const stands = await edges();
  ok('a playing video stands on the foot line, not over it', Math.abs(stands[0] - stands[1]) < 2 && stands[1] < stands[2] - 30, stands.join(' '));
  await page.evaluate(() => document.querySelector('#video-stand-in').remove());
}

/** What is behind the dots. */
async function rides(browser, KEEPER) {
  const { page, context } = await ready(browser, {}, { moderation: KEEPER });
  const open = async (id) => { await page.evaluate((each) => document.querySelector(each).scrollIntoView({ behavior: 'instant' }), post(id)); await sleep(250); await page.locator(`${post(id)} [data-fp-more]`).first().tap(); await page.waitForSelector('.fp-sheet .fp-line'); await sleep(400); };
  await open('figure');
  await look(page, 'one-17-moderator');
  await page.locator('.fp-sheet [data-mod-tools-key]').tap();
  await sleep(400);
  ok('a moderator has the keys behind the dots', /HIDE|PIN/.test(await page.locator('.fp-moderator').textContent()), (await page.locator('.fp-moderator').textContent()).slice(0, 80));
  await look(page, 'one-18-moderator-keys');
  await page.locator('.fp-sheet [data-report-key]').tap();
  ok('REPORT opens the form', (await until(async () => /report/i.test(await page.locator('[role=dialog]').last().innerText({ timeout: 500 })) && (await page.locator('.fp-sheet').count()) === 0, 6000)) === true);
  await sleep(400);
  await look(page, 'one-19-report');
  await page.goBack();
  await until(async () => (await page.locator('[role=dialog]').count()) === 0, 3000);
  await open('figure');
  await page.locator('.fp-sheet .fp-line', { hasText: 'LETTER' }).tap();
  await sleep(5000);
  await look(page, 'one-20-letter');
  await context.close();
}

const PARTS = {
  async look(browser) {
    const { page, swipe, context } = await ready(browser);
    await look(page, 'one-1-top');
    const rows = await page.locator('[data-fp-row] strong').allTextContents();
    ok('the cover: one\'s own post with an answer first, then the newest', rows.join('|') === 'Which film on Friday?|The tram lights were on last night|Figure study, first colours', rows.join('|'));
    const cover = await page.evaluate(() => Math.round(document.querySelector('.fp-cover').offsetHeight));
    ok('the cover of three is short: a quarter of the screen at most', cover <= 211, `${cover} px`);
    ok('a stream record is not among the posts', (await page.locator(post('room')).count()) === 0);
    for (let i = 0; i < 5; i += 1) { await swipe([250, 660], [250, 200], 260, 60); await sleep(500); }
    await look(page, 'one-2-far-down');
    await swipe([250, 400], [250, 480], 220, 60);
    await sleep(500);
    await look(page, 'one-3-foot');
    await page.evaluate(() => [...document.querySelectorAll('.fp-band')][0].scrollIntoView({ block: 'center', behavior: 'instant' }));
    await sleep(400);
    await look(page, 'one-4-band');
    for (const id of ['walk', 'song', 'word', 'longname', 'old-30']) { await page.evaluate((each) => document.querySelector(each).scrollIntoView({ behavior: 'instant' }), post(id)); await sleep(350); await look(page, `one-5-${id}`); }
    await context.close();
    const read = Object.fromEntries(THREADS.map((each) => [each.id, ago(0)]));
    const still = await ready(browser, {}, { marks: read });
    ok('nothing new: said in one line, and then words', (await still.page.locator('.fp-cover').textContent()).includes('NOTHING NEW') && (await topOf(still.page, post('lights'))) < 260);
    await look(still.page, 'one-6-nothing-new');
    await still.context.close();
    const both = await ready(browser, {}, { elsewhere: read });
    ok('what was read on another machine is not new here', (await until(async () => (await both.page.locator('.fp-cover').textContent()).includes('NOTHING NEW'), 5000)) === true, (await both.page.locator('.fp-cover').textContent()).slice(0, 80));
    await both.context.close();
    const first = await ready(browser, {}, { marks: {} });
    ok('somebody who was never here is told nothing is new', (await first.page.locator('.fp-new').count()) === 0);
    await look(first.page, 'one-7-first-visit');
  },

  async ways(browser) {
    const { page, swipe, context } = await ready(browser);
    ok('the foot line is there as one comes in', await footIn(page));
    const homes = () => page.locator('[data-disc-home]:visible, [data-disc-foot-home]:visible').count();
    ok('HOME stands once', (await homes()) === 1, String(await homes()));
    await swipe([250, 660], [250, 260], 300, 60);
    await sleep(600);
    ok('it goes while one reads down', !(await footIn(page)));
    await swipe([250, 400], [250, 480], 220, 60);
    await sleep(600);
    ok('it comes again on turning up a little', await footIn(page));
    for (const at of [4000, 9000, 14000]) {
      await jump(page, at);
      await swipe([250, 660], [250, 300], 300, 60);
      await sleep(500);
      const gone = !(await footIn(page));
      await swipe([250, 400], [250, 450], 220, 60);
      await sleep(500);
      ok(`and so it does ${at} px down`, gone && (await footIn(page)), `gone ${gone}`);
    }
    await page.locator('[data-disc-foot-home]').tap();
    ok('its HOME brings the whole record', (await until(async () => page.evaluate(() => document.querySelector('.disc-root').dataset.near === 'deck'), 4000)) === true);
    await page.goBack();
    await page.waitForSelector('[data-fp-row]');
    await sleep(900);
    await jump(page, 0);
    await sleep(300);
    await page.locator('[data-fp-row]').nth(1).tap();
    await sleep(1400);
    ok('a line of the cover glides to its post', Math.abs((await topOf(page, post('lights'))) - 110) < 60, String(await topOf(page, post('lights'))));
    const spot = await far(page);
    await page.locator(`${post('lights')} .fp-name`).first().tap();
    ok('a name leads to the person', (await until(async () => /profile\/tess/.test(page.url()), 6000)) === true, page.url());
    await sleep(900);
    await page.goBack();
    await page.waitForSelector(post('lights'));
    await sleep(1500);
    ok('back is the same spot, and the same page', Math.abs((await far(page)) - spot) < 3 && (await page.locator('[data-fp-row]').count()) === 3, `${spot} ${await far(page)}`);
    await jump(page, 0);
    await sleep(500);
    await page.locator('[data-fp-finds]').tap();
    await page.fill('[data-fp-find]', 'number 2');
    await sleep(300);
    await look(page, 'one-8-find');
    await page.evaluate(() => { const from = performance.now(); window.__way = []; document.addEventListener('scroll', (event) => { const it = event.target; const name = it === document ? 'document' : it.className; if (window.__way.length < 60) window.__way.push(`[${Math.round(performance.now() - from)} ${name} ${Math.round(it === document ? window.scrollY : it.scrollTop)}]`); }, true); const tell = () => { window.__way.push(`${Math.round(performance.now() - from)}:${Math.round(document.querySelector('.disc-page[data-up]').scrollTop)}`); if (performance.now() - from < 2500) setTimeout(tell, 150); }; tell(); });
    await page.locator('.fp-sheet .fp-line', { hasText: /number 2$/ }).tap();
    await sleep(2600);
    ok('FIND goes to a post that lay folded', Math.abs((await topOf(page, post('old-44'))) - 110) < 80, `${await topOf(page, post('old-44'))}, the way: ${(await page.evaluate(() => window.__way)).join(' ')}`);
    ok('and the record stays in its place', (await inPlace(page)) === '0,0,0', await inPlace(page));
    await look(page, 'one-8b-found');
    await context.close();
    const shared = await ready(browser, {}, { at: '/m/disc/thread/walk#comment-walk-a3', wait: post('walk') });
    await sleep(1200);
    const answer = await topOf(shared.page, '#comment-walk-a3');
    ok('the address of one answer opens its post there', answer >= 105 && answer < 500, String(answer));
    await look(shared.page, 'one-9-shared');
    await shared.context.close();
    const stranger = await ready(browser, { signedIn: false }, { at: '/m/disc/thread/lights', wait: post('lights') });
    ok('a stranger reads the one post', (await stranger.page.locator('[data-fp-post]').count()) === 1);
    await stranger.page.fill(field('lights'), 'I saw it too');
    await look(stranger.page, 'one-10-stranger');
    await stranger.page.locator(`${post('lights')} .fp-send`).tap();
    ok('sending asks for a name', (await until(async () => /account/.test(stranger.page.url()), 6000)) === true, stranger.page.url());
    await stranger.go('/m/disc/thread/lights');
    await stranger.page.waitForSelector(field('lights'));
    ok('and his words are kept', (await until(async () => (await stranger.page.inputValue(field('lights'))) === 'I saw it too', 5000)) === true);
  },

  async write(browser) {
    const { page, go } = await ready(browser);
    await page.fill(field('lights'), 'Half of an answ');
    await go('/m/disc/forum');
    await page.waitForSelector(field('lights'));
    ok('a half-written answer is kept over a reload', (await until(async () => (await page.inputValue(field('lights'))) === 'Half of an answ', 5000)) === true);
    await page.fill(field('lights'), 'I will stand there tonight.');
    await page.locator(`${post('lights')} .fp-send`).tap();
    ok('an answer stands at the end of its post', (await until(async () => /stand there tonight/.test(await page.locator(`${post('lights')} .fp-said`).last().textContent()), 5000)) === true);
    const told = await page.locator('[data-fp-row]', { hasText: 'The tram lights' }).textContent();
    ok('the cover still says what others said, not one\'s own answer', /BIRKE answered ODA/.test(told), told);
    ok('the line is empty again', (await page.inputValue(field('lights'))) === '');
    await page.locator(`${post('lights')} .fp-said [data-fp-more]`).first().tap();
    await sleep(400);
    await look(page, 'one-11-more');
    await page.locator('.fp-sheet .fp-line', { hasText: 'ANSWER' }).tap();
    await sleep(700);
    await sleep(700);
    const line = await topOf(page, field('lights'));
    ok('and the line one answers on is in the middle of the screen, the record in its place', line > 200 && line < 600 && (await inPlace(page)) === '0,0,0' && (await page.evaluate(() => document.activeElement?.getAttribute('data-fp-field'))) === 'lights', `${line}, ${await inPlace(page)}`);
    await look(page, 'one-11b-answer-one');
    ok('ANSWER writes to that one person', /TO BIRKE/.test(await page.locator(`${post('lights')} .fp-writer`).textContent()));
    await jump(page, 0);
    await sleep(500);
    await page.locator('[data-fp-say]').tap();
    await page.fill(field('new'), 'Found at the market\nTwo coins, and it still smells of paint.');
    await page.locator('.fp-sheet input[type=file][accept="image/*"]').first().setInputFiles(PICTURE);
    await page.waitForSelector('.fp-sheet .fp-picked');
    await look(page, 'one-12-new-post');
    await page.locator('.fp-sheet .fp-send').tap();
    const stands = await until(async () => (await page.locator('[data-fp-post]').first().locator('.fp-picture img').count()) === 1 && /Found at the market/.test(await page.locator('[data-fp-post]').first().textContent()), 15000);
    ok('a new post with its picture stands first', stands === true, await page.locator('.fp-sheet [role=status]').textContent().catch(() => ''));
    await sleep(1200);
    await look(page, 'one-13-posted');
    await page.evaluate((each) => document.querySelector(each).scrollIntoView({ block: 'end', behavior: 'instant' }), `${post('mine')} .fp-writer`);
    await sleep(1600);
    await go('/m/disc/forum');
    await page.waitForSelector('[data-disc-foot]');
    await sleep(800);
    const rows = await page.locator('[data-fp-row] strong').allTextContents();
    ok('what one read to its end is not new the next time', !rows.includes('Which film on Friday?'), rows.join('|'));
  },

  async rest(browser) {
    const KEEPER = { moderators: [{ id: 'drive-c', owner: true, addedAt: ago(9999) }] };
    const SLY = { ...made('sly', 'tess', 0.02, 'Written while you read', 'It came in behind your back.'), author: { id: 'sly', displayName: 'SLY' } };
    const TALKED = made('talked', 'tess', 130, 'STREAM :: NIGHT ROOM', 'Somebody was live.', [['oda', 128, 'I fell asleep at the end.']], { anchor: { kind: 'board', id: 'watch:def', label: 'STREAM', href: '/stream' } });
    const { page, context } = await ready(browser, {}, { more: [TALKED], marks: { ...MARKS, talked: ago(30) }, moderation: KEEPER, pins: [{ threadId: 'word', pinnedById: 'debaser-site', pinnedByName: 'DEBASER', pinnedAt: ago(20), expiresAt: null }] });
    const names = () => page.locator('[data-fp-post] .fp-title').allTextContents();
    const order = await names();
    ok('a pinned post lies first among what was read, and says so', order[3].startsWith('Words that are longer') && (await page.locator(`${post('word')} .fp-pinned`).count()) === 1, order.slice(0, 5).join('|'));
    ok('read, and nothing new on it, it is only its name and the way to read it again', (await page.locator(`${post('word')}[data-fp-short]`).count()) === 1 && (await page.locator(`${post('word')} :is(.fp-words, textarea)`).count()) === 0);
    await page.locator(`${post('word')} [data-fp-again]`).tap();
    ok('one touch and it is whole again, its answers and the line to answer on', (await until(async () => (await page.locator(`${post('word')} .fp-words`).count()) === 2 && (await page.locator(field('word')).count()) === 1, 3000)) === true);
    ok('a stream somebody answered is among the posts, the others are not', (await page.locator(post('talked')).count()) === 1 && (await page.locator(post('room')).count()) === 0);
    await page.evaluate((each) => document.querySelector(each).scrollIntoView({ behavior: 'instant' }), post('talked'));
    await sleep(300);
    await look(page, 'one-14-stream');
    const dropped = await page.evaluate(() => [...document.querySelectorAll('.fp-who')].filter((each) => Math.abs(each.querySelector('.fp-dots').getBoundingClientRect().top - each.querySelector('.fp-name').getBoundingClientRect().top) > 3).map((each) => each.textContent.slice(0, 50)));
    ok('the dots stand on the line of the name, always', dropped.length === 0, dropped.slice(0, 3).join(' | '));

    await page.locator(`${post('figure')} .fp-tag`).tap();
    ok('a tag shows only its posts', (await until(async () => (await names()).join() === 'Figure study, first colours', 5000)) === true, `${page.url()} ${(await names()).slice(0, 3).join('|')}`);
    await sleep(500);
    ok('and how many they are stands above them', /^1 WITH #study\. SHOW ALL/i.test(await page.locator('.fp-page > .fp-line', { hasText: 'SHOW ALL' }).innerText()) && (await page.locator('.fp-cover').count()) === 0);
    await look(page, 'one-15-tag');
    await page.locator('.fp-page > .fp-line', { hasText: 'SHOW ALL' }).tap();
    ok('and SHOW ALL shows all again', (await until(async () => (await names()).length > 20, 5000)) === true, page.url());

    await context.close();
    await rides(browser, KEEPER);

    // A moderator has hidden a post and shows it again while one reads: to the page that is a post that has just come.
    await waitsAndVideo((await ready(browser, {}, { more: [SLY], moderation: { hidden: { 'thread:sly': { reason: 'DRIVE', authorId: 'sly' } } } })).page);
  },

  async sizes(browser) {
    for (const [width, height] of [[360, 640], [390, 844], [412, 915], [430, 932]]) {
      const { context, page } = await ready(browser, { width, height });
      const small = await page.evaluate(() => {
        const box = document.querySelector('.fp-page');
        const keys = [...box.querySelectorAll('button, textarea, a')].filter((each) => each.offsetParent !== null && each.closest('.fp-words') === null);
        return [
          ...keys.filter((each) => each.offsetHeight < 44 || each.offsetWidth < 44).map((each) => `${each.className || each.tagName} ${each.offsetWidth}x${each.offsetHeight}`),
          ...[...box.querySelectorAll('.fp-words, .fp-title, textarea')].filter((each) => parseFloat(getComputedStyle(each).fontSize) < 18).map((each) => `small words ${getComputedStyle(each).fontSize}`),
        ];
      });
      const wide = await sideways(page);
      ok(`${width}x${height}: nothing sideways, 44 px to touch, words 18 px`, wide <= 1 && small.length === 0, `${wide} ${[...new Set(small)].slice(0, 5).join('; ')}`);
      if (width === 360) await look(page, 'one-360');
      await context.close();
    }
    const side = await ready(browser, { width: 844, height: 390 });
    await sleep(600);
    const head = await side.page.evaluate(() => { const box = (what) => document.querySelector(what).getBoundingClientRect(); const parts = [...document.querySelectorAll('.disc-part')].map((each) => each.getBoundingClientRect()); const name = box('.disc-name[aria-current]'); return { head: Math.round(box('.disc-head').height), apart: Math.round(parts[0].left - name.right), last: Math.round(parts.at(-1).right), low: Math.round(Math.max(...parts.map((each) => each.bottom))) }; });
    ok('on its side the parts stand in the one row with the name', head.head < 70 && head.apart > 0 && head.last < 770 && head.low <= head.head, JSON.stringify(head));
    await side.page.locator('.disc-part', { hasText: 'GALLERY' }).tap();
    ok('and a touch on one turns to it', (await until(async () => /view=gallery/.test(side.page.url()), 5000)) === true, side.page.url());
    await look(side.page, 'one-side');
    await side.context.close();
  },
};

(async () => {
  if (PARTS[PART] === undefined) {
    console.error(`drive-forum-one-page: no part ${PART}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    await PARTS[PART](browser);
  } catch (error) {
    ok('the run came to its end', false, String(error.stack ?? error.message).split('\n').slice(0, 4).join(' '));
  }
  ok('no page errors', errors.length === 0, `${errors.length}`);
  await sheetOf(browser).catch((error) => console.log(`no sheet: ${error.message}`));
  await browser.close();
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
