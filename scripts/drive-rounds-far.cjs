#!/usr/bin/env node
/**
 * ROUNDS between two browser pages over a real direct line, made slow and lossy on purpose (60 to 90 ms each way, 5 in 100
 * packets lost). Both play with real keys; in the end both must show the same game. At GitHub:
 *   node scripts/fleet.cjs rounds --os windows --keep Temp/shots/rounds -- "node Temp/run-mock-drive.cjs scripts/drive-rounds-far.cjs"
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const at = process.argv.indexOf('--base');
if (at < 0) { console.error('drive-rounds-far: run it as `node Temp/run-mock-drive.cjs scripts/drive-rounds-far.cjs`'); process.exit(2); }
const BASE = process.argv[at + 1];
const OUT = 'Temp/shots/rounds';
setTimeout(() => { console.error('drive-rounds-far: stopped at its 4-minute limit'); process.exit(3); }, 4 * 60_000).unref();

(async () => {
  mkdirSync(OUT, { recursive: true });
  const wrong = [];
  const ask = (what, holds) => { if (!holds) wrong.push(what); console.log(`${holds ? 'ok   ' : 'WRONG'} ${what}`); };
  const browser = await chromium.launch({ executablePath: findChrome() });
  const context = await browser.newContext({ viewport: { width: 960, height: 540 } });
  await context.addInitScript(() => {
    const { send } = RTCDataChannel.prototype;
    RTCDataChannel.prototype.send = function late(data) {
      if (Math.random() < 0.05) return;
      setTimeout(() => { if (this.readyState === 'open') send.call(this, data); }, 60 + Math.random() * 30);
    };
  });
  const pages = [];
  const open = async (side, address) => {
    const page = await context.newPage();
    page.on('pageerror', (error) => wrong.push(`page error, side ${side}: ${error}`));
    await page.goto(address, { timeout: 120_000 });
    pages.push(page);
  };
  // The first one presses the button and sends the link; the second one opens it.
  // (Plain shapes: two looks at once are too much for a computer without a graphics card.)
  await open(0, `${BASE}/arcade/rounds?plain`);
  await pages[0].waitForFunction(() => globalThis.ROUNDS, null, { timeout: 60_000 });
  await pages[0].click('#online');
  const link = await pages[0].inputValue('#link');
  await pages[0].fill('#who input', 'ANNA');
  ask(`a link to send: ${link.replace(/[0-9a-f]{28}$/, '...')}`, /\/arcade\/rounds\?meet=[0-9a-f]{32}$/.test(link));
  await pages[0].screenshot({ path: `${OUT}/far-link.png` });
  await open(1, `${link}&plain`);
  await Promise.all(pages.map((page) => page.waitForFunction(() => globalThis.ROUNDS?.far, null, { timeout: 60_000 })));
  ask('they found each other', true);
  await pages[1].fill('#who input', '  BOB<b>\u0007 and a very long name');
  await pages[1].keyboard.press('Enter');
  const state = (page) => page.evaluate(() => {
    const { game, look } = globalThis.ROUNDS;
    const seen = look();
    return { map: seen.map, parted: game.parted_at(), again: game.replayed(), says: document.getElementById('says').textContent, picking: seen.picker, players: [0, 1].map((i) => [...seen.player(i).slice(0, 5)].map((n) => Math.round(n * 100) / 100)), score: [...document.querySelectorAll('#score span')].map((one) => one.getAttribute('aria-label') ?? [...one.children].map((card) => card.dataset.name).join(', ')).join(' ') };
  });
  // Each chooses a card on their own side.
  for (const page of pages) {
    await page.waitForTimeout(1800);
    await page.keyboard.press('Space', { delay: 60 });
  }
  await pages[0].waitForTimeout(3500);
  const before = await Promise.all(pages.map(state));
  ask(`both are on the same map: ${before.map((s) => s.map)}`, before[0].map === before[1].map);

  const names = (page) => page.evaluate(() => [...document.querySelectorAll('.name')].map((one) => one.textContent));
  await pages[0].waitForTimeout(1500);
  const heads = await Promise.all(pages.map(names));
  ask(`each reads both names over the heads: ${JSON.stringify(heads)}`, heads.every((one) => one[0] === 'ANNA' && one[1] === 'BOB<b> and a'));
  await pages[0].screenshot({ path: `${OUT}/far-names.png` });
  ask(`both have chosen: ${before.map((s) => s.score)}`, before.every((s) => s.picking === -1) && before[0].score === before[1].score);

  // Six seconds of both running, jumping, shooting and blocking at once.
  const play = async (page, keys) => {
    for (const key of keys) {
      await page.keyboard.down(key);
      await page.keyboard.press('Space', { delay: 120 });
      await page.mouse.click(300 + Math.random() * 400, 200);
      await page.waitForTimeout(180);
      await page.keyboard.up(key);
      if (key === 's') await page.mouse.click(400, 200, { button: 'right' });
    }
  };
  const moves = ['d', 'a', 'd', 's', 'a', 'd', 'a', 's', 'd', 'a', 'd', 'a'];
  await Promise.all([play(pages[0], moves), play(pages[1], [...moves].reverse())]);
  await pages[0].screenshot({ path: `${OUT}/far-0.png` });
  await pages[0].waitForTimeout(6000);
  const after = await Promise.all(pages.map(state));
  console.log(JSON.stringify(after, null, 1));
  ask('neither says the games have parted', after.every((s) => s.parted === -1));
  ask(`frames were played again: ${after.map((s) => s.again)}`, after.every((s) => s.again > 0));
  ask('both show the same players and score', JSON.stringify([after[0].players, after[0].score]) === JSON.stringify([after[1].players, after[1].score]));
  ask('somebody has moved', JSON.stringify(before[0].players) !== JSON.stringify(after[0].players));

  await pages[1].close();
  await pages[0].waitForTimeout(3000);
  const left = await state(pages[0]);
  ask(`the other one is told: "${left.says}"`, /LEFT|WAITING/.test(left.says));
  await browser.close();
  if (wrong.length) { console.error(`drive-rounds-far: ${wrong.length} WRONG\n${wrong.join('\n')}`); process.exit(1); }
  console.log('drive-rounds-far: all as it should be');
})().catch((error) => { console.error(error); process.exit(1); });
