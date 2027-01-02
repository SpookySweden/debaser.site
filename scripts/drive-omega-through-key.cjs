#!/usr/bin/env node
/**
 * THE CROSSING BY ITS ADDRESS (`?through=1`, `?through=-1`; `app/lib/backdrops/cyclical/through-journey.ts`), in a real browser, by the wheel and the keyboard, at CYCLE 10. Nothing live.
 *
 *   node Temp/run-mock-drive.cjs scripts/drive-omega-through-key.cjs --built [--shots Temp/shots]
 *
 * Three visits side by side, without the address and with each. By the corner's words and the picture:
 *   1 without it no word of a line   2 with it one begins in the black: NO SCALE, and nothing is measured   3 rolled out there is the black hole, and then the universe from its start, in line 1; its hour runs on. The ball stands in the middle of the picture
 *   4 by W one is home: no line, and everybody's minute   5 in the line below one rolls in   6 the page throws nothing
 */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const BASE = opt('--base', 'http://localhost:3000'), SHOTS = opt('--shots', null), sleep = (ms) => new Promise((done) => setTimeout(done, ms));
/** Everybody's second of the cycle, at CYCLE 10. */
const everybody = () => ((Date.now() - Date.UTC(2026, 11, 5)) % 600_000) / 1000;
(async () => {
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars'] }), errors = [];
  let red = 0;
  const claim = (name, body) => { try { console.log(`ok  ${name}: ${body()}`); } catch (error) { red += 1; console.log(`RED ${name}: ${String(error.message).split('\n')[0]}`); } };
  const look = async (page, name) => {
    const shot = await page.screenshot();
    if (SHOTS !== null) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, `${name}.png`), shot); }
    const text = await page.evaluate(() => [...document.querySelectorAll('p.fixed')].map((p) => p.textContent).concat(document.body.textContent).join('\n'));
    const cycle = /CYCLICAL OMEGA · CYCLE (-?\d+)(?: · LINE (-?\d+))?/.exec(text), time = /TIME (\d+):(\d+)/.exec(text);
    return { at: everybody(), cycle: cycle === null ? null : Number(cycle[1]), line: cycle?.[2] === undefined ? null : Number(cycle[2]), seconds: time === null ? null : Number(time[1]) * 60 + Number(time[2]), top: text.split('\n').find((one) => /^(NO SCALE\. |OUT OF THE CENTRAL|THIS UNIVERSE FROM)/.test(one)) ?? null, silent: text.includes('· NO SCALE') && text.includes('TIME — · AGE —') && !/SKY |LIGHTS AT|1 S = /.test(text), bytes: shot.length };
  };
  const open = async (search) => {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
    await context.addInitScript("localStorage.setItem('debaser.site.backdrop.v3', 'cyclical'); localStorage.setItem('debaser.site.backdrop.cyclical.v1', JSON.stringify({ _d: 4, minutes: 10, detail: 'high', cell: 4, colours: 'true' }));");
    await context.route(/supabase\.co|api\.debaser\.site/, (route) => route.abort());
    const page = await context.newPage();
    page.on('pageerror', (error) => errors.push(`${search}: ${error}`));
    await page.goto(`${BASE}/forum${search}`, { waitUntil: 'load', timeout: 120_000 });
    await page.waitForSelector('.backdrop-canvas', { timeout: 60_000 });
    await page.waitForFunction(() => document.documentElement.getAttribute('data-gate') !== 'up', null, { timeout: 30_000 }).catch(() => {});
    await page.evaluate(() => document.documentElement.setAttribute('data-site-hidden', 'on'));
    await page.mouse.move(900, 400);
    await sleep(6000);
    return { context, page };
  };
  /** How far the middle of what is black stands from the middle of the picture, in dots of the screen (from one's own canvas's place on the page, the corner's box and the bar left out). */
  const ballAt = (page) => page.screenshot().then((shot) => page.evaluate(async (url) => {
    const image = await createImageBitmap(await (await fetch(url)).blob()), pen = new OffscreenCanvas(image.width, image.height).getContext('2d'), [x0, y0, x1, y1] = [0, 90, 1430, 600];
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, image.width, image.height);
    let [x, y, many] = [0, 0, 0];
    for (let b = y0; b < y1; b += 4) for (let a = x0; a < x1; a += 4) { const k = (b * image.width + a) * 4; if (data[k] + data[k + 1] + data[k + 2] === 0) { x += a; y += b; many += 1; } }
    return { many, x: x / many - 800, y: y / many };
  }, `data:image/png;base64,${shot.toString('base64')}`));
  const rolls = async (page, by, times) => { for (let k = 0; k < times; k += 1) { await page.mouse.wheel(0, by); await sleep(220); } };
  const one = async () => { const { context, page } = await open(''); const seen = await look(page, 'everybody'); await context.close(); return seen; };
  const above = async () => {
    const { context, page } = await open('?through=1'), seen = [await look(page, 'a-black')];
    // (One more look at the black, to see that its hour stands.)
    await sleep(3000);
    seen.push(await look(page, 'b-black-still'));
    await rolls(page, 120, 11);
    await sleep(1500);
    seen.push(await look(page, 'c-round'));
    await rolls(page, 120, 9);
    await sleep(1500);
    seen.push({ ...(await look(page, 'd-ball')), ball: await ballAt(page) });
    await rolls(page, 120, 8);
    await sleep(4000);
    seen.push(await look(page, 'e-past'));
    await sleep(5000);
    seen.push(await look(page, 'f-later'));
    await page.keyboard.press('w');
    await sleep(5000);
    seen.push(await look(page, 'g-home'));
    await context.close();
    return seen;
  };
  const below = async () => { const { context, page } = await open('?through=-1'), seen = [await look(page, 'h-below-black')]; await rolls(page, -120, 1); await sleep(6000); seen.push(await look(page, 'i-below')); await context.close(); return seen; };
  const [none, up, down] = await Promise.all([one(), above(), below()]);
  const [black, still, round, ball, past, later, home] = up;
  claim('1 without the address', () => { assert.ok(none.cycle !== null, 'the corner names no universe'); assert.equal(none.line, null); assert.equal(none.top, null, `the top line says: ${none.top}`); return `CYCLE ${none.cycle}, no line`; });
  claim('2 in the black', () => { for (const at of [black, still]) { assert.equal(at.line, 1); assert.ok(at.top?.startsWith('NO SCALE') && at.top.includes('ROLL OUT'), `the top line says: ${at.top}`); assert.equal(at.seconds, null, `the corner gives an hour: second ${at.seconds}`); assert.ok(at.silent, 'the corner measures something'); } return black.top; });
  claim('3 out of it', () => {
    for (const at of [round, ball]) assert.ok(at.top?.includes('OUT OF THE CENTRAL BLACK HOLE'), `the top line says: ${at.top}`);
    assert.ok(past.top?.includes('OTHER SUNS') && past.line === 1, `the top line says: ${past.top}`);
    assert.ok(round.seconds <= ball.seconds && ball.seconds <= past.seconds && past.seconds < 60, `seconds ${[round, ball, past].map((a) => a.seconds)}`);
    const went = later.seconds - past.seconds;
    assert.ok(went >= 3 && went <= 15, `in some 5 seconds its hour went on by ${went}`);
    assert.ok(ball.ball.many > 300 && Math.abs(ball.ball.x) < 60, `the ball (${ball.ball.many} cells) stands ${ball.ball.x.toFixed(0)} dots to the side`);
    return `the ball ${ball.ball.x.toFixed(0)} dots aside; seconds ${[round, ball, past, later].map((a) => a.seconds).join(', ')}; ${past.top}`;
  });
  claim('4 home by W', () => { assert.equal(home.line, null, `the corner says LINE ${home.line}`); assert.equal(home.top, null, `the top line says: ${home.top}`); const off = Math.abs(home.seconds - home.at); // (From second 510 on everybody's universe is past its end, and the corner gives no time.)
    if (home.at > 512 && home.at < 598) { assert.equal(home.seconds, null, `it is second ${home.seconds}, where everybody has none`); return 'no time, as for everybody at the end'; }
    assert.ok(off < 5 || off > 595 || (home.at >= 505 && home.seconds === null), `it is second ${home.seconds}, for everybody ${home.at.toFixed(0)}`); return `second ${home.seconds}, as for everybody`; });
  claim('5 the line below', () => { assert.ok(down[0].line === -1 && down[0].top?.includes('ROLL IN: INTO A BLACK HOLE'), `the top line says: ${down[0].top}`); assert.ok(down[1].top?.includes('THE LAST GALAXY') && down[1].seconds > 2 && down[1].seconds < 60, `second ${down[1].seconds}, ${down[1].top}`); return down[1].top; });
  claim('6 no error', () => { assert.deepEqual(errors, []); return 'the page threw nothing'; });
  await browser.close();
  console.log(red ? 'RED' : 'GREEN');
  process.exit(red ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
