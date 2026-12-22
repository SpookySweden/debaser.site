/*
 * TV MODE on MEDIA's SHELVES, driven by keys alone on a local dev server with mock data (Temp/run-mock-drive.cjs):
 *   node Temp/run-mock-drive.cjs scripts/drive-tv-mode.cjs [--only move,keys] [--shots docs/lanes/tv-mode]
 * Each part has a browser of its own and they run side by side:
 *   off     TV MODE off is the page as it was: on and off again, every box, Tab stop and the address are the same
 *   look    48px keys, the 6px ring in the glow colour, bigger cards, no arrow buttons, the hints; pictures in the default theme and SIGNAL
 *   move    the arrows reach every line of the page, an empty row is stepped over, and the focused card is always whole on screen
 *   held    an arrow held down: the focus never leaves the cards, no press is saved up, each is quick
 *   keys    OK opens a card's keys at PLAY; Esc and BACK go to the card, then out; a held OK never plays; DETAILS and back
 *   lost    the focus comes back: a reload, another page and back, a row that goes
 *   seeall  SEE ALL's search: the focus on its first result, and BACK leaves the mode, not the search
 *   others  text boxes, other windows and the mouse keep what is theirs
 *   full    a picture fullscreen on top: arrows and OK left alone, BACK leaves it; the whole site fullscreen changes nothing
 *   offer   offered to a television and a big touch screen, never switched on by itself, gone for good once turned down
 *   motion  reduced motion: the same moves, nothing animated
 *   phone   390 wide, on and off: nothing scrolls sideways
 * Pictures from outside sites are answered here with a plain grey stand-in, so nothing outside is asked.
 */
const { existsSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { chromium } = require('playwright-core');
const { CHROME_CANDIDATES, GL_ARGS, close, findChrome, open } = require('./browser.cjs');

// A cloud session's own Chromium (browser.cjs looks only where Windows keeps one).
if (existsSync('/opt/pw-browsers/chromium')) CHROME_CANDIDATES.push('/opt/pw-browsers/chromium');
const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const ONLY = opt('--only', '').split(',').filter(Boolean);
const SHOTS = opt('--shots', 'Temp/shots/tv-mode');
mkdirSync(SHOTS, { recursive: true });
const DEFAULT = 'tigerbread-crumb';
const stand = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="#778"/></svg>`;

/** The mock's hidden test person with a little history, as scripts/drive-media-shelves.cjs seeds it. */
function seed({ signedIn, theme, backdrop, agent }) {
  try {
    if (agent) Object.defineProperty(navigator, 'userAgent', { get: () => agent });
    const keep = window.localStorage;
    keep.setItem('debaser.site.theme.v3', theme);
    if (backdrop) keep.setItem('debaser.site.backdrop.v3', backdrop);
    keep.setItem('debaser.lost-account.never.v1', '1');
    keep.setItem('debaser.tour.v2', 'skipped');
    if (!signedIn) return;
    const person = 'mock-test-account';
    const at = (days) => new Date(Date.now() - days * 86_400_000).toISOString();
    keep.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [person]: { userId: person, displayName: 'TEST ACCOUNT (MOCK)', bio: '', tags: [], comments: [], updatedAt: at(0), privacySeen: true } } }));
    keep.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [{ id: person, email: 'test-mock@debaser.site', displayName: 'TEST ACCOUNT (MOCK)', createdAt: '2026-11-14T00:00:00.000Z', salt: '', secretHash: '', hidden: true }], sessionUserId: person, bannedIds: [] }));
    keep.setItem('debaser.history.mock.v1', JSON.stringify([{ kind: 'media', ref: 'youtube:drive-quantum', title: 'Why quantum mechanics is strange', maker: 'Mock Channel', words: [], action: 'finished', firstAt: at(3), lastAt: at(2) }]));
  } catch {}
}

/** Where the keyboard is, and whether what it is on stands whole in the row, the page and over the hints. */
const now = (page) =>
  page.evaluate(() => {
    const node = document.activeElement;
    const section = document.querySelector('section[data-media-density]');
    const li = node?.closest('[data-shelf-row] > li, [data-shelf-billboard] > ul > li, .media-grid > li');
    const strip = li?.closest('[data-shelf-row]');
    const part = (li ?? node).getBoundingClientRect();
    const pane = document.querySelector('[data-scroll-pane="page"]').getBoundingClientRect();
    const hints = document.querySelector('[data-tv-hints]')?.getBoundingClientRect();
    const foot = hints ? Math.min(pane.bottom, hints.top) : pane.bottom;
    const row = strip?.getBoundingClientRect();
    // 10px: the ring and its gap.
    const whole = part.top - 10 >= pane.top - 1 && part.bottom + 10 <= foot + 1 && (!row || (part.left - 10 >= row.left - 1 && part.right + 10 <= row.right + 1));
    return {
      on: document.documentElement.hasAttribute('data-tv-mode'),
      row: li?.closest('[data-shelf]')?.getAttribute('data-shelf') ?? (li?.closest('[data-shelf-billboard]') ? 'pick' : li ? 'grid' : null),
      at: li ? [...li.parentElement.children].indexOf(li) : -1,
      card: li === node && li !== null,
      inKeys: Boolean(li) && li !== node,
      title: (li?.querySelector('[data-card-title], p')?.textContent ?? '').slice(0, 40),
      words: li === node ? '' : (node?.textContent ?? '').trim().slice(0, 40),
      nowhere: node === null || node === document.body,
      inside: section?.contains(node) ?? false,
      whole,
      scroll: document.querySelector('[data-scroll-pane="page"]').scrollTop,
    };
  });
const press = async (page, key, wait = 60) => {
  await page.keyboard.press(key);
  await page.waitForTimeout(wait);
  return now(page);
};
/** Waits for the page to say so, rather than for a time. */
const until = (page, test, arg) => page.waitForFunction(test, arg, { timeout: 15_000 }).then(() => true, () => false);
const isOn = (want) => document.documentElement.hasAttribute('data-tv-mode') === want;
const ready = () => document.querySelector('[data-shelf-row] > li') !== null && document.querySelector('[data-shelves-loading]') === null;
const say = (at) => `${at.row ?? 'none'} ${at.at}${at.inKeys ? ` keys "${at.words}"` : ''}`;

const PARTS = {
  async off({ page, check }) {
    const read = () =>
      page.evaluate(() => {
        const box = (node) => [node.tagName, node.getAttribute('tabindex'), Math.round(node.getBoundingClientRect().width), Math.round(node.getBoundingClientRect().height), getComputedStyle(node).fontSize, node.className];
        // Which card of a row is its Tab stop is the reader's place, not the look: counted for each row instead.
        const section = document.querySelector('section[data-media-density]');
        const cards = new Set(section.querySelectorAll('.media-grid > li'));
        return { boxes: [...section.querySelectorAll('*')].map((node) => (cards.has(node) ? [...box(node).slice(0, 1), ...box(node).slice(2)] : box(node)).join('|')), stops: [...section.querySelectorAll('.media-grid')].map((list) => list.querySelectorAll(':scope > li[tabindex="0"]').length), attributes: section.getAttributeNames().join(), html: document.documentElement.getAttributeNames().join(), address: window.location.href };
      });
    // Every picture asked for and drawn first, or one that comes meanwhile would read as a change.
    await page.evaluate(async () => {
      for (const li of document.querySelectorAll('[data-shelf-row] > li')) {
        li.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        await new Promise((done) => setTimeout(done, 60));
      }
      document.querySelectorAll('[data-shelf-row]').forEach((strip) => strip.scrollTo(0, 0));
    });
    await page.waitForTimeout(800);
    await page.locator('[data-shelf-row] > li').first().focus();
    await page.mouse.move(5, 500);
    const before = await read();
    await page.locator('[data-tv-mode-key]').focus();
    await page.keyboard.press('Enter');
    await until(page, isOn, true);
    const during = await read();
    check(during.boxes.join() !== before.boxes.join(), 'switched on, the page is laid out anew');
    for (const key of ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowDown']) await press(page, key);
    await page.keyboard.press('Escape');
    await until(page, isOn, false);
    await page.waitForTimeout(800);
    const after = await read();
    const wrong = after.boxes.map((one, at) => (one === before.boxes[at] ? null : `${before.boxes[at]} -> ${one}`)).filter(Boolean);
    check(wrong.length === 0 && after.boxes.length === before.boxes.length, `off again, all ${before.boxes.length} pieces are as they were${wrong.length ? ` (${wrong.length} not: ${wrong[0]})` : ''}`);
    check(JSON.stringify([after.stops, after.attributes, after.html, after.address]) === JSON.stringify([before.stops, before.attributes, before.html, before.address]), 'the Tab stops, the marks on the page and the address too');
    const at = await now(page);
    check(!at.nowhere && at.inside, `leaving keeps the focus on the page (${say(at)})`);
    const old = await page.evaluate(() => window.history.state?.mediaTvMode === true);
    check(!old, 'and takes its own step out of the history');
    // Another view picked while it is on: it does not come back by itself with SHELVES.
    const view = async (label) => {
      if ((await page.locator('[data-view-toggle]:visible').count()) === 0) await page.locator('[data-options-key]').click();
      if ((await page.locator('#media-view-panel button:visible').count()) === 0) await page.locator('[data-view-toggle]').click();
      await page.locator('#media-view-panel button', { hasText: label }).first().click();
      await page.waitForTimeout(400);
    };
    await page.locator('[data-tv-mode-key]').click();
    await until(page, isOn, true);
    await view('LARGE');
    const other = [(await now(page)).on, await page.locator('[data-tv-mode-key]').count()];
    await view('SHELVES');
    check(!other[0] && other[1] === 0 && !(await now(page)).on && (await page.locator('[data-tv-mode-key]').count()) === 1, 'another view switches it off and has no key for it; back on SHELVES it is still off');
  },

  async look({ page, check, theme, shot }) {
    const usual = await page.evaluate(() => ({ card: document.querySelector('[data-shelf-row] > li.media-card').getBoundingClientRect().width, title: parseFloat(getComputedStyle(document.querySelector('[data-shelf] h2')).fontSize) }));
    await page.locator('[data-tv-mode-key]').click();
    await until(page, isOn, true);
    await page.mouse.move(5, 500);
    let at = await now(page);
    check(at.card && at.row === 'pick' && at.whole, `switched on, the focus is on the big pick (${say(at)})`);
    await shot('1-pick');
    const facts = await page.evaluate(() => {
      const section = document.querySelector('section[data-media-density]');
      const shown = (node) => node.getClientRects().length > 0;
      const keys = [...section.querySelectorAll('button, a[href]')].filter((key) => shown(key) && !key.matches('[data-thumb-play], [data-card-creator]'));
      const probe = document.createElement('i');
      probe.style.color = 'var(--color-accent)';
      section.append(probe);
      const glow = getComputedStyle(probe).color;
      probe.remove();
      const ring = getComputedStyle(document.activeElement);
      return {
        low: keys.filter((key) => key.getBoundingClientRect().height < 47.5).map((key) => `${key.textContent.trim()} ${key.getBoundingClientRect().height}`),
        count: keys.length,
        ring: [ring.outlineStyle, ring.outlineWidth, ring.outlineColor === glow].join(),
        card: document.querySelector('[data-shelf-row] > li.media-card').getBoundingClientRect().width,
        title: parseFloat(getComputedStyle(document.querySelector('[data-shelf] h2')).fontSize),
        arrows: [...section.querySelectorAll('[data-shelf-back], [data-shelf-on], [data-shelf-hints]')].filter(shown).length,
        hints: section.querySelector('[data-tv-hints]')?.innerText.replace(/\s+/g, ' ') ?? '',
      };
    });
    check(facts.low.length === 0, `all ${facts.count} keys are 48px high or more${facts.low.length ? ` (not: ${facts.low.slice(0, 3).join(' / ')})` : ''}`);
    check(facts.ring === 'solid,6px,true', `the ring is 6px in the theme's glow colour (${facts.ring})`);
    check(facts.card > usual.card * 1.25 && facts.title > usual.title, `cards ${Math.round(usual.card)} -> ${Math.round(facts.card)}px wide, row titles ${usual.title} -> ${facts.title}px`);
    check(facts.arrows === 0, 'the arrow buttons and the page\'s own hint are away');
    check(['MOVE', 'OK SELECT', 'BACK LEAVES', 'OK ON A CARD OPENS ITS KEYS'].every((words) => facts.hints.includes(words)), `the hints: ${facts.hints}`);
    await press(page, 'ArrowDown');
    at = await press(page, 'ArrowRight');
    check(at.card && at.whole, `a card in a row, whole (${say(at)})`);
    await shot('2-row');
    await press(page, 'ArrowLeft');
    at = await press(page, 'Enter', 300);
    check(at.inKeys, `its keys (${say(at)})`);
    const key = await page.evaluate(() => { const ring = getComputedStyle(document.activeElement); return `${ring.outlineStyle},${ring.outlineWidth}`; });
    check(key === 'solid,6px', `the ring on a key is the same (${key})`);
    await shot('3-keys');
    check(theme === (await page.evaluate(() => document.documentElement.getAttribute('data-theme'))), `drawn in ${theme}`);
  },

  async move({ page, check, enter }) {
    await enter();
    const seen = [];
    const wrong = [];
    const step = async (key) => {
      const at = await press(page, key, 40);
      seen.push(at);
      if (at.nowhere || !at.inside) wrong.push(`${key}: the focus is nowhere`);
      else if (!at.whole) wrong.push(`${key}: ${say(at)} is cut`);
      return at;
    };
    const titles = await page.evaluate(() => [...document.querySelectorAll('[data-shelf]')].map((shelf) => [shelf.getAttribute('data-shelf'), shelf.querySelectorAll('[data-shelf-row] > li').length]));
    let at = await step('ArrowRight');
    check(/NEXT PICK/.test(at.words), `RIGHT from the big pick is NEXT PICK (${at.words})`);
    const pick = await page.locator('[data-shelf-billboard] [data-card-title]').textContent();
    await step('Enter');
    check((await page.locator('[data-shelf-billboard] [data-card-title]').textContent()) !== pick && /NEXT PICK/.test((await now(page)).words), 'OK there changes the pick and the focus stays');
    await step('ArrowLeft');
    for (const [row, count] of titles) {
      at = await step('ArrowDown');
      check(at.row === row && at.card, `DOWN reaches ${row} (${say(at)})`);
      for (let n = at.at; n > 0; n -= 1) at = await step('ArrowLeft');
      for (let n = 1; n < count; n += 1) at = await step('ArrowRight');
      check(at.row === row && at.at === count - 1, `RIGHT goes along all ${count} of ${row} (${say(at)})`);
    }
    // An empty row: every card of the middle one hidden, as rows of nothing but hidden Shorts are.
    const empty = titles[1][0];
    await page.evaluate((row) => document.querySelectorAll(`[data-shelf="${row}"] [data-shelf-row] > li`).forEach((li) => { li.style.display = 'none'; }), empty);
    for (let n = 0; n < titles.length; n += 1) at = await step('ArrowUp');
    check(!seen.slice(-titles.length).some((one) => one.row === empty) && at.row !== empty, `an empty row (${empty}) is stepped over (now ${say(at)})`);
    await page.evaluate(() => document.querySelectorAll('[data-shelf-row] > li').forEach((li) => { li.style.display = ''; }));
    for (let n = 0; n < 8; n += 1) at = await step('ArrowUp');
    check(!at.card && /SEARCH|ADVANCED/.test(at.words), `UP goes on to the keys above the feed, and stops at the top (${at.words})`);
    for (let n = 0; n < 8 && at.row !== 'pick'; n += 1) at = await step('ArrowDown');
    check(at.row === 'pick' && at.card, 'and DOWN comes back to the big pick');
    check(wrong.length === 0, `after each of ${seen.length} presses what has the focus is whole on screen${wrong.length ? ` (${wrong.length} not: ${wrong.slice(0, 3).join(' / ')})` : ''}`);
  },

  async held({ page, check, enter }) {
    await enter();
    await press(page, 'ArrowDown');
    for (let n = 0; n < 12; n += 1) await press(page, 'ArrowLeft', 10);
    // Every frame while the arrow is down: on a card, whole, never more than one card on from the last frame.
    await page.evaluate(() => {
      const log = (window.heldLog = { frames: 0, off: 0, cut: 0, jump: 0, last: null, on: true });
      const look = () => {
        const node = document.activeElement;
        const strip = node?.closest('[data-shelf-row]');
        log.frames += 1;
        if (!strip || node.parentElement !== strip) log.off += 1;
        else {
          const [card, row] = [node.getBoundingClientRect(), strip.getBoundingClientRect()];
          if (card.left < row.left - 1 || card.right > row.right + 1) log.cut += 1;
          const at = [...strip.children].indexOf(node);
          if (log.last !== null && Math.abs(at - log.last) > 1) log.jump += 1;
          log.last = at;
        }
        if (log.on) requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    for (let n = 0; n < 30; n += 1) {
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(20);
    }
    await page.keyboard.up('ArrowRight');
    const at = await now(page);
    await page.waitForTimeout(300);
    const later = await now(page);
    const log = await page.evaluate(() => { window.heldLog.on = false; return window.heldLog; });
    const end = await page.evaluate(() => document.activeElement.parentElement.children.length - 1);
    check(at.card && at.at === end, `held down, RIGHT runs to the end of the row (${at.at} of ${end})`);
    check(later.at === at.at && later.row === at.row, 'let go, it stops there and then');
    check(log.off === 0 && log.cut === 0 && log.jump === 0, `in ${log.frames} frames the focus was never off a card, cut, or two cards on (${log.off}, ${log.cut}, ${log.jump})`);
    // Six presses in one frame, as a busy page gets them: one move, not six played out after the key is let go.
    for (let n = 0; n < 12; n += 1) await press(page, 'ArrowLeft', 10);
    const crowd = await page.evaluate(() => {
      const at = () => [...document.activeElement.parentElement.children].indexOf(document.activeElement);
      const from = at();
      for (let n = 0; n < 6; n += 1) document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', repeat: true, bubbles: true, cancelable: true }));
      return at() - from;
    });
    check(crowd === 1, `six held presses in one frame are one move (${crowd})`);
    const cost = await page.evaluate(() => {
      const times = [];
      for (let n = 0; n < 40; n += 1) {
        const from = performance.now();
        document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: n % 8 < 4 ? 'ArrowLeft' : 'ArrowRight', bubbles: true, cancelable: true }));
        document.body.getBoundingClientRect();
        times.push(performance.now() - from);
      }
      return times.sort((a, b) => a - b)[20];
    });
    check(cost < 33, `one move, its scrolling and layout included, takes ${cost.toFixed(1)} ms here (software drawing, a development build)`);
  },

  async keys({ page, check, enter }) {
    await enter();
    let at = await press(page, 'ArrowDown');
    // A card with its keys behind the dots.
    const dots = await page.evaluate(() => { const li = document.querySelector('[data-shelf-row] > li:has([data-card-dots]):has([data-thumb-play])'); return [...li.parentElement.children].indexOf(li); });
    for (let n = 0; n < 14 && at.at !== dots; n += 1) at = await press(page, at.at > dots ? 'ArrowLeft' : 'ArrowRight', 30);
    const card = say(at);
    at = await press(page, 'Enter', 300);
    check(at.inKeys && /PLAY/.test(at.words) && at.whole, `OK on a card opens its keys, on PLAY (${say(at)})`);
    check(/BACK TO THE CARD/.test(await page.locator('[data-tv-hints]').innerText()), 'the hints say BACK TO THE CARD there');
    const met = new Set([at.words]);
    for (const key of ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowDown', 'ArrowDown', 'ArrowDown']) {
      at = await press(page, key, 30);
      met.add(at.words);
      if (!at.inKeys) break;
    }
    check(at.inKeys && met.size >= 6, `the arrows go among the keys and never out of the card (${met.size} met)`);
    const inside = await page.evaluate(() => { const [key, box] = [document.activeElement.getBoundingClientRect(), document.activeElement.closest('[data-row-more]').getBoundingClientRect()]; return key.top >= box.top && key.bottom <= box.bottom; });
    check(inside, 'and the one with the focus is in view among them');
    at = await press(page, 'Escape');
    check(at.on && at.card && say(at) === card && (await page.locator('[data-row-more]').count()) === 0, `Esc shuts them and is back on the card (${say(at)})`);
    // BACK as most televisions send it: a page back.
    await press(page, 'Enter', 300);
    await page.goBack({ waitUntil: 'commit' });
    await page.waitForTimeout(200);
    at = await now(page);
    check(at.on && at.card && say(at) === card, `BACK (a page back) does the same (${say(at)})`);
    // DETAILS, a window of the card's own.
    await press(page, 'Enter', 300);
    for (let n = 0; n < 8 && !/DETAILS/.test((await now(page)).words); n += 1) await press(page, 'ArrowDown', 30);
    if (!/DETAILS/.test((await now(page)).words)) await press(page, 'ArrowRight', 30);
    if (!/DETAILS/.test((await now(page)).words)) await press(page, 'ArrowLeft', 30);
    await page.keyboard.press('Enter');
    const opened = await until(page, () => document.activeElement?.closest('[data-popout-window="DETAILS"]') !== null && document.activeElement !== document.body);
    await press(page, 'ArrowDown');
    const first = await page.evaluate(() => (document.activeElement.closest('[data-popout-window]') === null ? 'out of it' : document.activeElement.textContent));
    await press(page, 'ArrowRight');
    const second = await page.evaluate(() => (document.activeElement.closest('[data-popout-window]') === null ? 'out of it' : document.activeElement.textContent));
    check(opened && /PLAY/.test(first) && second !== first && second !== 'out of it', `DETAILS opens, and the arrows go among its keys (${first} / ${second})`);
    await page.goBack({ waitUntil: 'commit' });
    const shut = await until(page, () => document.querySelector('[data-popout-window]') === null);
    await page.waitForTimeout(200);
    at = await now(page);
    check(shut && at.on && say(at).startsWith(card), `BACK shuts it and the focus is on its card again (${say(at)})`);
    if (at.inKeys) at = await press(page, 'Escape');
    check(at.on && at.card, 'one more is the card itself');
    // A held OK: the card opens once, and PLAY is not pressed.
    await page.keyboard.down('Enter');
    for (let n = 0; n < 8; n += 1) {
      await page.waitForTimeout(40);
      await page.keyboard.down('Enter');
    }
    await page.keyboard.up('Enter');
    await page.waitForTimeout(300);
    at = await now(page);
    check(at.inKeys && /▶ PLAY/.test(at.words), `a held OK only opens the keys: nothing played (${say(at)})`);
    await press(page, 'Escape');
    // LG's and Samsung's own BACK keys.
    await press(page, 'Enter', 300);
    const back = (code) => page.evaluate((keyCode) => { const event = new KeyboardEvent('keydown', { key: 'Unidentified', bubbles: true, cancelable: true }); Object.defineProperty(event, 'keyCode', { value: keyCode }); document.activeElement.dispatchEvent(event); }, code);
    await back(461);
    at = await now(page);
    check(at.on && at.card, `a remote's own BACK key goes to the card (${say(at)})`);
    const address = page.url();
    await page.waitForTimeout(500);
    await page.goBack({ waitUntil: 'commit' });
    await page.waitForTimeout(300);
    at = await now(page);
    check(!at.on && !at.nowhere && page.url() === address, `BACK on the card leaves TV MODE, not the page (${new URL(page.url()).pathname}, ${say(at)})`);
  },

  async lost({ page, check, enter }) {
    await enter();
    await press(page, 'ArrowDown');
    let at = await press(page, 'ArrowRight');
    const was = at.title;
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
    let back = await until(page, (title) => document.documentElement.hasAttribute('data-tv-mode') && document.activeElement?.closest('[data-shelf-row] > li, [data-shelf-billboard] li') !== null && title !== '', was);
    at = await now(page);
    check(back && at.card, `a reload: the rows arrive late and the focus is on a card, no key pressed (${say(at)})`);
    await page.waitForTimeout(700);
    if (at.row === 'pick') await press(page, 'ArrowDown');
    at = await press(page, 'ArrowRight');
    const left = at.title;
    // Another page, by the site's own key, and back.
    for (let n = 0; n < 6 && !/READ YOUR OWN BOOK/.test(at.words); n += 1) at = await press(page, n < 3 ? 'ArrowUp' : 'ArrowRight');
    for (let n = 0; n < 8 && !/READ YOUR OWN BOOK/.test(at.words); n += 1) at = await press(page, 'ArrowLeft');
    await page.keyboard.press('Enter');
    await page.waitForURL(/\/read/, { waitUntil: 'commit', timeout: 60_000 });
    check(await until(page, isOn, false), 'on another page nothing of it is left');
    await page.goBack({ waitUntil: 'commit' });
    back = await until(page, () => document.documentElement.hasAttribute('data-tv-mode') && /READ YOUR OWN BOOK/.test(document.activeElement?.textContent ?? ''));
    await page.waitForTimeout(400);
    at = await now(page);
    check(back && at.whole, `another page and BACK: on the key it was left by (${at.words})`);
    for (let n = 0; n < 6 && at.title !== left; n += 1) at = await press(page, 'ArrowDown');
    if (at.row === 'pick') at = await press(page, 'ArrowDown');
    // Something else moves the page and holds it there, as the scroll keeper does for a place it was left at, until the reader acts.
    const turns = await page.evaluate(async () => {
      const pane = document.querySelector('[data-scroll-pane="page"]');
      let held = true;
      document.addEventListener('touchstart', () => { held = false; }, { capture: true, once: true });
      let [last, count] = [pane.scrollTop, 0];
      for (const from = performance.now(); performance.now() - from < 1500; ) {
        if (held) pane.scrollTop = 0;
        if (Math.abs(pane.scrollTop - last) > 1) count += 1;
        last = pane.scrollTop;
        await new Promise((done) => requestAnimationFrame(done));
      }
      return count;
    });
    at = await now(page);
    check(at.card && at.whole && turns <= 2, `the page moved by something else: the card is shown again, in one go (${say(at)}, ${turns} moves)`);
    const gone = at.row;
    await page.evaluate((row) => document.querySelector(`[data-shelf="${row}"]`).remove(), gone);
    await page.waitForTimeout(200);
    at = await now(page);
    check(!at.nowhere && at.card && at.row !== gone && at.whole, `the row under it goes: on the row standing there now (${say(at)})`);
  },

  async seeall({ page, check, enter }) {
    await enter();
    let at = await now(page);
    const seeAll = () => page.evaluate(() => document.activeElement?.hasAttribute('data-shelf-see-all') ?? false);
    const row = await page.evaluate(() => document.querySelector('[data-shelf-see-all]')?.closest('[data-shelf]').getAttribute('data-shelf') ?? null);
    for (let n = 0; n < 8 && at.row !== row; n += 1) at = await press(page, 'ArrowDown');
    for (let n = 0; n < 60 && !(await seeAll()); n += 1) await press(page, 'ArrowRight', 20);
    check(await seeAll(), `RIGHT past the last card of ${row} is its SEE ALL`);
    // What that row's SEE ALL types into the search (`type:video`, `is:live`), and so what the address must say.
    const typed = await page.evaluate(() => document.activeElement?.getAttribute('data-shelf-see-all') ?? '');
    const wanted = typed === 'is:live' ? 'live=1' : typed.replace(':', '=');
    await page.keyboard.press('Enter');
    const there = await until(page, () => document.querySelector('[data-shelves]') === null && document.activeElement?.matches('.media-grid > li') === true);
    await page.waitForTimeout(600);
    at = await now(page);
    check(there && at.on && at.row === 'grid' && at.whole, `OK searches, and the focus is on the first result (${say(at)})`);
    const address = page.url();
    check(wanted !== '' && new URL(address).search.slice(1).split('&').includes(wanted), `the address is the search's: ${wanted} (${new URL(address).search})`);
    at = await press(page, 'ArrowDown');
    check(!at.nowhere && at.whole, `the arrows go on there (${say(at)})`);
    await page.goBack({ waitUntil: 'commit' });
    await until(page, isOn, false);
    check(page.url() === address, `BACK leaves TV MODE and the search stays (${new URL(page.url()).search})`);
  },

  async others({ page, check, enter }) {
    await enter();
    await press(page, 'ArrowDown');
    // A text box keeps its keys.
    await page.locator('#web-search').click();
    await page.keyboard.type('doctor');
    for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowDown', 'ArrowUp']) await page.keyboard.press(key);
    await page.keyboard.press('ArrowLeft');
    const box = await page.evaluate(() => ({ here: document.activeElement?.id, value: document.activeElement?.value, caret: document.activeElement?.selectionStart }));
    check(box.here === 'web-search' && box.value === 'doctor' && box.caret < 6, `the search box keeps its arrows (caret at ${box.caret} of 6)`);
    await page.keyboard.press('Escape');
    check((await now(page)).on && (await page.locator('#web-search').inputValue()) === '', 'and its Esc: the words clear, TV MODE stays');
    await page.goBack({ waitUntil: 'commit' });
    await page.waitForTimeout(200);
    let at = await now(page);
    check(at.on && at.card, `BACK out of the box is the card again (${say(at)})`);
    // Another window: its keys are its own.
    await page.getByRole('button', { name: 'ACCOUNT', exact: false }).last().click();
    const window_ = await page.waitForSelector('[data-dock-window] button', { timeout: 15_000 }).then(() => true, () => false);
    await page.locator('[data-dock-window] button').first().focus();
    const place = await page.evaluate(() => { document.activeElement.dataset.driveMark = ''; return document.querySelector('[data-scroll-pane="page"]').scrollTop; });
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowRight');
    const kept = await page.evaluate(() => [document.activeElement?.closest('[data-dock-window]') !== null, document.querySelector('[data-scroll-pane="page"]').scrollTop]);
    check(window_ && kept[0] && kept[1] === place, 'another window open: the arrows there move nothing here');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    check((await now(page)).on, 'its Esc is its own: TV MODE stays');
    // Shut or not, the next arrow is the shelves' again.
    await page.evaluate(() => document.activeElement?.blur());
    at = await press(page, 'ArrowRight');
    check(at.card, `the focus on nothing: the next arrow finds the cards (${say(at)})`);
    // The mouse.
    await page.mouse.move(960, 500);
    const from = (await now(page)).scroll;
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(500);
    const rolled = (await now(page)).scroll;
    check(rolled !== from, `the wheel scrolls and is left alone (${Math.round(from)} -> ${Math.round(rolled)})`);
    const dots = page.locator('[data-shelf-row] [data-card-dots]:visible').first();
    await dots.click();
    check((await page.locator('[data-row-more]').count()) === 1, 'a click opens a card\'s keys');
    await dots.click();
    check((await page.locator('[data-row-more]').count()) === 0, 'and shuts them');
    await page.locator('[data-tv-mode-key]').click();
    check(await until(page, isOn, false), 'and the key itself switches it off');
  },

  async full({ page, check, enter }) {
    await enter();
    await press(page, 'ArrowDown');
    const card = say(await press(page, 'ArrowRight'));
    // A browser grants fullscreen to a click, not to a script: the box asks for it when it is clicked, and leaves the focus alone.
    const cover = async () => {
      await page.evaluate(() => {
        const box = document.body.appendChild(document.createElement('div'));
        box.id = 'drive-cover';
        box.style.cssText = 'position:fixed;left:0;top:0;width:40px;height:40px;z-index:2147483647;background:#000';
        box.addEventListener('pointerdown', (event) => event.stopPropagation());
        box.addEventListener('mousedown', (event) => { event.preventDefault(); event.stopPropagation(); });
        box.addEventListener('click', (event) => { event.stopPropagation(); void box.requestFullscreen().then(() => { box.dataset.said = 'granted'; }, (why) => { box.dataset.said = String(why); }); });
        box.dataset.said = 'the click never reached it';
      });
      await page.mouse.click(20, 20);
      return until(page, () => document.fullscreenElement?.id === 'drive-cover');
    };
    const uncovered = () => until(page, () => document.fullscreenElement === null);
    const after = async (what, left) => {
      await page.waitForTimeout(300);
      const at = await now(page);
      check(left && at.on && at.card && say(at) === card, `${what} leaves fullscreen, TV MODE stays, the same card (${say(at)})`);
      await page.evaluate(() => document.getElementById('drive-cover')?.remove());
    };
    const covered = await cover();
    const said = await page.evaluate(() => `${document.getElementById('drive-cover')?.dataset.said}, page ${document.visibilityState}, focus ${document.hasFocus()}, window ${window.outerWidth}x${window.outerHeight} on ${window.screen.width}x${window.screen.height}`);
    check(covered, `the browser puts the picture fullscreen (${said})`);
    // The browser takes the focus off everything under a fullscreen picture: on the card or on nothing, never on another card. What
    // proves the arrows did nothing there is the next line: the same card once it is left (without the rule, no card at all).
    const still = (spot) => spot.on && (say(spot) === card || !spot.card);
    let at;
    for (const key of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Enter']) {
      at = await press(page, key);
      if (!still(at)) break;
    }
    check(covered && still(at), `a picture fullscreen on top: arrows and OK move nothing (${say(at)})`);
    await page.keyboard.press('Escape');
    await after('Esc', await uncovered());
    await cover();
    await page.evaluate(() => { const event = new KeyboardEvent('keydown', { key: 'Unidentified', bubbles: true, cancelable: true }); Object.defineProperty(event, 'keyCode', { value: 461 }); document.activeElement.dispatchEvent(event); });
    await after("a remote's BACK key", await uncovered());
    await cover();
    await page.waitForTimeout(500);
    await page.goBack({ waitUntil: 'commit' });
    await after('BACK as a page back', await uncovered());
    // The whole site fullscreen, as the installed app has it.
    await page.evaluate(() => document.documentElement.requestFullscreen());
    const whole = await until(page, () => document.fullscreenElement === document.documentElement);
    at = await press(page, 'ArrowRight');
    check(whole && say(at) !== card, `the whole site fullscreen: the arrows move as ever (${say(at)})`);
    at = await press(page, 'ArrowLeft');
    at = await press(page, 'Enter', 300);
    check(at.inKeys, `and OK opens the card's keys (${say(at)})`);
    await page.waitForTimeout(500);
    await page.goBack({ waitUntil: 'commit' });
    await page.waitForTimeout(300);
    at = await now(page);
    check(at.on && at.card && say(at) === card && (await page.evaluate(() => document.fullscreenElement === document.documentElement)), `BACK goes to the card and the site stays fullscreen (${say(at)})`);
  },

  async motion({ page, check, enter }) {
    await enter();
    const moved = [];
    for (const key of ['ArrowDown', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'Enter', 'Escape', 'ArrowUp']) {
      moved.push(await press(page, key));
      const running = await page.evaluate(() => { const section = document.querySelector('section[data-media-density]'); return document.getAnimations().filter((one) => section.contains(one.effect?.target ?? null)).length; });
      if (running > 0) moved.push({ nowhere: true });
    }
    check(moved.every((at) => !at.nowhere && at.whole), 'reduced motion: every move lands at once and nothing on the shelves is animated');
  },

  async phone({ page, check }) {
    const wide = () => page.evaluate(() => { const pane = document.querySelector('[data-scroll-pane="page"]'); return Math.max(document.documentElement.scrollWidth - window.innerWidth, pane.scrollWidth - pane.clientWidth); });
    const before = await wide();
    await page.locator('[data-tv-mode-key]').click();
    await until(page, isOn, true);
    await press(page, 'ArrowDown');
    const during = await wide();
    check(before <= 1 && during <= 1, `390 wide: nothing scrolls sideways, off or on (${before}, ${during})`);
  },
};

/** OFFER opens browsers of its own kinds. */
const OFFERS = [
  { name: 'a laptop', size: [1920, 1080], want: false },
  { name: 'a tablet', size: [1280, 800], mobile: true, want: false },
  { name: 'a big touch screen', size: [1920, 1080], mobile: true, want: true },
  { name: "a television's browser", size: [1280, 720], agent: 'Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/108.0.5359.211 Safari/537.36 WebAppManager', want: true },
];
const offer = (kind) => async ({ page, check, shot }) => {
  const shown = (await page.locator('[data-tv-offer]').count()) === 1;
  check(shown === kind.want, `${kind.name}: ${kind.want ? 'offered' : 'not offered'}`);
  check(!(await now(page)).on, `${kind.name}: never switched on by itself`);
  if (!shown || kind.mobile) return;
  await shot('4-offer');
  await page.locator('[data-tv-offer-yes]').click();
  check(await until(page, isOn, true), 'the key in the line switches it on');
  await page.keyboard.press('Escape');
  await until(page, isOn, false);
  await page.locator('[data-tv-offer-no]').click();
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForFunction(ready, null, { timeout: 60_000 });
  await page.waitForTimeout(500);
  check((await page.locator('[data-tv-offer]').count()) === 0 && (await page.locator('[data-tv-mode-key]').count()) === 1, 'turned down, it stays away after a reload; the key is still there');
};

const JOBS = [
  { part: 'look', theme: DEFAULT, backdrop: null },
  { part: 'look', theme: 'signal', backdrop: null },
  { part: 'off' }, { part: 'move' }, { part: 'held' }, { part: 'keys' }, { part: 'lost' }, { part: 'others' }, { part: 'full', bare: true },
  { part: 'seeall', signedIn: false }, { part: 'motion', reducedMotion: true }, { part: 'phone', size: [390, 844], mobile: true },
  ...OFFERS.map((kind) => ({ part: 'offer', run: offer(kind), size: kind.size, mobile: kind.mobile, agent: kind.agent })),
].filter((job) => ONLY.length === 0 || ONLY.includes(job.part));

/** A headless Chrome opened with a profile folder, as browser.cjs opens it, refuses every fullscreen ("not granted"); one without grants it. */
async function openBare([width, height]) {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: GL_ARGS });
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  const log = { errors: [] };
  page.on('pageerror', (error) => log.errors.push(String(error?.message ?? error)));
  return { browser, context, page, log };
}

let failed = 0;
async function run(job, number) {
  const { part, theme = DEFAULT, backdrop = 'tile', size = [1920, 1080], mobile = false, signedIn = true, reducedMotion = false, agent, bare = false } = job;
  const lines = [];
  const check = (ok, what) => {
    if (!ok) failed += 1;
    lines.push(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
  };
  const session = bare ? await openBare(size) : await open({ size, scale: 1, mobile, reducedMotion, profile: join('Temp', 'browse', `tv-${process.pid}-${number}`) });
  const { page } = session;
  try {
    await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: stand }).catch(() => {}) : route.abort().catch(() => {})));
    await page.addInitScript(seed, { signedIn, theme, backdrop, agent });
    await page.goto(`${BASE}/media?view=shelves`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    await page.waitForFunction(ready, null, { timeout: 90_000 });
    // The ranker settles once the reader's history has been read.
    await page.waitForTimeout(1200);
    const enter = async () => {
      await page.locator('[data-tv-mode-key]').focus();
      await page.keyboard.press('Enter');
      await until(page, isOn, true);
      const at = await now(page);
      check(at.on && at.card && at.whole, `the key switches it on and the focus is on a card (${say(at)})`);
    };
    // Without the development server's own badge, which is not the site's.
    const shot = (name) => page.screenshot({ path: join(SHOTS, `${theme === DEFAULT ? 'default' : theme}-${name}.png`), style: 'nextjs-portal { display: none; }' });
    await (job.run ?? PARTS[part])({ page, check, enter, shot, theme });
    const errors = session.log.errors.filter((line) => !/ResizeObserver/.test(line));
    check(errors.length === 0, `no page errors${errors.length ? `: ${errors.slice(0, 2).join(' | ')}` : ''}`);
  } catch (error) {
    check(false, `stopped: ${String(error.message).split('\n')[0]}`);
  } finally {
    await close(session).catch(() => {});
  }
  console.log([`${part}: ${size.join('x')}, ${theme}${reducedMotion ? ', reduced motion' : ''}${mobile ? ', touch' : ''}`, ...lines].join('\n'));
}

(async () => {
  // The page is built on its first asking, which a busy machine can take minutes over: asked once here, outside every limit.
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  const queue = JOBS.map((job, number) => () => run(job, number));
  // Three browsers at a time: more, and a small machine's timings say more about it than about the page.
  await Promise.all([0, 1, 2].map(async () => { while (queue.length > 0) await queue.shift()(); }));
  console.log(failed === 0 ? 'ok: TV MODE' : `FAILED: ${failed}`);
  process.exit(failed === 0 ? 0 : 1);
})();
