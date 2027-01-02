#!/usr/bin/env node
/**
 * A whole game of ROUNDS by the link, from the first card to five rounds, between two browsers that share nothing but the
 * address: two players who aim and shoot with real keys and a real mouse. On the real site, where the message service is:
 *   node scripts/drive-rounds-whole.cjs --base https://debaser.site
 * One side alone, for two computers that agreed on a name (32 characters, 0-9 a-f); side 0 calls, side 1 opens the link:
 *   node scripts/drive-rounds-whole.cjs --base https://debaser.site --side 0 --meet <name>
 * On a test server, which has no message service, as two pages of one browser:
 *   node scripts/fleet.cjs rounds --os windows -- "node Temp/run-mock-drive.cjs scripts/drive-rounds-whole.cjs --together"
 */
const { chromium } = require('playwright-core');
const { mkdirSync } = require('node:fs');
const { findChrome } = require('./browser.cjs');

const option = (name) => { const at = process.argv.indexOf(name); return at < 0 ? undefined : process.argv[at + 1]; };
const BASE = option('--base');
if (!BASE) { console.error('drive-rounds-whole: say which site, --base <address>'); process.exit(2); }
const SIDE = option('--side');
const NAME = option('--meet');
if ((SIDE === undefined) !== (NAME === undefined)) { console.error('drive-rounds-whole: --side and --meet go together'); process.exit(2); }
const OUT = 'Temp/shots/rounds';
const MINUTES = 7;
setTimeout(() => { console.error(`drive-rounds-whole: stopped at its ${MINUTES}-minute limit`); process.exit(3); }, MINUTES * 60_000).unref();

/** What one side sees, and how its line runs. */
const state = (page) => page.evaluate(() => {
  const { game, look } = globalThis.ROUNDS;
  const seen = look();
  return { map: seen.map, winner: seen.winner, picker: seen.picker, parted: game.parted_at(), again: game.replayed(), players: [0, 1].map((i) => [...seen.player(i).slice(0, 5)]), score: [...document.querySelectorAll('#score span')].map((one) => one.getAttribute('aria-label') ?? [...one.children].map((card) => card.dataset.name).join(', ')).join(' '), says: document.getElementById('says').textContent };
});

/** Plays one side until somebody has won, or the line breaks. */
async function play(page, side) {
  const rounds = [];
  let held = null;
  let shown = '';
  for (let turn = 0; ; turn += 1) {
    const now = await state(page);
    if (now.score !== shown) { shown = now.score; rounds.push(now.score.replace(/\s+/g, ' ')); if (side === 0 || SIDE) console.log(`      ${rounds.at(-1)}`); }
    if (now.winner >= 0 || now.parted >= 0 || /LEFT|BROKE|AGREE/.test(now.says)) { if (held) await page.keyboard.up(held); return { ...now, rounds }; }
    if (now.picker === side) { await page.waitForTimeout(700); await page.keyboard.press('Space', { delay: 90 }); await page.waitForTimeout(500); continue; }
    if (now.picker >= 0) { await page.waitForTimeout(200); continue; }
    const [me, other] = [now.players[side], now.players[1 - side]];
    const [dx, dy] = [other[1] - me[1], other[2] - me[2]];
    const angle = Math.atan2(dy + Math.abs(dx) * 0.19, dx);
    // The mouse: a step from the body towards where to aim, in the page's own pixels (the map is 71.1 by 40 wide and high).
    const { width, height } = page.viewportSize(), unit = Math.min(width / 71.1, height / 40);
    await page.mouse.move(width / 2 + (me[1] + 4 * Math.cos(angle)) * unit, height / 2 - (me[2] + 4 * Math.sin(angle)) * unit);
    const way = Math.abs(dx) > 9 ? (dx > 0 ? 'd' : 'a') : (turn % 16 < 8 ? 'a' : 'd');
    if (way !== held) { if (held) await page.keyboard.up(held); await page.keyboard.down(way); held = way; }
    if (turn % 4 === 0) await page.keyboard.press('Space', { delay: 100 });
    await page.mouse.down(); await page.waitForTimeout(50); await page.mouse.up();
    if (turn % 9 === 4) await page.mouse.click(...[width / 2 + me[1] * unit, height / 2 - me[2] * unit], { button: 'right' });
  }
}

(async () => {
  mkdirSync(OUT, { recursive: true });
  const wrong = [];
  const ask = (what, holds) => { if (!holds) wrong.push(what); console.log(`${holds ? 'ok   ' : 'WRONG'} ${what}`); };
  const browsers = [];
  const together = process.argv.includes('--together');
  let shared;
  /** Each side in a browser of its own, or in a page. */
  const open = async (side, address) => {
    if (!shared || !together) {
      const browser = await chromium.launch({ executablePath: findChrome(), args: ['--mute-audio'] });
      browsers.push(browser);
      shared = await browser.newContext({ viewport: { width: 960, height: 540 } });
    }
    const page = await shared.newPage();
    page.on('pageerror', (error) => wrong.push(`page error, side ${side}: ${error}`));
    await page.addInitScript(() => { const Line = globalThis.RTCPeerConnection; globalThis.RTCPeerConnection = class extends Line { constructor(...told) { super(...told); globalThis.theLine = this; } }; });
    await page.goto(address, { timeout: 60_000 });
    // (Who opens a link has no game to ask before the other side is there.)
    await page.waitForFunction(() => globalThis.ROUNDS, null, { timeout: SIDE ? 180_000 : 60_000 });
    return page;
  };
  /** By which way the two reached each other, and how long a message goes there and back. */
  const line = (page) => page.evaluate(async () => {
    const all = [...(await globalThis.theLine.getStats()).values()], pair = all.find((one) => one.type === 'candidate-pair' && one.nominated && one.state === 'succeeded');
    return pair ? `${all.find((one) => one.id === pair.localCandidateId)?.candidateType} to ${all.find((one) => one.id === pair.remoteCandidateId)?.candidateType}, ${Math.round(pair.currentRoundTripTime * 1000)} ms there and back` : 'no pair';
  });

  const pages = [];
  if (SIDE !== '1') {
    const page = await open(0, `${BASE}/arcade/rounds?plain`);
    if (NAME) await page.evaluate((name) => { crypto.getRandomValues = (list) => { for (let i = 0; i < list.length; i += 1) list[i] = Number.parseInt(name.slice(2 * i, 2 * i + 2), 16); return list; }; }, NAME);
    await page.click('#online');
    pages[0] = page;
  }
  if (SIDE !== '0') {
    const link = NAME ? `${BASE}/arcade/rounds?meet=${NAME}` : await pages[0].inputValue('#link');
    ask('the link names this site and a long random name', link.startsWith(`${BASE}/arcade/rounds?meet=`) && /=[0-9a-f]{32}$/.test(link));
    pages[1] = await open(1, `${link}&plain`);
  }
  const here = [0, 1].filter((side) => pages[side]);
  await Promise.all(here.map((side) => pages[side].waitForFunction(() => globalThis.ROUNDS?.far, null, { timeout: SIDE ? 180_000 : 45_000 })));
  ask(`they found each other: ${await line(pages[here[0]])}`, true);
  await pages[here[0]].screenshot({ path: `${OUT}/whole-begins.png` });

  const began = Date.now();
  const ends = await Promise.all(here.map((side) => play(pages[side], side)));
  await pages[here[0]].screenshot({ path: `${OUT}/whole-ends.png` });
  console.log(`      ${Math.round((Date.now() - began) / 1000)} s of play; frames played again: ${ends.map((end) => end.again).join(', ')}; the line at the end: ${await line(pages[here[0]]).catch(() => 'closed')}`);
  ask(`a whole game to its end: ${ends.map((end) => end.says || end.winner).join(' / ')}`, ends.every((end) => end.winner >= 0));
  ask('the two games never parted', ends.every((end) => end.parted === -1));
  if (ends.length === 2) ask(`both saw the same game: ${ends[0].rounds.length} scores`, ends[0].winner === ends[1].winner && ends[0].map === ends[1].map && ends[0].rounds.at(-1) === ends[1].rounds.at(-1));
  await Promise.all(browsers.map((browser) => browser.close()));
  if (wrong.length) { console.error(`drive-rounds-whole: ${wrong.length} WRONG\n${wrong.join('\n')}`); process.exit(1); }
  console.log('drive-rounds-whole: all as it should be');
})().catch((error) => { console.error(error); process.exit(1); });
