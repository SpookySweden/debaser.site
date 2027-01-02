#!/usr/bin/env node
/**
 * THE TRUE MAP's address on the real page (`?truemap=1`): at a CYCLE of 10, 60 and 180 minutes, by its number, with the knob turned, with the address gone again, without a table, with a broken one, and without the address. Nothing live. The tables are the site's own (`public/truemap/`).
 *   --only ten     one of them. (Planted: with `PINNED.by !== null` in cycle.ts never true, `Temp/TRUE-WEB/planted-pin.cjs`, this has to be red.)
 */
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [BASE, OUT] = [opt('--base', null), opt('--shots', 'Temp/TRUE-WEB/out')];
if (BASE === null) throw new Error('run it through Temp/run-mock-drive.cjs');
setTimeout(() => process.exit(3), 9 * 60_000).unref();
/** An hour whose number has no table: `?truemap=1` shows 679 in it (the third of the three, as 701 leaves 2 of 3). */
const HOUR = 701, MOMENT = Date.UTC(2026, 11, 5) + (HOUR + 27 / 60) * 3_600_000, ONLY = opt('--only', null);

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const wrong = [];
  const ways = [['off', '', true, 10, HOUR * 6 + 2], ['ten', '?truemap=1', true, 10, 679], ['sixty', '?truemap=1', true, 60, 679], ['long', '?truemap=1', true, 180, 679], ['named', '?truemap=674', true, 10, 674], ['turned', '?truemap=678', true, 10, 678], ['none', '?truemap=1', false, 60, 679], ['broken', '?truemap=1', 'broken', 60, 679]];
  for (const [name, search, have, minutes, universe] of ways.filter((way) => ONLY === null || way[0] === ONLY)) {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const by = MOMENT - Date.now();
    const clock = `{const real=Date.now.bind(Date);if(!self.__moved){self.__moved=true;Date.now=()=>real()+(${by})}}`;
    await context.addInitScript(clock);
    await context.addInitScript((minutes) => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes, detail: 'high', cell: 4, colours: 'true' }));
      localStorage.setItem('debaser.site.theme.v3', 'signal');
    }, minutes);
    await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => {
      const answer = await route.fetch();
      await route.fulfill({ response: answer, body: `if(typeof document==='undefined')${clock}\n${await answer.text()}` });
    });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const asked = [], errors = [];
    await context.route(/\/truemap\//, async (route) => {
      asked.push(path.basename(new URL(route.request().url()).pathname));
      if (have === true) await route.continue();
      else if (have === 'broken') await route.fulfill({ status: 200, contentType: 'text/html', body: '<p>not a table, but an answer all the same: longer than the head of one'.repeat(3) });
      else await route.fulfill({ status: 404, body: '' });
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.waitForTimeout(9000);
    if (name === 'named') {
      // (A link inside the site drops the question from the address, and the world is made again: the tab keeps its universe.)
      await page.evaluate(() => history.replaceState(null, '', '/forum'));
      for (const reducedMotion of ['reduce', 'no-preference']) {
        await page.emulateMedia({ reducedMotion });
        await page.waitForTimeout(5000);
      }
    }
    if (name === 'turned') {
      // (The CYCLE knob turned while it runs: the same universe, as far through as it was.)
      await page.evaluate(() => document.querySelector('[data-backdrop-key]').click());
      await page.locator('[data-backdrop-knob="minutes"]').first().waitFor({ state: 'attached', timeout: 30_000 });
      await page.evaluate(() => {
        const knob = document.querySelector('[data-backdrop-knob="minutes"]');
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(knob, '120');
        knob.dispatchEvent(new Event('input', { bubbles: true }));
      });
      await page.keyboard.press('Escape');
      await page.waitForTimeout(4000);
    }
    const says = await page.evaluate(() => document.body.innerText), number = Number(/· CYCLE ([\d,]+) ·/.exec(says)?.[1].replaceAll(',', '')), parts = (/TIME ([\d:]+)/.exec(says)?.[1] ?? '').split(':').map(Number), time = parts.reduce((sum, part) => sum * 60 + part, 0);
    if (number !== universe) wrong.push(`${name}: it is universe ${number}, not ${universe}`);
    const share = time / 60 / (name === 'turned' ? 120 : minutes), from = name === 'off' ? 0.7 : 1 / 3;
    if (!(share > from - 0.005 && share < from + 0.09)) wrong.push(`${name}: it is ${share.toFixed(3)} of the way through`);
    const seen = await page.evaluate(() => {
      const c = document.querySelector('.backdrop-canvas');
      const copy = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }).getContext('2d');
      copy.drawImage(c, 0, 0);
      const px = new Uint32Array(copy.getImageData(0, 0, c.width, c.height).data.buffer), inks = new Map();
      for (const v of px) inks.set(v, (inks.get(v) ?? 0) + 1);
      return { drawn: 100 * (1 - Math.max(...inks.values()) / px.length), line: [...document.querySelectorAll('p')].map((p) => p.textContent).find((t) => t.startsWith('TRUE MAP')) ?? null };
    });
    await page.screenshot({ path: path.join(OUT, `page-${name}.png`) });
    // (The card claims the true map only where there is one.)
    await page.evaluate(() => document.documentElement.removeAttribute('data-site-hidden'));
    await page.getByText('[ WHAT IS REAL ]').click({ timeout: 10_000 });
    const claims = (await page.locator('[data-what-real]').innerText()).split('TRUE MAP').length - 1;
    if (claims !== (have === true && name !== 'off' ? 3 : 0)) wrong.push(`${name}: the card speaks of the true map ${claims} times`);
    console.log(name.padEnd(7), 'asked for', asked.join(' ') || 'nothing', `| ${seen.drawn.toFixed(1)}% drawn |`, seen.line ?? 'no line', `| CYCLE ${number}, ${share.toFixed(3)} through`);
    const want = name === 'off' ? null : have === true ? `TRUE MAP · UNIVERSE ${universe}, ONE OF THREE KEPT` : 'TRUE MAP · NO TABLE';
    if (want === null ? seen.line !== null || asked.length > 0 : !(seen.line ?? '').startsWith(want)) wrong.push(`${name}: the corner says ${seen.line}, asked ${asked}`);
    if (seen.drawn < 4) wrong.push(`${name}: the map is all but empty`);
    if (errors.length > 0) wrong.push(`${name}: the page threw ${errors.slice(0, 3).join(' | ')}`);
    await context.unrouteAll({ behavior: 'ignoreErrors' });
    await context.close();
  }
  await browser.close();
  if (wrong.length > 0) {
    console.error(`RED:\n  ${wrong.join('\n  ')}`);
    process.exit(1);
  }
  console.log('GREEN');
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
