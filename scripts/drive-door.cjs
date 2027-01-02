/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * THE DOOR's sketch (`?try=a`, app/components/door/**; `?try=b` leads to the same), driven as a stranger against a LOCAL mock dev server only. Each part
 * is its own run, so that they can go side by side:
 *   node Temp/run-mock-drive.cjs scripts/drive-door.cjs --try <a|b> --part <phone|desk|film|deskfilm|ways|keeps|songs|iphone> [--theme dark|default]
 *
 *   phone     a stranger comes in on a phone and makes the page their own: every step looked at, 360 to 430 wide, the keyboard up
 *   desk      the same on a desktop
 *   film      the phone as a film, under 40 seconds   deskfilm  the desktop as a film
 *   keeps     a guest who comes in keeps what is theirs; answering a thread leads through the walk and back; the phone's back on the walk
 *   songs     the song step with the search switched off, with nothing found, and with no sound: nobody is ever stuck on it
 *   iphone    our own shelf heard in the iPhone's kind of browser (needs `npx playwright-core install --with-deps webkit` first)
 *   realdesk  (--try real) the same on a desktop
 *   lost      (--try real, on the throwaway database) a page that does not answer, and a tab that cannot hold a large picture
 *   real      (--try real) accounts behind the door, the mock's: made, filled, changed, come back to
 *   ways      who meets the door and who does not: the list in app/lib/door/ways.ts, a site without `?try=`, Escape and back
 * Pictures and films: Temp/shots/door/. Everybody in them is made up.
 */
const { execFileSync } = require('node:child_process');
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { phone: phoneOf, until, sleep, ok, sideways, results, errors, PART, THEME, args, findChrome, chromium } = require('./drive-disc.cjs');

const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const TRY = opt('--try', 'a');
const BASE = opt('--base', 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = join(__dirname, '..', 'Temp', 'shots', 'door');
mkdirSync(SHOTS, { recursive: true });
const SCHEME = THEME === 'dark' ? 'dark' : 'light';

/** A piece of the page that broke is taken away by the page itself, which goes on without it: only what it tells the server says so. */
const broke = (made) => {
  // (A screen that broke says so on the page only; why is in the browser's own words.)
  made.page.on('console', (said) => { if (said.type() === 'error' && !/Failed to load resource|WebSocket/.test(said.text())) console.log(`THE BROWSER SAYS  ${said.text().replace(/\s+/g, ' ').slice(0, 300)}`); });
  made.page.on('request', (request) => {
    if (!request.url().includes('/api/page-error')) return;
    errors.push(request.postData() ?? 'a piece broke');
    console.log(`A PIECE BROKE  ${(request.postData() ?? '').slice(0, 300)}`);
  });
  return made;
};
const phone = async (...asked) => broke(await phoneOf(...asked));

let n = 0;
async function look(page, name) {
  n += 1;
  await page.screenshot({ path: join(SHOTS, `${TRY}-${PART}-${SCHEME}-${String(n).padStart(2, '0')}-${name}.png`) });
}
const standing = (page) => page.locator('.door').count().then((count) => count > 0);
const inside = (page) => until(async () => !(await standing(page)), 6000);
/** How large what one chooses from is, and how many of them lie whole in view. */
const large = (page) =>
  page.evaluate(() => {
    const box = document.querySelector('[data-door-things]').getBoundingClientRect();
    const each = [...document.querySelectorAll('[data-door-thing] :is(img, .door-cover)')].filter((one) => one.parentElement.matches('[data-door-thing], .door-look-cover')).map((one) => one.getBoundingClientRect());
    return { width: Math.round(each[0]?.width ?? 0), whole: each.filter((one) => one.top >= box.top - 1 && one.bottom <= box.bottom + 1).length };
  });
/** Everything one can press or write in, that is smaller than a thumb. */
const small = (page, where) =>
  page.evaluate((scope) => [...document.querySelectorAll(`${scope} :is(button, input:not(.sr-only), textarea, a, label.door-file)`)].filter((each) => each.checkVisibility() && each.getBoundingClientRect().height > 0 && !each.matches('.apple-box') && each.getBoundingClientRect().height < 43.5).map((each) => `${each.className || each.tagName} ${Math.round(each.getBoundingClientRect().height)}`), where);

async function desk(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript((theme) => {
    if (window.location.protocol !== 'http:' || window.localStorage.getItem('debaser.tour.v2') !== null) return;
    for (const [key, value] of Object.entries({ 'debaser.tour.v2': 'skipped', 'debaser.lost-account.never.v1': '1', 'debaser.site.theme.v3': theme })) window.localStorage.setItem(key, value);
  }, THEME);
  await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = 'nextjs-portal { display: none !important; }';
    document.head.appendChild(style);
  }));
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', (error) => { errors.push(error.message); console.log(`PAGE ERROR  ${String(error.stack).split('\n').slice(0, 2).join(' ')}`); });
  return broke({ page, cdp: await context.newCDPSession(page), go: (address) => page.goto(`${BASE}${address}`, { waitUntil: 'domcontentloaded' }) });
}
const door = (page) => page.waitForSelector('.door [data-door-name]', { timeout: 90000 });

/** In a film the pictures are the sketch's own free ones, so that no search is asked again and again for a film. */
const filming = PART === 'film' || PART === 'deskfilm';
async function ownPictures(page) {
  for (const search of ['**/api.openverse.org/**', '**/openaccess-api.clevelandart.org/**', '**/api/door/gifs**']) await page.route(search, (route) => route.abort());
}

/** What was found, once it is there. */
const found = async (page) => {
  await page.waitForSelector('[data-door-things]:not([data-waiting]) [data-door-thing]', { timeout: 30000 });
  await sleep(filming ? 500 : 1100);
};
const press = (page, what) => page.locator(what).last().click();

/** The walk in, every step of it. `shot` looks at each; `wait` is how long a person looks. */
async function walkIn(page, shot, wait = 350, typing = 40) {
  const first = await page.locator('.door').innerText();
  ok('nobody made up is said to be inside', !/NOVA|PIM|ODA MARIE|SOL /.test(first), (/[^\n]* wrote: [^\n]*/.exec(first) ?? ['nothing is said'])[0]);
  await shot('1-name');
  await press(page, '[data-door-go]');
  await found(page);
  await sleep(wait * 2);
  await shot('2-face');
  await page.locator('[data-door-look]').pressSequentially('cat', { delay: typing });
  await sleep(700);
  await found(page);
  await sleep(wait * 2);
  await press(page, '[data-door-thing="1"]');
  await sleep(wait * 4);
  await shot('2-face-taken');
  await press(page, '[data-door-kind="moving"]');
  await found(page);
  await press(page, '[data-door-thing="1"]');
  await sleep(wait * 5);
  await shot('2-face-moving');
  await press(page, '[data-door-go]');
  await found(page);
  await sleep(wait * 2);
  await shot('3-song-shelf');
  await page.locator('[data-door-look]').pressSequentially('space oddity', { delay: typing });
  await sleep(700);
  await found(page);
  await press(page, '[data-door-thing="1"]');
  await sleep(wait * 6);
  await shot('3-song');
  await tiny(page, 'door-apple', '.door-chosen [data-apple-song]');
  await press(page, '[data-door-go]');
  await sleep(wait * 4);
  await shot('4-key');
}

const PARTS = {
  async realdesk(browser) {
    const { page } = await desk(browser);
    await page.goto(`${BASE}/forum?try=real`, { waitUntil: 'domcontentloaded' }).catch(() => null);
    await door(page);
    await sleep(2500);
    await look(page, 'door');
    await page.keyboard.type('mara', { delay: 40 });
    await sleep(600);
    ok('the cursor is in the name from the start', (await page.inputValue('[data-door-name]')) === 'mara');
    await walkIn(page, async (name) => {
      await look(page, name);
      if (name !== '2-face' && name !== '3-song-shelf') return;
      const seen = await large(page);
      ok(`${name}: large, and several whole at a glance`, seen.width >= 220 && seen.whole >= 3, JSON.stringify(seen));
    });
    await press(page, '[data-door-by-mail]');
    await page.fill('[data-door-ask="mail"]', 'mara@example.com');
    await page.fill('[data-door-ask="password"]', 'a made-up one');
    await look(page, 'mail');
    await press(page, '[data-door-ask-go]');
    ok('the last step, and they are in', (await until(async () => !(await standing(page)), 30000)) === true);
    await page.waitForSelector('[data-door-person="me"]', { timeout: 90000 });
    ok('and they are on their own page', page.url().endsWith('/profile/me'), page.url());
    await sleep(2500);
    const shares = page.getByRole('button', { name: 'KEEP THESE SETTINGS' });
    if ((await until(async () => (await shares.count()) > 0, 8000)) === true) await shares.first().click();
    await sleep(1000);
    await look(page, 'own');
    // (One's own name and words stand in fields, which are no text of the page.)
    const own = await page.locator('[data-door-person="me"]').evaluate((on) => [...on.querySelectorAll('textarea')].map((each) => each.value).concat(on.innerText).join(' '));
    ok('the name and the song are on it', /MARA/.test(own) && (await page.locator('[data-door-person="me"] [data-door-play]').count()) === 1, own.replace(/\n/g, ' ').slice(0, 200));
    await dress(page, (name) => look(page, name));
    await appleOnPages(page, (to) => page.goto(`${BASE}${to}`, { waitUntil: 'domcontentloaded' }), '');
    await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
    await sleep(3000);
    ok('back in the forum nothing is asked', !(await standing(page)));
    await look(page, 'forum');
    ok('nothing sideways', (await page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth)) <= 0);
  },
  async lost(browser) {
    const DB = process.env.DOOR_DB;
    const sql = (words) => execFileSync('psql', ['-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', DB, '-c', words], { encoding: 'utf8' }).trim();
    const has = (mail) => JSON.parse(sql(`select json_build_object('name', p.display_name, 'pictures', (select count(*) from public.profile_avatar_versions v where v.user_id = p.id), 'songs', (select count(*) from public.profile_song_versions v where v.user_id = p.id)) from public.profiles p join auth.users u on u.id = p.id where u.email = '${mail}'`) || 'null');
    const silent = '**/rest/v1/profiles?*';
    const stuck = (page) => until(async () => (await page.locator('[data-door-stuck]').count()) > 0, 60000);
    const toKey = async (made, name, mail) => {
      const { page, go } = made;
      await go('/m/disc?try=real');
      await door(page);
      await sleep(1200);
      await page.fill('[data-door-name]', name);
      await sleep(500);
      await press(page, '[data-door-go]');
      await found(page);
      if (mail === 'lina@example.com') await press(page, '[data-door-thing="1"]');
      else {
        // One's own, as large as a photo is: this tab refuses to hold it.
        const shot = await page.screenshot({ type: 'png' });
        await page.locator('.door [data-door-file]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: shot });
        await sleep(1500);
      }
      await press(page, '[data-door-go]');
      await found(page);
      await press(page, '[data-door-thing="1"]');
      await sleep(500);
      await press(page, '[data-door-go]');
      await press(page, '[data-door-by-mail]');
      await page.fill('[data-door-ask="mail"]', mail);
      await page.fill('[data-door-ask="password"]', 'a made-up one');
      await page.route(silent, (route) => route.abort());
      await press(page, '[data-door-ask-go]');
    };
    const one = await phone(browser, { signedIn: false });
    await toKey(one, 'lina', 'lina@example.com');
    ok('a page that does not answer is said, and the door does not go as if all were well', (await stuck(one.page)) === true && (await standing(one.page)), await one.page.locator('[data-door-stuck]').innerText().catch(() => ''));
    await look(one.page, 'stuck');
    ok('a thumb high, nothing sideways', (await small(one.page, '[data-door-stuck]')).length === 0 && (await sideways(one.page)) <= 0);
    await one.page.click('[data-door-again-now]');
    await sleep(600);
    ok('asked again and still no answer: it says so again', (await stuck(one.page)) === true);
    await one.page.click('[data-door-later]');
    ok('LATER lets them in', (await inside(one.page)) === true);
    // (They are being taken to their own page by then: a second way there at once breaks the first.)
    await sleep(3000);
    await one.go('/m/disc/you');
    await one.page.waitForSelector('.door-waits', { timeout: 60000 });
    ok('their own page says what waits', true, await one.page.locator('.door-waits').innerText());
    await look(one.page, 'waits');
    ok('and until then nothing of it is there', has('lina@example.com').pictures === 0 && has('lina@example.com').songs === 0, JSON.stringify(has('lina@example.com')));
    await one.page.unroute(silent);
    await one.page.click('.door-waits [data-door-again-now]');
    await until(async () => has('lina@example.com').songs === 1, 30000);
    await sleep(1500);
    const all = has('lina@example.com');
    ok('TRY AGAIN puts the name, the picture and the song there', all.name === 'LINA' && all.pictures === 1 && all.songs === 1 && (await one.page.locator('.door-waits').count()) === 0, JSON.stringify(all));
    await look(one.page, 'all-there');
    await one.page.context().close();

    const two = await phone(browser, { signedIn: false });
    await two.page.addInitScript(() => {
      const put = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === window.sessionStorage && value.length > 20000) throw new DOMException('full', 'QuotaExceededError');
        return put.call(this, key, value);
      };
    });
    await toKey(two, 'otis', 'otis@example.com');
    await stuck(two.page);
    const held = await two.page.evaluate(() => JSON.parse(sessionStorage.getItem('debaser.door.try.v2')).draft);
    ok('a tab that refuses the picture still holds the rest', held.picture === null && held.dropped === true && held.name === 'otis' && held.song !== null && held.joining !== null, JSON.stringify({ ...held, song: held.song?.title }));
    await two.page.unroute(silent);
    // As after the way to Google and back: the page is loaded anew, and only what the tab holds is left.
    await two.go('/m/disc');
    const said = await until(async () => two.page.locator('[data-door-then]').innerText(), 30000);
    ok('the picture that could not come along is said', /too large/.test(said ?? ''), said ?? '');
    await look(two.page, 'too-large');
    const rest = has('otis@example.com');
    ok('the name and the song are there', rest.name === 'OTIS' && rest.pictures === 0 && rest.songs === 1, JSON.stringify(rest));
  },
  async iphone() {
    const { webkit, devices } = require('playwright-core');
    const browser = await webkit.launch();
    const context = await browser.newContext({ ...devices['iPhone 13'] });
    await context.addInitScript(() => {
      localStorage.setItem('debaser.tour.v2', 'skipped');
      const Made = window.Audio;
      window.sounds = [];
      window.Audio = function (...given) { const one = new Made(...given); window.sounds.push(one); return one; };
    });
    await context.route('**/itunes.apple.com/**', (route) => route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await page.goto(`${BASE}/m/disc?try=${TRY}`, { waitUntil: 'domcontentloaded' });
      await door(page);
      await sleep(1500);
      await page.fill('[data-door-name]', 'mara');
      await sleep(600);
      await page.locator('[data-door-go]').tap();
      await found(page);
      await page.locator('[data-door-thing="1"]').tap();
      await page.locator('[data-door-go]').tap();
      await found(page);
      const many = await page.locator('[data-door-thing]').count();
      ok('our shelf lies ready', many === 8, `${many}`);
      for (let i = 0; i < many; i += 1) {
        const one = page.locator(`[data-door-thing="${i}"]`);
        await one.tap();
        const now = () => page.evaluate(() => { const sound = window.sounds.at(-1); return { at: sound?.currentTime ?? 0, still: sound?.paused ?? true, fault: sound?.error?.message ?? null, long: Math.round(sound?.duration || 0), src: decodeURIComponent(sound?.src ?? '').split('/').pop() }; });
        await until(async () => { const each = await now(); return each.at > 1 || each.fault !== null; }, 20000);
        const each = await now();
        ok(`it is heard: ${(await one.innerText()).replace(/\s+/g, ' ')}`, each.at > 1 && !each.still, JSON.stringify(each));
        if (i === 0) await look(page, 'heard');
      }
    } catch (error) {
      await look(page, 'where-it-stopped').catch(() => {});
      throw error;
    } finally {
      await browser.close();
    }
  },
  async phone(browser) {
    const { page, go } = await phone(browser, { signedIn: false });
    await go(`/m/disc?try=${TRY}`);
    await door(page);
    await sleep(1500);
    await look(page, 'door');
    ok('a stranger meets the door', await standing(page));
    // The keyboard takes its part of the screen.
    await page.setViewportSize({ width: 390, height: 500 });
    await page.fill('[data-door-name]', 'sol');
    await sleep(700);
    ok('a name somebody has is said, with the way for who it is', await page.locator('[data-door-thats-me]').isVisible());
    await look(page, 'keyboard-taken');
    await page.fill('[data-door-name]', 'mara');
    await sleep(600);
    const key = await page.locator('[data-door-go]').boundingBox();
    const field = await page.locator('[data-door-name]').boundingBox();
    ok('with the keyboard up both the name and the key are on the screen', key.y + key.height <= 500 && field.y >= 0 && field.y + field.height <= key.y, `name ${Math.round(field.y)}, key ${Math.round(key.y)} to ${Math.round(key.y + key.height)}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await sleep(600);
    const less = [];
    await walkIn(page, async (name) => {
      await look(page, name);
      const few = await small(page, '.door');
      if (few.length > 0) less.push(`${name}: ${few.join(', ')}`);
      if ((await sideways(page)) > 0) less.push(`${name}: sideways`);
      if (name === '2-face') {
        const key = () => page.locator('[data-door-go]').last().innerText();
        ok('nothing is taken without a touch', (await key()) === 'TOUCH ONE' && (await page.locator('[data-door-thing][aria-pressed="true"]').count()) === 0);
        await page.locator('[data-door-go]').last().click({ force: true });
        ok('and without one the walk does not go on', (await page.getAttribute('.door', 'data-step')) === 'face');
        const seen = await large(page);
        ok('large pictures, four of them whole at a glance', seen.width >= 180 && seen.whole >= 4, JSON.stringify(seen));
        for (const width of [360, 430]) {
          await page.setViewportSize({ width, height: 800 });
          await sleep(300);
          if ((await sideways(page)) > 0) less.push(`${name}: sideways at ${width}`);
        }
        await page.setViewportSize({ width: 390, height: 500 });
        await sleep(500);
        await look(page, '2-face-keyboard');
        const things = await page.locator('[data-door-things]').boundingBox();
        ok('with the keyboard up there is still something to see and to take', things.height > 100, `${Math.round(things.height)} px`);
        await page.setViewportSize({ width: 390, height: 844 });
        await sleep(500);
      }
    });
    ok('every step: a thumb high, nothing sideways', less.length === 0, less.join(' | '));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-door-google]', { timeout: 90000 });
    ok('loading again on the last step loses nothing', await page.locator('.door img').count() > 0);
    await page.click('[data-door-step="name"]');
    ok('a done step can be gone back to', (await page.inputValue('[data-door-name]')).toLowerCase() === 'mara');
    for (let i = 0; i < 3; i += 1) { await press(page, '[data-door-go]'); await sleep(500); }
    await page.click('[data-door-google]');
    ok('the last step, and they are in', await inside(page));
    await sleep(900);
    await look(page, 'in');
    await page.waitForSelector('[data-door-person="me"]');
    ok('and they are on their own page', page.url().endsWith('/m/disc/you'), page.url());
    // (Measured once the page lies still: while it comes near it is smaller.)
    await until(async () => (await page.getAttribute('[data-disc]', 'data-near')) === 'open', 8000);
    // (At full size for a second and a half on end: it is at full size for a moment before it sets off, too.)
    let since = 0;
    const still = await until(async () => {
      const full = await page.evaluate(() => { const on = document.querySelector('[data-door-person="me"]'); return Math.abs(on.getBoundingClientRect().width - on.offsetWidth) < 0.5; });
      if (!full) since = 0;
      else if (since === 0) since = Date.now();
      return since > 0 && Date.now() - since > 1500;
    }, 30000);
    ok('the page has come near and lies still', still === true);
    await sleep(400);
    await look(page, 'own');
    ok('the name is written as it was at the door', (await page.locator('[data-door-person="me"] textarea').first().inputValue()) === 'MARA');
    ok('the moving face has a still one for among others, and it is small', await page.evaluate(() => { const still = JSON.parse(sessionStorage.getItem('debaser.door.try.v2')).me.picture.still; return still !== null && still.length * 0.75 < 20000 ? Math.round(still.length * 0.75) : 0; }) > 0, `${await page.evaluate(() => Math.round(JSON.parse(sessionStorage.getItem('debaser.door.try.v2')).me.picture.still.length * 0.75))} bytes`);
    const own = await small(page, '.door-person[data-own]');
    ok('everything on one’s own page is a thumb high', own.length === 0, own.join(', '));
    await dress(page, (name) => look(page, name));
    await page.evaluate(() => document.querySelector('.disc-page[data-up]')?.scrollTo(0, 0));
    await sleep(400);
    await look(page, 'own-changed');
    const lies = await page.evaluate(() => {
      const note = document.querySelector('.door-kept p')?.getBoundingClientRect();
      if (note === undefined) return 'no note';
      return [...document.querySelectorAll('.door-person[data-own] :is(button, textarea)')].filter((each) => !each.closest('.door-kept') && !each.matches('[data-door-change="face"]')).filter((each) => { const box = each.getBoundingClientRect(); return box.left < note.right && box.right > note.left && box.top < note.bottom && box.bottom > note.top; }).map((each) => each.textContent).join(', ');
    });
    ok('KEPT lies over nothing one can press but the picture', lies === '', lies);
    ok('the name says that it can be changed', await page.locator('.door-person[data-own] .door-in-place-at > span').first().isVisible());
    await page.click('[data-door-eyes]');
    await sleep(400);
    ok('one’s own page as others see it: nothing to change on it, a letter to write', (await page.locator('.door-person [data-door-change]').count()) === 0 && (await page.locator('[data-door-person="me"] [data-door-letter]').count()) === 1);
    await look(page, 'own-as-others');
    await page.click('[data-door-eyes]');
    await page.waitForSelector('[data-door-change="face"]');
    ok('nothing sideways on one’s own page', (await sideways(page)) <= 0);
    const face = () => page.locator('[data-door-person="me"] .door-face img').first().getAttribute('src');
    const before = await face();
    await press(page, '[data-door-change="face"]');
    await found(page);
    ok('looking at other faces changes nothing by itself', (await face()) === before);
    await page.goBack();
    ok('the phone’s back shuts the sheet and nothing else', (await until(async () => (await page.locator('.door-sheet').count()) === 0, 3000)) === true && page.url().includes('/m/disc/you'), page.url());
    ok('B’s word leads to the same', await page.evaluate(() => JSON.parse(sessionStorage.getItem('debaser.door.try.v2')).which) === 'a');
    await go('/m/disc/profile/nova');
    await page.waitForSelector('[data-door-person="nova"]');
    await sleep(1600);
    await look(page, 'somebody');
    ok('over somebody’s page the record says PEOPLE', (await page.title()).startsWith('PEOPLE') && (await page.locator('[data-disc-parts] [aria-current]').innerText()) === 'PEOPLE', await page.title());
    const at = await page.evaluate(() => { const on = document.querySelector('.disc-page[data-up]'); on.scrollTo(0, 500); return Math.round(on.scrollTop); });
    await sleep(400);
    await page.locator('[data-door-person="nova"] .door-said a').first().evaluate((link) => link.click());
    await until(async () => page.url().includes('/profile/sol'), 4000);
    await sleep(900);
    await page.goBack();
    await until(async () => page.url().includes('/profile/nova'), 4000);
    await sleep(1500);
    const back = await page.evaluate(() => Math.round(document.querySelector('.disc-page[data-up]').scrollTop));
    ok('from a name to the person and back to the same spot', Math.abs(back - at) < 4, `${at} then ${back}`);
  },

  async desk(browser) {
    const { page, go } = await desk(browser);
    await page.goto(`${BASE}/forum?try=${TRY}`, { waitUntil: "domcontentloaded" }).catch(() => null);
    await door(page);
    await sleep(2500);
    await look(page, 'door');
    await page.keyboard.type('mara', { delay: 40 });
    await sleep(600);
    ok('the cursor is in the name from the start', (await page.inputValue('[data-door-name]')) === 'mara');
    await walkIn(page, async (name) => {
      await look(page, name);
      if (name !== '2-face' && name !== '3-song-shelf') return;
      const seen = await large(page);
      ok(`${name}: large, and several whole at a glance`, seen.width >= 220 && seen.whole >= 3, JSON.stringify(seen));
      ok(`${name}: nothing on the record but the record`, await page.evaluate(() => document.querySelector('.door-panel').getBoundingClientRect().right < document.querySelector('.door-label').getBoundingClientRect().left));
    });
    await page.click('[data-door-google]');
    ok('the last step, and they are in', await inside(page));
    await sleep(900);
    await look(page, 'in');
    await page.waitForSelector('[data-door-person="me"]', { timeout: 90000 });
    ok('and they are on their own page', page.url().endsWith('/profile/me'), page.url());
    await sleep(1500);
    await look(page, 'own');
    await dress(page, (name) => look(page, name));
    await go('/profile/sol');
    await page.waitForSelector('[data-door-person="sol"]', { timeout: 60000 });
    await sleep(1200);
    await look(page, 'somebody');
    ok('nothing sideways', (await page.evaluate(() => document.scrollingElement.scrollWidth - window.innerWidth)) <= 0);
  },

  async film(browser) {
    const { page, cdp, go } = await phone(browser, { signedIn: false, dpr: 1 });
    await ownPictures(page);
    await go(`/m/disc?try=${TRY}`);
    await door(page);
    await filmed(browser, page, cdp, { maxWidth: 585, maxHeight: 1266 }, async () => {
      await sleep(1500);
      await page.tap('[data-door-name]');
      await page.locator('[data-door-name]').pressSequentially('mara', { delay: 150 });
      await sleep(500);
      await walkIn(page, async () => {}, 200, 120);
      await page.click('[data-door-google]');
      await inside(page);
      await stir(page);
      await sleep(1300);
      await page.waitForSelector('[data-door-person="me"]');
      await sleep(2200);
    });
  },

  async deskfilm(browser) {
    const { page, cdp, go } = await desk(browser);
    // (A development server makes a page the first time it is asked for: not in the film.)
    await ownPictures(page);
    await go('/profile/sol?try=off');
    await sleep(1500);
    await page.goto(`${BASE}/forum?try=${TRY}`, { waitUntil: "domcontentloaded" }).catch(() => null);
    await door(page);
    await filmed(browser, page, cdp, { maxWidth: 1440, maxHeight: 900 }, async () => {
      await sleep(1500);
      await page.keyboard.type('mara', { delay: 150 });
      await sleep(500);
      await walkIn(page, async () => {}, 200, 120);
      await page.click('[data-door-google]');
      await inside(page);
      await stir(page);
      await sleep(1300);
      await page.waitForSelector('[data-door-person="me"]', { timeout: 60000 });
      await sleep(2200);
    });
  },

  /** Does the record leave anything behind when it makes room, and is the record inside there at once? With `--gpu` it is the graphics card that is asked. */
  async trails(browser) {
    const CURES = { asis: '', hide: ":root[data-door-try='out'] .disc-root { visibility: hidden; }" };
    for (const cast of [false, true]) for (const [cure, css] of Object.entries(CURES)) {
      const { page, cdp, go, context } = await phone(browser, { signedIn: false, dpr: 1 });
      await ownPictures(page);
      await go(`/m/disc?try=${TRY}`);
      await door(page);
      if (css !== '') await page.addStyleTag({ content: css });
      if (cast) {
        cdp.on('Page.screencastFrame', (shot) => { cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {}); });
        await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1, maxWidth: 585, maxHeight: 1266 });
      }
      await page.fill('[data-door-name]', 'mara');
      await sleep(400);
      await press(page, '[data-door-go]');
      await sleep(2000);
      await look(page, `${cast ? 'cast' : 'plain'}-${cure}-face`);
      await found(page);
      await press(page, '[data-door-thing="1"]');
      await press(page, '[data-door-go]');
      await found(page);
      await press(page, '[data-door-thing="1"]');
      await press(page, '[data-door-go]');
      await sleep(700);
      await page.click('[data-door-google]');
      await inside(page);
      await sleep(1000);
      await look(page, `${cast ? 'cast' : 'plain'}-${cure}-in`);
      await context.close();
    }
  },

  async keeps(browser) {
    const { page, go } = await phone(browser, { signedIn: false });
    await ownPictures(page);
    const step = () => page.getAttribute('.door', 'data-step');
    const comesIn = async () => {
      for (let i = 0; i < 2; i += 1) {
        await press(page, '[data-door-go]');
        await found(page);
        await press(page, '[data-door-thing="1"]');
      }
      await press(page, '[data-door-go]');
      await page.waitForSelector('[data-door-google]');
    };
    // Somebody who was sent a thread, and answers it.
    await go(`/m/disc/thread/disc-post-1?try=${TRY}`);
    const field = page.locator('[data-fp-field="disc-post-1"]');
    await field.waitFor({ timeout: 90000 });
    ok('a thread somebody was sent can be read', !(await standing(page)));
    await field.fill('I saw it too, from the harbour.');
    const send = () => page.locator('form:has([data-fp-field="disc-post-1"]) .fp-send').click();
    await send();
    await door(page);
    ok('answering it asks who one is, and says what waits', (await page.locator('[data-door-waits]').innerText()).includes('ANSWER'));
    await look(page, 'asked');
    await page.click('[data-door-not-now]');
    ok('NOT NOW leads back to the thread, the words still there', (await inside(page)) === true && (await field.inputValue()).startsWith('I saw it too') && page.url().includes('/thread/disc-post-1'), page.url());
    await sleep(400);
    await send();
    await door(page);
    await page.goBack();
    ok('so does the phone’s back', (await inside(page)) === true && page.url().includes('/thread/disc-post-1'), page.url());
    await sleep(400);
    await send();
    await door(page);
    await page.fill('[data-door-name]', 'mara');
    await comesIn();
    await page.goBack();
    ok('on the walk the phone’s back is one step back', (await until(async () => (await step()) === 'song', 3000)) === true && page.url().includes('/thread/disc-post-1'), page.url());
    await found(page);
    await press(page, '[data-door-go]');
    await page.click('[data-door-by-mail]');
    await page.click('[data-door-another]');
    ok('from the e-mail one can go back to the other ways', await page.locator('[data-door-google]').isVisible());
    await page.click('[data-door-google]');
    await page.waitForSelector('[data-door-then]');
    ok('once in, they are back at the thread with their words', !(await standing(page)) && (await field.inputValue()).startsWith('I saw it too') && page.url().includes('/thread/disc-post-1'));
    await look(page, 'back-at-the-thread');
    // The record's own MEDIA, in the same tab: the door's word opens no sketch there.
    await go(`/m/disc?try=${TRY}`);
    await sleep(2500);
    await page.click('[data-disc-hub]');
    await until(async () => page.url().includes('/m/disc/'), 5000);
    await sleep(2500);
    ok('the door’s word in the address opens no sketch of MEDIA’s', await page.evaluate(() => sessionStorage.getItem('debaser.media.try') === null), page.url());
    // Somebody who is really on the site, in the sketch's clothes.
    await go('/m/disc/profile/drive-b');
    await page.waitForSelector('[data-door-person="drive-b"]', { timeout: 60000 });
    ok('a person who is really here is shown as themselves, and nothing can be said to them from a sketch', (await page.locator('[data-door-person="drive-b"] .door-name').innerText()) === 'DRIVE B' && (await page.locator('[data-door-say]').count()) === 0);
    await sleep(900);
    await look(page, 'really-here');
    // A guest of a room, in a browser of their own.
    const guest = await phone(browser, { signedIn: false });
    await ownPictures(guest.page);
    await guest.context.addInitScript(() => {
      if (!window.location.protocol.startsWith('http')) return;
      window.localStorage.setItem('debaser-mock-guest', JSON.stringify({ id: 'guest-1', label: 'PENNY [GUEST]', named: true }));
      window.localStorage.setItem('debaser.own-room.visitor.v1', 'visitor:00000000-0000-4000-8000-000000000001');
    });
    await guest.go(`/m/disc?try=${TRY}`);
    await door(guest.page);
    ok('a guest’s name lies ready', (await until(async () => (await guest.page.inputValue('[data-door-name]')) === 'PENNY', 8000)) === true, await guest.page.inputValue('[data-door-name]'));
    await guest.page.evaluate(() => { const on = JSON.parse(sessionStorage.getItem('debaser.door.try.v2')); on.draft.step = 'key'; sessionStorage.setItem('debaser.door.try.v2', JSON.stringify(on)); });
    await guest.page.reload({ waitUntil: 'domcontentloaded' });
    await guest.page.waitForSelector('[data-door-along]', { timeout: 60000 });
    const along = await guest.page.locator('[data-door-along]').innerText();
    ok('and at the key it says what comes with them', along.includes('your name in the rooms') && along.includes('your own room'), along);
    await sleep(900);
    await look(guest.page, 'guest-key');
    for (const height of [844, 667]) {
      await guest.page.setViewportSize({ width: 375, height });
      await sleep(500);
      const last = await guest.page.locator('[data-door-by-mail]').boundingBox();
      ok(`both keys are on a screen ${height} high`, last.y + last.height <= height && (await guest.page.locator('[data-door-google]').boundingBox()).y > 60);
    }
  },

  async songs(browser) {
    for (const [what, answer] of [['off', (route) => route.abort()], ['empty', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"resultCount":0,"results":[]}' })]]) {
      const { page, go, context } = await phone(browser, { signedIn: false });
      await ownPictures(page);
      let asked = 0;
      await page.route('**/itunes.apple.com/**', (route) => { asked += 1; return answer(route); });
      await page.route('**/upload.wikimedia.org/**/*.mp3', (route) => route.abort());
      await go(`/m/disc?try=${TRY}`);
      await door(page);
      await page.fill('[data-door-name]', 'mara');
      await press(page, '[data-door-go]');
      await found(page);
      await press(page, '[data-door-thing="1"]');
      await press(page, '[data-door-go]');
      await found(page);
      ok(`${what}: songs lie ready, and no search was asked for them`, asked === 0 && (await page.locator('[data-door-thing]').count()) >= 6);
      ok(`${what}: none is taken unasked, and the step can't be passed without one`, (await page.locator('[data-door-go]').last().innerText()) === 'TOUCH ONE');
      await look(page, `${what}-ready`);
      await page.fill('[data-door-look]', 'zzqx');
      ok(`${what}: a search says what happened, and our shelf is there`, (await until(async () => (await page.locator('[data-door-note]').count()) === 1, 10000)) === true && asked > 0 && (await page.locator('[data-door-thing]').count()) >= 6, await page.locator('[data-door-note]').innerText().catch(() => 'nothing said'));
      await sleep(500);
      await look(page, `${what}-searched`);
      await press(page, '[data-door-thing="2"]');
      await sleep(600);
      ok(`${what}: one is taken by one touch, its sound or not`, (await page.locator('[data-door-go]').last().innerText()) === 'THIS IS MY SONG');
      await press(page, '[data-door-go]');
      ok(`${what}: and the walk goes on`, await page.locator('[data-door-google]').isVisible());
      await context.close();
    }
  },

  async ways(browser) {
    const { page, go } = await phone(browser, { signedIn: false });
    await go('/m/disc');
    await sleep(1500);
    ok('without the word in the address nobody meets a door', (await page.locator('.door-root, .door').count()) === 0);
    for (const sibling of ['forum', 'media', 'room']) {
      await go(`/m/disc/${sibling}?try=${TRY}`);
      await sleep(1200);
      ok(`${sibling}’s own sketches are left alone`, (await page.locator('.door-root').count()) === 0);
    }
    await go(`/m/disc/profile/sol?try=${TRY}`);
    await page.waitForSelector('[data-door-folded]', { timeout: 60000 });
    await sleep(1500);
    ok('a page somebody was sent can be read', !(await standing(page)));
    ok('somebody made up says EXAMPLE', /EXAMPLE/.test(await page.locator('[data-door-person="sol"]').innerText()));
    await look(page, 'sent');
    const scroll = (to) => page.evaluate((y) => { const on = document.querySelector('.disc-page[data-up]'); on.scrollTo(0, y === 'end' ? on.scrollHeight : y); }, to);
    await scroll(200);
    await sleep(500);
    ok('reading on, the folded door is out of the way', (await page.getAttribute('[data-door-folded]', 'data-at')) === 'gone');
    await scroll('end');
    await sleep(500);
    ok('at the end it says what is inside', (await page.getAttribute('[data-door-folded]', 'data-at')) === 'end', await page.locator('[data-door-folded]').innerText());
    await look(page, 'sent-end');
    await page.click('[data-disc-home]');
    ok('going on from it meets the door', await until(() => standing(page), 5000));
    await go('/m/disc/stream');
    await sleep(1500);
    ok('the rooms stay open', !(await standing(page)) && (await page.locator('[data-door-folded]').count()) === 0);
    await page.goto(`${BASE}/forum?try=${TRY}`, { waitUntil: "domcontentloaded" }).catch(() => null);
    ok('a phone that came by the desktop’s address is at the phone’s door', (await until(async () => new URL(page.url()).pathname === '/m/disc' && (await standing(page)), 60000)) === true, page.url());
    await go('/m/disc');
    await door(page);
    ok('what lies behind the door cannot be reached by the keyboard', await page.evaluate(() => document.querySelector('[data-disc]')?.closest('[inert]') !== null));
    await page.fill('[data-door-name]', 'Sol ');
    await page.click('[data-door-thats-me]');
    await sleep(600);
    await look(page, 'back');
    await press(page, '[data-door-google]');
    ok('somebody who was here before is themselves again', (await inside(page)) === true && (await page.locator('[data-door-me]').textContent()).includes('SOL'));
  },
  /** With accounts behind it (`--try real`), on the mock's own accounts: made, kept, come back to. Nothing of it is the sketch's. */
  async real(browser) {
    const { page, go } = await phone(browser, { signedIn: false });
    // On the mock, or on a throwaway database (Temp/db/door-real.sh): what is asked is the same.
    const DB = process.env.DOOR_DB;
    const sql = (words) => execFileSync('psql', ['-X', '-q', '-t', '-A', '-v', 'ON_ERROR_STOP=1', DB, '-c', words], { encoding: 'utf8' }).trim();
    const versions = (table, more) => `(select coalesce(json_agg(json_build_object('src', v.src${more}) order by v.version), '[]') from ${table} v where v.user_id = p.id)`;
    const profile = async (name) => {
      if (DB !== undefined) return JSON.parse(sql(`select json_build_object('displayName', p.display_name, 'status', p.status, 'avatar', json_build_object('versions', ${versions('public.profile_avatar_versions', '')}), 'song', json_build_object('versions', ${versions('public.profile_song_versions', ", 'title', v.title, 'credit', v.credit")})) from public.profiles p where p.display_name = '${name}'`) || 'null');
      return page.evaluate((who) => { const read = (key) => JSON.parse(localStorage.getItem(key) ?? '{}'); return read('debaser.profile.mock.v1').profiles?.[(read('debaser.auth.mock.v1').users ?? []).find((each) => each.displayName === who)?.id] ?? null; }, name);
    };
    const out = () => page.evaluate(() => {
      for (const key of Object.keys(localStorage)) if (/^sb-.*auth-token/.test(key)) localStorage.removeItem(key);
      const all = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? 'null');
      if (all !== null) localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...all, sessionUserId: null }));
    });
    await go('/m/disc?try=real');
    await door(page);
    await sleep(1200);
    ok('nobody is made up on a real door', !/NOVA|PIM|ODA|Eleven Lamps/.test(await page.locator('.door').innerText()), (await page.locator('.door').innerText()).replace(/\n/g, ' '));
    await page.fill('[data-door-name]', 'mara');
    await sleep(500);
    await walkIn(page, async () => undefined);
    // (Against the real sign-in server the key would lead away to Google itself.)
    if (DB === undefined) {
      await press(page, '[data-door-google]');
      ok('a way that does not answer says so, and the walk stays', (await until(async () => (await page.locator('[data-door-fault]').count()) > 0, 8000)) === true && (await standing(page)));
      await look(page, 'fault');
    }
    await page.goBack();
    await sleep(700);
    ok('the phone’s back goes one step', (await page.getAttribute('.door', 'data-step')) === 'song');
    await press(page, '[data-door-go]');
    await press(page, '[data-door-by-mail]');
    await page.fill('[data-door-ask="mail"]', 'mara@example.com');
    await page.fill('[data-door-ask="password"]', 'short');
    await press(page, '[data-door-ask-go]');
    await sleep(700);
    ok('a password too short is said', /PASSWORD/i.test(await page.locator('[data-door-fault]').innerText()));
    await page.fill('[data-door-ask="password"]', 'a made-up one');
    const few = await small(page, '.door');
    ok('the key step: a thumb high, nothing sideways', few.length === 0 && (await sideways(page)) <= 0, few.join(', '));
    await look(page, 'mail');
    await press(page, '[data-door-ask-go]');
    ok('the last step, and they are in', (await until(async () => !(await standing(page)), 30000)) === true);
    await page.waitForSelector('[data-door-person="me"]', { timeout: 60000 });
    ok('and they are on their own page', page.url().endsWith('/m/disc/you'), page.url());
    await sleep(2500);
    // (The site's own question to everybody new, what of them is shared: answered here as a person would.)
    const shares = page.getByRole('button', { name: 'KEEP THESE SETTINGS' });
    const asked = (await until(async () => (await shares.count()) > 0, 8000)) === true;
    console.log(`the site's PRIVACY question came up: ${asked}`);
    if (asked) await shares.first().click();
    await sleep(1000);
    await look(page, 'own');
    const made = await profile('MARA');
    ok('there is an account of that name', made !== null);
    ok('the picture is kept on it', made?.avatar.versions.length === 1, made?.avatar.versions[0]?.src);
    ok('and the song, with its maker', made?.song.versions.length === 1 && made.song.versions[0].src.startsWith('https://') && made.song.versions[0].credit !== '', JSON.stringify(made?.song.versions[0]));
    ok('the walk is forgotten', await page.evaluate(() => { const all = JSON.parse(sessionStorage.getItem('debaser.door.try.v2')); return all.me === null && all.draft.picture === null && !all.draft.joining; }));
    await dress(page, async () => undefined, 700);
    await sleep(1500);
    const changed = await profile('MARA');
    await appleOnPages(page, go, '/m/disc');
    ok('a change on one’s own page is kept on the profile', changed.avatar.versions.length === 2 && changed.song.versions.length === 2 && changed.status === 'here for the trams', `${changed.avatar.versions.length} pictures, ${changed.song.versions.length} songs, ${changed.status}`);
    await look(page, 'own-changed');
    await go('/m/disc');
    await sleep(2500);
    ok('somebody with an account never meets the walk', !(await standing(page)) && (await page.locator('[data-door-me]').count()) === 1);
    await look(page, 'deck');
    // Signed out, and back by the same key: everything is as it was.
    await out();
    await go('/m/disc');
    await door(page);
    await page.fill('[data-door-name]', 'Mara ');
    await until(async () => (await page.locator('[data-door-thats-me]').count()) > 0, 15000);
    ok('a name somebody has is said', (await page.locator('[data-door-thats-me]').count()) === 1);
    await page.click('[data-door-thats-me]');
    await press(page, '[data-door-by-mail]');
    await page.fill('[data-door-ask="mail"]', 'mara@example.com');
    await page.fill('[data-door-ask="password"]', 'not this one');
    await press(page, '[data-door-ask-go]');
    await until(async () => (await page.locator('[data-door-fault]').count()) > 0, 8000);
    ok('a wrong password is said, and nobody is in', (await standing(page)) && (await page.locator('[data-door-fault]').count()) > 0);
    await look(page, 'back');
    await page.fill('[data-door-ask="password"]', 'a made-up one');
    await press(page, '[data-door-ask-go]');
    ok('the right one, and they are in', (await until(async () => !(await standing(page)), 30000)) === true);
    await sleep(1500);
    const again = await profile('MARA');
    ok('and nothing of theirs was changed by coming back', JSON.stringify([again.displayName, again.avatar.versions.length, again.song.versions.length, again.status]) === JSON.stringify(['MARA', 2, 3, 'here for the trams']));

    if (DB !== undefined) {
      // A museum's picture comes through this site's own picture maker: it is kept in the storage like the others, not by that address.
      await page.route('**/api.openverse.org/**', (route) => route.abort());
      const museum = page.waitForResponse('**/openaccess-api.clevelandart.org/**', { timeout: 30000 });
      await go('/m/disc/you');
      await press(page, '[data-door-change="face"]');
      await page.locator('.door-sheet [data-door-look]').fill('horse');
      await museum;
      await sleep(1500);
      await found(page);
      const shown = await page.locator('.door-sheet [data-door-thing="1"] img').getAttribute('src');
      await press(page, '.door-sheet [data-door-thing="1"]');
      const kept = async () => (await profile('MARA')).avatar.versions.find((each) => !again.avatar.versions.some((old) => old.src === each.src));
      await until(async () => (await kept()) !== undefined, 20000);
      const last = await kept();
      ok('a museum’s picture is kept in the site’s own storage', shown.startsWith('/_next/image') && last !== undefined && last.src.includes('/storage/v1/object/public/avatars/'), `${shown.slice(0, 90)} -> ${last?.src}`);
      ok('and is there', await page.evaluate(async (src) => { const answer = await fetch(src); return answer.ok && (answer.headers.get('content-type') ?? '').startsWith('image/'); }, last?.src ?? ''));
    }
    await out();
    if (DB !== undefined) {
      ok('the picture lies in the site’s own storage', again.avatar.versions.some((each) => each.src.includes('/storage/v1/object/public/avatars/')), again.avatar.versions.map((each) => each.src).join(' '));
      // Somebody new whom the sign-in knows by a full name, as Google does, and who has chosen none: that name is not left on the site.
      const made = await page.evaluate(async ([url, key]) => (await fetch(`${url}/auth/v1/signup`, { method: 'POST', headers: { apikey: key, 'content-type': 'application/json' }, body: JSON.stringify({ email: 'otto@example.com', password: 'a made-up one', data: { full_name: 'Otto Made Up' } }) })).status, [process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY]);
      const first = sql("select display_name from public.profiles p join auth.users u on u.id = p.id where u.email = 'otto@example.com'");
      console.log(`made by the sign-in alone (${made}): ${first}`);
      await go('/m/disc');
      await door(page);
      await page.click('[data-door-before]');
      await press(page, '[data-door-by-mail]');
      await page.fill('[data-door-ask="mail"]', 'otto@example.com');
      await page.fill('[data-door-ask="password"]', 'a made-up one');
      await press(page, '[data-door-ask-go]');
      await until(async () => !(await standing(page)), 30000);
      const then = sql("select display_name from public.profiles p join auth.users u on u.id = p.id where u.email = 'otto@example.com'");
      ok('a full name the sign-in knows is not left standing', then === 'SOMEBODY NEW', `${first} -> ${then}`);
      await out();
    }
    // A page somebody was sent: it can be read first.
    await go('/m/disc/thread/mock-thread-1?try=real');
    const fold = (await until(async () => (await page.locator('[data-door-folded]').count()) === 1, 30000)) === true;
    ok('a page somebody was sent can be read', fold && !(await standing(page)), `${page.url()} folded ${fold}, standing ${await standing(page)}`);
    await look(page, 'sent');
    await go('/m/disc/media');
    await sleep(2000);
    ok('MEDIA by its address asks nothing', !(await standing(page)));
  },
};

/** The tiny box after the name of a song from Apple: how it looks, where it stands, what can be hit, and what it says. */
async function tiny(page, name, which) {
  const way = page.locator(which);
  if ((await until(async () => (await way.count()) === 1 && way.isVisible(), 8000)) !== true) {
    ok(`${name}: one box is there`, false, `${await way.count()}`);
    await look(page, name);
    return;
  }
  await way.scrollIntoViewIfNeeded();
  await page.mouse.move(1, 1);
  await sleep(300);
  await look(page, name);
  const is = await way.evaluate((box) => {
    const at = box.getBoundingClientRect();
    const thumb = matchMedia('(pointer: coarse)').matches;
    const mine = (x, y) => document.elementFromPoint(x, y)?.closest('a, button, input') === box;
    // The letter before it: the nearest words in front of it, as far as they are seen.
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let before = null;
    for (let node = walker.nextNode(); node !== null && !(node.parentNode.compareDocumentPosition(box) === 0 && false); node = walker.nextNode()) {
      if (box.contains(node) || (box.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0) break;
      if (node.data.trim() !== '') before = node;
    }
    const range = document.createRange();
    range.selectNodeContents(before);
    const last = [...range.getClientRects()].pop();
    const holds = before.parentElement.getBoundingClientRect();
    const end = Math.min(last.right, getComputedStyle(before.parentElement).overflowX === 'hidden' ? holds.right : Infinity);
    const middle = [at.left + at.width / 2, at.top + at.height / 2];
    let left = 0;
    let right = 0;
    let up = 0;
    let down = 0;
    while (left < 60 && mine(middle[0] - left - 1, middle[1])) left += 1;
    while (right < 60 && mine(middle[0] + right + 1, middle[1])) right += 1;
    while (up < 60 && mine(middle[0], middle[1] - up - 1)) up += 1;
    while (down < 60 && mine(middle[0], middle[1] + down + 1)) down += 1;
    // What else can be pressed near it: none of it may be lost to the box.
    const near = [...document.querySelectorAll('button, input, select, textarea')].filter((each) => {
      const r = each.getBoundingClientRect();
      return each.checkVisibility() && each.closest('[inert]') === null && (box.closest('[role="dialog"]')?.contains(each) ?? true) && r.width > 0 && r.left < at.right + 60 && r.right > at.left - 60 && r.top < at.bottom + 60 && r.bottom > at.top - 60;
    });
    const robbed = near.filter((each) => {
      const r = each.getBoundingClientRect();
      for (let x = 0.02; x <= 0.98; x += 0.08) for (let y = 0.04; y <= 0.96; y += 0.115) if (document.elementFromPoint(r.left + r.width * x, r.top + r.height * y)?.closest('a, button, input') === box) return true;
      return false;
    });
    return { thumb, size: [at.width, at.height].map(Math.round), gap: Math.round(at.left - end), line: Math.abs((last.top + last.bottom) / 2 - middle[1]) < last.height / 2, hit: [left + right + 1, up + down + 1], robbed: robbed.map((each) => each.innerText || each.getAttribute('aria-label')), words: box.innerText.trim(), says: box.getAttribute('aria-label'), href: box.href, after: before.data.trim().slice(-20), inside: at.left >= 0 && at.right <= innerWidth };
  });
  const told = JSON.stringify(is);
  ok(`${name}: tiny, right after the last letter, on its line`, Math.max(...is.size) <= 24 && is.gap >= 0 && is.gap <= 12 && is.line && is.inside, told);
  ok(`${name}: no words in it, and it leads to that song`, /^↗?$/.test(is.words) && / at Apple Music$/.test(is.says) && /^https:\/\/music\.apple\.com\/gb\/song\/\d+$/.test(is.href));
  ok(`${name}: what can be hit is ${is.thumb ? 'a thumb' : 'larger than it looks'}, and takes nothing from a key`, is.robbed.length === 0 && Math.min(...is.hit) >= (is.thumb ? 43 : 20), told);
  if (is.thumb) return;
  for (const how of ['hovered', 'by the keyboard']) {
    if (how === 'hovered') await way.hover();
    else {
      await page.mouse.move(1, 1);
      await sleep(200);
      await way.evaluate((box) => box.focus({ focusVisible: true }));
    }
    await sleep(300);
    const words = await way.evaluate((box) => {
      // (What lies behind an open window cannot be pressed anyway.)
      const window = box.closest('[role="dialog"]') ?? document;
      const each = document.querySelector('[data-apple-words]');
      const at = each?.getBoundingClientRect();
      if (at === undefined) return null;
      const keys = [...window.querySelectorAll('button, a, input')].filter((key) => key.checkVisibility() && !key.hasAttribute('data-apple-song') && !(key.closest('[inert]') !== null));
      const covers = keys.filter((key) => { const r = key.getBoundingClientRect(); return r.width > 0 && r.left < at.right && r.right > at.left && r.top < at.bottom && r.bottom > at.top && document.elementsFromPoint(Math.max(r.left, at.left) + 1, Math.max(r.top, at.top) + 1).includes(key); });
      return { text: each.textContent, at: [at.left, at.top, at.width, at.height].map(Math.round), inside: at.left >= 0 && at.top >= 0 && at.right <= innerWidth && at.bottom <= innerHeight, covers: covers.map((key) => key.innerText.slice(0, 20)) };
    });
    const now = await way.boundingBox();
    ok(`${name}: ${how}, it says where it leads, over no key, and nothing moves`, words !== null && words.text === 'AT APPLE MUSIC' && words.inside && words.covers.length === 0 && now !== null && Math.round(now.width) === is.size[0], JSON.stringify(words));
    if (how === 'hovered') await look(page, `${name}-hovered`);
  }
  await way.evaluate((box) => box.blur());
  await page.mouse.move(1, 1);
}

/** A song from Apple, put on one's own page by a search: its link is there, and on the whole page too, where it waits for a touch. */
async function appleOnPages(page, go, before) {
  await press(page, '[data-door-change="song"]');
  await found(page);
  await page.locator('.door-sheet [data-door-look]').fill('blue monday');
  await sleep(900);
  await found(page);
  await press(page, '.door-sheet [data-door-thing="1"]');
  await sleep(1500);
  await press(page, '[data-door-shut]');
  await sleep(2500);
  // (KEPT lies over the name for six seconds, wherever the page has stopped.)
  await until(async () => (await page.locator('[data-door-undo]').count()) === 0, 9000);
  await tiny(page, 'own-apple', '[data-door-person="me"] [data-apple-song]');
  const whole = await page.locator('[data-door-whole]').getAttribute('href');
  await go(whole);
  const panel = '[data-apple-in="profile"] [data-apple-song]';
  ok('their whole page has the song', (await until(async () => (await page.locator(panel).count()) > 0, 60000)) === true, whole);
  await sleep(800);
  await tiny(page, 'whole-apple', panel);
  await page.locator('button[aria-haspopup="menu"]', { hasText: 'comment' }).first().click();
  await page.getByRole('menuitem', { name: /^music/i }).click();
  await tiny(page, 'comment-apple', '[data-apple-in="comment"] [data-apple-song]');
  await page.keyboard.press('Escape');
  await sleep(500);
  ok('where it plays at a touch', (await page.locator('[data-profile-song-key]').first().getAttribute('data-profile-song-key')) === 'play');
  await page.locator('[data-profile-song-key]').first().click();
  ok('and it does play', (await until(async () => (await page.locator('[data-profile-song-key="pause"]').count()) > 0, 15000)) === true);
  if (before === '') {
    await tiny(page, 'bar-apple', '[data-bar-track] [data-apple-song]');
    ok('the song has no menu that takes it elsewhere', (await page.locator('[data-bar-track] [aria-haspopup="menu"]').count()) === 0);
    await page.getByRole('button', { name: '[ HIDE ]' }).last().click();
    await sleep(600);
    await tiny(page, 'bar-folded-apple', '[data-bar-apple] [data-apple-song]');
  } else {
    await tiny(page, 'head-apple', '.disc-head-song [data-apple-song]');
    await page.click('[data-disc-home]');
    await sleep(1800);
    await tiny(page, 'record-apple', '.disc-apple [data-apple-song]');
    // The older phone pages, for who has chosen them: the bar at the foot.
    if (process.env.DOOR_DB === undefined) {
      await page.context().addCookies([{ name: 'debaser-layout', value: 'phone-always', url: BASE }]);
      await page.goto(`${BASE}${whole.replace('/m/disc/', '/m/')}`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-profile-song-key]').first().waitFor({ timeout: 60000 });
      await sleep(1500);
      if ((await page.locator('[data-profile-song-key="pause"]').count()) === 0) await page.locator('[data-profile-song-key]').first().click();
      await tiny(page, 'mini-apple', '.phone-mini-player [data-apple-song]');
      await page.context().clearCookies({ name: 'debaser-layout' });
    }
  }
  await go(before === '' ? '/profile/me' : `${before}/you`);
  await page.waitForSelector('[data-door-person="me"]', { timeout: 60000 });
  await sleep(1500);
}

/** One's own page afterwards: another face by the same look-up, a line of one's own, another song. */
async function dress(page, shot, wait = 350) {
  await press(page, '[data-door-change="face"]');
  await found(page);
  await press(page, '.door-sheet [data-door-thing="2"]');
  await sleep(wait * 2);
  await shot('own-face');
  await press(page, '[data-door-shut]');
  await sleep(wait);
  const words = page.locator('[data-door-words="Your words"]');
  await words.click();
  await words.pressSequentially('here for the trams', { delay: wait / 7 });
  await words.press('Enter');
  await sleep(wait);
  await press(page, '[data-door-change="song"]');
  await found(page);
  await press(page, '.door-sheet [data-door-thing="2"]');
  await sleep(wait * 2);
  await shot('own-song');
  await press(page, '[data-door-shut]');
  await sleep(wait * 2);
}

/** The finger, drawn for a film only. */
async function drawDot(page) {
  await page.evaluate(() => {
    const dot = document.createElement('div');
    dot.popover = 'manual';
    dot.style.cssText = 'position:fixed;inset:auto;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #000;pointer-events:none;opacity:0;padding:0';
    document.documentElement.appendChild(dot);
    dot.showPopover();
    addEventListener('pointerdown', (event) => { dot.style.opacity = '1'; dot.style.transform = `translate(${event.clientX}px,${event.clientY}px)`; setTimeout(() => { dot.style.opacity = '0'; }, 380); }, { capture: true, passive: true });
  });
}

/** A film gets a picture only when something moves, and may miss the last one: one dot moves in a corner until it has it. */
const stir = (page) => page.evaluate(() => {
  const speck = document.createElement('div');
  speck.style.cssText = 'position:fixed;left:0;bottom:0;width:2px;height:2px;z-index:9999;background:#000';
  document.body.appendChild(speck);
  let n = 0;
  const timer = setInterval(() => { speck.style.opacity = n % 2 === 0 ? '0.5' : '1'; n += 1; if (n > 12) { clearInterval(timer); speck.remove(); } }, 90);
});

async function filmed(browser, page, cdp, size, act) {
  const frames = [];
  await drawDot(page);
  cdp.on('Page.screencastFrame', (shot) => {
    frames.push({ at: shot.metadata.timestamp, data: shot.data });
    cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, everyNthFrame: 1, ...size });
  await act();
  await cdp.send('Page.stopScreencast');
  await sleep(300);
  const seconds = frames.at(-1).at - frames[0].at;
  const made = await filmOf(browser, frames);
  const file = join(SHOTS, `film-${TRY}-${PART === 'film' ? 'phone' : 'desktop'}-${SCHEME}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`);
  writeFileSync(file, Buffer.from(made.data, 'base64'));
  ok('the film is there, under 40 seconds', seconds < 40 && frames.length > 60, `${seconds.toFixed(1)} s, ${frames.length} pictures`);
}

/** The browser itself makes the film: the pictures are drawn again at their own times and recorded. */
async function filmOf(browser, frames) {
  const maker = await browser.newPage();
  await maker.route('http://film.test/**', (route) => {
    const name = route.request().url().split('/').pop();
    if (name === 'page') return route.fulfill({ status: 200, contentType: 'text/html', body: '<canvas></canvas>' });
    return route.fulfill({ status: 200, contentType: 'image/jpeg', body: Buffer.from(frames[Number(name)].data, 'base64') });
  });
  await maker.goto('http://film.test/page');
  return maker.evaluate(async (times) => {
    const canvas = document.querySelector('canvas');
    // The pictures as files, and only a few of them opened at a time: a thousand open ones are more than a browser holds.
    const files = await Promise.all(times.map(async (_, i) => (await fetch(`/${i}`)).blob()));
    const open = new Map();
    const shot = (i) => {
      if (i < files.length && !open.has(i)) open.set(i, createImageBitmap(files[i]));
      return open.get(i);
    };
    const first = await shot(0);
    canvas.width = first.width - (first.width % 2);
    canvas.height = first.height - (first.height % 2);
    const draw = canvas.getContext('2d');
    draw.drawImage(first, 0, 0);
    open.delete(0);
    const type = ['video/mp4;codecs=avc1.64002A', 'video/mp4', 'video/webm;codecs=vp9'].find((each) => MediaRecorder.isTypeSupported(each));
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 3600000 });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const over = new Promise((done) => { recorder.onstop = done; });
    recorder.start(1000);
    const from = performance.now();
    for (let i = 0; i < times.length; i += 1) {
      for (let ahead = 1; ahead <= 10; ahead += 1) shot(i + ahead);
      const picture = await shot(i);
      const wait = times[i] * 1000 - (performance.now() - from);
      if (wait > 2) await new Promise((done) => setTimeout(done, wait));
      draw.drawImage(picture, 0, 0);
      picture.close();
      open.delete(i);
    }
    await new Promise((done) => setTimeout(done, 400));
    recorder.stop();
    await over;
    const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
    let text = '';
    for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { type, data: btoa(text) };
  }, frames.map((frame) => frame.at - frames[0].at));
}

(async () => {
  if (PARTS[PART] === undefined) {
    console.error(`drive-door: no part ${PART}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: args.includes('--gpu') ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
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
