#!/usr/bin/env node
/**
 * THE TRUE MAP's address on the real page (`?truemap=1`): with its table, without one, and without the address. Nothing live. The table is made beforehand: `node Temp/TRUE-WEB/make.cjs --n 674 --out <dir>`.
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-true-map.cjs --built --tables <dir>
 */
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const [BASE, TABLES, OUT] = [opt('--base', null), opt('--tables', 'Temp/TRUE-WEB/out'), opt('--shots', 'Temp/TRUE-WEB/out')];
if (BASE === null) throw new Error('run it through Temp/run-mock-drive.cjs');
setTimeout(() => process.exit(3), 5 * 60_000).unref();
/** Universe 674, 27 minutes in. */
const MOMENT = Date.UTC(2026, 11, 5) + (674 + 27 / 60) * 3_600_000;

async function main() {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] });
  const wrong = [];
  for (const [name, search, have] of [['off', '', true], ['table', '?truemap=1', true], ['none', '?truemap=1', false], ['broken', '?truemap=1', 'broken']]) {
    const context = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
    const by = MOMENT - Date.now();
    const clock = `{const real=Date.now.bind(Date);if(!self.__moved){self.__moved=true;Date.now=()=>real()+(${by})}}`;
    await context.addInitScript(clock);
    await context.addInitScript(() => {
      localStorage.setItem('debaser.site.backdrop.v3', 'cyclical');
      localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 60, detail: 'high', cell: 4, colours: 'true' }));
      localStorage.setItem('debaser.site.theme.v3', 'signal');
    });
    await context.route(/\/_next\/.*\.js(\?|$)/, async (route) => {
      const answer = await route.fetch();
      await route.fulfill({ response: answer, body: `if(typeof document==='undefined')${clock}\n${await answer.text()}` });
    });
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const asked = [], errors = [];
    await context.route(/\/truemap\//, async (route) => {
      const file = path.join(TABLES, path.basename(new URL(route.request().url()).pathname));
      asked.push(path.basename(file));
      if (have === true && fs.existsSync(file)) await route.fulfill({ status: 200, contentType: 'application/octet-stream', body: fs.readFileSync(file) });
      else if (have === 'broken') await route.fulfill({ status: 200, contentType: 'text/html', body: '<p>not a table, but an answer all the same: longer than the head of one'.repeat(3) });
      else await route.fulfill({ status: 404, body: '' });
    });
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(String(error)));
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('[data-cyclical-clock]', { timeout: 60_000 });
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.waitForTimeout(9000);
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
    if (claims !== (name === 'table' ? 3 : 0)) wrong.push(`${name}: the card speaks of the true map ${claims} times`);
    console.log(name.padEnd(7), 'asked for', asked.join(' ') || 'nothing', `| ${seen.drawn.toFixed(1)}% drawn |`, seen.line ?? 'no line');
    const want = name === 'off' ? null : name === 'table' ? 'TRUE MAP · GALAXIES' : 'TRUE MAP · NO TABLE';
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
