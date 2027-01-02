/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * The room on the phone (app/components/phone/rooms/seat/), driven as one or two phones against a LOCAL mock dev server only:
 *   node Temp/run-mock-drive.cjs scripts/drive-phone-seat.cjs --part <two|use|look|sizes> [--theme dark|default] [--ask none]
 *   two     two people with an account each in one room: the same film in step, chat, a comment at its moment, a jump, a hold, the next one, leaving
 *   use     one thumb: the flick into the talk, sheets, the phone's back, writing, FULL, turning the phone; the player is never made again
 *   look    pictures of every state
 *   sizes   360 to 430 upright and 640 to 932 on its side: nothing sideways, 44 px to touch, words 16 px and more, nothing on the picture
 * `--ask none` opens the room without `?try=b` (for when it is everybody's). The film is a stand-in that moves (GitHub's computers can't
 * play YouTube). The two phones are two tabs of one browser, the second signed in as somebody else: practice data goes between them as
 * the site's does between two people.
 */
const { phone, until, sleep, ok, look, sheetOf, sideways, results, errors, PART, args, findChrome, chromium } = require('./drive-disc.cjs');
const { standIn, keyboard, onPicture, read } = require('./phone-room-kit.cjs');

const ME = 'drive-c';
const FRIEND = 'drive-b';
const ASK = args.includes('--ask') && args[args.indexOf('--ask') + 1] === 'none' ? '' : '?try=b';
const ROOM = 'seat-room';
const UP = { width: 390, height: 844 };
const SIDE = { width: 844, height: 390 };
const MINE = `/m/disc/room${ASK}`;
const THEIRS = `/m/disc/room/${ROOM}${ASK}`;

/** The rooms as practice data keeps them: mine, with a film on and three waiting, and one of another evening with a comment in the same film. */
function tables({ blank = false, alone = false, people = 0, on = 'film', room: kind = {} } = {}) {
  const at = (minutes) => new Date(Date.now() - minutes * 60000).toISOString();
  const room = (id, host, label, more) => ({ id, originalHostId: host, originalHostLabel: label, hostId: host, forumThreadId: null, currentEntryId: null, positionSeconds: 0, isPlaying: false, startedAt: at(90), updatedAt: at(0), endedAt: null, origin: 'music', isPublic: true, privacy: 'open', clearedAt: null, name: null, topic: null, addMode: 'anyone', guestsCanTalk: true, chatOnDiscuss: true, ...more });
  const film = (tube, title) => ({ url: `https://www.youtube.com/watch?v=${tube}`, kind: 'youtube', title });
  const entry = (id, roomId, n, link, played, series = null) => ({ id, roomId, position: n, inQueue: true, mediaItemId: null, link, series, webRef: null, addedBy: ME, addedAt: at(80), playedAt: played === null ? null : at(60 - n), playIndex: played });
  const line = (id, roomId, play, who, name, body, minutes, seconds) => ({ id, roomId, queueEntryId: play, mediaItemId: null, authorId: who, authorLabel: name, body, mediaSeconds: seconds, createdAt: at(minutes) });
  const now = { film: film('aqz-KE-bpKQ', 'Big Buck Bunny'), song: { url: '/drive-audio/song-1.wav', kind: 'audio', title: 'A SONG OF THE DRIVE' }, theirs: { url: 'https://vidlink.pro/movie/10378', kind: 'embed', title: 'A film with a player of its own' }, still: { url: '/assets/concepts/concept-sheet-01.png', kind: 'picture', title: 'A drawing' } }[on];
  const show = (n) => ({ id: 'seat-show', title: 'The Lamp', episode: n });
  return {
    rooms: [room(ROOM, ME, 'DRIVE C', { currentEntryId: blank ? null : 'e-now', isPlaying: !blank, ...kind }), room('seat-other', FRIEND, 'DRIVE B', { origin: 'stream', endedAt: at(5000), startedAt: at(5100), updatedAt: at(5000) })],
    queue: [
      entry('e-before', ROOM, 0, film('eRsGyueVLvQ', 'Sintel'), 0),
      entry('e-now', ROOM, 1, now, 1),
      ...(blank ? [] : [entry('e-next', ROOM, 2, film('WhWc3b3KhnY', 'Spring'), null), ...[1, 2, 3].map((n) => entry(`e-show-${n}`, ROOM, 2 + n, film(`lamp000000${n}`, `Episode ${n}`), null, show(n)))]),
      entry('e-other', 'seat-other', 0, now, 0),
    ],
    messages: [
      line('l-1', ROOM, 'e-before', FRIEND, 'DRIVE B', 'This is the one with the dragon.', 40, 30),
      line('l-2', ROOM, 'e-before', ME, 'DRIVE C', 'Is it sad?', 39, 55),
      ...(alone ? [] : [line('l-3', ROOM, 'e-now', FRIEND, 'DRIVE B', 'Here it comes.', 3, 2), ...Array.from({ length: people }, (_, n) => line(`l-${n + 10}`, ROOM, 'e-now', `somebody-${n % 5}`, `SOMEBODY ${(n % 5) + 1}`, n % 3 === 0 ? 'Look at the sky in this one, it took them weeks.' : 'Yes.', 2.5 - n * 0.05, 5 + n))]),
      line('o-1', 'seat-other', 'e-other', FRIEND, 'DRIVE B', '0:07 The wind here was made by hand', 5050, 7),
      line('o-2', 'seat-other', 'e-other', FRIEND, 'DRIVE B', 'Only talk, from another evening', 5050, 7),
    ],
    crowns: [], members: [], passwords: {}, attempts: [], privateRows: [], links: {},
  };
}

async function ready(browser, { size = UP, address = MINE, rooms = {}, signedIn = true, shows = '[data-room-seat]' } = {}) {
  const all = await phone(browser, { ...size, signedIn });
  await standIn(all.context);
  await all.context.addInitScript((seed) => {
    if (window.location.protocol !== 'http:') return;
    window.localStorage.setItem('debaser.disc.returned.v1', '1');
    if (window.localStorage.getItem('debaser.watch.v1') === null) window.localStorage.setItem('debaser.watch.v1', JSON.stringify(seed));
  }, tables(rooms));
  await all.go(address);
  await all.page.waitForSelector(shows);
  return all;
}
/** A second phone in the same browser, signed in as somebody else: only what the page is told of who is signed in differs. */
async function friendOf(context, address = THEIRS) {
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (error) => { errors.push(error.message); console.log(`PAGE ERROR (friend)  ${error.message}`); });
  await page.addInitScript((who) => {
    const { getItem, setItem } = Storage.prototype;
    Storage.prototype.getItem = function (key) {
      const kept = getItem.call(this, key);
      if (key !== 'debaser.auth.mock.v1' || kept === null) return kept;
      return JSON.stringify({ ...JSON.parse(kept), sessionUserId: who });
    };
    Storage.prototype.setItem = function (key, value) {
      if (key !== 'debaser.auth.mock.v1') setItem.call(this, key, value);
    };
  }, FRIEND);
  const base = new URL(context.pages()[0].url()).origin;
  await page.goto(`${base}${address}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-room-seat]');
  return page;
}

const made = (page) => page.evaluate(() => window.__made ?? 0);
const now = (page) => page.evaluate(() => Number(document.querySelector('[data-watch-clock]')?.getAttribute('data-watch-clock') ?? -1));
const playing = (page) => page.evaluate(() => document.querySelector('[data-room-seat]').hasAttribute('data-rt-playing'));
const title = (page) => page.evaluate(() => document.querySelector('.rt-top .rt-title').textContent);
const people = (page) => page.evaluate(() => document.querySelector('[data-rt-people]').textContent);
const lines = (page) => page.evaluate(() => [...document.querySelectorAll('[data-rt-line]')].map((each) => ({ kind: each.getAttribute('data-rt-line'), at: each.getAttribute('data-rt-remark'), again: each.hasAttribute('data-rt-again'), words: each.querySelector('.rt-words').textContent, who: each.querySelector('.rt-who').textContent })));
const kept = (page) => page.evaluate(() => JSON.parse(window.localStorage.getItem('debaser.watch.v1')).messages.slice(-1)[0]);
/** Plays on a page nobody has touched yet may wait for a press. */
async function going(page) {
  if (await until(() => playing(page), 6000)) return true;
  const join = page.locator('[data-watch-join]');
  if ((await join.count()) > 0) await join.tap();
  else if ((await page.locator('.rt-time [data-rt-play]').count()) > 0) await page.locator('.rt-time [data-rt-play]').tap();
  return (await until(() => playing(page), 6000)) === true;
}
/** The line under the picture, moved as a thumb moves it. */
const seek = (page, to) => page.evaluate((at) => { const line = document.querySelector('.rt-at input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(line, String(at)); line.dispatchEvent(new Event('input', { bubbles: true })); }, to);
/**
 * Says something. (Practice data is one text both tabs write whole: when the host's beat falls on the same moment the later one wins and
 * the line is gone from it. The database has no such moment. Then it is said once more, and the run tells so.)
 */
async function write(page, words, key, again = true) {
  await page.locator('[data-rt-say]').tap();
  await page.fill('[data-rt-field]', words);
  const pin = key === '[data-rt-pin]' ? await page.locator(key).innerText() : '';
  await page.locator(key).tap();
  await sleep(700);
  const stands = await page.evaluate((said) => JSON.parse(window.localStorage.getItem('debaser.watch.v1')).messages.some((each) => each.body.endsWith(said)), words);
  if (!stands && again && (await page.locator('[data-guest-window]').count()) === 0) {
    console.log(`(practice data lost "${words}" to a beat: said again)`);
    return write(page, words, key, false);
  }
  return pin;
}

const PARTS = {
  async two(browser) {
    const { context, page } = await ready(browser);
    ok('my own room is there, the film on', (await title(page)) === 'Big Buck Bunny' && (await going(page)), await title(page));
    const friend = await friendOf(context);
    ok('a second person comes in by the address and sees the same film', (await title(friend)) === 'Big Buck Bunny' && (await going(friend)));
    ok('I see who came', (await until(async () => /^YOUR ROOM, with DRIVE B$/.test(await people(page)), 8000)) === true, await people(page));
    ok('they see whose room it is', /^DRIVE C’S ROOM$/.test(await people(friend)), await people(friend));
    ok('they hold nothing for others: MUTE, no PAUSE, and the line does not move for them', (await friend.locator('.rt-time [data-rt-mute]').count()) === 1 && (await friend.locator('[data-rt-play], [data-rt-skip]').count()) === 0 && (await friend.locator('.rt-at input').isDisabled()));
    ok('LEAVE ROOM stands in their head, not in mine', (await friend.locator('[data-rt-leave]').count()) === 1 && (await page.locator('[data-rt-leave]').count()) === 0);
    const apart = async () => Math.abs((await now(page)) - (await now(friend)));
    ok('both are at the same place of it', (await until(async () => (await apart()) < 2, 10000)) === true, `${await now(page)} and ${await now(friend)}`);
    await seek(page, 2);
    ok('what was left here on another evening comes again at its moment, for both', (await until(async () => (await lines(page)).some((each) => each.again && each.at === '7') && (await lines(friend)).some((each) => each.again && each.at === '7'), 20000)) === true, JSON.stringify((await lines(page)).slice(0, 2)));
    ok('and only what was left, not the talk of that evening', !(await lines(page)).some((each) => /Only talk/.test(each.words)));

    await write(friend, 'Good evening', '[data-rt-send]');
    ok('what they say reaches me as chat, on top, without a moment', (await until(async () => { const [first] = await lines(page); return first.kind === 'chat' && first.words === 'Good evening' && first.at === null && /^DRIVE B at \d\d:\d\d$/.test(first.who); }, 6000)) === true, JSON.stringify((await lines(page))[0]));
    const pin = await write(friend, 'Look at the butterfly', '[data-rt-pin]');
    const [, minutes, seconds] = /^COMMENT AT (\d+):(\d\d)$/.exec(pin) ?? [];
    const moment = Number(minutes) * 60 + Number(seconds);
    ok('a comment reaches me with its moment, and in its own words', (await until(async () => { const [first] = await lines(page); return first.kind === 'comment' && first.words === 'Look at the butterfly' && first.at === String(moment); }, 6000)) === true, `${pin}, ${JSON.stringify((await lines(page))[0])}`);
    const held = await kept(page);
    ok('it is kept as a plain line: its moment first in the words, the same second beside them', held.body === `${Number(minutes)}:${seconds} Look at the butterfly` && held.mediaSeconds === moment, `${held.body} at ${held.mediaSeconds}`);
    await write(friend, '10:30 I am off to bed', '[data-rt-send]');
    ok('a time somebody only talks about is chat', (await until(async () => { const [first] = await lines(page); return first.kind === 'chat' && first.words === '10:30 I am off to bed'; }, 6000)) === true, JSON.stringify((await lines(page))[0]));

    await seek(page, 200);
    ok('I go further on and they come along', (await until(async () => (await now(friend)) > 198 && (await apart()) < 2.5, 10000)) === true, `${await now(page)} and ${await now(friend)}`);
    await page.locator('.rt-time [data-rt-play]').tap();
    ok('I hold it: theirs stands too, and both are told', (await until(async () => !(await playing(friend)) && /HELD FOR EVERYBODY/.test(await page.locator('.rt-at').innerText()) && /HELD FOR EVERYBODY/.test(await friend.locator('.rt-at').innerText()), 8000)) === true, `${await page.locator('.rt-at').innerText()} / ${await friend.locator('.rt-at').innerText()}`);
    await page.locator('.rt-time [data-rt-play]').tap();
    await until(() => playing(friend), 8000);
    await page.locator(`[data-rt-remark="${moment}"] [data-rt-moment]`).tap();
    ok('I touch the moment of their comment: both go there', (await until(async () => Math.abs((await now(friend)) - moment) < 5 && Math.abs((await now(page)) - moment) < 5, 10000)) === true, `${moment}: ${await now(page)} and ${await now(friend)}`);
    ok('for them a moment is only said', (await friend.locator('button[data-rt-moment]').count()) === 0 && (await friend.locator('span[data-rt-moment]').count()) > 0);
    await page.locator('[data-rt-skip]').tap();
    ok('one touch and the next one is on, for both', (await until(async () => (await title(page)) === 'Spring' && (await title(friend)) === 'Spring', 10000)) === true, `${await title(page)} / ${await title(friend)}`);
    ok('what was said before stands under what was on then', (await until(() => page.evaluate(() => /^While Big Buck Bunny was on$/.test(document.querySelector('.rt-while')?.textContent ?? '')), 5000)) === true);
    await friend.locator('[data-rt-leave]').tap();
    ok('they leave: they are among the rooms', (await until(async () => /\/m\/disc\/stream/.test(friend.url()), 8000)) === true, friend.url());
    ok('and I see it', (await until(async () => /^YOUR ROOM, only you$/.test(await people(page)), 20000)) === true, await people(page));
    await context.close();
  },

  async use(browser) {
    const { context, page, swipe } = await ready(browser, { rooms: { people: 24 } });
    ok('the film goes', await going(page));
    const first = await made(page);
    const large = await onPicture(page);
    ok('nothing lies on the picture', large.on === '', `${large.w}x${large.h} at ${large.top} ${large.on}`);
    // The flick into the talk, and back.
    const steps = [];
    for (const top of [40, 80, 120, 160, 200, 900]) {
      await read(page, top);
      const there = await onPicture(page);
      steps.push(there.h);
      const over = await page.evaluate(() => { const p = document.querySelector('[data-rt-picture]').getBoundingClientRect(); const row = document.querySelector('.rt-time').getBoundingClientRect(); return Math.round(row.top - p.bottom); });
      if (top < 190) ok(`${top} px down the picture ends where its row begins`, Math.abs(over) < 2, `${over}`);
    }
    ok('it gives way in step with the thumb, to half', steps.every((high, n) => n === 0 || high <= steps[n - 1]) && Math.abs(steps.at(-1) - large.h / 2) < 2, steps.join(' '));
    await read(page, 0);
    const rests = [];
    for (const way of [50, 90, 130, 170]) { await read(page, 0); await swipe([250, 640], [250, 640 - way], 200); await sleep(1100); rests.push((await onPicture(page)).h); }
    ok('let go of anywhere on the way, it comes to rest large or small', rests.every((high) => Math.abs(high - large.h) < 3 || Math.abs(high - large.h / 2) < 3), `${rests.join(' ')} of ${large.h}`);
    await read(page, 900);
    await page.locator('[data-rt-cover]').tap();
    ok('a touch on the small picture makes it large, and the film goes on', (await until(async () => (await onPicture(page)).h === large.h, 3000)) === true && (await playing(page)));
    // Sheets and the phone's back.
    await page.locator('[data-rt-more]').tap();
    await page.waitForSelector('[data-rt-sheet]');
    await sleep(400);
    const under = await onPicture(page);
    ok('MORE opens under the picture, which stands still', under.on === '' && under.top === large.top && under.h === large.h, `${under.on}`);
    await page.goBack();
    ok("the phone's back shuts MORE and stays in the room", (await until(async () => (await page.locator('[data-rt-sheet]').count()) === 0, 3000)) === true && /\/m\/disc\/room/.test(page.url()), page.url());
    await page.locator('[data-rt-more]').tap();
    await page.locator('[data-rt-line-of="SOUND"]').tap();
    ok('SOUND in MORE turns it off and says so', /OFF/.test(await page.locator('[data-rt-line-of="SOUND"]').innerText()));
    await page.locator('[data-rt-line-of="SOUND"]').tap();
    await page.locator('[data-rt-line-of="DRAW TOGETHER"]').tap();
    ok('DRAW TOGETHER puts the board where the picture is', (await until(() => page.evaluate(() => { const r = document.querySelector('[data-rt-picture]').getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('canvas, [data-room-canvas]') !== null; }), 5000)) === true);
    await page.locator('[data-rt-more]').tap();
    await page.locator('[data-rt-line-of="DRAW TOGETHER"]').tap();
    await sleep(500);
    await page.locator('[data-rt-more]').tap();
    await page.locator('[data-rt-line-of="NAME, LINK AND RULES"]').tap();
    ok("the room's own settings open from MORE", (await until(async () => (await page.locator('[data-room-settings]').count()) === 1, 5000)) === true);
    await page.keyboard.press('Escape');
    await until(async () => (await page.locator('[data-room-settings]').count()) === 0, 3000);
    await page.locator('[data-rt-then]').tap();
    const list = await page.locator('[data-rt-sheet]').innerText();
    ok('WHAT COMES NEXT: the next, the episodes as one, what was before', /Spring[\s\S]*The Lamp[\s\S]*3 episodes[\s\S]*WHAT WAS ON BEFORE[\s\S]*Sintel/.test(list), list.replace(/\n+/g, ' / '));
    await page.locator('[data-rt-shut]').tap();
    await until(async () => (await page.locator('[data-rt-sheet]').count()) === 0, 3000);
    // A film's own name for a file of the Archive's (its answer is given here).
    await context.route('https://archive.org/metadata/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: '{"result":"Elephants Dream"}' }));
    await page.locator('[data-rt-then]').tap();
    await page.locator('[data-rt-line-of="THE WHOLE LIST"]').tap();
    await page.fill('#stream-queue-search', 'https://archive.org/download/ElephantsDream/ed_1024_512kb.mp4');
    ok('a file of the Archive goes by its own name, not its file name', (await until(async () => (await page.inputValue('#stream-queue-link-title')) === 'Elephants Dream', 6000)) === true, await page.inputValue('#stream-queue-link-title'));
    await page.keyboard.press('Escape');
    await until(async () => (await page.locator('#stream-queue-search').count()) === 0, 3000);
    if ((await page.locator('[data-rt-sheet]').count()) > 0) { await page.locator('[data-rt-shut]').tap(); await until(async () => (await page.locator('[data-rt-sheet]').count()) === 0, 3000); }
    // Writing.
    await page.locator('[data-rt-say]').tap();
    ok('one touch and one can write', (await until(() => page.evaluate(() => document.activeElement?.hasAttribute('data-rt-field')), 3000)) === true);
    await keyboard(page, UP, true);
    const stands = await onPicture(page);
    ok('with the keyboard up the picture is as wide as the phone, and nothing lies on it', stands.on === '' && stands.w === large.w, `${stands.w}x${stands.h} ${stands.on}`);
    ok('nothing stands beside the field while nothing is written', (await page.locator('[data-rt-pin], [data-rt-send]').count()) === 0);
    await page.fill('[data-rt-field]', 'L');
    const pin = await page.locator('[data-rt-pin]').innerText();
    await sleep(2300);
    await page.fill('[data-rt-field]', 'Look at the snow');
    ok('the moment is the one at which one began, and the film goes on', (await page.locator('[data-rt-pin]').innerText()) === pin && (await playing(page)), pin);
    const row = await page.evaluate(() => ['[data-rt-back]', '[data-rt-pin]', '[data-rt-send]'].map((each) => { const r = document.querySelector(each).getBoundingClientRect(); return Math.round(r.top + r.height / 2); }));
    ok('BACK, the moment and SEND stand in one row', Math.max(...row) - Math.min(...row) < 3, row.join(' '));
    await page.locator('[data-rt-back]').tap();
    await keyboard(page, UP, false);
    await sleep(400);
    ok('who wrote with the picture large has it large again', (await onPicture(page)).h === large.h, `${(await onPicture(page)).h} of ${large.h}`);
    ok('BACK keeps what was written', /Look at the snow/.test(await page.locator('[data-rt-say]').innerText()));
    await read(page, 700);
    await page.locator('[data-rt-say]').tap();
    await page.locator('[data-rt-send]').tap();
    await sleep(1300);
    const mine = await page.evaluate(() => { const r = document.querySelector('[data-rt-line]').getBoundingClientRect(); const over = document.elementFromPoint(r.left + 30, r.top + r.height - 8); return over?.closest('li')?.innerText ?? String(over?.className); });
    ok('what one says from further down is in sight at once', /Look at the snow/.test(mine), mine);
    await page.locator('[data-rt-person]').first().tap();
    ok("a name opens that person's sheet: their page, and the report", (await until(async () => /THEIR PAGE[\s\S]*REPORT THIS LINE/.test(await page.locator('[data-rt-sheet]').innerText()), 3000)) === true, (await page.locator('[data-rt-sheet]').innerText()).replace(/\n+/g, ' / '));
    await page.goBack();
    await sleep(400);
    // On its side.
    await page.setViewportSize(SIDE);
    await sleep(800);
    const turned = await onPicture(page);
    ok('on its side the picture is larger, and free', turned.on === '' && turned.h > large.h, `${turned.w}x${turned.h} ${turned.on}`);
    ok('PAUSE, FULL, the last words, HOME and MORE stand in one line', (await page.locator('.disc-foot [data-rt-play]:visible').count()) === 1 && (await page.locator('.disc-foot [data-rt-full]:visible').count()) === 1 && (await page.locator('.rt-last:visible').count()) === 1);
    await page.locator('.disc-foot [data-rt-full]').tap();
    ok('FULL fills the screen with the picture', (await until(() => page.evaluate(() => document.fullscreenElement?.hasAttribute('data-rt-picture') === true), 3000)) === true);
    await page.evaluate(() => document.exitFullscreen().catch(() => undefined));
    await sleep(700);
    ok('and back it stands as before', (await onPicture(page)).h === turned.h, `${(await onPicture(page)).h} of ${turned.h}`);
    await read(page, 400);
    const beside = await page.evaluate(() => { const p = document.querySelector('[data-rt-picture]').getBoundingClientRect(); const words = document.querySelector('.rt-said').getBoundingClientRect(); return Math.round(words.left - p.right); });
    ok('on its side the talk stands beside the picture', beside >= 0, `${beside}`);
    await page.setViewportSize(UP);
    await sleep(800);
    ok('through all of it the player was made once', (await made(page)) === first, `${first} then ${await made(page)}`);
    await context.close();
    // Nobody signed in, in somebody's room: sees and reads, is asked who they are only when they speak.
    const guest = await ready(browser, { address: THEIRS, signedIn: false });
    ok('without an account one sees the film and the talk', (await title(guest.page)) === 'Big Buck Bunny' && (await lines(guest.page)).length > 0);
    await write(guest.page, 'Hello from outside', '[data-rt-send]');
    ok('and is asked for a name only when one speaks, the words kept', (await until(async () => (await guest.page.locator('[data-guest-window]').count()) === 1, 4000)) === true && (await guest.page.inputValue('[data-rt-field]')) === 'Hello from outside');
    await guest.page.fill('[data-guest-name]', 'Passer by');
    await guest.page.locator('[data-guest-name-save]').tap();
    ok('then it is said', (await until(async () => { const [line] = await lines(guest.page); return line.words === 'Hello from outside' && /^YOU/.test(line.who); }, 6000)) === true, JSON.stringify((await lines(guest.page))[0]));
    await guest.context.close();
    // A stream of one's own is not walked away from by mistake.
    const host = await ready(browser, { address: THEIRS, rooms: { room: { origin: 'stream' } } });
    await going(host.page);
    await host.page.locator('[data-rt-leave]').tap();
    const ask = host.page.locator('.rt-notes [role="alertdialog"]');
    ok('who runs a stream is asked before it goes, where the thumb is', (await until(async () => (await ask.count()) === 1 && (await ask.boundingBox()).y > 500, 4000)) === true, (await ask.count()) === 1 ? await ask.innerText() : 'no question');
    await ask.locator('button', { hasText: 'STAY' }).tap();
    ok('STAY, and the film goes on', (await until(async () => (await ask.count()) === 0, 3000)) === true && (await playing(host.page)));
    await host.page.goBack();
    ok("the phone's back asks the same", (await until(async () => (await ask.count()) === 1, 4000)) === true && (await host.page.locator('[data-room-seat]').count()) === 1);
    await ask.locator('button', { hasText: 'END STREAM' }).tap();
    ok('and the end of it leaves the room', (await until(async () => (await host.page.locator('[data-room-seat]').count()) === 0, 8000)) === true, host.page.url());
    await host.context.close();
    const older = await ready(browser, { address: '/m/disc/room?try=0', shows: '.disc-my-room [data-phone-room]' });
    ok('?try=0 still shows the older layout', (await older.page.locator('[data-room-seat]').count()) === 0);
    await older.context.close();
    // Nothing on.
    const empty = await ready(browser, { rooms: { blank: true } });
    ok('nothing on: it says so and where to find something', /NOTHING IS ON/.test(await empty.page.locator('.rt-nothing').innerText()) && (await empty.page.locator('[data-rt-put]').count()) === 1);
    await empty.page.locator('[data-rt-next="before"]').first().tap();
    ok('one touch on what was on before and it plays again', (await until(async () => ['Sintel', 'Big Buck Bunny'].includes(await title(empty.page)), 8000)) === true, await title(empty.page));
    await empty.context.close();
  },

  async look(browser) {
    const { context, page } = await ready(browser, { rooms: { people: 12 } });
    await going(page);
    await sleep(1500);
    await look(page, 'watching');
    await read(page, 600);
    await look(page, 'reading');
    await read(page, 0);
    await page.locator('[data-rt-more]').tap();
    await sleep(500);
    await look(page, 'more');
    await page.evaluate(() => document.querySelector('.rt-sheet-in').scrollTo(0, 9999));
    await sleep(300);
    await look(page, 'more-end');
    await page.goBack();
    await sleep(400);
    await page.locator('[data-rt-then]').tap();
    await sleep(500);
    await look(page, 'next');
    await page.goBack();
    await sleep(400);
    await page.locator('[data-rt-say]').tap();
    await keyboard(page, UP, true);
    await page.fill('[data-rt-field]', 'Look at the snow');
    await sleep(300);
    await look(page, 'writing');
    await page.locator('[data-rt-pin]').tap();
    await keyboard(page, UP, false);
    await sleep(500);
    await look(page, 'commented');
    await page.locator('[data-rt-person]').first().tap();
    await sleep(500);
    await look(page, 'person');
    await page.goBack();
    await sleep(400);
    await page.locator('[data-rt-more]').tap();
    await page.locator('[data-rt-line-of="SEND A FACE OR A PICTURE"]').tap();
    await sleep(900);
    await look(page, 'faces');
    await page.goBack();
    await sleep(400);
    await page.locator('[data-rt-more]').tap();
    await page.locator('[data-rt-line-of="DRAW TOGETHER"]').tap();
    await sleep(900);
    await look(page, 'board');
    await page.locator('[data-rt-more]').tap();
    await page.locator('[data-rt-line-of="DRAW TOGETHER"]').tap();
    await sleep(500);
    await page.setViewportSize(SIDE);
    await sleep(900);
    await look(page, 'side');
    await read(page, 400);
    await look(page, 'side-reading');
    await page.setViewportSize(UP);
    await sleep(600);
    const friend = await friendOf(context);
    await going(friend);
    await sleep(1500);
    await look(friend, 'theirs');
    await context.close();
    for (const [name, given] of [['empty', { rooms: { blank: true } }], ['alone', { rooms: { alone: true } }], ['guest', { address: THEIRS, signedIn: false }], ['song', { rooms: { on: 'song' } }], ['theirs', { rooms: { on: 'theirs' } }], ['still', { rooms: { on: 'still' } }], ['door', { address: THEIRS, rooms: { room: { origin: 'stream', hostId: FRIEND, originalHostId: FRIEND, originalHostLabel: 'DRIVE B', privacy: 'password' } }, shows: '.rt-wait' }]]) {
      const other = await ready(browser, given).catch((error) => { ok(`${name}: the room opens`, false, error.message.split('\n')[0]); return null; });
      if (other === null) continue;
      await sleep(2500);
      await look(other.page, name);
      await other.context.close();
    }
  },

  async sizes(browser) {
    for (const size of [[360, 640], [390, 844], [412, 915], [430, 932], [640, 360], [844, 390], [932, 430]].map(([width, height]) => ({ width, height }))) {
      const { context, page } = await ready(browser, { size, rooms: { people: 12 } });
      await going(page);
      for (const top of [0, 500]) {
        await read(page, top);
        const found = await page.evaluate(() => {
          const box = document.querySelector('[data-room-seat]');
          const seen = (each) => { const r = each.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight && each.checkVisibility({ visibilityProperty: true }); };
          const keys = [...box.querySelectorAll('button, a')].filter((each) => seen(each) && each.closest('[data-room-picture]') === null);
          const words = [...box.querySelectorAll('p, strong, small, span, h2, li')].filter((each) => seen(each) && each.closest('[data-room-picture], .sr-only') === null && each.textContent.trim() !== '');
          const foot = box.querySelector('.disc-foot').getBoundingClientRect();
          return { small: keys.filter((each) => each.offsetHeight < 44 || each.offsetWidth < 44).map((each) => `${each.className} ${each.textContent.slice(0, 12)} ${each.offsetWidth}x${each.offsetHeight}`), words: words.filter((each) => parseFloat(getComputedStyle(each).fontSize) < 16).map((each) => `${each.className} ${each.textContent.slice(0, 12)} ${getComputedStyle(each).fontSize}`), foot: Math.round(window.innerHeight - foot.bottom) };
        });
        const there = await onPicture(page);
        const wide = await sideways(page);
        ok(`${size.width}x${size.height}, ${top === 0 ? 'watching' : 'reading'}: nothing sideways, 44 px to touch, words 16 px, the foot line at the foot, the picture free`, wide <= 1 && found.small.length === 0 && found.words.length === 0 && Math.abs(found.foot) < 2 && there.on === '', `${wide} ${[...new Set([...found.small, ...found.words])].slice(0, 5).join('; ')} foot ${found.foot} picture ${there.w}x${there.h} ${there.on}`);
      }
      if (size.width === 360 || size.width === 640) { await read(page, 0); await look(page, `${size.width}`); }
      await context.close();
    }
  },
};

(async () => {
  if (PARTS[PART] === undefined) {
    console.error(`drive-phone-seat: no part ${PART}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--mute-audio', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    await PARTS[PART](browser);
  } catch (error) {
    ok('the run came to its end', false, String(error.stack ?? error.message).split('\n').slice(0, 6).join(' '));
    for (const page of browser.contexts().flatMap((each) => each.pages())) await look(page, `stuck-${browser.contexts().flatMap((each) => each.pages()).indexOf(page)}`).catch(() => undefined);
  }
  ok('no page errors', errors.length === 0, `${errors.length}`);
  await sheetOf(browser).catch((error) => console.log(`no sheet: ${error.message}`));
  await browser.close();
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
