/* eslint-disable @typescript-eslint/no-require-imports */
/*
 * Inside a place of THE DISC (docs/disc.md), driven as a phone against a LOCAL mock dev server only. Each part is its own run:
 *   node Temp/run-mock-drive.cjs scripts/drive-disc-inside.cjs --part <looks|reader|inside|back|scroll|speed|sizes|film> [--side A|B] [--theme dark|default] [--size 390x844]
 *
 *   looks   three pictures: a place open with its parts, the record halfway back, the record
 *   reader  the pictures a fresh reader is asked about
 *   inside  every place of a side: nothing of the record is drawn, and every part is one touch away
 *   back    back by the head, by half a pull let go, by the page, by HOME, the phone's back and Escape; the page where it was left; the song plays on
 *   scroll  a long page flicked up and down ten times never brings the record, and the page's own things keep their touch
 *   speed   pictures a second and how long the way in and back take, the processor slowed four times
 *   sizes   360 and 390 wide and held sideways: 44 px to touch, nothing over anything else
 *   film    a place opening, its parts, the way back
 */
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { phone, until, sleep, ok, look, sheetOf, sideways, results, errors, SHOTS, PART, THEME, args, findChrome, chromium } = require('./drive-disc.cjs');

const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const [WIDTH, HEIGHT] = opt('--size', '390x844').split('x').map(Number);
const PLACES = {
  A: { media: 5, room: 2, music: 7, forum: 4, comms: 2, notifications: 2, search: 1, you: 3 },
  B: { comic: 1, lore: 3, docs: 1, files: 1, discover: 2, projects: 2, arcade: 2, read: 1 },
};

/** What of the record is drawn: seen at all, on the screen, by its computed style. */
const drawnOfRecord = (page) => page.evaluate(() => {
  const seen = (node) => {
    const r = node.getBoundingClientRect();
    const read = getComputedStyle(node);
    return read.visibility !== 'hidden' && read.display !== 'none' && Number(read.opacity) > 0 && r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  return [...document.querySelectorAll('.disc-vinyl, .disc-dome, .disc-dome *, .disc-key, .disc-name:not([aria-current])')].filter(seen).map((node) => node.className || node.tagName);
});
const near = (page, want, ms = 4000) => until(async () => (await page.getAttribute('[data-disc]', 'data-near')) === want, ms);
const scrolled = (page) => page.evaluate(() => Math.round(document.querySelector('.disc-page[data-up]')?.scrollTop ?? -1));
const armed = (page) => until(() => page.evaluate(() => document.querySelector('.disc-page[data-up][data-disc-top]') !== null), 3000);
/** Somebody who has come back to the record before: it does not show itself to them any more (`scroll` holds that it does, once, to others). */
const notNew = (context) => context.addInitScript(() => window.localStorage.setItem('debaser.disc.returned.v1', '1'));
/** A finger that goes from one place to another and stays there. */
async function hold(touch, from, to, ms = 300) {
  await touch('touchStart', ...from);
  const steps = Math.round(ms / 16);
  for (let i = 1; i <= steps; i += 1) {
    await touch('touchMove', from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps);
    await sleep(16);
  }
}

const PARTS = {
  async looks(browser) {
    const { page, touch, go } = await phone(browser, { width: WIDTH, height: HEIGHT });
    await go('/m/disc/forum');
    await sleep(2500);
    await look(page, `${WIDTH}-1-forum-open`);
    await hold(touch, [110, 30], [110, 30 + HEIGHT * 0.24]);
    await sleep(250);
    await look(page, `${WIDTH}-2-halfway`);
    await hold(touch, [110, 30 + HEIGHT * 0.24], [110, 30 + HEIGHT * 0.31]);
    await sleep(200);
    await look(page, `${WIDTH}-2b-further`);
    await touch('touchEnd');
    await near(page, 'deck');
    await sleep(700);
    await look(page, `${WIDTH}-3-record`);
    await go('/m/disc/music?tab=lists');
    await sleep(1500);
    await look(page, `${WIDTH}-4-music`);
    await hold(touch, [110, 30], [110, 30 + HEIGHT * 0.1]);
    await sleep(250);
    await look(page, `${WIDTH}-5-a-little`);
    await touch('touchEnd');
  },

  /** What somebody new to it is shown, one picture at a time, and asked what he would do. */
  async reader(browser) {
    const { page, touch, go, say } = await phone(browser, { width: WIDTH, height: HEIGHT });
    await go('/m/disc/music?tab=files');
    await page.click('button[aria-label="Play DRIVE SONG 1"]');
    await page.tap('[data-disc-home]');
    await near(page, 'deck');
    await page.evaluate(() => [...document.querySelectorAll('.disc-name')].find((each) => each.textContent === 'FORUM').click());
    await near(page, 'open');
    await page.waitForSelector('.phone-forum-list article');
    await sleep(1200);
    await look(page, '1-open');
    // As far as the head dips by itself.
    await hold(touch, [110, 30], [110, 84], 120);
    await sleep(150);
    await look(page, '1b-dip');
    await touch('touchEnd');
    await sleep(500);
    await page.locator('.disc-page[data-up]').evaluate((node) => node.scrollTo(0, 700));
    await sleep(400);
    await look(page, '2-far-down');
    await page.locator('.disc-page[data-up]').evaluate((node) => node.scrollTo(0, 0));
    await page.locator('.phone-forum-list article[id^="thread-"] summary').first().click({ position: { x: 60, y: 14 } });
    await until(async () => /thread/.test(await say.address()));
    await sleep(1500);
    await look(page, '3-a-post');
    await page.tap('[data-disc-home]');
    await near(page, 'deck');
    await sleep(900);
    await look(page, '4-after-home');
  },

  async inside(browser) {
    const { context, page, go, say } = await phone(browser, { width: WIDTH, height: HEIGHT });
    await notNew(context);
    for (const [first, count] of Object.entries(PLACES[opt('--side', 'A')])) {
      await go(`/m/disc/${first}`);
      await sleep(400);
      const parts = page.locator('.disc-part');
      const words = await parts.allTextContents();
      const wrong = [];
      for (let i = 0; i < Math.max(1, words.length); i += 1) {
        if (words.length > 0) {
          const wanted = (await parts.nth(i).getAttribute('href')) ?? '';
          await parts.nth(i).scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
          await parts.nth(i).tap({ timeout: 3000 }).catch(() => wrong.push(`${words[i]} can't be touched`));
          const there = await until(async () => (await say.address()) === wanted && (await say.part()) === words[i], 5000);
          if (there !== true) wrong.push(`${words[i]} leads to ${await say.address()}`);
          await say.atRest();
          await sleep(350);
        }
        const drawn = await drawnOfRecord(page);
        if (drawn.length > 0) wrong.push(`${words[i] ?? first}: ${drawn.slice(0, 4).join(', ')}`);
      }
      const wide = await sideways(page);
      ok(`${first}: nothing of the record, and every part by a touch`, wrong.length === 0 && (words.length || 1) === count && wide <= 1, `${words.join(' ')} ${wrong.join('; ')}`);
      await look(page, first);
    }
  },

  async back(browser) {
    const { page, touch, swipe, say, go } = await phone(browser, { width: WIDTH, height: HEIGHT });
    await go('/m/disc/music?tab=files');
    await page.click('button[aria-label="Play DRIVE SONG 1"]');
    const sounding = () => page.evaluate(() => (window.__sounds ?? []).some((each) => !each.paused));
    await until(sounding);
    await page.evaluate(() => {
      window.__stopped = 0;
      for (const each of window.__sounds) each.addEventListener('pause', () => { window.__stopped += 1; });
    });
    await page.tap('[data-disc-home]');
    ok('HOME brings the whole record', (await near(page, 'deck')) === true && (await say.address()) === '/m/disc', await say.address());
    await page.locator('.disc-name', { hasText: /^forum$/i }).evaluate((node) => node.click());
    await near(page, 'open');
    await page.waitForSelector('.phone-forum-list article');
    await sleep(600);
    ok('what plays can be paused inside a place', (await page.locator('.disc-head [data-disc-play]').textContent()) === 'PAUSE');

    await hold(touch, [110, 30], [110, 75]);
    const begun = await page.getAttribute('[data-disc]', 'data-near');
    await sleep(120);
    await touch('touchEnd');
    ok('pulled a little and let go, the place stays', begun === 'between' && (await near(page, 'open')) === true && (await say.address()) === '/m/disc/forum', `${begun}, ${await say.address()}`);
    await hold(touch, [110, 30], [110, 260]);
    const under = await page.evaluate(() => { const r = document.querySelector('.disc-head').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; });
    ok('the head stays under the finger', under[0] < 262 && under[1] > 258, `finger at 260, head ${under.join(' to ')}`);
    await hold(touch, [110, 260], [110, 60]);
    await touch('touchEnd');
    ok('pulled halfway and back up, the place stays', (await near(page, 'open')) === true && (await say.address()) === '/m/disc/forum', await say.address());
    await swipe([110, 30], [110, 300], 260);
    ok('the head pulled down brings the record, the same place under the hand', (await near(page, 'deck')) === true && (await say.title()) === 'FORUM', await say.title());

    await page.tap('[data-disc-hub]');
    await near(page, 'open');
    await armed(page);
    await swipe([200, HEIGHT * 0.5], [205, HEIGHT * 0.5 + 220], 320);
    ok('the page pulled down at its top brings the record', (await near(page, 'deck')) === true && (await say.address()) === '/m/disc', await say.address());

    await page.tap('[data-disc-hub]');
    await near(page, 'open');
    await sleep(500);
    await swipe([200, HEIGHT - 120], [200, 180], 260);
    await sleep(900);
    const left = await scrolled(page);
    await page.goBack();
    ok("the phone's back brings the record", (await near(page, 'deck')) === true && (await say.address()) === '/m/disc', await say.address());
    await page.tap('[data-disc-hub]');
    await near(page, 'open');
    ok('in again: the page where it was left', left > 100 && Math.abs((await scrolled(page)) - left) < 3, `${left} then ${await scrolled(page)}`);
    await page.keyboard.press('Escape');
    ok('Escape brings the record', (await near(page, 'deck')) === true, await say.address());
    await page.tap('[data-disc-hub]');
    await near(page, 'open');
    await page.focus('[data-disc-home]');
    await page.keyboard.press('Enter');
    await near(page, 'deck');
    await sleep(300);
    ok('HOME by the keyboard, and the keyboard goes on with the record', (await page.evaluate(() => document.activeElement?.hasAttribute('data-disc'))) === true);
    // Another place is made ready in between, so the page is made anew.
    await page.evaluate(() => [...document.querySelectorAll('.disc-name')].find((each) => each.textContent === 'MUSIC').click());
    await near(page, 'open');
    await sleep(400);
    await page.tap('[data-disc-home]');
    await near(page, 'deck');
    await page.evaluate(() => [...document.querySelectorAll('.disc-name')].find((each) => each.textContent === 'FORUM').click());
    await near(page, 'open');
    await until(async () => Math.abs((await scrolled(page)) - left) < 3, 5000);
    ok('and after another place too', Math.abs((await scrolled(page)) - left) < 3, `${left} then ${await scrolled(page)}`);
    await page.locator('.disc-part[aria-current]').tap();
    await until(async () => (await scrolled(page)) === 0, 3000);
    const post = page.locator('.phone-forum-list article[id^="thread-"] summary').first();
    await post.click({ position: { x: 60, y: 14 } });
    await until(async () => /thread/.test(await say.address()));
    await page.tap('[data-disc-back]');
    ok('BACK from a post leads to the board', (await until(async () => (await say.address()) === '/m/disc/forum', 4000)) === true, await say.address());
    ok('the song never stopped', (await sounding()) && (await page.evaluate(() => window.__stopped)) === 0);
  },

  async scroll(browser) {
    const { page, swipe, say, go } = await phone(browser, { width: WIDTH, height: HEIGHT });
    await go('/m/disc/forum');
    // The first time in a browser the head dips once by itself, and only then.
    const dips = () => page.evaluate(() => new Promise((done) => {
      let seen = 0;
      const root = document.querySelector('[data-disc]');
      const watch = new MutationObserver(() => { if (root.dataset.near === 'between') seen += 1; });
      watch.observe(root, { attributes: true, attributeFilter: ['data-near'] });
      setTimeout(() => { watch.disconnect(); done(seen > 0); }, 2600);
    }));
    const first = await dips();
    await page.tap('[data-disc-home]');
    await near(page, 'deck');
    await page.tap('[data-disc-hub]');
    await near(page, 'open');
    await sleep(400);
    ok('the head dips once, for somebody new, and never again', first === true && (await dips()) === false, `${first}`);
    await page.waitForSelector('.phone-forum-list article');
    await armed(page);
    await page.evaluate(() => {
      window.__near = [];
      window.__far = 0;
      const root = document.querySelector('[data-disc]');
      window.__log = [];
      const say = (what) => window.__log.push(`${Math.round(performance.now())} ${what} at ${Math.round(document.querySelector('.disc-page[data-up]').scrollTop)}`);
      new MutationObserver(() => { if (root.dataset.near !== 'open') window.__near.push(root.dataset.near); say(root.dataset.near); }).observe(root, { attributes: true, attributeFilter: ['data-near'] });
      new MutationObserver((all) => all.forEach((each) => say(each.target.hasAttribute('data-disc-top') ? 'marked' : 'unmarked'))).observe(root, { subtree: true, attributes: true, attributeFilter: ['data-disc-top'] });
      for (const each of ['pointerdown', 'pointercancel', 'pointerup', 'touchend']) root.addEventListener(each, () => say(each), true);
      document.querySelector('.disc-page[data-up]').addEventListener('scroll', (event) => { window.__far = Math.max(window.__far, event.target.scrollTop); });
    });
    for (let i = 0; i < 10; i += 1) {
      await swipe([200, HEIGHT - 120], [200, 200], 90);
      await sleep(120);
      await swipe([200, 200], [200, HEIGHT - 120], 90);
      await sleep(90);
    }
    for (let i = 0; i < 4; i += 1) {
      await swipe([200, 220], [200, HEIGHT - 120], 90);
      await sleep(140);
    }
    await sleep(600);
    if (args.includes('--log')) console.log((await page.evaluate(() => window.__log)).join('\n'));
    const seen = await page.evaluate(() => ({ near: window.__near, far: Math.round(window.__far) }));
    ok('ten times up and down, fast: the record never comes', seen.near.length === 0 && seen.far > 300 && (await say.near()) === 'open', `${seen.far} px down, ${seen.near.length} times`);
    await armed(page);
    const row = page.locator('.disc-page[data-up] .phone-media-chips[data-disc-shows]').first();
    const box = await row.boundingBox();
    await swipe([300, box.y + 20], [80, box.y + 24], 200);
    await sleep(500);
    ok('a row of its own goes sideways under the finger', (await row.evaluate((node) => node.scrollLeft)) > 30 && (await say.near()) === 'open');
    await swipe([330, 84], [60, 88], 200);
    await sleep(400);
    ok('a finger along the parts turns nothing', (await say.near()) === 'open' && (await say.address()) === '/m/disc/forum', await say.address());
    await go('/m/disc/music');
    ok('the browser may still do with a pull what it did: nothing was ever asked of it on a place', (await page.evaluate(() => getComputedStyle(document.querySelector('.disc-page[data-up]')).overscrollBehaviorY)) === 'contain');
  },

  async speed(browser) {
    const { page, cdp, swipe, go } = await phone(browser, { width: WIDTH, height: HEIGHT });
    await go('/m/disc/forum');
    await page.waitForSelector('.phone-forum-list article');
    await sleep(2500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => {
      const root = document.querySelector('[data-disc]');
      window.__gaps = [];
      let last = 0;
      const step = (at) => { if (last !== 0) window.__gaps.push(at - last); last = at; requestAnimationFrame(step); };
      requestAnimationFrame(step);
      window.__took = (want, start) => new Promise((done) => {
        const from = performance.now();
        start();
        // Over when the place's name has come to rest: the last time it moved (the same question for any version of the page).
        const name = document.querySelector('.disc-name[aria-current]');
        let at = '';
        let moved = from;
        const still = (now) => {
          if (name.style.transform !== at) { at = name.style.transform; moved = now; }
          if (root.dataset.near === want && now - moved > 150) done(moved - from);
          else requestAnimationFrame(still);
        };
        requestAnimationFrame(still);
      });
    });
    const took = { back: [], in: [] };
    const gaps = { back: [], in: [] };
    for (let i = 0; i < 7; i += 1) {
      for (const [way, want] of [['back', 'deck'], ['in', 'open']]) {
        await sleep(500);
        await page.evaluate(() => { window.__gaps = []; });
        took[way].push(await page.evaluate((to) => window.__took(to, () => (document.querySelector(to === 'deck' ? '[data-disc-home]' : '[data-disc-hub]') ?? document.querySelector('[data-disc-hub]')).click()), want));
        gaps[way].push(...(await page.evaluate(() => window.__gaps)));
      }
    }
    const mid = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
    const fps = (list) => Math.round(1000 / (list.reduce((sum, each) => sum + each, 0) / list.length));
    for (const way of ['back', 'in']) console.log(`${way.toUpperCase()} middle ${Math.round(mid(took[way]))} ms (${took[way].map(Math.round).join(' ')}), ${fps(gaps[way])} pictures a second, longest ${Math.round(Math.max(...gaps[way]))} ms`);
    await page.evaluate(() => { window.__gaps = []; });
    for (let i = 0; i < 4; i += 1) { await swipe([110, 30], [110, 120], 400); await sleep(500); await swipe([110, 30], [110, 70], 400, 100); await sleep(400); if ((await page.getAttribute('[data-disc]', 'data-near')) === 'deck') { await page.tap('[data-disc-hub]'); await sleep(600); } }
    console.log(`PULLED ${fps(await page.evaluate(() => window.__gaps))} pictures a second`);
    ok('there and back were timed', took.back.length === 7 && took.in.length === 7);
  },

  async sizes(browser) {
    for (const [width, height] of [[360, 640], [390, 844], [844, 390]]) {
      const { page, context, go } = await phone(browser, { width, height });
      await notNew(context);
      await go('/m/disc/music?tab=files');
      await page.click('button[aria-label="Play DRIVE SONG 1"]');
      // The longest name, with every word a head can have: PAUSE, BACK and HOME.
      await page.evaluate(() => { const link = document.createElement('a'); link.href = '/m/comms'; link.id = 'drive-link'; link.textContent = 'x'; document.querySelector('.disc-page[data-up]').prepend(link); });
      await page.locator('#drive-link').evaluate((node) => node.click());
      await until(async () => /comms/.test(page.url()));
      await sleep(1200);
      const seen = await page.evaluate(() => [...document.querySelectorAll('.disc-name[aria-current], .disc-word, .disc-part')].map((node) => { const r = node.getBoundingClientRect(); return { words: node.textContent, l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom), name: node.matches('.disc-name'), size: parseFloat(getComputedStyle(node).fontSize) }; }));
      const over = seen.flatMap((a, i) => seen.slice(i + 1).filter((b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1).map((b) => `${a.words}/${b.words}`));
      const small = seen.filter((each) => !each.name && (each.b - each.t < 44 || each.r - each.l < 44 || each.size < 18));
      ok(`${width}x${height}: every word apart, 44 px to touch, letters as large as they were`, seen.length === 6 && over.length === 0 && small.length === 0 && seen.every((each) => each.l >= 0 && each.r <= width) && (await sideways(page)) <= 1, JSON.stringify({ seen: seen.map((each) => `${each.words} ${each.l}-${each.r}`), over, small }));
      await look(page, `${width}-messages`);
      await go('/m/disc/music?tab=files');
      await look(page, `${width}-music-files`);
      await context.close();
    }
    const quiet = await phone(browser, { still: true });
    await quiet.go('/m/disc/forum');
    const at = await quiet.page.evaluate(() => { document.querySelector('[data-disc-home]').click(); return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done(document.querySelector('[data-disc]').dataset.near))))); });
    ok('with reduced motion a plain change', at === 'deck', at);
  },

  async film(browser) {
    const { page, cdp, touch, swipe, go } = await phone(browser, { width: WIDTH, height: HEIGHT, dpr: 1 });
    await go('/m/disc/forum');
    await sleep(2500);
    await go('/m/disc');
    await page.evaluate(() => {
      const dot = document.createElement('div');
      dot.style.cssText = 'position:fixed;left:0;top:0;width:46px;height:46px;margin:-23px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #000;z-index:9999;pointer-events:none;opacity:0';
      document.body.appendChild(dot);
      const put = (event) => { const at = event.touches[0]; dot.style.opacity = '1'; dot.style.transform = `translate(${at.clientX}px,${at.clientY}px)`; };
      for (const each of ['touchstart', 'touchmove']) addEventListener(each, put, { capture: true, passive: true });
      for (const each of ['touchend', 'touchcancel']) addEventListener(each, () => setTimeout(() => { dot.style.opacity = '0'; }, 120), true);
    });
    await page.evaluate(() => [...document.querySelectorAll('.disc-name')].find((each) => each.textContent === 'FORUM').focus());
    for (let i = 0; i < 3; i += 1) { await swipe([250, HEIGHT * 0.57], [110, HEIGHT * 0.54], 200); await sleep(700); }
    const frames = [];
    cdp.on('Page.screencastFrame', (shot) => {
      frames.push({ at: shot.metadata.timestamp, data: shot.data });
      cdp.send('Page.screencastFrameAck', { sessionId: shot.sessionId }).catch(() => {});
    });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 585, maxHeight: 1266, everyNthFrame: 1 });
    const tap = async (x, y) => { await touch('touchStart', x, y); await sleep(70); await touch('touchEnd'); };
    const press = async (words) => { const box = await page.locator('.disc-part, .disc-word', { hasText: words }).first().boundingBox(); await tap(box.x + box.width / 2, box.y + box.height / 2); };
    await sleep(600);
    await page.locator('[data-disc-hub]').boundingBox().then((box) => tap(box.x + box.width / 2, box.y + box.height / 2));
    await near(page, 'open');
    // (The record shows itself once, 1.4 s after the first opening.)
    await sleep(2200);
    await press('GALLERY');
    const turned = await until(async () => /view=gallery/.test(page.url()), 3000);
    await sleep(700);
    await press('POSTS');
    await sleep(900);
    // Halfway, and let go of: it stays.
    await hold(touch, [120, 30], [120, 190], 700);
    await sleep(200);
    await hold(touch, [120, 190], [120, 60], 300);
    await touch('touchEnd');
    await sleep(600);
    await swipe([220, HEIGHT - 160], [220, 260], 300);
    await sleep(700);
    await hold(touch, [120, 30], [120, 400], 800);
    await touch('touchEnd');
    await sleep(700);
    await page.locator('[data-disc-hub]').boundingBox().then((box) => tap(box.x + box.width / 2, box.y + box.height / 2));
    await sleep(1000);
    for (let i = 0; i < 4 && (await scrolled(page)) > 0; i += 1) { await swipe([220, 300], [220, HEIGHT - 120], 200); await sleep(450); }
    await armed(page);
    await hold(touch, [250, HEIGHT * 0.55], [250, HEIGHT * 0.55 + 260], 800);
    await touch('touchEnd');
    const back = await near(page, 'deck');
    await sleep(700);
    await cdp.send('Page.stopScreencast');
    console.log(`FILM ${frames.length} pictures in ${(frames[frames.length - 1].at - frames[0].at).toFixed(1)} s`);
    const made = await filmOf(browser, frames);
    const film = join(SHOTS, `disc-inside-${THEME}.${made.type.includes('mp4') ? 'mp4' : 'webm'}`);
    writeFileSync(film, Buffer.from(made.data, 'base64'));
    ok('a film of it, its parts in it', turned === true && back === true && frames.length > 60 && made.data.length > 50000, film);
  },
};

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
    const shots = await Promise.all(times.map(async (_, i) => createImageBitmap(await (await fetch(`/${i}`)).blob())));
    canvas.width = shots[0].width - (shots[0].width % 2);
    canvas.height = shots[0].height - (shots[0].height % 2);
    const draw = canvas.getContext('2d');
    draw.drawImage(shots[0], 0, 0);
    const type = ['video/mp4;codecs=avc1.64002A', 'video/mp4', 'video/webm;codecs=vp9'].find((each) => MediaRecorder.isTypeSupported(each));
    const recorder = new MediaRecorder(canvas.captureStream(30), { mimeType: type, videoBitsPerSecond: 3600000 });
    const parts = [];
    recorder.ondataavailable = (event) => parts.push(event.data);
    const over = new Promise((done) => { recorder.onstop = done; });
    recorder.start(1000);
    const from = performance.now();
    for (let i = 0; i < times.length; i += 1) {
      const wait = times[i] * 1000 - (performance.now() - from);
      if (wait > 2) await new Promise((done) => setTimeout(done, wait));
      draw.drawImage(shots[i], 0, 0);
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
    console.error(`drive-disc-inside: no part ${PART}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: [...(args.includes('--gpu') ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']), '--autoplay-policy=no-user-gesture-required'] });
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
