#!/usr/bin/env node
/**
 * ROUNDS in a frame, as the site shows it behind itself: this drive is the site. It hears what the game tells, makes it wait
 * and go on, sets what there is to set, and gets ESC and TAB, which the frame would otherwise keep. At GitHub:
 *   node scripts/fleet.cjs rounds --os windows -- "node Temp/run-mock-drive.cjs scripts/drive-rounds-framed.cjs"
 */
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
if (at < 0) { console.error('drive-rounds-framed: run it as `node Temp/run-mock-drive.cjs scripts/drive-rounds-framed.cjs`'); process.exit(2); }
const BASE = process.argv[at + 1];
setTimeout(() => { console.error('drive-rounds-framed: stopped at its 4-minute limit'); process.exit(3); }, 4 * 60_000).unref();

(async () => {
  const wrong = [];
  const ask = (what, holds) => { if (!holds) wrong.push(what); console.log(`${holds ? 'ok   ' : 'WRONG'} ${what}`); };
  const browser = await chromium.launch({ executablePath: findChrome(), args: ['--mute-audio'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  /** A page of our own origin with nothing in it but the frame. */
  const site = async (address) => {
    const page = await context.newPage();
    page.on('pageerror', (error) => wrong.push(`page error: ${error}`));
    await page.route('**/rounds-framed-test', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>frame</title><body style="margin:0"></body>' }));
    await page.goto(`${BASE}/rounds-framed-test`);
    await page.evaluate((src) => {
      globalThis.heard = [];
      globalThis.keysOfTheSite = [];
      addEventListener('message', ({ data }) => { if (data?.rounds) globalThis.heard.push(data); });
      addEventListener('keydown', (event) => globalThis.keysOfTheSite.push(event.code));
      const frame = Object.assign(document.createElement('iframe'), { src, id: 'game' });
      frame.style.cssText = 'border:0;width:100vw;height:100vh;display:block';
      document.body.append(frame);
    }, address);
    return page;
  };
  const heard = (page, what, many = 1) => page.waitForFunction(([name, n]) => globalThis.heard.filter((one) => one.rounds === name).length >= n, [what, many], { timeout: 60_000 }).then(() => page.evaluate((name) => globalThis.heard.filter((one) => one.rounds === name).at(-1), what));
  const say = (page, message) => page.evaluate((one) => document.getElementById('game').contentWindow.postMessage(one, location.origin), message);
  const game = (page) => page.frames().find((frame) => frame.url().includes('/arcade/rounds'));

  const page = await site(`${BASE}/arcade/rounds?frame=1&plain`);
  await heard(page, 'ready');
  const [first, list] = [await heard(page, 'state'), (await heard(page, 'settings')).settings];
  ask(`it says it is ready, and what there is to set: ${list.map((one) => `${one.id} ${one.kind}`).join(', ')}`, first.online === false && first.paused === false && list.length === 10 && list.every((one) => one.label && one.kind));
  await game(page).waitForFunction(() => globalThis.ROUNDS);

  await page.mouse.click(640, 690);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Tab');
  await page.keyboard.press('F11');
  await heard(page, 'key', 3);
  const keys = await page.evaluate(() => globalThis.heard.filter((one) => one.rounds === 'key').map((one) => one.key));
  ask(`ESC, TAB and F11 reach the site: ${keys}, and each once`, keys.join() === 'Escape,Tab,F11' && (await page.evaluate(() => globalThis.keysOfTheSite.length)) === 0);

  // Waiting: a player who is told to run stays where they are.
  const where = () => game(page).evaluate(() => globalThis.ROUNDS.look().player(0)[1]);
  await say(page, { game: 'cover' });
  ask('it says that it waits', (await heard(page, 'state', 2)).paused === true);
  const stood = await where();
  await page.keyboard.down('d');
  await page.waitForTimeout(900);
  ask(`nobody moves while it waits: ${stood} ${await where()}`, (await where()) === stood);
  ask(`it says PAUSED: ${await game(page).evaluate(() => document.getElementById('says').textContent)}`, (await game(page).evaluate(() => document.getElementById('says').textContent)) === 'PAUSED');
  await page.keyboard.up('d');
  await say(page, { game: 'play' });
  await heard(page, 'state', 3);
  await page.keyboard.down('d');
  await page.waitForTimeout(900);
  await page.keyboard.up('d');
  ask(`and it goes on: ${stood} to ${await where()}`, (await where()) > stood + 0.5);

  await say(page, { game: 'set', id: 'loud', value: 30 });
  await say(page, { game: 'set', id: 'sound' });
  await say(page, { game: 'set', id: 'name', value: 'ANNA' });
  const set = (await heard(page, 'settings', 4)).settings;
  const one = (id) => set.find((each) => each.id === id);
  ask(`what is set is set: ${one('loud').value} ${one('sound').on} ${one('name').value}`, one('loud').value === 30 && one('sound').on === false && one('name').value === 'ANNA');
  const map = () => game(page).evaluate(() => globalThis.ROUNDS.look().map);
  const was = await map();
  await say(page, { game: 'set', id: 'next' });
  await heard(page, 'settings', 5);
  ask(`NEXT MAP goes to the next: ${was} to ${await map()}`, (await map()) === was + 1);

  // Online nothing waits, whoever asks.
  await say(page, { game: 'set', id: 'online' });
  await heard(page, 'settings', 6);
  const link = await game(page).evaluate(() => document.getElementById('link').value);
  const other = await context.newPage();
  await other.goto(`${link}&plain`);
  await page.waitForFunction(() => globalThis.heard.some((one) => one.rounds === 'state' && one.online), null, { timeout: 60_000 });
  await say(page, { game: 'cover' });
  await page.waitForTimeout(500);
  ask('online it does not wait', (await page.evaluate(() => globalThis.heard.filter((one) => one.rounds === 'state').at(-1))).paused === false);
  await say(page, { game: 'bye' });
  await other.waitForFunction(() => /LEFT/.test(document.getElementById('says').textContent), null, { timeout: 20_000 }).then(() => ask('on BYE the other side is told', true), () => ask('on BYE the other side is told', false));
  await other.close();
  await page.close();

  // What it says when it can't start.
  await context.route('**/rounds.wasm*', (route) => route.fulfill({ status: 404, body: '' }));
  const without = await site(`${BASE}/arcade/rounds?frame=1&plain`);
  ask(`it says why it can't start: ${(await heard(without, 'cannot')).why}`, true);
  await context.unroute('**/rounds.wasm*');

  // By its own address nobody is told anything, and ESC and TAB are the browser's.
  const own = await context.newPage();
  await own.goto(`${BASE}/arcade/rounds?plain`);
  await own.waitForFunction(() => globalThis.ROUNDS);
  await own.evaluate(() => { globalThis.stopped = null; addEventListener('keydown', (event) => { globalThis.stopped = event.defaultPrevented; }); });
  await own.keyboard.press('Tab');
  ask('by its own address TAB is as it was', (await own.evaluate(() => globalThis.stopped)) === false);
  await browser.close();
  if (wrong.length) { console.error(`drive-rounds-framed: ${wrong.length} WRONG\n${wrong.join('\n')}`); process.exit(1); }
  console.log('drive-rounds-framed: all as it should be');
})().catch((error) => { console.error(error); process.exit(1); });
