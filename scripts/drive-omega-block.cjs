#!/usr/bin/env node
/**
 * CYCLICAL OMEGA's block in a real browser, on the page as a reader opens it: /forum?block=1 brings up the whole universe with the
 * large words under it, T held turns the cut, depth comes in by itself (no key, no word of it), B goes home, 1 and 2 change their words, a key on the strip works by
 * mouse, W and ESC still do theirs, [ LEAVE ] puts everything back. With the music window open under it, ESC never closes that window:
 * turned, it goes home; on the map, it leaves the whole universe. And with motion off a press is one step. Without the ending of
 * the address there is nothing of it. `Temp/check-omega-block.cjs` holds what the block does; this holds that the page does it.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-block.cjs
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
const BASE = at >= 0 ? process.argv[at + 1] : null;
if (BASE === null) {
  console.error('drive-omega-block: run it as `node Temp/run-mock-drive.cjs scripts/drive-omega-block.cjs`');
  process.exit(2);
}
setTimeout(() => {
  console.error('drive-omega-block: stopped at its 6-minute limit');
  process.exit(3);
}, 6 * 60_000).unref();

const OUT = path.join(__dirname, '..', 'Temp', 'shots');
fs.mkdirSync(OUT, { recursive: true });
// The next cycle, 45% of the way through.
const EPOCH = Date.UTC(2026, 11, 5);
const HOUR = 3_600_000;
const clockBy = EPOCH + (Math.floor((Date.now() - EPOCH) / HOUR) + 1.45) * HOUR - Date.now();
const shiftClock = (by) => {
  const real = Date.now.bind(Date);
  Date.now = () => real() + by;
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
let bad = 0;
const say = (right, text) => {
  if (!right) bad += 1;
  console.log(`  ${right ? 'ok  ' : 'BAD '} ${text}`);
};

async function open(browser, address, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, ...options });
  await context.addInitScript(() => {
    localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
    localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ detail: 'high', pointer: 'ignore', cell: 5 }));
  });
  await context.addInitScript(shiftClock, clockBy);
  // (What the strip says at the moment the windows step aside, and how much of the sky is lit then.)
  await context.addInitScript(() => {
    const note = () => {
      if (window.asideAt !== undefined || !document.documentElement?.hasAttribute('data-sandbox')) return;
      window.asideAt = { ms: Math.round(performance.now()), words: document.querySelector('[data-block-words]')?.textContent ?? '(none)' };
    };
    new MutationObserver(note).observe(document, { attributes: true, subtree: true, childList: true });
  });
  await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
  const page = await context.newPage();
  const errors = [];
  // The code files it fetched, the sky's thread's too, that hold the block (0xb10c stands in `block-cut.ts` and in no other file).
  const holds = [];
  let files = 0;
  context.on('response', async (response) => {
    if (!/\.js(\?|$)/.test(response.url())) return;
    const text = await response.text().catch(() => '');
    files += 1;
    if (/0xb10c|\b45324\b/.test(text)) holds.push(response.url().split('/').pop());
  });
  page.on('worker', (worker) => worker.evaluate(shiftClock, clockBy).catch(() => {}));
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`${BASE}${address}`, { waitUntil: 'load', timeout: 180000 });
  await page.waitForSelector('.backdrop-canvas', { timeout: 60000 });
  await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 60000 }).catch(() => {});
  return { context, page, errors, fetched: () => ({ files, holds }) };
}
const words = (page) => page.locator('[data-block-words]').innerText().then((text) => text.replace(/\s+/g, ' ').trim());
/** The words once they match, or as they are after `ms`. */
async function until(page, like, ms = 45000) {
  const end = Date.now() + ms;
  let now = await words(page);
  while (!like.test(now) && Date.now() < end) {
    await sleep(150);
    now = await words(page);
  }
  return now;
}
const degrees = (line) => Number(/TURNED (\d+)/.exec(line)?.[1] ?? 0);
/** How much of the sky is lit, in 100 (by the page's own picture, over the strip). */
const litIn = async (page) => {
  const png = (await page.screenshot()).toString('base64');
  return page.evaluate(async (data) => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const paper = new OffscreenCanvas(image.width, image.height).getContext('2d');
    paper.drawImage(image, 0, 0);
    const { data: of } = paper.getImageData(0, 0, image.width, Math.floor(image.height * 0.85));
    const many = new Map();
    for (let i = 0; i < of.length; i += 4) many.set((of[i] << 16) | (of[i + 1] << 8) | of[i + 2], (many.get((of[i] << 16) | (of[i + 1] << 8) | of[i + 2]) ?? 0) + 1);
    // (The ground is the colour there is most of.)
    return 100 * (1 - Math.max(...many.values()) / (of.length / 4));
  }, png);
};
const shot = (page, name) => page.screenshot({ path: path.join(OUT, `block-${name}.png`) });

(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true, args: ['--no-first-run', '--hide-scrollbars'] });

  const plain = await open(browser, '/forum');
  await sleep(4000);
  say((await plain.page.locator('[data-omega-block]').count()) === 0 && (await plain.page.evaluate(() => document.documentElement.getAttribute('data-sandbox'))) === null, 'without the ending of the address there is nothing of it');
  await plain.page.evaluate(() => document.activeElement?.blur?.());
  const none = plain.fetched();
  say(none.files > 5 && none.holds.length === 0, `and none of its code is fetched (${none.files} files, with the block in ${none.holds.length})`);
  await plain.context.close();

  const { page, errors, context, fetched } = await open(browser, '/forum?block=1');
  await page.waitForSelector('[data-block-words]', { timeout: 60000 });
  const first = await until(page, /YOUR MAP NOT TURNED/);
  say(/YOUR MAP NOT TURNED/.test(first), `the address alone opens it, made and ready: ${first}`);
  const aside = await page.evaluate(() => window.asideAt ?? null);
  say(aside !== null && aside.words !== '(none)' && !/ONE MOMENT/.test(aside.words), `the windows step aside only when the sky has answered (after ${aside?.ms} ms, at ${aside?.words})`);
  const bare = await litIn(page);
  await sleep(1500);
  say(fetched().holds.length > 0, `asked for, it is (${fetched().holds.length} of ${fetched().files} files)`);
  await shot(page, '1-map');
  const box = await page.locator('[data-omega-block]').boundingBox();
  const size = await page.locator('[data-block-words] span').first().evaluate((el) => getComputedStyle(el).fontSize);
  say(box.height < 125 && box.y + box.height <= 1081 && parseFloat(size) >= 34, `its words are large (${size}) and it keeps to the foot (${Math.round(box.height)} high)`);

  await sleep(12000);
  const deep = await litIn(page);
  await shot(page, '1-map-deep');
  say(deep > bare * 1.15 && (await words(page)) === 'YOUR MAP NOT TURNED', `left alone, depth comes in by itself (${bare.toFixed(1)} in 100 of the sky lit, then ${deep.toFixed(1)}), and no word of it`);
  await page.keyboard.down('t');
  await sleep(2500);
  await page.keyboard.up('t');
  await sleep(900);
  const turned = await words(page);
  say(degrees(turned) > 10, `T held turns it: ${turned}`);
  await sleep(1000);
  say((await words(page)) === turned, 'let go, it rests');
  await shot(page, '2-turned');
  say((await page.locator('[data-block-key="more"], [data-block-key="less"]').count()) === 0 && !/CUT/.test(await page.locator('[data-omega-block]').innerText()), 'there is no key for it, and nothing counts cuts');
  await page.keyboard.press('1');
  await page.keyboard.press('2');
  await sleep(600);
  const [still, rings] = [await page.locator('[data-block-key="still"]').innerText(), await page.locator('[data-block-key="rings"]').innerText()];
  say(/UNIVERSE/.test(still) && /HIDDEN/.test(rings), `1 and 2 change over, and say so: ${still} ${rings}`);
  await page.keyboard.press('b');
  const home = await until(page, /YOUR MAP NOT TURNED/, 20000);
  say(/YOUR MAP NOT TURNED/.test(home), `B goes home: ${home}`);
  await sleep(800);
  await shot(page, '4-home');

  const key = await page.locator('[data-block-key="turn"]').boundingBox();
  await page.mouse.move(key.x + key.width / 2, key.y + key.height / 2);
  await page.mouse.down();
  await sleep(2000);
  await page.mouse.up();
  await sleep(900);
  const byMouse = await words(page);
  say(degrees(byMouse) > 5, `the strip's own key held by the mouse turns it: ${byMouse}`);
  // Dragged by the sky, it slides and stays turned.
  await page.mouse.move(900, 400);
  await page.mouse.down();
  await page.mouse.move(1000, 480, { steps: 8 });
  await page.mouse.up();
  await sleep(1200);
  say(degrees(await words(page)) === degrees(byMouse), 'dragged, it stays as far turned');
  await page.keyboard.press('Escape');
  say(/YOUR MAP/.test(await until(page, /YOUR MAP NOT TURNED/, 20000)), 'ESC goes home too');
  await page.keyboard.press('w');
  const away = await until(page, /PRESS W/, 8000);
  say(/PRESS W/.test(away), `W leaves the whole universe, and the words say how to come back: ${away}`);
  await page.keyboard.press('w');
  say(/YOUR MAP/.test(await until(page, /YOUR MAP/, 8000)), 'and W again brings it back');
  await page.locator('[data-block-key="leave"]').click();
  await sleep(800);
  const left = await page.evaluate(() => [document.documentElement.getAttribute('data-sandbox'), document.documentElement.getAttribute('data-site-hidden'), localStorage.getItem('debaser.shell.hidden.v1')]);
  say((await page.locator('[data-omega-block]').count()) === 0 && left.every((each) => each === null), 'LEAVE puts the windows back, and nothing of it is remembered');
  say(errors.length === 0, `no page errors${errors.length > 0 ? `: ${errors[0]}` : ''}`);
  await context.close();

  // In a narrow window (Luke's, 2026-12-24) every word and key is whole, and the strip is no taller with the longest words than without: the chart stays put.
  const slim = await open(browser, '/forum?block=1', { viewport: { width: 920, height: 890 } });
  await slim.page.waitForSelector('[data-block-words]', { timeout: 60000 });
  await until(slim.page, /YOUR MAP NOT TURNED/);
  const laid = () => slim.page.evaluate(() => {
    const out = [...document.querySelectorAll('[data-block-words] span, [data-omega-block] button')].filter((el) => {
      const box = el.getBoundingClientRect();
      return box.left < 0 || box.right > window.innerWidth || box.bottom > window.innerHeight;
    });
    return { out: out.map((el) => el.textContent.trim()), tall: Math.round(document.querySelector('[data-omega-block]').getBoundingClientRect().height), size: getComputedStyle(document.querySelector('[data-block-words]')).fontSize };
  });
  const before = await laid();
  await slim.page.keyboard.down('t');
  await sleep(1500);
  // (While it turns: then the words are longest.)
  const full = await laid();
  const long = await words(slim.page);
  await slim.page.keyboard.up('t');
  await shot(slim.page, 'narrow');
  say(/^TURNED \d+°$/.test(long) && before.out.length === 0 && full.out.length === 0 && full.tall === before.tall && parseFloat(full.size) >= 26, `in a window 920 wide nothing is cut off: ${long} (${full.size}, strip ${before.tall} and ${full.tall} high${full.out.length > 0 ? `, CUT: ${full.out.join(' ; ')}` : ''})`);
  await slim.context.close();

  const calm = await open(browser, '/forum?block=1', { reducedMotion: 'reduce' });
  await calm.page.waitForSelector('[data-block-words]', { timeout: 60000 });
  const ready = await until(calm.page, /YOUR MAP NOT TURNED/);
  await calm.page.keyboard.press('t');
  const one = await until(calm.page, /TURNED 15/, 5000);
  await sleep(900);
  await shot(calm.page, '5-calm');
  say(/YOUR MAP/.test(ready) && /TURNED 15/.test(one), `with motion off one press is one step: ${ready}, then ${one}`);
  await calm.context.close();

  // A window open under the block, out of sight: no ESC is ever its own.
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const how = reducedMotion === 'reduce' ? 'motion off' : 'motion on';
    const under = await open(browser, '/forum?music=1&block=1', { reducedMotion });
    const music = under.page.locator('[data-dock-window="music"]');
    await under.page.waitForSelector('[data-block-words]', { timeout: 60000 });
    await music.waitFor({ state: 'attached', timeout: 30000 });
    await until(under.page, /YOUR MAP NOT TURNED/);
    say((await music.count()) === 1 && !(await music.isVisible()), `${how}: the music window is open under it, unseen`);
    await under.page.evaluate(() => document.activeElement?.blur?.());
    await under.page.keyboard.down('t');
    await sleep(1200);
    await under.page.keyboard.up('t');
    await until(under.page, /TURNED \d/, 5000);
    await under.page.keyboard.press('Escape');
    const back = await until(under.page, /YOUR MAP NOT TURNED/, 8000);
    say(/YOUR MAP/.test(back) && (await music.count()) === 1, `${how}: turned, ESC goes home and the window stays: ${back}, ${await music.count()} open`);
    await under.page.keyboard.press('Escape');
    const gone = await until(under.page, /PRESS W/, 8000);
    say(/PRESS W/.test(gone) && (await music.count()) === 1, `${how}: on the map, ESC leaves the whole universe and the window stays: ${gone}, ${await music.count()} open`);
    await under.page.keyboard.press('Escape');
    await sleep(600);
    say((await music.count()) === 1, `${how}: once more, and it still stays`);
    if ((await under.page.locator('[data-block-key="leave"]').count()) === 1) await under.page.locator('[data-block-key="leave"]').click();
    await sleep(800);
    say((await music.count()) === 1 && (await music.isVisible()), `${how}: after LEAVE it is there as it was`);
    if ((await music.count()) === 1) {
      await under.page.keyboard.press('Escape');
      await sleep(800);
      say((await music.count()) === 0, `${how}: and in sight again, ESC closes it as ever`);
    }
    say(under.errors.length === 0, `${how}: no page errors${under.errors.length > 0 ? `: ${under.errors[0]}` : ''}`);
    await under.context.close();
  }
  await browser.close();
  console.log(bad === 0 ? '\ndrive-omega-block: ok' : `\ndrive-omega-block: ${bad} BAD`);
  process.exit(bad === 0 ? 0 : 1);
})().catch((error) => {
  console.error(`drive-omega-block: FAILED: ${error && error.stack ? error.stack : error}`);
  process.exit(1);
});
