/*
 * DENSITY and the GRID's keyboard (MEDIA redesign piece 1), on a local dev server with mock data:
 *   node Temp/run-mock-drive.cjs scripts/drive-media-density.cjs [--shots] [--themes fresh,dark,default,signal]
 *   1. at each of the five stops every GRID card is as wide and as tall as the others, its keys on one line at one height in the
 *      card, and nothing in a card is wider than it; cards get narrower (or stay) from MINIMAL to MAXIMAL;
 *   2. MINIMAL keeps the search box and the DENSITY key only; a card's keys show when it has the focus and when the pointer is on it;
 *   3. the card's arrow opens over its own card: no card changes height;
 *   4. a stop is remembered for its theme only, and stands in the address; `view=compact` opens DENSE;
 *   5. a narrow window steps RICH down to CALM, says so, and a press of RICH wins;
 *   6. the keyboard: one Tab stop, right right down, Enter to the keys, Esc back, and leaving GRID gives every key back to Tab;
 *   7. titles with one long word, and Arabic ones, stay inside the card at one height;
 *   8. signed in with a watched video, the FROM YOUR BROWSING cards are as tall as the feed's at every stop.
 *   9. with no pictures at all, each frame's symbol and label stand whole in the picture's box at every stop, wide and narrow, and
 *      nothing laid on the picture (the length, the sign-in mark, the `i`) covers them.
 * `--shots` keeps 27-symbols-<width>-<stop>-<theme>, 21-density-<stop>-<theme>, 21b-narrow-<theme>, 22-open-<theme> and 25-text-<theme> in Temp/l2/shots/.
 */
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const { close, goto, open } = require('./browser.cjs');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = opt('--base', 'http://localhost:3362');
const THEMES = opt('--themes', 'fresh,dark,default,signal').split(',');
const SHOTS = args.includes('--shots') ? join('Temp', 'l2', 'shots') : null;
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const STOPS = ['minimal', 'calm', 'standard', 'rich', 'maximal'];

let failed = 0;
const check = (ok, what) => {
  if (!ok) failed += 1;
  console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${what}`);
};
const picture = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="100%" height="100%" fill="#557"/><path d="M0 0L480 270M480 0L0 270" stroke="#aac" stroke-width="4"/></svg>`;

const read = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.media-grid:not([data-media-loading-cards]) .media-card')].filter((li) => li.getClientRects().length > 0).map((li) => {
      const card = li.getBoundingClientRect();
      const keys = li.querySelector('[data-row-keys]');
      const k = keys.getBoundingClientRect();
      const shown = [...keys.querySelectorAll('button, a')].filter((n) => n.getClientRects().length > 0).map((n) => n.getBoundingClientRect());
      return {
        title: (li.querySelector('[data-card-title]')?.textContent ?? '').slice(0, 24),
        w: Math.round(card.width * 10) / 10,
        h: Math.round(card.height * 10) / 10,
        ky: Math.round((k.top - card.top) * 10) / 10,
        kh: Math.round(k.height * 10) / 10,
        oneLine: shown.length > 0 && Math.max(...shown.map((r) => r.top)) - Math.min(...shown.map((r) => r.top)) < 6,
        wide: [...li.querySelectorAll('*')].filter((n) => n.getClientRects().length > 0 && n.closest('.truncate, [data-card-title], .sr-only') === null && n.getBoundingClientRect().right > card.right + 1).map((n) => `${n.tagName} ${(n.textContent ?? '').slice(0, 30)}`).slice(0, 2),
        seen: getComputedStyle(keys).opacity,
      };
    }),
  );
/** Opens an address and waits for its real cards: on a busy machine the empty LOADING ones stay longer than any fixed wait. */
const visit = async (page, url, settle) => {
  await goto(page, url, { settle, timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('[data-media-loading-cards]') === null && document.querySelectorAll('li[data-view]').length > 3, null, { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(500);
};
/** Every placeholder frame near the window: whether its symbol and label are whole in the box, apart, and clear of what lies on the picture. */
const frames = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.media-grid:not([data-media-loading-cards]) [data-card-thumb]')].flatMap((box) => {
      const mark = box.querySelector('.media-kind-mark > *');
      const label = box.querySelector('[data-media-frame-label]');
      if (mark === null || label === null || box.getClientRects().length === 0) return [];
      const b = box.getBoundingClientRect();
      const m = mark.getBoundingClientRect();
      const l = label.getBoundingClientRect();
      const inside = (r) => r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom;
      const meets = (r, s) => r.left < s.right - 0.5 && r.right > s.left + 0.5 && r.top < s.bottom - 0.5 && r.bottom > s.top + 0.5;
      const laid = [...box.querySelectorAll('[data-length-badge], [data-sign-in-mark], button:not([data-thumb-play])')].filter((n) => n.getClientRects().length > 0);
      const faults = [
        ...(inside(m) ? [] : ['symbol cut']),
        ...(inside(l) && label.scrollWidth <= label.clientWidth + 1 ? [] : ['label cut']),
        ...(m.bottom <= l.top + 0.5 ? [] : ['symbol over label']),
        ...laid.flatMap((n) => [meets(n.getBoundingClientRect(), m) ? `${n.textContent} over symbol` : '', meets(n.getBoundingClientRect(), l) ? `${n.textContent} over label` : ''].filter(Boolean)),
      ];
      return [{ words: label.textContent, box: `${Math.round(b.width)}x${Math.round(b.height)}`, symbol: `${Math.round(m.width)}x${Math.round(m.height)}`, faults }];
    }),
  );
const odd = (cards, of) => {
  const count = new Map();
  for (const c of cards) count.set(of(c), (count.get(of(c)) ?? 0) + 1);
  const usual = [...count].sort((a, b) => b[1] - a[1])[0]?.[0];
  return cards.filter((c) => Math.abs(of(c) - usual) > 0.6);
};

(async () => {
  // The page is built on its first asking, which a busy machine can take minutes over: asked once here, outside every time limit.
  await fetch(`${BASE}/media`, { signal: AbortSignal.timeout(300_000) }).then((answer) => answer.text());
  for (const theme of THEMES) {
    const session = await open({ size: [1280, 900], reducedMotion: true });
    const { page } = session;
    const settle = theme === 'fresh' ? 6000 : 3000;
    const opening = theme === 'signal' ? 'rich' : 'standard';
    /** No picture arrives: every card shows its frame. */
    let bare = false;
    await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'image' && !bare ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: picture }).catch(() => {}) : route.abort()));
    await page.addInitScript((id) => {
      try {
        if (id !== 'fresh' && window.localStorage.getItem('debaser.site.theme.v3') === null) window.localStorage.setItem('debaser.site.theme.v3', id);
      } catch {}
    }, theme);
    // Both: browser.cjs sizes the page through its own override, and Playwright takes its pictures at its own size.
    const resize = (width, height) => page.setViewportSize({ width, height }).then(() => session.cdp.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false, screenWidth: width, screenHeight: height }));
    /** `--parts`: each card's lines and their heights, to find the one that differs. */
    const parts = async () => {
      if (!args.includes('--parts')) return;
      const rows = await page.evaluate(() => [...document.querySelectorAll('.media-grid .media-card')].map((c) => ({ t: c.querySelector('[data-card-title]')?.textContent?.slice(0, 20), top: Math.round(c.getBoundingClientRect().top), parts: [...c.querySelectorAll('[data-card-title], [data-card-creator], [data-row-facts], [data-card-rich], [data-row-keys]')].map((n) => Math.round(n.getBoundingClientRect().height)).join('/'), facts: c.querySelector('[data-row-facts]')?.textContent })));
      for (const row of rows) console.log(`  -- ${JSON.stringify(row)}`);
    };
    const press = (stop) => page.click(`[data-density="${stop}"]`);

    console.log(`${theme}: the five stops`);
    await visit(page, `${BASE}/media`, settle);
    check((await page.getAttribute('[data-media-density]', 'data-media-density')) === opening && !page.url().includes('density='), `opens at ${opening.toUpperCase()}, the address plain (${await page.getAttribute('[data-media-density]', 'data-media-density')}, ${page.url()})`);
    const keyTop = async () => page.$eval('[data-density-key]', (n) => Math.round(n.getBoundingClientRect().top - document.getElementById('web-search').getBoundingClientRect().top));
    const place = await keyTop();
    let before = Infinity;
    for (const stop of STOPS) {
      await press(stop);
      await page.mouse.move(2, 2);
      await page.evaluate(() => document.activeElement?.blur());
      await page.waitForTimeout(500);
      const cards = await read(page);
      const list = (off) => (off.length === 0 ? '' : ` (${off.length} differ: ${off.slice(0, 3).map((c) => JSON.stringify(c)).join(' ')})`);
      const tall = odd(cards, (c) => c.h);
      const line = odd(cards, (c) => c.ky);
      const size = cards[0];
      console.log(`  -- ${stop}: ${cards.length} cards, ${size?.w} x ${size?.h}, keys at ${size?.ky}`);
      check(cards.length >= 6 && tall.length === 0, `${stop}: every card the same height${list(tall)}`);
      check(line.length === 0, `${stop}: the keys at the same height in every card${list(line)}`);
      check(odd(cards, (c) => c.w).length === 0, `${stop}: every card the same width`);
      const split = cards.filter((c) => !c.oneLine);
      check(split.length === 0, `${stop}: the keys on one line${list(split)}`);
      const over = cards.filter((c) => c.wide.length > 0);
      check(over.length === 0, `${stop}: nothing wider than its card${list(over)}`);
      check(size.w <= before, `${stop}: cards no wider than the calmer stop's`);
      before = size.w;
      check((await keyTop()) === place, `${stop}: the DENSITY key has not moved`);
      check(stop === opening ? !page.url().includes('density=') || page.url().includes(`density=${stop}`) : page.url().includes(`density=${stop}`), `${stop}: in the address`);
      const parts = await page.evaluate(() => {
        const on = (q) => [...document.querySelectorAll(q)].some((n) => n.getClientRects().length > 0);
        return { search: on('#web-search'), filters: on('[data-filters-key]'), view: on('[data-view-toggle]'), top: on('[data-top-row]'), panel: on('#media-filters-panel'), stats: document.querySelector('[data-media-stats]')?.textContent ?? null, rich: on('[data-card-rich]'), creator: on('.media-grid [data-card-creator]'), facts: on('.media-grid [data-row-facts]'), wider: document.documentElement.scrollWidth > window.innerWidth };
      });
      const want = { minimal: [false, false, false, false, false, false], calm: [true, true, false, false, false, true], standard: [true, true, true, false, true, true], rich: [true, true, true, false, true, true], maximal: [true, true, true, true, true, true] }[stop];
      check(parts.search && [parts.filters, parts.view, parts.top, parts.panel, parts.creator, parts.facts].every((v, i) => v === want[i]) && parts.rich === (stop === 'rich' || stop === 'maximal') && (parts.stats !== null) === (stop === 'maximal') && !parts.wider, `${stop}: the page's own parts (${JSON.stringify(parts)})`);
      if (stop === 'minimal') {
        check(cards.every((c) => c.seen === '0'), 'minimal: the keys wait for the card to be looked at');
        const card = page.locator('.media-grid .media-card').first();
        await card.hover();
        check((await read(page))[0].seen === '1', 'minimal: the pointer on a card shows its keys');
        await page.mouse.move(2, 2);
        await card.focus();
        const now = await read(page);
        check(now[0].seen === '1' && now[1].seen === '0', "minimal: so does the keyboard, that card's only");
      }
      if (SHOTS) await page.screenshot({ path: join(SHOTS, `21-density-${stop}-${theme}.png`) });
    }

    console.log(`${theme}: the arrow opens over its own card`);
    await parts();
    for (const stop of ['standard', 'calm']) {
      await press(stop);
      await page.waitForTimeout(400);
      const shut = await read(page);
      await page.locator('.media-grid .media-card [data-more-keys="shut"]').first().click();
      await page.waitForTimeout(400);
      const opened = await read(page);
      check(opened.length === shut.length && opened.every((c, i) => Math.abs(c.h - shut[i].h) < 0.6 && Math.abs(c.ky - shut[i].ky) < 0.6), `${stop}: no card changed height`);
      const lies = await page.evaluate(() => {
        const more = document.querySelector('[data-row-more]');
        const m = more.getBoundingClientRect();
        const li = more.closest('li').getBoundingClientRect();
        const keys = more.closest('li').querySelector('[data-row-keys]').getBoundingClientRect();
        return { inside: m.left >= li.left - 1 && m.right <= li.right + 1 && m.top >= li.top - 1, above: m.bottom <= keys.top + 1, tall: Math.round(m.height), sideways: more.scrollWidth > more.clientWidth + 1 };
      });
      check(lies.inside && lies.above && lies.tall > 60 && !lies.sideways, `${stop}: it covers its own card down to the keys (${JSON.stringify(lies)})`);
      if (SHOTS && stop === 'standard') await page.screenshot({ path: join(SHOTS, `22-open-${theme}.png`) });
      await page.locator('[data-more-keys="open"]').first().click();
    }

    console.log(`${theme}: remembered, per theme; COMPACT`);
    await press('rich');
    const kept = await page.evaluate(() => JSON.parse(window.localStorage.getItem('debaser.media.density.v1')));
    check(Object.keys(kept).length === 1 && Object.values(kept)[0] === 'rich', `kept for this theme alone (${JSON.stringify(kept)})`);
    await visit(page, `${BASE}/media`, settle);
    check((await page.getAttribute('[data-media-density]', 'data-media-density')) === 'rich', 'still RICH after a reload at the plain address');
    const other = theme === 'dark' ? 'default' : 'dark';
    const own = await page.evaluate(() => window.localStorage.getItem('debaser.site.theme.v3'));
    await page.evaluate((id) => window.localStorage.setItem('debaser.site.theme.v3', id), other);
    await visit(page, `${BASE}/media`, settle);
    check((await page.getAttribute('[data-media-density]', 'data-media-density')) === 'standard', `${other} still opens at STANDARD`);
    await page.evaluate((id) => (id === null ? window.localStorage.removeItem('debaser.site.theme.v3') : window.localStorage.setItem('debaser.site.theme.v3', id)), own);
    await visit(page, `${BASE}/media?view=compact`, settle);
    check((await page.locator('li[data-view="dense"]').count()) > 3 && page.url().includes('view=dense'), 'view=compact opens DENSE');

    console.log(`${theme}: a narrow window`);
    await resize(560, 900);
    await visit(page, `${BASE}/media?view=grid&density=rich`, settle);
    const width = await page.waitForFunction(() => (document.querySelector('[data-media-stepped]') === null ? null : document.querySelector('[data-media-density]').clientWidth), null, { timeout: 8000 }).then((h) => h.jsonValue(), () => page.evaluate(() => `${document.querySelectorAll('[data-media-density]').length} sections, ${document.querySelector('[data-media-density]').clientWidth} of ${window.innerWidth}`));
    check(width < 520 && (await page.getAttribute('[data-media-density]', 'data-media-density')) === 'calm' && (await page.locator('[data-density-stepped]').count()) === 1, `${width}px wide: RICH steps down to CALM and says so`);
    await parts();
    const slim = await read(page);
    check(odd(slim, (c) => c.h).length === 0 && odd(slim, (c) => c.ky).length === 0 && slim.every((c) => c.oneLine && c.wide.length === 0), `narrow: one height, keys on one line (${slim[0]?.w}px cards) ${[...odd(slim, (c) => c.h), ...slim.filter((c) => !c.oneLine || c.wide.length)].slice(0, 2).map((c) => JSON.stringify(c)).join(' ')}`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `21b-narrow-${theme}.png`) });
    await press('rich');
    await page.waitForTimeout(400);
    check((await page.getAttribute('[data-media-density]', 'data-media-density')) === 'rich' && (await page.locator('[data-density-stepped]').count()) === 0, 'his own press of RICH wins');
    await resize(390, 844);
    await page.waitForTimeout(500);
    for (const stop of STOPS) {
      await press(stop);
      await page.waitForTimeout(200);
      check(await page.evaluate(() => window.innerWidth === 390 && document.documentElement.scrollWidth <= window.innerWidth), `390 wide, ${stop}: no sideways scroll`);
      const thin = await read(page);
      check(thin.length > 5 && odd(thin, (c) => c.h).length === 0 && odd(thin, (c) => c.ky).length === 0, `390 wide, ${stop}: one height, keys level (${thin[0]?.w} x ${thin[0]?.h})${odd(thin, (c) => c.h).slice(0, 2).map((c) => ` ${JSON.stringify(c)}`).join('')}`);
    }
    await resize(1280, 900);

    console.log(`${theme}: the keyboard`);
    await visit(page, `${BASE}/media?view=grid&density=standard`, settle);
    const stops = await page.evaluate(() => [...document.querySelectorAll('.media-grid')].map((list) => [...list.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter((n) => n.tabIndex >= 0 && n.getClientRects().length > 0).length));
    check(stops.length > 0 && stops.every((n) => n <= 1), `each list is one Tab stop (${stops.join(', ')})`);
    // Where the focus is: which row and column of the first list, and on the card or in its keys.
    const where = () =>
      page.evaluate(() => {
        const node = document.activeElement;
        const list = node.closest('.media-grid');
        const card = node.closest('.media-card');
        if (list === null || card === null) return { at: node.tagName };
        const tops = [...new Set([...list.querySelectorAll('.media-card')].map((c) => Math.round(c.getBoundingClientRect().top)))].sort((a, b) => a - b);
        const mine = Math.round(card.getBoundingClientRect().top);
        const row = [...list.querySelectorAll('.media-card')].filter((c) => Math.round(c.getBoundingClientRect().top) === mine).sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);
        return { row: tops.indexOf(mine) + 1, column: row.indexOf(card) + 1, card: node === card, key: node.closest('[data-row-keys]') !== null, ring: getComputedStyle(node).outlineStyle, words: (node.textContent ?? '').slice(0, 14) };
      });
    await page.focus('#web-search');
    for (let i = 0; i < 80 && (await where()).card !== true; i += 1) await page.keyboard.press('Tab');
    let spot = await where();
    check(spot.card === true && spot.row === 1 && spot.column === 1 && spot.ring === 'solid', `Tab from the search box reaches the first card, with a ring (${JSON.stringify(spot)})`);
    // The mock feed changes with the day, so a row can be short: DOWN goes to column 3, or to the last card of a shorter row.
    const across = await page.evaluate(() => {
      const cards = [...document.activeElement.closest('.media-grid').querySelectorAll('.media-card')].map((c) => Math.round(c.getBoundingClientRect().top));
      const tops = [...new Set(cards)].sort((a, b) => a - b);
      return tops.map((top) => cards.filter((one) => one === top).length);
    });
    for (const key of ['ArrowRight', 'ArrowRight']) await page.keyboard.press(key);
    spot = await where();
    check(across[0] >= 3 && across.length >= 2 && spot.card === true && spot.row === 1 && spot.column === 3, `right, right: row 1, column 3 (${JSON.stringify(spot)})`);
    await page.keyboard.press('ArrowDown');
    spot = await where();
    check(spot.card === true && spot.row === 2 && spot.column === Math.min(3, across[1]), `down: row 2, column ${Math.min(3, across[1])} of ${across[1]} (${JSON.stringify(spot)})`);
    await page.keyboard.press('Home');
    check((await where()).column === 1, 'Home: the first of the row');
    await page.keyboard.press('End');
    check((await where()).column === across[1], `End: the last of the row (${across[1]})`);
    await page.keyboard.press('Enter');
    const first = await where();
    check(first.key === true, `Enter: in the card's keys (${JSON.stringify(first)})`);
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `22b-keyboard-${theme}.png`) });
    await page.keyboard.press('ArrowRight');
    const second = await where();
    check(second.key === true && second.words !== first.words, `right: the next key (${second.words})`);
    await page.keyboard.press('Escape');
    spot = await where();
    check(spot.card === true && spot.column === first.column && spot.row === first.row, 'Esc: back on the card');
    await page.keyboard.press('Tab');
    check((await page.evaluate(() => document.activeElement.closest('.media-grid') === null)) === true, 'Tab: out of the list');
    await page.keyboard.press('Shift+Tab');
    spot = await where();
    check(spot.card === true && spot.row === first.row && spot.column === first.column, 'Shift Tab: back to the same card');
    await page.click('[data-view-toggle]');
    await page.click('[data-view="list"]');
    await page.waitForTimeout(500);
    const free = await page.evaluate(() => {
      const row = document.querySelector('li[data-view="list"]');
      return { row: row.getAttribute('tabindex'), keys: [...row.querySelectorAll('[data-row-keys] button, [data-row-keys] a')].every((n) => n.tabIndex === 0) };
    });
    check(free.row === null && free.keys, `LIST has every key back in the Tab order (${JSON.stringify(free)})`);

    console.log(`${theme}: the cards that keep the room`);
    const held = [];
    await page.addInitScript(() => {
      window.roomKept = [];
      const look = () => {
        const card = document.querySelector('[data-media-loading-cards] > li');
        const at = document.querySelector('[data-media-density]')?.getAttribute('data-media-density');
        if (card !== null && card.getBoundingClientRect().height > 0) window.roomKept.push([at, Math.round(card.getBoundingClientRect().height * 10) / 10]);
        requestAnimationFrame(look);
      };
      requestAnimationFrame(look);
    });
    for (const stop of STOPS) {
      await visit(page, `${BASE}/media?view=grid&density=${stop}`, settle);
      const kept = await page.evaluate((at) => window.roomKept.filter(([stop]) => stop === at).at(-1)?.[1] ?? null, stop);
      const real = (await read(page))[0]?.h;
      held.push(`${stop} ${kept}/${real}`);
      check(kept !== null && Math.abs(kept - real) < 0.6, `${stop}: an empty LOADING card is as tall as a card (${kept}, ${real})`);
    }

    console.log(`${theme}: no pictures, the symbols`);
    bare = true;
    for (const width of [1280, 390]) {
      await resize(width, width === 390 ? 844 : 900);
      for (const stop of STOPS) {
        await visit(page, `${BASE}/media?view=grid&density=${stop}`, 1500);
        if (width === 390) await press(stop);
        await page.waitForTimeout(400);
        const all = await frames(page);
        const off = all.filter((one) => one.faults.length > 0);
        check(all.length > 3 && off.length === 0, `${width} wide, ${stop}: ${all.length} symbols and labels whole and uncovered (${all[0]?.symbol} in ${all[0]?.box})${off.slice(0, 4).map((one) => ` ${JSON.stringify(one)}`).join('')}`);
        await page.evaluate(() => document.querySelector('.media-grid .media-card')?.scrollIntoView({ block: 'start' }));
        if (SHOTS) await page.screenshot({ path: join(SHOTS, `27-symbols-${width}-${stop}-${theme}.png`) });
      }
    }
    bare = false;
    await resize(1280, 900);

    console.log(`${theme}: hard text`);
    await visit(page, `${BASE}/media?view=grid&density=rich`, settle);
    await page.evaluate(() => {
      const words = ['https://example.com/averyveryverylongaddresswithnospacesinitatallthatgoesonandonandonandonandonandonandon', 'موسيقى من العالم العربي: تسجيلات قديمة من الإذاعة', '日本の古い映画音楽の録音を集めたもの、昭和の時代から', 'Музыка старого кино'];
      [...document.querySelectorAll('.media-grid .media-card')].slice(0, 4).forEach((card, i) => {
        for (const q of ['[data-card-title]', '.media-card-description']) if (card.querySelector(q)) card.querySelector(q).textContent = words[i];
      });
    });
    const hard = await read(page);
    check(odd(hard, (c) => c.h).length === 0 && odd(hard, (c) => c.ky).length === 0, 'one long word, Arabic, Japanese and Cyrillic: the same height, keys on the same line');
    const sides = await page.evaluate(() => [...document.querySelectorAll('.media-grid .media-card [data-card-title]')].slice(0, 2).map((n) => ({ dir: getComputedStyle(n).direction, wide: n.scrollWidth > n.clientWidth + 1 })));
    check(sides[0].dir === 'ltr' && sides[1].dir === 'rtl' && sides.every((s) => !s.wide), `the long word breaks, the Arabic reads from the right (${JSON.stringify(sides)})`);
    await page.evaluate(() => document.querySelector('.media-grid .media-card').scrollIntoView({ block: 'start' }));
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `25-text-${theme}.png`) });
    await close(session);
  }
  // 8. FROM YOUR BROWSING, once: a mock person whose history has a short title and a long one (the set-up of drive-see.cjs).
  console.log('from your browsing');
  const session = await open({ size: [1280, 900], reducedMotion: true });
  const { page } = session;
  await page.route((url) => url.hostname !== 'localhost', (route) => (route.request().resourceType() === 'image' ? route.fulfill({ status: 200, contentType: 'image/svg+xml', body: picture }).catch(() => {}) : route.abort()));
  await page.addInitScript(() => {
    if (window.top !== window || sessionStorage.getItem('density.seeded') !== null) return;
    sessionStorage.setItem('density.seeded', '1');
    const ann = { id: '11111111-1111-4111-8111-111111111111', displayName: 'SEE ANN', email: 'ann@example.com', createdAt: '2026-11-01T00:00:00.000Z', salt: '', secretHash: '', hidden: true };
    localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ users: [ann], sessionUserId: ann.id, bannedIds: [] }));
    localStorage.setItem('debaser.lost-account.never.v1', '1');
    localStorage.setItem('debaser.tour.v2', 'skipped');
    localStorage.setItem('debaser.profile.mock.v1', JSON.stringify({ version: 1, profiles: { [ann.id]: { userId: ann.id, displayName: ann.displayName, bio: '', tags: [], comments: [], updatedAt: ann.createdAt, privacySeen: true } } }));
    const videos = [['https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'Big Buck Bunny - YouTube'], ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'A much longer made-up title that has to run over several lines in a small card before it ends - YouTube']];
    localStorage.setItem(`debaser-seeing-history-v1:${ann.id}`, JSON.stringify(videos.map(([address, title], i) => ({ address, title, at: Date.now() - i * 60000, from: null }))));
  });
  await visit(page, `${BASE}/media?view=grid`, 6000);
  await page.locator('[data-browsed-card]').nth(1).waitFor({ timeout: 60000 });
  await page.waitForTimeout(2000);
  for (const stop of STOPS) {
    await page.click(`[data-density="${stop}"]`);
    await page.mouse.move(2, 2);
    await page.waitForTimeout(500);
    const cards = await read(page);
    const off = [...odd(cards, (c) => c.h), ...odd(cards, (c) => c.ky), ...cards.filter((c) => c.wide.length > 0)];
    check(cards.length > 5 && off.length === 0, `${stop}: as tall as the feed's, keys on the same line (${cards[0]?.h})${off.slice(0, 3).map((c) => ` ${JSON.stringify(c)}`).join('')}`);
    if (SHOTS) {
      await page.locator('[data-browsed-card]').first().scrollIntoViewIfNeeded();
      await page.screenshot({ path: join(SHOTS, `26-browsed-${stop}.png`) });
    }
  }
  await close(session);
  console.log(failed === 0 ? 'drive-media-density: all held' : `drive-media-density: ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
