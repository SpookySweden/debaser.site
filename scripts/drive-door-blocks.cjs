/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * The blocks of the one-page profile (app/components/door/blocks/**), driven against a LOCAL mock dev server only, a part at a time:
 *   node Temp/run-mock-drive.cjs scripts/drive-door-blocks.cjs --part <phone|desk|real|song|theirs|notes|cover> [--theme dark|default]
 *
 *   phone   one's own page in the sketch: a block written in, sized, moved by key and by finger, added, taken off, a look, UNDO, loaded again
 *   desk    the same on a desktop: pulled with the mouse to a cell, pulled larger by its corner, on a page that lets the background through
 *   real    with an account (`?try=real`): an arrangement made on the older page is kept whole, and what is changed is on the profile
 *   song    a song begins by itself only where its owner and the visitor both have that on, never for one from Apple, never twice
 *   cover   the cover of a song from Apple comes by its number, and the coloured square stands without one; the name has the room there is
 *   notes   what is said at the head of one's own page (KEPT, and what did not work) covers none of its words or keys, and moves nothing
 *   theirs  somebody else's page: their look or one's own, nothing empty shown, nothing that can be changed
 * Pictures: Temp/shots/door-blocks/. Everybody in them is made up.
 */
const { mkdirSync, readFileSync } = require('node:fs');
const { join } = require('node:path');
const { phone: phoneOf, until, sleep, ok, sideways, results, errors, PART, THEME, args, findChrome, chromium } = require('./drive-disc.cjs');

const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = join(__dirname, '..', 'Temp', 'shots', 'door-blocks');
mkdirSync(SHOTS, { recursive: true });
const SCHEME = THEME === 'dark' ? 'dark' : 'light';
let n = 0;
const look = async (page, name) => {
  n += 1;
  await page.screenshot({ path: join(SHOTS, `${PART}-${SCHEME}-${String(n).padStart(2, '0')}-${name}.png`) });
};
const PROFILES = 'debaser.profile.mock.v1';
/** A minute of nothing, for a desktop to play. */
const QUIET = (() => { const out = Buffer.alloc(44 + 960000); out.write('RIFF', 0); out.writeUInt32LE(out.length - 8, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22); out.writeUInt32LE(8000, 24); out.writeUInt32LE(16000, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(960000, 40); return out; })();
const ME = { name: 'MARA', dye: 'tangerine', picture: { src: '/assets/concepts/concept-sheet-01.png', small: '/assets/concepts/concept-sheet-01.png', moves: false, title: '', by: '' }, words: 'new here', song: { title: 'Trams at Four', credit: 'The Night Staff', cover: null, hear: '/drive-audio/song-1.wav' }, kept: true };

/** In the sketch already, as somebody; and what the people of the site have on their pages. */
async function inside(context, which, patch = {}) {
  await context.addInitScript(([me, as, profiles, more]) => {
    if (window.location.protocol !== 'http:') return;
    if (sessionStorage.getItem('debaser.door.try.v2') === null) sessionStorage.setItem('debaser.door.try.v2', JSON.stringify({ which: as, me: as === 'a' ? me : null, draft: { step: 'name', name: '', picture: null, song: null } }));
    if (localStorage.getItem('drive.blocks') !== null) return;
    localStorage.setItem('drive.blocks', '1');
    const store = JSON.parse(localStorage.getItem(profiles) ?? 'null');
    if (store === null) return;
    for (const [id, what] of Object.entries(more)) store.profiles[id] = { ...store.profiles[id], ...what };
    localStorage.setItem(profiles, JSON.stringify(store));
  }, [ME, which, PROFILES, patch]);
}
async function phone(browser, which, patch, more = {}) {
  const made = await phoneOf(browser, more);
  await inside(made.context, which, patch);
  hear(made.page);
  return made;
}
const hear = (page) => page.on('console', (said) => { if (said.type() === 'error' && !/Failed to load resource|WebSocket/.test(said.text())) console.log(`THE BROWSER SAYS  ${said.text().replace(/\s+/g, ' ').slice(0, 300)}`); });
async function desk(browser, which, patch) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript((theme) => {
    if (window.location.protocol !== 'http:' || localStorage.getItem('debaser.tour.v2') !== null) return;
    for (const [key, value] of Object.entries({ 'debaser.tour.v2': 'skipped', 'debaser.lost-account.never.v1': '1', 'debaser.site.theme.v3': theme, 'debaser.site.backdrop.v3': 'tile' })) localStorage.setItem(key, value);
    const named = (id, name) => [id, { userId: id, displayName: name, bio: 'A line about me.', tags: [], comments: [], updatedAt: new Date().toISOString(), privacySeen: true }];
    localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: Object.fromEntries([named('drive-b', 'DRIVE B'), named('drive-c', 'DRIVE C')]) }));
  }, THEME);
  await context.addInitScript(() => { window.__sounds = []; const { play } = HTMLMediaElement.prototype; HTMLMediaElement.prototype.play = function (...given) { if (!window.__sounds.includes(this)) window.__sounds.push(this); return play.apply(this, given); }; });
  await context.route('**/drive-audio/**', (route) => route.fulfill({ status: 200, contentType: 'audio/wav', headers: { 'accept-ranges': 'bytes' }, body: QUIET }));
  await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const style = document.createElement('style'); style.textContent = 'nextjs-portal { display: none !important; }'; document.head.appendChild(style); }));
  await inside(context, which, patch);
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (error) => { errors.push(error.message); console.log(`PAGE ERROR  ${String(error.stack).split('\n').slice(0, 2).join(' ')}`); });
  hear(page);
  return { page, context };
}
const go = (page, to) => page.goto(`${BASE}${to}`, { waitUntil: 'domcontentloaded' });
const here = async (page) => { await page.waitForSelector('[data-blocks-grid]', { timeout: 90000 }); await sleep(900); };
const order = (page) => page.evaluate(() => [...document.querySelectorAll('[data-block-id]')].map((each) => each.dataset.blockId));
const key = (page, words) => page.click(`[data-block-key="${words}"]`);
const said = (page) => page.locator('[data-blocks-said]').innerText().catch(() => '');
const block = (id) => `[data-block-id="${id}"]`;
const into = (page, id) => page.evaluate((at) => document.querySelector(at).scrollIntoView({ block: 'center', behavior: 'instant' }), block(id));
const small = (page) => page.evaluate(() => [...document.querySelectorAll('.door-blocks :is(button, textarea), .door-sheet button')].filter((each) => each.checkVisibility() && each.getBoundingClientRect().height < 43.5 && each.getBoundingClientRect().height > 0).map((each) => `${each.textContent.trim().slice(0, 20)} ${Math.round(each.getBoundingClientRect().height)}`));
/** The smallest letters somebody has to read in the blocks. */
const letters = (page) => page.evaluate(() => {
  const walker = document.createTreeWalker(document.querySelector('.door-blocks'), NodeFilter.SHOW_TEXT);
  let least = 99;
  for (let on = walker.nextNode(); on; on = walker.nextNode()) if (on.data.trim() !== '' && on.parentElement.checkVisibility() && on.parentElement.getClientRects().length > 0) least = Math.min(least, parseFloat(getComputedStyle(on.parentElement).fontSize));
  return least;
});
const kept = (page) => page.evaluate(() => JSON.parse(sessionStorage.getItem('debaser.door.try.page.v1')));
const stored = (page, id) => page.evaluate(([at, who]) => JSON.parse(localStorage.getItem(at)).profiles[who], [PROFILES, id]);

/** What a note at the head covers of the page's own words below the bar, where it stands, and where the page is. */
const noted = (page) => page.evaluate(() => {
  const note = document.querySelector('.door-kept p')?.getBoundingClientRect();
  if (note === undefined) return null;
  const bar = document.querySelector('.door-eyes').getBoundingClientRect();
  const covered = [];
  const over = (rect) => rect.width > 0 && rect.left < note.right - 1 && rect.right > note.left + 1 && Math.min(rect.bottom, note.bottom) - Math.max(rect.top, note.top, bar.bottom) > 1;
  const walker = document.createTreeWalker(document.querySelector('.door-person').parentElement, NodeFilter.SHOW_TEXT);
  for (let on = walker.nextNode(); on; on = walker.nextNode()) {
    if (on.data.trim() === '' || on.parentElement.closest('.door-kept, .door-eyes, .door-shade') || !on.parentElement.checkVisibility()) continue;
    const range = document.createRange();
    range.selectNodeContents(on);
    if ([...range.getClientRects()].some(over)) covered.push(on.data.trim().slice(0, 30));
  }
  for (const each of document.querySelectorAll('.door-person textarea')) if (over(each.getBoundingClientRect())) covered.push(each.value);
  // (Nor any key: those of the bar beside it, and what stands under it.)
  for (const each of document.querySelectorAll('.door-eyes :is(a, button), .door-waits button, .door-person button')) {
    const rect = each.getBoundingClientRect();
    if (each.closest('.door-kept') || !each.checkVisibility() || each.matches('[data-door-change="face"]')) continue;
    const inBar = each.closest('.door-eyes') !== null;
    if (inBar ? rect.left < note.right - 1 && rect.right > note.left + 1 && rect.top < note.bottom - 1 && rect.bottom > note.top + 1 : over(rect)) covered.push(`KEY ${each.textContent}`);
  }
  return { covered, note: [note.left, note.top, note.right, note.bottom].map(Math.round), bar: [Math.round(bar.top), Math.round(bar.bottom)], sideways: note.right > innerWidth };
});
const LONG = 'That picture did not come, and the one before it could not be put back either. Try again in a minute, or take another picture, or another song, from the list.';
async function notes(page, name) {
  // (A place flies in with the record: nothing is measured before it stands still.)
  const edge = () => page.evaluate(() => document.querySelector('.door-person').getBoundingClientRect().top);
  await until(async () => { const was = await edge(); await sleep(600); return (await edge()) === was; }, 12000);
  const stop = (at) => page.evaluate((where) => document.querySelector(where).scrollIntoView({ block: 'start', behavior: 'instant' }), at);
  for (const [n, at] of ['.door-person', '.door-person .door-words', '.door-person .door-song'].entries()) {
    await until(async () => (await noted(page)) === null, 9000);
    await page.locator('[data-door-words="Your words"]').fill(`here for the trams ${n}`);
    await stop(at);
    const top = () => page.evaluate(() => Math.round(document.querySelector('.door-person').getBoundingClientRect().top));
    await sleep(200);
    const before = await top();
    await page.evaluate(() => document.activeElement.blur());
    await until(async () => (await noted(page)) !== null, 5000);
    const is = await noted(page);
    ok(`${name}, stopped at ${at}: KEPT covers no word and no key, and nothing moves`, is !== null && is.covered.length === 0 && !is.sideways && (await top()) === before, JSON.stringify({ ...is, before, after: await top() }));
    if (n === 2) await look(page, 'kept');
  }
}
async function fault(page, name) {
  // (Real words of a real fault: a picture that does not come. Then longer ones in their place.)
  await page.evaluate(() => { const { fetch: real } = window; window.fetch = (what, ...more) => (String(what).startsWith('data:') ? Promise.reject(new Error('no')) : real(what, ...more)); document.querySelector('[data-door-change="face"]').scrollIntoView(); });
  await page.click('[data-door-change="face"]');
  await page.setInputFiles('.door-sheet [data-door-file]', join(__dirname, '..', 'public', 'app-icon-512.png'));
  await sleep(500);
  await page.click('[data-door-shut]');
  const words = page.locator('.door-kept [data-door-fault]');
  ok(`${name}: what did not work is said`, (await until(async () => /did not come/.test(await words.innerText()), 8000)) === true);
  await page.evaluate((long) => { document.querySelector('.door-kept [data-door-fault]').firstChild.data = long; }, LONG);
  await page.evaluate(() => document.querySelector('.door-person .door-song').scrollIntoView({ block: 'center' }));
  await sleep(300);
  const is = await noted(page);
  ok(`${name}: a long fault is whole, and takes less than a third of the screen`, !is.sideways && is.note[3] - is.note[1] < (await page.evaluate(() => innerHeight)) / 3 && (await words.evaluate((each) => each.scrollWidth <= each.clientWidth + 1)), JSON.stringify(is.note));
  await look(page, 'fault');
  await page.click('[data-door-fault-shut]');
  ok(`${name}: and is shut by its key`, (await noted(page)) === null);
}

const PARTS = {
  /** The cover of a song from Apple, asked by its number when a page is shown; and its name, on one line where there is room. */
  async cover(browser) {
    const song = (src, title) => ({ currentVersionId: 's1', versions: [{ id: 's1', version: 1, src, title, credit: 'A BAND', note: '', createdAt: new Date().toISOString() }] });
    const apple = 'https://audio-ssl.itunes.apple.com/itunes-assets/x/y.m4a#apple=5';
    const picture = readFileSync(join(__dirname, '..', 'public', 'app-icon-512.png'));
    for (const [what, src, answer] of [['from Apple', apple, 'yes'], ['from Apple, which does not answer', apple, 'no'], ['from Apple, with a cover from elsewhere', apple, 'elsewhere'], ['of our own shelf', '/drive-audio/song-1.wav', 'yes']]) {
      for (const make of answer === 'yes' ? [phone, desk] : [phone]) {
        const { page, context } = await make(browser, 'a', { 'drive-b': { song: song(src, 'Blue Monday') } });
        const asked = [];
        await context.route('**/itunes.apple.com/lookup**', (route) => {
          asked.push(route.request().url());
          if (answer === 'no') return route.abort();
          return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ results: [{ artworkUrl100: `https://${answer === 'yes' ? 'is1-ssl.mzstatic.com' : 'x.example'}/a/100x100bb.jpg` }] }) });
        });
        await context.route('**/*.mzstatic.com/**', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: picture }));
        await go(page, `${make === phone ? '/m/disc' : ''}/profile/drive-b?try=a`);
        await here(page);
        await page.evaluate(() => document.querySelector('.door-song').scrollIntoView({ block: 'center' }));
        const comes = src === apple && answer === 'yes';
        const is = await until(async () => { const at = await page.evaluate(() => { const img = document.querySelector('.door-song .door-cover img'); const name = document.querySelector('.door-song p strong'); return { src: img?.getAttribute('src') ?? null, seen: (img?.naturalWidth ?? 0) > 0, lines: Math.round(name.getBoundingClientRect().height / parseFloat(getComputedStyle(name).lineHeight)), words: document.querySelector('.door-song .door-cover').innerText, fits: (() => { const song = document.querySelector('.door-song'); const was = name.style.cssText; name.style.cssText = 'white-space: nowrap; width: max-content'; const need = name.getBoundingClientRect().width; name.style.cssText = was; return need <= song.getBoundingClientRect().right - name.getBoundingClientRect().left; })() }; }); return comes && !at.seen ? null : at; }, 6000);
        const where = make === phone ? 'phone' : 'desktop';
        if (comes) ok(`${where}, ${what}: its large cover is there, asked once by its number`, is?.src === 'https://is1-ssl.mzstatic.com/a/400x400bb.jpg' && asked.length === 1 && /id=5&/.test(asked[0]), JSON.stringify({ is, asked }));
        else ok(`${where}, ${what}: the coloured square with its name stands`, is?.src === null && /Blue Monday/i.test(is.words) && asked.length === (src === apple ? 1 : 0), JSON.stringify({ is, asked }));
        ok(`${where}, ${what}: the name is on one line where there is room for it`, is?.lines === (is?.fits ? 1 : 2) && (make === phone || is.fits), JSON.stringify({ lines: is?.lines, fits: is?.fits }));
        if (comes) await look(page, `cover-${where}`);
        await context.close();
      }
    }
  },
  /** What is said at the head of one's own page, on a phone and on a desktop, with an account. */
  async notes(browser) {
    const song = { currentVersionId: 's1', versions: [{ id: 's1', version: 1, src: '/drive-audio/song-1.wav', title: 'DRIVE SONG 1', credit: 'THE DRIVE', note: '', createdAt: new Date().toISOString() }] };
    for (const width of [390, 360]) {
      const sketch = await phone(browser, 'a', {}, { width });
      await go(sketch.page, '/m/disc/you?try=a');
      await here(sketch.page);
      await notes(sketch.page, `the sketch, ${width} wide`);
      await sketch.context.close();
    }
    const small_ = await phone(browser, 'real', { 'drive-c': { song, status: 'here' } }, { width: 360 });
    await go(small_.page, '/m/disc/you?try=real');
    await here(small_.page);
    await notes(small_.page, 'phone');
    await fault(small_.page, 'phone');
    await small_.context.close();
    const wide = await desk(browser, 'real', { 'drive-c': { song, status: 'here' } });
    await wide.context.addInitScript(() => { if (window.location.protocol === 'http:' && localStorage.getItem('debaser.auth.mock.v1') === null) { const now = new Date().toISOString(); localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: 'drive-c', email: 'drive-c@example.test', displayName: 'DRIVE C', createdAt: now, salt: 'drive', secretHash: 'drive' }], sessionUserId: 'drive-c', bannedIds: [] })); } });
    await go(wide.page, '/profile/me?try=real');
    await here(wide.page);
    await notes(wide.page, 'desktop');
    await fault(wide.page, 'desktop');
  },

  async phone(browser) {
    const { page, cdp } = await phone(browser, 'a');
    await go(page, '/m/disc/you?try=a');
    await here(page);
    await into(page, 'bio');
    await sleep(300);
    await look(page, 'begins');
    ok('a new page has a few blocks, and says what to do', (await order(page)).join() === 'bio,textbox-1' && /Touch a block/.test(await page.locator('[data-door-blocks]').innerText()));

    await page.click(`${block('textbox-1')} [data-block-touch]`);
    await sleep(300);
    await look(page, 'chosen');
    ok('a touch chooses it, with its keys at the foot', (await page.locator('[data-block-key]:visible').allInnerTexts()).join() === 'UP,DOWN,LARGER,SMALLER,TAKE OFF,DONE');
    ok('every key is as large as a thumb', (await small(page)).length === 0, (await small(page)).join(', '));
    await page.fill('[data-block-write="Title"]', 'OPEN FOR');
    await page.fill('[data-block-write="Words"]', 'Long walks along the harbour, and talking about old trams.');
    await key(page, 'DONE');
    await sleep(300);
    ok('what is written is kept when the block is left', (await kept(page)).layout.find((each) => each.id === 'textbox-1').text.words.startsWith('Long walks'), await said(page));
    const size = () => page.evaluate((at) => parseFloat(getComputedStyle(document.querySelector(at)).fontSize), `${block('textbox-1')} .door-block-words`);
    const little = await size();
    await page.click(`${block('textbox-1')} [data-block-touch]`);
    await key(page, 'LARGER');
    await key(page, 'DONE');
    const large = await size();
    ok('larger words are larger', large > little * 1.15, `${little} to ${large}px`);
    await page.click(`${block('textbox-1')} [data-block-touch]`);
    await key(page, 'UP');
    ok('up is one place up', (await order(page)).join() === 'textbox-1,bio', (await order(page)).join());
    ok('and there is no further up', (await page.getAttribute('[data-block-key="UP"]', 'aria-disabled')) === 'true');
    await key(page, 'DONE');

    await page.click('[data-blocks-add]');
    await sleep(400);
    await look(page, 'add');
    await page.click('[data-blocks-kind="frame"]');
    await page.waitForSelector('.door-sheet [data-door-file]', { state: 'attached' });
    await page.setInputFiles('.door-sheet [data-door-file]', join(__dirname, '..', 'public', 'app-icon-512.png'));
    await sleep(700);
    await page.click('[data-door-shut]');
    ok('a picture of one’s own hangs on the page', (await until(async () => (await page.locator('.door-block-picture').count()) === 1, 8000)) === true);
    await sleep(500);
    await into(page, 'frame');
    await look(page, 'picture');

    // By the finger: the frame is carried over the two others.
    if ((await page.locator('[data-block-grip]').count()) === 0) await page.click(`${block('frame')} [data-block-touch]`);
    await sleep(200);
    const grip = await page.locator('[data-block-grip]').boundingBox();
    const from = { x: grip.x + grip.width / 2, y: grip.y + grip.height / 2 };
    const touch = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: from.x, y }] });
    await touch('touchStart', from.y);
    for (let y = from.y; y > 130; y -= 24) { await touch('touchMove', y); await sleep(16); }
    for (let i = 0; i < 60 && (await page.locator('[data-before]').getAttribute('data-block-id').catch(() => '')) !== 'textbox-1'; i += 1) { await touch('touchMove', 70 + (i % 2)); await sleep(50); }
    await look(page, 'carried');
    await touch('touchEnd');
    await sleep(400);
    ok('a block carried by the finger stands where it is let go', (await order(page)).join() === 'frame,textbox-1,bio', (await order(page)).join());
    await key(page, 'TAKE OFF');
    ok('taken off', (await order(page)).join() === 'textbox-1,bio' && /TAKEN OFF/.test(await said(page)));
    await look(page, 'taken-off');
    await page.click('[data-blocks-undo-now]');
    await sleep(200);
    ok('UNDO brings it back, picture and place', (await order(page)).join() === 'frame,textbox-1,bio' && (await page.locator('.door-block-picture').count()) === 1);

    const paper = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-paper').trim());
    const before = await paper();
    await page.evaluate(() => document.querySelector('[data-blocks-look]').scrollIntoView({ block: 'center' }));
    await page.click('[data-blocks-look]');
    await sleep(400);
    await page.click('[data-look-theme="marmalade-nectarine"]');
    await sleep(900);
    await look(page, 'look');
    ok('a look is worn at once', (await paper()) !== before, `${before} to ${await paper()}`);
    await page.click('[data-door-shut]');
    await sleep(500);
    await look(page, 'worn');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await here(page);
    ok('loaded again, all of it is there', (await order(page)).join() === 'frame,textbox-1,bio' && (await kept(page)).look.theme === 'marmalade-nectarine');
    ok('nothing smaller than 18 points to read', (await letters(page)) >= 18, `${await letters(page)}`);
    ok('nothing sideways', (await sideways(page)) <= 0);
    await page.click('[data-door-eyes]');
    await sleep(900);
    ok('as others see it nothing empty stands there, and nothing can be changed', (await order(page)).join() === 'frame,textbox-1' && (await page.locator('[data-block-touch], .door-blocks-foot').count()) === 0, (await order(page)).join());
    await into(page, 'frame');
    await look(page, 'others');
  },

  async desk(browser) {
    const { page } = await desk(browser, 'a');
    await go(page, '/profile/me?try=a');
    await here(page);
    await into(page, 'bio');
    await sleep(400);
    await look(page, 'begins');
    const at = async (id) => { const box = await page.locator(block(id)).boundingBox(); const grid = await page.locator('[data-blocks-grid]').boundingBox(); return { x: Math.round(box.x - grid.x), y: Math.round(box.y - grid.y), w: Math.round(box.width), h: Math.round(box.height), px: box.x, py: box.y, column: (grid.width + 8) / 12 }; };
    const pull = async (fromX, fromY, toX, toY, name) => {
      await page.mouse.move(fromX, fromY);
      await page.mouse.down();
      for (let i = 1; i <= 12; i += 1) { await page.mouse.move(fromX + ((toX - fromX) * i) / 12, fromY + ((toY - fromY) * i) / 12); await sleep(16); }
      if (name) await look(page, name);
      await page.mouse.up();
      await sleep(300);
    };
    const was = await at('textbox-1');
    await pull(was.px + 60, was.py + 60, was.px + 60 - was.column * 5, was.py + 60, 'pulled');
    const now = await at('textbox-1');
    const bio = await at('bio');
    ok('pulled with the mouse, it stands five columns to the left', Math.abs(was.x - now.x - was.column * 5) < 4, `${was.x} to ${now.x}`);
    ok('what it was put on has given way, and nothing overlaps', bio.y >= now.y + now.h || now.y >= bio.y + bio.h || bio.x >= now.x + now.w || now.x >= bio.x + bio.w, JSON.stringify({ now, bio }));
    ok('a pull is no touch: nothing is chosen', (await page.locator('[data-chosen]').count()) === 0);
    await page.click(`${block('textbox-1')} [data-block-touch]`);
    ok('the cursor is in it', await page.evaluate(() => document.activeElement?.dataset.blockWrite === 'Title'));
    await page.keyboard.type('TONIGHT');
    await page.fill('[data-block-write="Words"]', 'Something with a lighthouse in it.');
    const corner = await page.locator('[data-block-corner]').boundingBox();
    const old = await at('textbox-1');
    await pull(corner.x + 20, corner.y + 20, corner.x + 20 + old.column * 3, corner.y + 20 + 96);
    const wide = await at('textbox-1');
    ok('its corner pulls it larger', wide.w - old.w > old.column * 2.5 && wide.h > old.h + 60, `${old.w}x${old.h} to ${wide.w}x${wide.h}`);
    await look(page, 'chosen');
    await key(page, 'RIGHT');
    ok('RIGHT is one column', Math.abs((await at('textbox-1')).x - wide.x - old.column) < 4);
    await key(page, 'DONE');
    await page.click('[data-blocks-look]');
    await sleep(400);
    await page.click('[data-look-theme="sherbet-night"]');
    await page.click('[data-look-backdrop="mystify"]');
    await sleep(1500);
    await look(page, 'look');
    await page.click('[data-door-shut]');
    await sleep(1500);
    ok('the background somebody chose is behind their page', (await page.evaluate(() => document.documentElement.dataset.backdrop)) === 'mystify');
    await look(page, 'worn');
    ok('and nothing of it was written over one’s own settings', await page.evaluate(() => localStorage.getItem('debaser.site.backdrop.v3') === 'tile'));
    const clear = await page.evaluate(() => { const grid = document.querySelector('[data-blocks-grid]'); for (let on = grid; on && on !== document.body; on = on.parentElement) if (!/^rgba\(0, 0, 0, 0\)$|transparent/.test(getComputedStyle(on).backgroundColor)) return on.className; return ''; });
    ok('between the blocks one sees through to it', clear === '', clear);
    for (let i = 0; i < 3; i += 1) await page.click('[data-blocks-undo]');
    await sleep(900);
    ok('three times UNDO is three steps back', (await kept(page)).look === null && Math.abs((await at('textbox-1')).x - wide.x) < 4);
    await page.click('[data-blocks-add]');
    await sleep(300);
    await page.click('[data-blocks-kind="showcase"]');
    await sleep(700);
    await page.click('[data-picks-add]');
    await page.waitForSelector('[data-showcase-picker]');
    await sleep(500);
    ok('a window opened from a block lies over the page', await page.evaluate(() => { const box = document.querySelector('[data-picker-search]').getBoundingClientRect(); return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('[data-popout-window]') !== null; }));
    await look(page, 'picker');
    await go(page, '/forum');
    await sleep(2500);
    ok('away from the page one’s own look is back', (await page.evaluate(() => document.documentElement.dataset.theme)) === THEME, await page.evaluate(() => document.documentElement.dataset.theme));
  },

  async real(browser) {
    const made = [
      { id: 'name', kind: 'name', x: 0, y: 0, w: 7, h: 4 },
      { id: 'bio', kind: 'bio', x: 8, y: 0, w: 4, h: 4 },
      { id: 'picture', kind: 'picture', x: 0, y: 5, w: 3, h: 8 },
      { id: 'textbox-1', kind: 'textbox', x: 4, y: 20, w: 5, h: 5, text: { title: 'OLD BOX', words: 'Written on the older page.' } },
      { id: 'comments', kind: 'comments', x: 0, y: 26, w: 6, h: 6 },
      { id: 'tags', kind: 'tags', x: 7, y: 26, w: 4, h: 4 },
    ];
    const { page } = await phone(browser, 'real', { 'drive-c': { layout: made, bio: 'I was here before.' } });
    await go(page, '/m/disc/you?try=real');
    await here(page);
    ok('an arrangement from the older page is here, all of it', (await order(page)).join() === 'bio,textbox-1,comments,tags' && /I was here before/.test(await page.locator(block('bio')).innerText()), (await order(page)).join());
    ok('looking changes nothing', JSON.stringify((await stored(page, 'drive-c')).layout) === JSON.stringify(made));
    await into(page, 'bio');
    await look(page, 'begins');
    await page.click(`${block('bio')} [data-block-touch]`);
    await page.fill('[data-block-write="About you"]', 'I draw maps of places that are not there.');
    await key(page, 'DOWN');
    await key(page, 'DONE');
    await sleep(900);
    const now = await stored(page, 'drive-c');
    ok('what is changed is on the profile', now.bio.startsWith('I draw maps') && (await order(page)).join() === 'textbox-1,bio,comments,tags', `${now.bio} ${(await order(page)).join()}`);
    const bare = (layout) => JSON.stringify(layout.map(({ id, w, h, text }) => [id, w, h, text ?? null]).sort());
    ok('and every block is still on it, with its words', bare(now.layout) === bare(made));
    await page.click('[data-blocks-add]');
    await sleep(400);
    ok('every other kind can be added', (await page.locator('[data-blocks-kind]').evaluateAll((all) => all.map((each) => each.dataset.blocksKind))).join() === 'wire,board,letters,playlists,room,textbox,frame,showcase', (await page.locator('[data-blocks-kind]').evaluateAll((all) => all.map((each) => each.dataset.blocksKind))).join());
    await page.click('[data-blocks-kind="showcase"]');
    await sleep(700);
    await page.click('[data-picks-add]');
    await page.click('[data-picker-tab="post"]');
    await sleep(500);
    await look(page, 'picks');
    await page.locator('[data-picker-choice] button').first().click();
    ok('a thing one likes stands in its block', (await until(async () => ((await stored(page, 'drive-c')).layout.find((each) => each.kind === 'showcase')?.picks ?? []).length === 1, 8000)) === true);
    await key(page, 'DONE');
    for (const kind of ['room', 'board', 'letters', 'playlists']) {
      await page.evaluate(() => document.querySelector('[data-blocks-add]').scrollIntoView({ block: 'center' }));
      await page.click('[data-blocks-add]');
      await sleep(300);
      await page.click(`[data-blocks-kind="${kind}"]`);
      await sleep(900);
      if (kind === 'room') ok('a block with nothing in it yet says what it is', /YOUR CHARACTER[\s\S]*Nothing here yet/.test(await page.locator(block('room')).innerText()), await page.locator(block('room')).innerText());
      await look(page, kind);
      await key(page, 'DONE');
    }
    ok('all of them stand in the page', (await order(page)).length === 9, (await order(page)).join());
    ok('nothing sideways', (await sideways(page)) <= 0);
    await go(page, '/m/disc/profile/drive-c?try=off');
    ok('the older page draws the same blocks', (await until(async () => (await page.locator('[data-profile-block="textbox"]').count()) === 1 && (await page.locator('[data-profile-block="room"]').count()) === 1, 60000)) === true);
    ok('and has nothing of the new one', (await page.locator('.door-blocks, .door-root').count()) === 0);
  },

  async song(browser) {
    const song = (src) => ({ currentVersionId: 's1', versions: [{ id: 's1', version: 1, src, title: 'DRIVE SONG 1', credit: 'THE DRIVE', note: '', createdAt: new Date().toISOString() }] });
    const sounding = (page) => page.evaluate(() => (window.__sounds ?? []).filter((each) => !each.paused && !each.ended && each.src !== '' && !each.muted).map((each) => each.src.split('/').pop()));
    const visit = async (owner, visitor, src = '/drive-audio/song-1.wav') => {
      const { page, context } = await phone(browser, 'a', { 'drive-b': { song: song(src), songAutoplay: owner } });
      await context.addInitScript((on) => { if (window.location.protocol === 'http:' && !on) localStorage.setItem('debaser.profile.autoplay.v1', 'off'); }, visitor);
      await context.route('**/audio-ssl.itunes.apple.com/**', (route) => route.abort());
      await go(page, '/m/disc/profile/drive-b?try=a');
      await here(page);
      // (A browser lets nothing sound before the first touch.)
      await page.locator('[data-door-person] .door-name').click();
      await sleep(2500);
      return { page, context };
    };
    for (const [owner, visitor] of [[true, true], [true, false], [false, true], [false, false]]) {
      const { page, context } = await visit(owner, visitor);
      const on = await sounding(page);
      ok(`owner ${owner ? 'on' : 'off'}, visitor ${visitor ? 'on' : 'off'}: it ${owner && visitor ? 'plays' : 'is quiet'}`, on.length === (owner && visitor ? 1 : 0), on.join());
      if (owner && visitor) {
        ok('and PAUSE stands beside it', (await page.locator('[data-door-play]').innerText()) === 'PAUSE');
        await page.evaluate(() => document.querySelector('[data-songs-by-themselves]').scrollIntoView({ block: 'center' }));
        await look(page, 'playing');
        await page.evaluate(() => document.querySelector('[data-door-play]').scrollIntoView({ block: 'center' }));
        await page.click('[data-door-play]');
        await sleep(500);
        ok('PAUSE is quiet', (await sounding(page)).length === 0);
        await page.click('[data-door-play]');
        await sleep(700);
        ok('PLAY plays it once, not twice', (await sounding(page)).length === 1, (await sounding(page)).join());
      } else {
        await page.click('[data-door-play]');
        ok('a touch plays it all the same', (await until(async () => (await sounding(page)).length === 1, 5000)) === true);
      }
      await context.close();
    }
    const { page, context } = await visit(true, true, 'https://audio-ssl.itunes.apple.com/itunes-assets/x/y.m4a#apple=5');
    ok('half a minute from Apple never begins by itself', (await page.evaluate(() => (window.__sounds ?? []).filter((each) => each.src.includes('apple')).length)) === 0);
    ok('has no switch for it, and keeps its link', (await page.locator('[data-songs-by-themselves]').count()) === 0 && (await page.locator('[data-door-person] [data-apple-song]').count()) === 1);
    await context.close();
    // On a desktop the older page lies under the new one: still it is heard once, and the player at the foot is in reach.
    const wide = await desk(browser, 'a', { 'drive-b': { song: song('/drive-audio/song-1.wav'), songAutoplay: true } });
    await go(wide.page, '/profile/drive-b?try=a');
    await here(wide.page);
    await wide.page.locator('[data-door-person] .door-name').click();
    await sleep(2500);
    ok('on a desktop it plays, once', (await sounding(wide.page)).length === 1 && (await wide.page.locator('[data-door-play]').innerText()) === 'PAUSE', (await sounding(wide.page)).join());
    const under = await wide.page.evaluate(() => { const page = document.querySelector('.door-desk').getBoundingClientRect(); return { page: page.bottom, high: window.innerHeight, on: document.elementFromPoint(window.innerWidth / 2, window.innerHeight - 20)?.closest('.door-desk') !== null }; });
    ok('and the site’s player is not under the page', under.page < under.high - 30 && !under.on, JSON.stringify(under));
    await look(wide.page, 'desk');
    await wide.page.evaluate(() => document.querySelector('[data-blocks-grid]').scrollIntoView());
    await sleep(500);
    const first = await wide.page.evaluate(() => { const grid = document.querySelector('[data-blocks-grid]').getBoundingClientRect(); const seen = [...document.querySelectorAll('[data-block-id]')].filter((each) => each.checkVisibility()).map((each) => each.getBoundingClientRect()); return { left: Math.min(...seen.map((each) => each.x)) - grid.x, top: Math.min(...seen.map((each) => each.y)) - grid.y }; });
    ok('a page nobody arranged begins at its top left', first.left < 4 && first.top < 60, JSON.stringify(first));
    ok('the way to one’s own page lies over the blocks', await wide.page.evaluate(() => { const box = document.querySelector('[data-door-me]').getBoundingClientRect(); return [4, box.width / 2, box.width - 4].every((x) => document.elementFromPoint(box.x + x, box.y + box.height / 2)?.closest('[data-door-me]') !== null); }));
    await look(wide.page, 'desk-blocks');
    await wide.context.close();
    const mine = await phone(browser, 'real', { 'drive-c': { song: song('/drive-audio/song-1.wav') } });
    await go(mine.page, '/m/disc/you?try=real');
    await here(mine.page);
    ok('one’s own switch begins at NO', (await mine.page.getAttribute('[data-blocks-song]', 'data-blocks-song')) === 'off');
    await mine.page.click('[data-blocks-song]');
    await sleep(900);
    ok('a touch and it is YES, on the profile; one’s own page stays quiet', (await stored(mine.page, 'drive-c')).songAutoplay === true && (await sounding(mine.page)).length === 0);
    await look(mine.page, 'own-switch');
  },

  async theirs(browser) {
    const { page } = await phone(browser, 'a');
    await go(page, '/m/disc/profile/sol?try=a');
    await here(page);
    const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
    ok('their page is in their look', (await theme()) === 'marmalade-nectarine', await theme());
    ok('that they are made up is said at their blocks too', /EXAMPLE/.test(await page.locator('.door-blocks .door-example').innerText()));
    await into(page, 'bio');
    await look(page, 'sol');
    await page.click('[data-look-choice="mine"]');
    await sleep(900);
    ok('MY LOOK is one’s own', (await theme()) === THEME, await theme());
    await look(page, 'sol-mine');
    ok('nothing of theirs can be changed', (await page.locator('[data-blocks-add], [data-block-touch], .door-blocks-foot').count()) === 0);
    await go(page, '/m/disc/profile/nova?try=a');
    await here(page);
    await into(page, 'frame');
    await look(page, 'nova');
    await go(page, '/m/disc/profile/drive-b?try=a');
    await here(page);
    await sleep(900);
    const empty = await page.evaluate(() => [...document.querySelectorAll('[data-block-id]')].filter((each) => each.checkVisibility() && each.querySelector('[data-block-body]').innerText.trim() === '').map((each) => each.dataset.block));
    ok('a real page that nobody arranged stands too, with nothing empty on it', (await page.locator('[data-block-id]:visible').count()) > 0 && empty.length === 0, empty.join());
    await page.evaluate(() => document.querySelector('[data-blocks-grid]').scrollIntoView());
    await look(page, 'drive-b');
    ok('nothing smaller than 18 points to read', (await letters(page)) >= 18, `${await letters(page)}`);
    ok('nothing sideways', (await sideways(page)) <= 0);
    const wide = await desk(browser, 'a');
    await go(wide.page, '/profile/nova?try=a');
    await here(wide.page);
    const head = await wide.page.evaluate(() => { const at = (which) => { const box = document.querySelector(which).getBoundingClientRect(); return [box.left, box.top, box.right].map(Math.round); }; return { face: at('.door-person-first'), name: at('.door-person .door-name') }; });
    ok('on a desktop a made-up person’s face is at the left, and the name beside it', head.face[0] < 200 && head.name[0] >= head.face[2] && head.name[1] < 400, JSON.stringify(head));
    await look(wide.page, 'nova-desk-head');
    await into(wide.page, 'frame');
    await sleep(400);
    await look(wide.page, 'nova-desk');
    await go(wide.page, '/profile/sol');
    await here(wide.page);
    await into(wide.page, 'bio');
    await sleep(1500);
    await look(wide.page, 'sol-desk');
  },
};

(async () => {
  if (PARTS[PART] === undefined) { console.error(`drive-door-blocks: no part ${PART}`); process.exit(2); }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    await PARTS[PART](browser);
  } catch (error) {
    ok('the run came to its end', false, String(error.stack ?? error.message).split('\n').slice(0, 5).join(' '));
    for (const context of browser.contexts()) for (const page of context.pages()) await look(page, 'where-it-stopped').catch(() => {});
  }
  ok('no page errors', errors.length === 0, `${errors.length}`);
  await browser.close();
  console.log(`${results.filter(Boolean).length} of ${results.length}`);
  process.exit(results.every(Boolean) ? 0 : 1);
})();
