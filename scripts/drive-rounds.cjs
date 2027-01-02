#!/usr/bin/env node
/**
 * ROUNDS in a real browser, with real keys: it loads, stands, runs, jumps, and jumps higher
 * when held. At GitHub:
 *   node scripts/fleet.cjs rounds --os windows --keep Temp/shots/rounds -- "node Temp/run-mock-drive.cjs scripts/drive-rounds.cjs"
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
if (at < 0) { console.error('drive-rounds: run it as `node Temp/run-mock-drive.cjs scripts/drive-rounds.cjs`'); process.exit(2); }
const BASE = process.argv[at + 1];
const OUT = 'Temp/shots/rounds';
setTimeout(() => { console.error('drive-rounds: stopped at its 4-minute limit'); process.exit(3); }, 4 * 60_000).unref();

(async () => {
  mkdirSync(OUT, { recursive: true });
  const wrong = [];
  const ask = (what, holds) => { if (!holds) wrong.push(what); console.log(`${holds ? 'ok   ' : 'WRONG'} ${what}`); };
  const browser = await chromium.launch({ executablePath: findChrome() });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', (error) => wrong.push(`page error: ${error}`));
  page.on('response', (answer) => { if (answer.status() >= 400) wrong.push(`${answer.status()} ${answer.url()}`); });
  const loaded = await page.goto(`${BASE}/arcade/rounds`, { timeout: 120_000 });
  ask('search engines are told to stay out', /noindex/.test(loaded.headers()['x-robots-tag'] ?? ''));
  await page.waitForFunction(() => globalThis.ROUNDS, null, { timeout: 30_000 });
  await page.evaluate(() => {
    const { look: seen } = globalThis.ROUNDS;
    globalThis.body = () => { const s = seen().player(); return { up: s[0], x: s[1], y: s[2], health: s[4] }; };
    // The highest and the furthest it gets, looked at on every frame.
    globalThis.highest = -99;
    const look = () => { globalThis.highest = Math.max(globalThis.highest, globalThis.body().y); requestAnimationFrame(look); };
    look();
  });
  const body = () => page.evaluate(() => globalThis.body());
  await page.waitForTimeout(1500);
  const stood = await body();
  ask(`it stands: ${JSON.stringify(stood)}`, stood.up === 1 && stood.health === 100);
  await page.screenshot({ path: `${OUT}/1-stands.png` });

  await page.keyboard.down('d');
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${OUT}/2-runs.png` });
  await page.keyboard.up('d');
  const ran = await body();
  ask(`D runs to the right: ${stood.x.toFixed(2)} to ${ran.x.toFixed(2)}`, ran.x > stood.x + 0.5);

  /** How high a jump goes from where it stands now. */
  const jump = async (hold) => {
    await page.keyboard.press('r');
    await page.waitForTimeout(1200);
    const from = (await body()).y;
    await page.evaluate(() => { globalThis.highest = -99; });
    await page.keyboard.press('Space', { delay: hold });
    await page.waitForTimeout(1000);
    return (await page.evaluate(() => globalThis.highest)) - from;
  };
  const [tap, held] = [await jump(0), await jump(600)];
  ask(`a tap jumps ${tap.toFixed(2)}, held ${held.toFixed(2)}`, tap > 2.8 && held > 5 && held < 6.2 && held > tap + 1);

  await page.keyboard.press('n');
  await page.waitForTimeout(600);
  ask('N goes to the next map', (await page.evaluate(() => globalThis.ROUNDS.look().map)) === 1);
  await page.screenshot({ path: `${OUT}/3-next-map.png` });

  await browser.close();
  if (wrong.length) { console.error(`drive-rounds: ${wrong.length} WRONG\n${wrong.join('\n')}`); process.exit(1); }
  console.log('drive-rounds: all as it should be');
})().catch((error) => { console.error(error); process.exit(1); });
