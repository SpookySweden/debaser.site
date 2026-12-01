/*
 * CONSTITUTION (SPEC-constitution.md): the setting in a real browser, and shots of each material. Local mock dev server only.
 *   node scripts/drive-constitution.cjs --base http://localhost:<port> [--styles original,glass] [--themes default,dark]
 *                                    [--backdrop fluid] [--shots Temp/<dir>] [--no-setting] [--drag] [--title "..."]
 * Through heavy-step it runs on the gaming PC's own graphics card (the wide lane), against the builder's dev server: the
 * blur of LIQUID GLASS is drawn there as a reader's browser draws it, not in software.
 *
 * 1. The setting (unless --no-setting): PREFERENCES opens from the side panel's SETTINGS list; CONSTITUTION is the section
 *    directly above THEME; every option, pressed, writes `data-constitution` on <html> and fills its row; the choice is
 *    still on after a reload (remembered); ORIGINAL pressed again puts it back.
 * 2. Shots, for each theme x style: the board with ARCADE and PREFERENCES open and the SETTINGS list open (windows, a
 *    menu, the band, the side panel, the music bar), and /media. Saved as <shots>/<style>-<theme>-<screen>.png.
 *    Each also reads what the material does to the real page (computed styles: where the blur is, the music bar still
 *    fixed at the foot, a full-screen box inside the page window still covering the screen, the SETTINGS list on top).
 * 3. --drag: frames drawn while ARCADE is dragged for two seconds, per style (rAF count), on the first theme only.
 * 4. A contact sheet of every shot, labelled, as <shots>/sheet.png (built from the shots in memory).
 * Exit 1 when a step fails.
 */
const { chromium } = require('playwright-core');
const { mkdirSync, writeFileSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const BASE = arg('--base', 'http://localhost:3341').replace(/\/$/, '');
const STYLES = arg('--styles', 'original').split(',');
const THEMES = arg('--themes', 'default,dark').split(',');
const BACKDROP = arg('--backdrop', 'fluid');
const SHOTS = arg('--shots', 'Temp/browse/constitution');
const SETTING = !args.includes('--no-setting');
const DRAG = args.includes('--drag');
const CLOSEUP = args.includes('--closeup');
/** The --closeup crops: { style, theme, png }. */
const closeups = [];
/** ORIGINAL's frames a second while ARCADE is dragged: the pace every other material is held to. */
let originalDrag = null;
/** Each theme's focus rings under ORIGINAL, which every material must match. */
const originalRings = {};
const TITLE = arg('--title', `CONSTITUTION: ${STYLES.join(', ')} (${BACKDROP} background)`);
/** Every shot taken, for the contact sheet: { label, png }. */
const taken = [];
async function shoot(page, name) {
  const png = await page.screenshot({ path: `${SHOTS}/${name}.png` });
  taken.push({ label: name, png });
}
mkdirSync(SHOTS, { recursive: true });

const seed = (look) => `(() => {
  try {
    const kept = JSON.parse(localStorage.getItem('debaser.auth.mock.v1') ?? '{"users":[],"bannedIds":[]}');
    if (!kept.sessionUserId) {
      const user = { id: 'drive-user', email: 'test-drive@debaser.site', displayName: 'TEST DRIVE', createdAt: new Date().toISOString(), salt: '', secretHash: '', hidden: true };
      localStorage.setItem('debaser.auth.mock.v1', JSON.stringify({ ...kept, users: [...(kept.users ?? []).filter((held) => held.id !== user.id), user], sessionUserId: user.id }));
    }
    sessionStorage.setItem('debaser.audio.love-buzz.v1', 'skipped');
    localStorage.setItem('debaser.tour.v2', 'done');
    ${look === null ? '' : `if (!sessionStorage.getItem('drive.look')) {
      sessionStorage.setItem('drive.look', '1');
      localStorage.setItem('debaser.site.theme.v2', ${JSON.stringify(look.theme)});
      localStorage.setItem('debaser.site.backdrop.v2', ${JSON.stringify(BACKDROP)});
      localStorage.setItem('debaser.site.constitution.v1', ${JSON.stringify(look.style)});
    }`}
  } catch {}
})()`;

async function newPage(browser, look) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route(/supabase\.co/, (route) => route.abort());
  await context.addInitScript(seed(look));
  const page = await context.newPage();
  page.on('pageerror', (error) => console.log(`  page error: ${error.message}`));
  return { context, page };
}

async function openPreferences(page) {
  await page.waitForSelector('button[aria-label="Profile settings"]', { timeout: 120000 });
  await page.click('button[aria-label="Profile settings"]', { force: true });
  await page.waitForSelector('[role="menu"][aria-label="Profile settings"]', { timeout: 10000 });
  await page.click('[role="menu"][aria-label="Profile settings"] button:has-text("PREFERENCES")', { force: true });
  await page.waitForSelector('[data-constitution-section]', { timeout: 20000 });
}

const failures = [];
const step = (ok, text) => {
  console.log(`  ${ok ? 'ok  ' : 'FAIL'}  ${text}`);
  if (!ok) failures.push(text);
};

async function setting(browser) {
  console.log('the setting');
  const { context, page } = await newPage(browser, null);
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await openPreferences(page);
  const order = await page.evaluate(() => {
    const c = document.querySelector('[data-constitution-section]');
    const t = document.querySelector('[data-theme-section]');
    const next = c?.nextElementSibling;
    return {
      title: c?.querySelector('span')?.textContent ?? null,
      directlyAbove: next !== null && next === t,
      themeTitle: t?.querySelector('span')?.textContent ?? null,
      options: [...(c?.querySelectorAll('[data-constitution-option]') ?? [])].map((b) => b.getAttribute('data-constitution-option')),
      root: document.documentElement.getAttribute('data-constitution'),
    };
  });
  step(order.title === 'CONSTITUTION', `the section is titled CONSTITUTION (${order.title})`);
  step(order.directlyAbove && order.themeTitle === 'THEME', 'it sits directly above THEME');
  step(order.root === 'original', `a new browser is ORIGINAL on <html> (${order.root})`);
  step(order.options[0] === 'original', `ORIGINAL is the first option (${order.options.join(', ')})`);
  for (const id of [...order.options.slice(1), 'original']) {
    await page.click(`[data-constitution-option="${id}"]`);
    await page.waitForTimeout(200);
    const now = await page.evaluate((want) => ({
      root: document.documentElement.getAttribute('data-constitution'),
      pressed: document.querySelector(`[data-constitution-option="${want}"]`)?.getAttribute('aria-pressed'),
    }), id);
    step(now.root === id && now.pressed === 'true', `pressing ${id} puts it on <html> and fills its row`);
  }
  const last = order.options[order.options.length - 1];
  await page.click(`[data-constitution-option="${last}"]`);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  const kept = await page.evaluate(() => document.documentElement.getAttribute('data-constitution'));
  step(kept === last, `after a reload it is still ${last} (remembered; painted by the boot script: ${kept})`);
  await context.close();
}

/** The style sheet's CONSTITUTIONS section (step 4): every one listed, a press wears it on the page, nothing saved. */
async function specimen(browser) {
  console.log('the style sheet');
  const { context, page } = await newPage(browser, { theme: THEMES[0], style: 'bevel' });
  await page.goto(`${BASE}/specimen`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-specimen-constitution]', { timeout: 120000 });
  await page.waitForTimeout(800);
  const listed = await page.$$eval('[data-specimen-constitution]', (rows) => rows.map((row) => row.getAttribute('data-specimen-constitution')));
  step(listed.length === 8 && listed[0] === 'original', `/specimen lists every constitution (${listed.join(', ')})`);
  await page.click('[data-specimen-constitution="glass"]');
  await page.waitForTimeout(300);
  const tried = await page.evaluate(() => ({
    root: document.documentElement.getAttribute('data-constitution'),
    pressed: document.querySelector('[data-specimen-constitution="glass"]')?.getAttribute('aria-pressed'),
    saved: localStorage.getItem('debaser.site.constitution.v1'),
  }));
  step(tried.root === 'glass' && tried.pressed === 'true', `pressing LIQUID GLASS there wears it on the page (${tried.root})`);
  step(tried.saved === 'bevel', `and saves nothing: the reader's own choice is still bevel (${tried.saved})`);
  await shoot(page, 'specimen-glass');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(800);
  const back = await page.evaluate(() => document.documentElement.getAttribute('data-constitution'));
  step(back === 'bevel', `after a reload the page wears the reader's own again (${back})`);
  await context.close();
}

/** One screen pixel as drawn (the screenshot read back through a canvas): [r, g, b]. */
/**
 * The previews and the fallbacks (step 5): each CONSTITUTION row has a small frame made of its material in the theme on
 * now; they are built after the window shows (opening is not held up), follow a theme press, and look different from
 * each other; a contrast theme (forced colours) puts ORIGINAL on with the choice kept and says why; 390 wide nothing
 * scrolls sideways.
 */
async function previews(browser) {
  console.log('the previews');
  const { context, page } = await newPage(browser, { theme: THEMES[0], style: 'glass' });
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('button[aria-label="Profile settings"]', { timeout: 120000 });
  await page.waitForTimeout(1500);
  // Long tasks (anything holding the page over 50 ms) from the press that opens PREFERENCES until the previews are in.
  // And the moment the section appears and the moment the first preview frame does, seen by the page itself.
  await page.evaluate(() => {
    window.__long = [];
    window.__seen = {};
    new PerformanceObserver((list) => window.__long.push(...list.getEntries().map((entry) => Math.round(entry.duration)))).observe({ type: 'longtask' });
    new MutationObserver(() => {
      const now = performance.now();
      if (window.__seen.section === undefined && document.querySelector('[data-constitution-section]')) window.__seen.section = now;
      if (window.__seen.frame === undefined && document.querySelector('[data-constitution-preview] iframe')) window.__seen.frame = now;
    }).observe(document.body, { childList: true, subtree: true });
  });
  const pressed = Date.now();
  await openPreferences(page);
  const shown = Date.now() - pressed;
  await page.waitForFunction(() => {
    const frames = [...document.querySelectorAll('[data-constitution-preview] iframe')];
    // Visible only once loaded and given the page's colours (ConstitutionPreview's `ready`).
    return frames.length === 8 && frames.every((frame) => getComputedStyle(frame).visibility === 'visible' && frame.contentDocument?.body?.firstElementChild);
  }, null, { timeout: 30000 });
  const ready = Date.now() - pressed;
  const { long, seen } = await page.evaluate(() => ({ long: window.__long, seen: window.__seen }));
  const after = Math.round(seen.frame - seen.section);
  step(after > 0, `the window is drawn first, the previews after it (first preview ${after} ms after the window; window in ${shown} ms)`);
  step(long.every((duration) => duration < 100), `opening holds the page up for no long stretch (long tasks: ${long.length === 0 ? 'none' : long.join(', ') + ' ms'}; all 8 previews in ${ready} ms)`);

  const read = () => page.evaluate(() => ({
    style: document.documentElement.getAttribute('style'),
    frames: [...document.querySelectorAll('[data-constitution-preview]')].map((box) => ({
      id: box.getAttribute('data-constitution-preview'),
      worn: box.querySelector('iframe')?.contentDocument?.documentElement.getAttribute('data-constitution'),
      style: box.querySelector('iframe')?.contentDocument?.documentElement.getAttribute('style'),
      hidden: box.getAttribute('aria-hidden'),
      tab: box.querySelector('iframe')?.tabIndex,
      sandbox: box.querySelector('iframe')?.getAttribute('sandbox'),
      // What is behind the tiny window: the desk's tile pattern, not the black a moving background leaves on <body>.
      tile: (() => {
        const doc = box.querySelector('iframe')?.contentDocument;
        const desk = doc?.querySelector('.desktop-tile');
        return desk ? getComputedStyle(desk).backgroundImage : 'none';
      })(),
      visible: box.querySelector('iframe') !== null && getComputedStyle(box.querySelector('iframe')).visibility === 'visible',
    })),
  }));
  let now = await read();
  step(now.frames.every((frame) => frame.tile !== 'none' && frame.visible), `each preview shows the desk's tile behind its window (backdrop ${BACKDROP}) and is visible`);
  step(now.frames.every((frame) => frame.worn === frame.id), `each preview is made of its own material (${now.frames.map((frame) => frame.worn).join(', ')})`);
  step(now.frames.every((frame) => frame.style === now.style), 'each is in the theme that is on (the page\'s colours copied across)');
  step(now.frames.every((frame) => frame.hidden === 'true' && frame.tab === -1 && frame.sandbox === 'allow-same-origin'), 'out of the keyboard\'s and screen reader\'s way, no script inside');
  // One preview shown at a time (R1201-09): the key under the pointer, else the keyboard's, else the one that is on.
  const shownNow = () => page.evaluate(() => document.querySelector('[data-constitution-shown]')?.getAttribute('data-constitution-shown') ?? null);
  const onNow = () => page.evaluate(() => document.querySelector('[data-constitution-choice]')?.getAttribute('data-constitution-choice') ?? null);
  const shownBox = '[data-constitution-shown] > div:not(.hidden) [data-constitution-preview]';
  await page.mouse.move(5, 895);
  await page.waitForTimeout(150);
  const resting = await shownNow();
  const restingOn = await onNow();
  const showing = (await page.$$(shownBox)).length;
  step(resting === restingOn && showing === 1, `pointing at nothing, the one preview shown is the one that is on (${resting}, on ${restingOn}, ${showing} shown)`);
  const ids = await page.evaluate(() => [...document.querySelectorAll('[data-constitution-option]')].map((b) => b.getAttribute('data-constitution-option')));
  const pictures = [];
  const followed = [];
  for (const id of ids) {
    await page.hover(`[data-constitution-option="${id}"]`);
    await page.waitForTimeout(150);
    followed.push((await shownNow()) === id && (await page.getAttribute(shownBox, 'data-constitution-preview')) === id);
    pictures.push((await page.locator(shownBox).screenshot()).toString('base64'));
  }
  step(followed.every(Boolean), `pointing at each key shows its preview (${followed.filter(Boolean).length} of ${ids.length})`);
  step(new Set(pictures).size === 8, `the eight previews look different from each other (${new Set(pictures).size} distinct)`);
  await page.mouse.move(5, 895);
  await page.waitForTimeout(150);
  step((await shownNow()) === (await onNow()), `the pointer gone, it shows the one that is on again (${await shownNow()})`);
  await page.focus(`[data-constitution-option="${ids[3]}"]`);
  await page.waitForTimeout(150);
  step((await shownNow()) === ids[3], `the keyboard on a key shows its preview, no mouse needed (${await shownNow()})`);
  await page.evaluate(() => document.activeElement?.blur());
  await page.waitForTimeout(150);
  step((await shownNow()) === (await onNow()), 'and back to the one that is on when the keyboard leaves');
  const layout = await page.evaluate(() => {
    const keys = [...document.querySelectorAll('[data-constitution-option]')].map((b) => b.getBoundingClientRect());
    return { tops: [...new Set(keys.map((r) => Math.round(r.top)))].length, lefts: [...new Set(keys.map((r) => Math.round(r.left)))].length };
  });
  step(layout.tops === 4 && layout.lefts === 2, `the eight keys sit in two columns of four (${layout.lefts} columns, ${layout.tops} rows)`);
  await shoot(page.locator('[data-constitution-section]'), `previews-${THEMES[0]}`);

  // A theme press recolours them all.
  await page.click('[data-theme-section] button[aria-pressed="false"]');
  await page.waitForTimeout(400);
  const before = now.style;
  now = await read();
  step(now.style !== before && now.frames.every((frame) => frame.style === now.style), 'pressing another theme recolours every preview');
  await shoot(page.locator('[data-constitution-section]'), 'previews-next-theme');

  // A contrast theme: ORIGINAL on <html>, the choice kept, PREFERENCES says why, no previews.
  await page.emulateMedia({ forcedColors: 'active' });
  await page.waitForTimeout(400);
  const contrast = await page.evaluate(() => ({
    root: document.documentElement.getAttribute('data-constitution'),
    saved: localStorage.getItem('debaser.site.constitution.v1'),
    note: document.querySelector('[data-constitution-fallback]')?.getAttribute('data-constitution-fallback') ?? null,
    previews: document.querySelectorAll('[data-constitution-preview]').length,
  }));
  step(contrast.root === 'original' && contrast.saved === 'glass', `a contrast theme wears ORIGINAL, the choice kept (${contrast.root}, saved ${contrast.saved})`);
  step(contrast.note === 'contrast' && contrast.previews === 0, `PREFERENCES says why and draws no previews (${contrast.note}, ${contrast.previews})`);
  await page.emulateMedia({ forcedColors: 'none' });
  await page.waitForTimeout(400);
  const back = await page.evaluate(() => document.documentElement.getAttribute('data-constitution'));
  step(back === 'glass', `switched off again, the choice comes back at once (${back})`);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.emulateMedia({ forcedColors: 'active' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  const painted = await page.evaluate(() => document.documentElement.getAttribute('data-constitution'));
  step(painted === 'original', `a page opened with a contrast theme on paints ORIGINAL from the start (${painted})`);
  await page.emulateMedia({ forcedColors: 'none' });

  // 390 wide, PREFERENCES open: nothing scrolls sideways. Opened at desktop width (the profile key folds away on a
  // phone), then narrowed.
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('button[aria-label="Profile settings"]', { timeout: 120000 });
  await page.waitForTimeout(1000);
  // PREFERENCES may still be open from before the reload (it stays open across pages).
  if ((await page.$('[data-constitution-section]')) === null) await openPreferences(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(800);
  const narrow = await page.evaluate(() => ({
    wide: document.scrollingElement.scrollWidth,
    open: document.querySelector('[data-constitution-section]') !== null,
  }));
  step(narrow.wide <= 390, `390 wide (PREFERENCES ${narrow.open ? 'open' : 'closed by the narrow screen'}), nothing scrolls sideways (${narrow.wide})`);
  await context.close();
}

async function pixel(page, x, y) {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    const g = canvas.getContext('2d');
    g.drawImage(img, 0, 0);
    return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
  }, png.toString('base64'));
}

/** How far the page window's own colour is from what is drawn just inside its title, by the window's top-left. */
async function windowPixel(page) {
  const where = await page.evaluate(() => {
    const el = document.querySelector('[data-site-window="frame"]');
    const frame = el.getBoundingClientRect();
    // Along the window's top edge, the first spot where nothing else (a docked window, a menu) lies over it.
    let x = frame.x + 24;
    for (let at = frame.x + 24; at < frame.right - 24; at += 16) {
      const hit = document.elementFromPoint(at, frame.y + 5);
      if (hit !== null && el.contains(hit) && hit.closest('button, a, input, img, svg, canvas') === null) { x = at; break; }
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;background:var(--color-sun-pale)';
    document.body.appendChild(probe);
    const own = getComputedStyle(probe).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
    probe.remove();
    return { x: Math.round(x), y: Math.round(frame.y + 5), own };
  });
  const seen = await pixel(page, where.x, where.y);
  return { seen, own: where.own, distance: Math.hypot(...seen.map((v, i) => v - where.own[i])) };
}

/** What each material does to the real page, read from computed styles (not from the stylesheet's text). */
async function material(page, style, theme) {
  const seen = await page.evaluate(() => {
    const css = (el, pseudo) => (el === null ? null : getComputedStyle(el, pseudo ?? null));
    const frame = document.querySelector('[data-site-window="frame"]');
    const win = document.querySelector('aside[aria-label="ARCADE"] [data-surface="window"]');
    const bar = document.querySelector('[data-surface="shell"]');
    const title = document.querySelector('[data-site-window="title"]');
    const pane = document.querySelector('[data-scroll-pane="page"]');
    // A full-screen box placed inside the page window, as the comic zoom or a menu is: it must still cover the screen.
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;inset:0;pointer-events:none';
    frame?.appendChild(probe);
    const box = probe.getBoundingClientRect();
    probe.remove();
    const menu = document.querySelector('[role="menu"][aria-label="Profile settings"]');
    let menuOnTop = null;
    if (menu !== null) {
      const r = menu.getBoundingClientRect();
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + Math.min(12, r.height / 2));
      menuOnTop = hit !== null && menu.contains(hit);
    }
    return {
      frameBlur: css(frame)?.backdropFilter, frameBeforeBlur: css(frame, '::before')?.backdropFilter, frameRadius: css(frame)?.borderTopLeftRadius,
      frameImage: css(frame)?.backgroundImage, frameColour: css(frame)?.backgroundColor,
      frameTop: css(frame)?.borderTopColor, frameBottom: css(frame)?.borderBottomColor, frameShadow: css(frame)?.boxShadow,
      frameText: css(frame)?.textShadow,
      keyImage: css(document.querySelector('.key-fill:not(:disabled)'))?.backgroundImage ?? null,
      winBlur: css(win)?.backdropFilter, winBeforeBlur: css(win, '::before')?.backdropFilter, winColour: css(win)?.backgroundColor, winImage: css(win)?.backgroundImage,
      barBlur: css(bar)?.backdropFilter, barBeforeBlur: css(bar, '::before')?.backdropFilter, barPosition: css(bar)?.position,
      barColour: css(bar)?.backgroundColor,
      barBottom: bar === null ? null : Math.round(innerHeight - bar.getBoundingClientRect().bottom),
      titleImage: css(title, '::before')?.backgroundImage, paneImage: css(pane)?.backgroundImage, paneColour: css(pane)?.backgroundColor,
      probe: { x: Math.round(box.x), y: Math.round(box.y), w: Math.round(box.width), h: Math.round(box.height) }, vw: innerWidth, vh: innerHeight,
      menuOnTop,
    };
  });
  const tag = `${style} x ${theme}`;
  step(seen.probe.x === 0 && seen.probe.y === 0 && seen.probe.w === seen.vw && seen.probe.h === seen.vh,
    `${tag}: a full-screen box inside the page window still covers the screen (${JSON.stringify(seen.probe)})`);
  step(seen.barPosition === 'fixed' && seen.barBottom === 0, `${tag}: the music bar stays fixed at the foot (${seen.barPosition}, ${seen.barBottom}px off)`);
  if (seen.menuOnTop !== null) step(seen.menuOnTop, `${tag}: the SETTINGS list is on top of ARCADE`);
  if (style === 'original') {
    step(/gradient/.test(seen.frameImage ?? ''), `${tag}: the notched outline is drawn as it was`);
    step(seen.frameBeforeBlur === 'none' || seen.frameBeforeBlur === undefined, `${tag}: no glass layer`);
    const px = await windowPixel(page);
    step(px.distance <= 2, `${tag}: the page window is drawn in its own solid colour (${px.seen} vs ${px.own})`);
  }
  if (style === 'glass') {
    // Clear glass, no blur anywhere (a blur over the moving backgrounds halved the frame rate): the page window and the
    // music bar wear a see-through fill; ARCADE, which stacks over other windows, is solid with the glass's sheen.
    const clear = (name, colour, blur, before) => {
      const a = alphaOf(colour);
      step(blur === 'none' && (before === 'none' || before === undefined) && a > 0.5 && a < 1,
        `${tag}: ${name} is see-through with no blur (${colour}; ${blur} / ${before})`);
    };
    clear('the page window', seen.frameColour, seen.frameBlur, seen.frameBeforeBlur);
    step(seen.winBlur === 'none' && (seen.winBeforeBlur === 'none' || seen.winBeforeBlur === undefined) && alphaOf(seen.winColour) === 1 && /gradient/.test(seen.winImage ?? ''),
      `${tag}: ARCADE is solid glass, no blur, with the sheen (${seen.winColour}; ${seen.winImage})`);
    clear('the music bar', seen.barColour, seen.barBlur, seen.barBeforeBlur);
    // A window is a frame: five background layers with five sizes. The sheen is the fifth, the whole window; alone it
    // would take the first layer's size, a 2px stripe under the top edge (code review, 2026-12-01).
    step(gradients(seen.frameImage) === 5 && gradients(seen.winImage) === 5,
      `${tag}: the sheen spans the page window and ARCADE, not a hidden stripe (${gradients(seen.frameImage)} and ${gradients(seen.winImage)} layers of 5)`);
    step(seen.frameRadius !== '0px', `${tag}: rounded corners (${seen.frameRadius})`);
    // Painted, not only declared: with its fill the window reads as nearly its own colour; with the fill taken off,
    // what is drawn there is the background itself (which a dark theme's background may happen to match).
    const px = await windowPixel(page);
    await page.addStyleTag({ content: `${FRAME} { background-color: transparent !important; }` }).then((el) => el.evaluate((n) => { n.id = 'no-fill'; }));
    await page.waitForTimeout(100);
    const bare = await windowPixel(page);
    await page.evaluate(() => document.getElementById('no-fill')?.remove());
    // Each theme's glass is as clear as it may be (R1201-13: 70% to 96%), so the window sits at most the clear part of
    // the way from its own colour to the background's, and a little more for the sheen.
    const room = Math.max(60, bare.distance * (1 - alphaOf(seen.frameColour)) + 20);
    step(px.distance < room, `${tag}: the glass is painted over the background (${px.seen}, ${px.distance.toFixed(1)} from its own ${px.own}, within ${room.toFixed(1)}; without the fill ${bare.seen}, ${bare.distance.toFixed(1)} away)`);
    step(alphaOf(seen.paneColour) > 0.5, `${tag}: the page keeps a paper layer (${seen.paneColour})`);
    // Over the TILE background (the desk paints its own pattern) the window is the same see-through fill.
    const tile = await page.evaluate(() => {
      const html = document.documentElement;
      const was = html.getAttribute('data-backdrop');
      html.setAttribute('data-backdrop', 'tile');
      const colour = getComputedStyle(document.querySelector('[data-site-window="frame"]')).backgroundColor;
      if (was === null) html.removeAttribute('data-backdrop');
      else html.setAttribute('data-backdrop', was);
      return colour;
    });
    step(alphaOf(tile) > 0.5, `${tag}: over TILE the window keeps its fill (${tile})`);
  }
  if (style === 'dithered') {
    step(/conic/.test(seen.titleImage ?? ''), `${tag}: the rules beside the window's title are checkered`);
    step(seen.paneImage === 'none', `${tag}: the page you read on stays solid`);
  }
  // Focus (step 4): a filled key, a bracket key on the band and a field, focused as the keyboard focuses them,
  // draw the same ring under every material as under ORIGINAL in this theme.
  const rings = await page.evaluate(() => {
    const pick = [
      ['a filled key', document.querySelector('[data-scroll-pane="page"] .key-fill:not(:disabled)')],
      ['a bracket key', document.querySelector('[data-surface="band"] .key:not(.key-fill)')],
    ];
    const out = {};
    for (const [name, el] of pick) {
      if (el === null) { out[name] = null; continue; }
      el.focus({ focusVisible: true });
      const s = getComputedStyle(el);
      out[name] = `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} +${s.outlineOffset}`;
      out[`${name}:halo`] = s.boxShadow;
      el.blur();
    }
    return out;
  });
  if (style === 'original') originalRings[theme] = rings;
  for (const [name, ring] of Object.entries(rings)) {
    if (name.endsWith(':halo')) continue;
    step(ring !== null && !/^none /.test(ring) && !/ 0px /.test(ring), `${tag}: ${name} shows a focus ring (${ring})`);
    const was = originalRings[theme]?.[name];
    if (style !== 'original' && was !== undefined) step(ring === was, `${tag}: ${name}'s ring is ORIGINAL's (${ring} vs ${was})`);
    // The halo (R1201-13): on LIQUID GLASS the focused thing wears a solid band 5px out, under its ring; no other look has it.
    if (ring === null) continue;
    const halo = rings[`${name}:halo`];
    if (style === 'glass') step(/^rgb\(\d+, \d+, \d+\) 0px 0px 0px 5px$/.test(halo), `${tag}: ${name} wears the glass halo round its ring (${halo})`);
    else step(!/ 0px 0px 0px 5px/.test(halo ?? ''), `${tag}: ${name} has no glass halo (${halo})`);
  }
  // Step 3. Each: what makes it that material, as the browser computes it on the page window.
  const solid = () => step(alphaOf(seen.frameColour) === 1, `${tag}: the page window is solid (${seen.frameColour})`);
  if (style === 'bevel') {
    step(seen.frameTop !== seen.frameBottom && alphaOf(seen.frameTop) === 1 && alphaOf(seen.frameBottom) === 1,
      `${tag}: the window is raised, lit along the top and shaded along the foot (${seen.frameTop} / ${seen.frameBottom})`);
    step(seen.frameRadius === '0px', `${tag}: square corners`);
    solid();
  }
  if (style === 'phosphor') {
    step(/repeating-linear-gradient/.test(seen.paneImage ?? ''), `${tag}: scanlines across the page`);
    step((seen.frameShadow ?? 'none') !== 'none' && (seen.frameText ?? 'none') !== 'none', `${tag}: the outline and the words glow (${seen.frameShadow}; ${seen.frameText})`);
    step(/linear-gradient/.test(seen.frameImage ?? ''), `${tag}: the notched outline stays`);
    solid();
  }
  if (style === 'blueprint') {
    step(/repeating-linear-gradient/.test(seen.frameImage ?? ''), `${tag}: the outline is dashed`);
    step(/linear-gradient/.test(seen.paneImage ?? '') && !/repeating/.test(seen.paneImage ?? ''), `${tag}: a measuring grid under the page`);
    solid();
  }
  if (style === 'riso') {
    step(/radial-gradient/.test(seen.paneImage ?? ''), `${tag}: grain over the page`);
    step((seen.frameShadow ?? 'none') !== 'none', `${tag}: a second ink off register along the outline (${seen.frameShadow})`);
    solid();
  }
  if (style === 'plastic') {
    step(seen.frameRadius !== '0px' && alphaOf(seen.frameTop) === 0, `${tag}: round corners, no hard outline (${seen.frameRadius}; ${seen.frameTop})`);
    step((seen.frameShadow ?? 'none') !== 'none', `${tag}: a soft shadow under (${seen.frameShadow})`);
    step(seen.keyImage !== null && gradients(seen.keyImage) === 5, `${tag}: a filled key's dome spans the key, not a hidden stripe (${gradients(seen.keyImage)} layers of 5)`);
    solid();
  }
}

/** How many gradient layers a computed `background-image` holds. */
function gradients(image) {
  return (String(image ?? '').match(/gradient\(/g) ?? []).length;
}

const PERF = args.includes('--perf');
const FRAME = "html[data-constitution='glass'] [data-site-window='frame']";
/** `rgba(r, g, b, a)` or `color(srgb r g b / a)`: the alpha (1 for a plain `rgb()`, 0 for nothing). */
function alphaOf(colour) {
  // Plain rgb(r, g, b), and color(srgb r g b) with no "/ a", are opaque: the last number is blue, not an alpha.
  const c = colour ?? '';
  if (/^rgb\(/.test(c) || (/^color\(/.test(c) && !c.includes('/'))) return 1;
  const a = /(?:,|\/)\s*([\d.]+)\)$/.exec(c)?.[1];
  return a !== undefined ? Number(a) : 0;
}
const GLASS_VARIANTS = [
  ['as built', ''],
  // For the record: the same glass frosted, as the first builds were (ARCADE and the music bar; then the page window too).
  ['frosted windows and music bar', "html[data-constitution='glass'] :is([data-surface='window'], [data-surface='shell']) { -webkit-backdrop-filter: blur(14px) saturate(160%); backdrop-filter: blur(14px) saturate(160%); }"],
  ['frosted everywhere', `html[data-constitution='glass'] :is([data-surface='window'], [data-surface='shell'], ${FRAME.replace("html[data-constitution='glass'] ", '')}) { -webkit-backdrop-filter: blur(14px) saturate(160%); backdrop-filter: blur(14px) saturate(160%); }`],
];

/** Frames drawn while the page sits still for 1.5 s, then while ARCADE is dragged (60 small moves). */
async function measure(page) {
  const count = () => page.evaluate(() => { window.__frames = 0; const tick = () => { window.__frames += 1; window.__raf = requestAnimationFrame(tick); }; window.__raf = requestAnimationFrame(tick); });
  const stop = () => page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__frames; });
  await count();
  let started = Date.now();
  await page.waitForTimeout(1500);
  const idle = (await stop()) / ((Date.now() - started) / 1000);
  const bar = await page.$eval('aside[aria-label="ARCADE"] [class*="cursor-move"]', (el) => { const b = el.getBoundingClientRect(); return { x: b.x + 40, y: b.y + b.height / 2 }; });
  // Back and forth around where it stands, so each measure starts from the same place.
  const path = [];
  for (let i = 0; i < 30; i += 1) path.push([bar.x - i * 6, bar.y + i * 2]);
  for (let i = 30; i > 0; i -= 1) path.push([bar.x - i * 6, bar.y + i * 2]);
  await count();
  await page.mouse.move(bar.x, bar.y);
  await page.mouse.down();
  started = Date.now();
  for (const [x, y] of path) { await page.mouse.move(x, y); await page.waitForTimeout(25); }
  await page.mouse.up();
  const seconds = (Date.now() - started) / 1000;
  const drag = (await stop()) / seconds;
  return `still ${idle.toFixed(1)} fps; dragging ${drag.toFixed(1)} fps (60 moves took ${seconds.toFixed(1)} s)`;
}

/** What the focused thing wears: is it the focus, does it match :focus-visible, and its box-shadow. */
const focused = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return { tag: el === null ? 'none' : `${el.tagName.toLowerCase()}${el.isContentEditable ? ' contenteditable' : ''}`, visible: el?.matches(':focus-visible') ?? false, shadow: el === null ? '' : getComputedStyle(el).boxShadow, editable: el?.getAttribute('contenteditable') ?? null };
  });

/**
 * Writing on LIQUID GLASS (R1201-09, coordinator 2026-12-01): a text box is :focus-visible even after a mouse click. The
 * forum's reply box (CommentComposer's textarea) wears the halo; the lore editor (Tiptap's contenteditable root) does not,
 * since it has no ring to strengthen and a band round it hugs the words; a key in the editor's bar, reached from the
 * keyboard, still wears it.
 */
async function writing(page, theme) {
  const tag = `glass x ${theme}`;
  await page.goto(`${BASE}/forum`, { waitUntil: 'domcontentloaded' });
  // The board's composer appears only when asked for: [ + NEW POST ] opens it (ForumBoard.tsx).
  const opener = page.locator('button[data-main-key]', { hasText: 'NEW POST' }).first();
  await opener.waitFor({ timeout: 120000 });
  await page.waitForTimeout(1500);
  // The drive's account is new, so PRIVACY's first look opens over the board: closed first (it covers the key).
  // A press before the board has hydrated opens nothing; the key only ever opens the form, so it is pressed again.
  const privacy = page.locator('[data-dock-window="privacy-first-look"] button[aria-label="Close PRIVACY"]');
  const box = page.locator('textarea[aria-label="Comment body"]').first();
  for (let press = 1; press <= 4 && (await box.count()) === 0; press += 1) {
    if ((await privacy.count()) > 0) {
      await privacy.first().click();
      await page.waitForTimeout(500);
    }
    await opener.click();
    await box.waitFor({ timeout: 10000 }).catch(() => console.log(`  ..  ${tag}: [ + NEW POST ] press ${press} opened nothing in 10 s`));
  }
  await box.waitFor({ timeout: 5000 });
  await page.waitForTimeout(1500);
  await box.click();
  const reply = await focused(page);
  step(reply.tag === 'textarea' && reply.visible && /^rgb\(\d+, \d+, \d+\) 0px 0px 0px 5px$/.test(reply.shadow), `${tag}: the forum's reply box clicked into wears the 5px band (${reply.tag}, ${reply.shadow})`);

  await page.goto(`${BASE}/lore/the-glass-corridor`, { waitUntil: 'domcontentloaded' });
  const editor = page.locator('.ProseMirror').first();
  await editor.waitFor({ timeout: 120000 });
  await page.waitForTimeout(2000);
  if ((await editor.getAttribute('contenteditable')) !== 'true') {
    await page.locator('button', { hasText: /\bEDIT\b/ }).first().click();
    await page.waitForFunction(() => document.querySelector('.ProseMirror')?.getAttribute('contenteditable') === 'true', null, { timeout: 30000 });
  }
  await editor.click({ position: { x: 30, y: 12 } });
  await page.waitForTimeout(300);
  const doc = await focused(page);
  step(doc.editable === 'true' && doc.visible, `${tag}: the lore editor clicked into is the contenteditable root and :focus-visible (${doc.tag})`);
  step(!/ 0px 0px 0px 5px/.test(doc.shadow), `${tag}: the lore editor clicked into has NO 5px band (${doc.shadow})`);
  // A key in the editor's bar given focus just after a key press (Shift, which writes nothing): the browser counts it as
  // the keyboard's focus, so it matches :focus-visible as a Tab would.
  await page.keyboard.press('Shift');
  const key = await page.evaluate(() => {
    const button = document.querySelector('.docs-bar button:not(:disabled)');
    if (button === null) return null;
    button.focus();
    return { label: (button.textContent ?? '').trim().slice(0, 30), visible: button.matches(':focus-visible'), shadow: getComputedStyle(button).boxShadow };
  });
  step(key !== null && key.visible && /^rgb\(\d+, \d+, \d+\) 0px 0px 0px 5px$/.test(key.shadow), `${tag}: a key in the editor's bar with the keyboard's focus still wears the band (${key?.label}, focus-visible ${key?.visible}, ${key?.shadow})`);
}

async function shots(browser) {
  for (const theme of THEMES) {
    for (const style of STYLES) {
      const { context, page } = await newPage(browser, { theme, style });
      await page.goto(`${BASE}/forum?arcade=1`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('aside[aria-label="ARCADE"]', { timeout: 120000 });
      await openPreferences(page);
      await page.click('button[aria-label="Profile settings"]', { force: true }).catch(() => {});
      await page.waitForTimeout(400);
      // The SETTINGS list open again (opening PREFERENCES folded it).
      if ((await page.$('[role="menu"][aria-label="Profile settings"]')) === null) await page.click('button[aria-label="Profile settings"]', { force: true });
      await page.waitForTimeout(1500);
      const root = await page.evaluate(() => [document.documentElement.getAttribute('data-constitution'), document.documentElement.getAttribute('data-theme')]);
      step(root[0] === style, `${style} x ${theme}: <html> carries it (${root[0]})`);
      await material(page, style, theme);
      await shoot(page, `${style}-${theme}-desktop`);
      // --closeup: the board's top-left at full size (the moving background, the page window's corner, the module keys,
      // a filled key and the search field), for a sheet Luke can read on a phone.
      if (CLOSEUP) closeups.push({ style, theme, png: await page.screenshot({ clip: { x: 0, y: 0, width: 720, height: 400 } }) });
      await page.goto(`${BASE}/media`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(4000);
      // A field's ring (the board has none open): MEDIA's catalogue search, the house's field (`FIELD`, a `.frame` box).
      let field = await page.evaluate(() => {
        const el = document.querySelector('input.frame:not([type="hidden"]):not(:disabled), textarea.frame:not(:disabled)');
        if (el === null) return null;
        el.focus({ focusVisible: true });
        const s = getComputedStyle(el);
        const ring = `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} +${s.outlineOffset}`;
        const halo = s.boxShadow;
        el.blur();
        return { ring, halo };
      });
      const fieldHalo = field?.halo;
      field = field?.ring ?? null;
      step(field !== null && !/^none /.test(field) && !/ 0px /.test(field), `${style} x ${theme}: a field on MEDIA shows a focus ring (${field})`);
      if (style === 'original') originalRings[`${theme}:field`] = field;
      else if (originalRings[`${theme}:field`] !== undefined) step(field === originalRings[`${theme}:field`], `${style} x ${theme}: the field's ring is ORIGINAL's (${field})`);
      if (field !== null) {
        if (style === 'glass') step(/^rgb\(\d+, \d+, \d+\) 0px 0px 0px 5px$/.test(fieldHalo), `${style} x ${theme}: the field wears the glass halo round its ring (${fieldHalo})`);
        else step(!/ 0px 0px 0px 5px/.test(fieldHalo ?? ''), `${style} x ${theme}: the field has no glass halo (${fieldHalo})`);
      }
      await shoot(page, `${style}-${theme}-media`);
      console.log(`  shot  ${style} x ${theme} (html: ${root.join(' / ')})`);
      if (style === 'glass') await writing(page, theme);
      if (DRAG && theme === THEMES[0]) {
        await page.goto(`${BASE}/forum?arcade=1`, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('aside[aria-label="ARCADE"] [class*="cursor-move"]', { timeout: 120000 });
        await page.waitForTimeout(2500);
        const speed = await measure(page);
        console.log(`  drag  ${style}: ${speed}`);
        // Luke: dragging a window must not get visibly slower. Each material within a tenth of ORIGINAL's frames.
        const fps = Number(/dragging ([\d.]+) fps/.exec(speed)?.[1] ?? 0);
        if (style === 'original') originalDrag = fps;
        else if (originalDrag !== null) step(fps >= originalDrag * 0.9, `${style}: dragging ARCADE keeps ORIGINAL's pace (${fps.toFixed(1)} vs ${originalDrag.toFixed(1)} fps)`);
        // --perf: what LIQUID GLASS costs, piece by piece (a stylesheet laid over the material, then taken off).
        if (PERF && style === 'glass') {
          for (const [name, css] of GLASS_VARIANTS) {
            await page.evaluate((text) => { const tag = document.createElement('style'); tag.id = 'perf-variant'; tag.textContent = text; document.head.appendChild(tag); }, css);
            await page.waitForTimeout(800);
            console.log(`  perf  glass, ${name}: ${await measure(page)}`);
            await page.evaluate(() => document.getElementById('perf-variant')?.remove());
          }
        }
      }
      await context.close();
    }
  }
}

/** The close-up sheet: one crop per material and theme at full size, a theme per column, a material per row. */
async function closeupSheet(browser) {
  const labels = { original: 'ORIGINAL', glass: 'LIQUID GLASS', dithered: 'DITHERED', bevel: 'BEVEL', phosphor: 'PHOSPHOR', blueprint: 'BLUEPRINT', riso: 'RISOGRAPH', plastic: 'SOFT PLASTIC' };
  const figures = STYLES.flatMap((style) => THEMES.map((theme) => closeups.find((shot) => shot.style === style && shot.theme === theme)))
    .filter(Boolean)
    .map((shot) => `<figure><figcaption>${labels[shot.style] ?? shot.style} :: ${shot.theme.toUpperCase()}</figcaption><img src="data:image/png;base64,${shot.png.toString('base64')}"></figure>`)
    .join('');
  const page = await browser.newPage({ viewport: { width: 32 + THEMES.length * 736, height: 800 } });
  // Plain CSS for a working picture, not the site: no tokens here.
  await page.setContent(`<!doctype html><style>body{margin:0;padding:16px;background:#222;color:#eee;font:22px monospace}h1{font-size:26px;margin:0 0 12px}.g{display:grid;grid-template-columns:repeat(${THEMES.length},720px);gap:16px}figure{margin:0}figcaption{padding:4px 0 6px}img{width:720px;display:block;border:1px solid #555}</style><h1>${TITLE}</h1><div class="g">${figures}</div>`, { waitUntil: 'load' });
  writeFileSync(`${SHOTS}/closeup.png`, await page.screenshot({ fullPage: true }));
  await page.close();
  console.log(`  close-up sheet ${SHOTS}/closeup.png (${closeups.length} crops)`);
}

/** The contact sheet: every shot in a labelled grid, two screens per theme across, one style per row. */
async function sheet(browser) {
  const columns = THEMES.length * 2;
  const figures = taken.map((shot) => `<figure><figcaption>${shot.label}</figcaption><img src="data:image/png;base64,${shot.png.toString('base64')}"></figure>`).join('');
  const page = await browser.newPage({ viewport: { width: 32 + columns * 490, height: 800 } });
  // Plain CSS for a working picture, not the site: no tokens here.
  await page.setContent(`<!doctype html><style>body{margin:0;padding:16px;background:#222;color:#eee;font:14px monospace}h1{font-size:18px;margin:0 0 12px}.g{display:grid;grid-template-columns:repeat(${columns},480px);gap:10px}figure{margin:0}figcaption{padding:2px 0 4px}img{width:480px;display:block;border:1px solid #555}</style><h1>${TITLE}</h1><div class="g">${figures}</div>`, { waitUntil: 'load' });
  const png = await page.screenshot({ fullPage: true });
  writeFileSync(`${SHOTS}/sheet.png`, png);
  await page.close();
  console.log(`  sheet ${SHOTS}/sheet.png (${taken.length} shots)`);
}

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run'] });
  try {
    if (SETTING) await setting(browser);
    if (args.includes('--specimen')) await specimen(browser);
    if (args.includes('--previews')) await previews(browser);
    if (STYLES.length > 0 && SHOTS !== 'none' && !args.includes('--no-board')) await shots(browser);
    if (taken.length > 0) await sheet(browser);
    if (closeups.length > 0) await closeupSheet(browser);
  } finally {
    await browser.close();
  }
  console.log(failures.length === 0 ? 'DRIVE PASSED' : `DRIVE FAILED: ${failures.length}`);
  process.exitCode = failures.length === 0 ? 0 : 1;
})().catch((error) => {
  console.error('DRIVE ERROR', error.message);
  process.exit(2);
});
