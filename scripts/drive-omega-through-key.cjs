#!/usr/bin/env node
/**
 * ANOTHER LINE OF CAUSES BY ITS ADDRESS (`?through=1`, `?through=-1`; `app/lib/backdrops/cyclical/through-switch.ts`), in a real browser, at CYCLE 10. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-through-key.cjs --built [--shots Temp/shots]
 *
 * Three visits side by side, without the address and with each. By the corner's words and the picture:
 *   1 without it no word of a line   2 with it the corner names the line and the top line says what the cause is   3 the tab opens at the universe's start, in the universe there is now, and its hour runs on
 *   4 there is a picture, and it changes   5 the page throws nothing
 */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), SHOTS = opt('--shots', null), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), errors = [];
  let red = 0;
  const claim = (name, body) => { try { console.log(`ok  ${name}: ${body()}`); } catch (error) { red += 1; console.log(`RED ${name}: ${String(error.message).split('\n')[0]}`); } };
  const look = async (page, name) => {
    const shot = await page.screenshot();
    if (SHOTS !== null) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}.png`), shot); }
    const text = await page.evaluate(() => document.body.innerText);
    const cycle = /CYCLICAL OMEGA · CYCLE (-?\d+)( · LINE (-?\d+))? · ([A-Z ]+)/.exec(text), time = /TIME (\d+):(\d+)/.exec(text);
    return { shot, cycle: cycle === null ? null : Number(cycle[1]), line: cycle?.[3] === undefined ? null : Number(cycle[3]), act: cycle?.[4]?.trim() ?? null, seconds: time === null ? null : Number(time[1]) * 60 + Number(time[2]), top: text.split('\n').find((one) => one.includes('OF THIS UNIVERSE, FROM ITS START')) ?? null };
  };
  const visit = async (search, name) => {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    await context.addInitScript("localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));");
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${search}: ${error}`));
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    await sleep(5000);
    const first = await look(page, `${name}-1`);
    await sleep(12_000);
    const second = await look(page, `${name}-2`);
    await context.close();
    return { first, second };
  };
  const [none, up, down] = await Promise.all([visit('', 'line-0'), visit('?through=1', 'line-1'), visit('?through=-1', 'line-below')]);
  claim('1 without the address', () => { assert.ok(none.first.cycle !== null, 'the corner names no universe'); assert.equal(none.first.line, null, `the corner says LINE ${none.first.line}`); assert.equal(none.first.top, null, `the top line says: ${none.first.top}`); return `CYCLE ${none.first.cycle}, no line`; });
  for (const [one, line, cause] of [[up, 1, 'OUR CHOICE'], [down, -1, 'THE LAST GALAXY']]) {
    claim(`2 with ?through=${line}`, () => { assert.equal(one.first.line, line, `the corner says ${one.first.line}`); assert.ok(one.first.top?.includes(`LINE ${line} `) && one.first.top.includes(cause), `the top line says: ${one.first.top}`); return one.first.top; });
    claim(`3 from its start, line ${line}`, () => {
      // (The universe may have turned between the two visits' clocks.)
      assert.ok(Math.abs(one.first.cycle - none.first.cycle) <= 1, `CYCLE ${one.first.cycle}, where everybody is in ${none.first.cycle}`);
      assert.ok(one.first.seconds !== null && one.first.seconds < 60, `it stands at second ${one.first.seconds}`);
      const went = one.second.seconds - one.first.seconds;
      assert.ok(went >= 8 && went <= 40, `in some 12 seconds its hour went on by ${went}`);
      return `second ${one.first.seconds} (${one.first.act}), then ${one.second.seconds} (${one.second.act})`;
    });
    claim(`4 a picture, line ${line}`, () => { assert.ok(!one.first.shot.equals(one.second.shot), 'it stands still'); assert.ok(one.second.shot.length > 60_000, `the picture is all but empty (${one.second.shot.length} bytes)`); return `${one.second.shot.length} bytes, another than before`; });
  }
  claim('5 no error', () => { assert.deepEqual(errors, []); return 'the page threw nothing'; });
  await browser.close();
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
