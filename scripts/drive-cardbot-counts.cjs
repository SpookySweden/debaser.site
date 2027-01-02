/*
 * CARDBOT's counted games in LIVE (SPEC-cardbot.md, "The counted games"), in a real browser on the mock site: made-up counts
 * (fixtures/counts-sample.json) and a made-up log, its folder in the browser's private file system (as drive-cardbot-match.cjs).
 *
 *   1. the opening hand is offered: KEEP OR THROW stands first, each card with its word, points and how often others kept it,
 *      against this opponent's class, with whose games they are; a card swapped away is not asked about again;
 *   2. the choice goes in: the part is gone;
 *   3. nothing is guessed before the opponent shows a card; then PROBABLY names the deck that fits, with cards not seen yet;
 *   4. the match over: no guess; 5. no deck picked: it says where to pick one; a match in another format: no figures;
 *   6. nothing asked of the site says a card, a deck or a class; no sideways scroll at 390 wide. Pictures for the eye.
 *   node Temp/run-mock-drive.cjs scripts/drive-cardbot-counts.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const { findChrome } = require('./browser.cjs');

const args = process.argv.slice(2);
const BASE = (args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3362').replace(/\/$/, '');
const SHOTS = path.join(__dirname, '..', 'Temp', 'shots');
const HUNTER = 'AAECAR8GxwPJBLsFmQfZB/gIDI0B2AGoArUDhwSSBe0G6wfbCe0JgQr+DAAA';
const ok = (value, what) => {
  assert.ok(value, what);
  console.log(`  ok  ${what}`);
};

const P = (msg) => `D 12:00:00.0000000 GameState.DebugPrintPower() - ${msg}`;
const G = (msg) => `D 12:00:00.0000000 GameState.DebugPrintGame() - ${msg}`;
const hidden = (id, zone = 'HAND') => `[entityName=UNKNOWN ENTITY [cardType=INVALID] id=${id} zone=${zone} zonePos=1 cardId= player=2]`;
const block = (type, entity, lines) => [P(`BLOCK_START BlockType=${type} Entity=${entity} EffectCardId=System.Collections.Generic.List\`1[System.String] EffectIndex=0 Target=0 SubOption=-1 `), ...lines.map((l) => P(`    ${l}`)), P('BLOCK_END')];
const turn = (n, yours) => [P(`TAG_CHANGE Entity=GameEntity tag=TURN value=${n} `), P(`TAG_CHANGE Entity=You#0001 tag=CURRENT_PLAYER value=${yours ? 1 : 0} `), P(`TAG_CHANGE Entity=Opponent#0002 tag=CURRENT_PLAYER value=${yours ? 0 : 1} `)];
const theyPlay = (id, card) => block('PLAY', hidden(id), [`SHOW_ENTITY - Updating Entity=${hidden(id)} CardID=${card}`, '    tag=CARDTYPE value=MINION', '    tag=ZONE value=PLAY']);

/** A match up to your choice: Leper Gnome, Arcane Shot and Kill Command offered, a Priest across, you go first. */
function offered(format) {
  const out = [P('CREATE_GAME'), P('    GameEntity EntityID=1'), P('        tag=ZONE value=PLAY')];
  for (const [entity, player, hero] of [[2, 1, 64], [3, 2, 66]]) out.push(P(`    Player EntityID=${entity} PlayerID=${player} GameAccountId=[hi=1 lo=${player}]`), P(`        tag=HERO_ENTITY value=${hero}`), P('        tag=MAXHANDSIZE value=10'));
  for (let id = 4; id <= 63; id += 1) out.push(P(`FULL_ENTITY - Creating ID=${id} CardID=`), P('    tag=ZONE value=DECK'), P(`    tag=CONTROLLER value=${id <= 33 ? 1 : 2}`));
  for (const [id, card, owner] of [[64, 'HERO_05', 1], [66, 'HERO_09', 2]]) out.push(P(`FULL_ENTITY - Creating ID=${id} CardID=${card}`), P(`    tag=CONTROLLER value=${owner}`), P('    tag=CARDTYPE value=HERO'), P(`    tag=CLASS value=${owner === 1 ? 'HUNTER' : 'PRIEST'}`), P('    tag=ZONE value=PLAY'));
  out.push(
    G('GameType=GT_RANKED'),
    G(`FormatType=${format}`),
    G('PlayerID=1, PlayerName=You#0001'),
    G('PlayerID=2, PlayerName=Opponent#0002'),
    ...block('TRIGGER', 'GameEntity', [
      'TAG_CHANGE Entity=2 tag=FIRST_PLAYER value=1 ',
      'TAG_CHANGE Entity=GameEntity tag=TURN value=1 ',
      ...[[4, 'EX1_029'], [5, 'DS1_185'], [6, 'EX1_539']].flatMap(([id, card]) => [`SHOW_ENTITY - Updating Entity=${id} CardID=${card}`, '    tag=ZONE value=HAND']),
      ...[34, 35, 36, 37].map((id) => `TAG_CHANGE Entity=${id} tag=ZONE value=HAND `),
    ]),
    P('TAG_CHANGE Entity=GameEntity tag=STEP value=BEGIN_MULLIGAN '),
    P('TAG_CHANGE Entity=You#0001 tag=MULLIGAN_STATE value=INPUT '),
    P('TAG_CHANGE Entity=Opponent#0002 tag=MULLIGAN_STATE value=INPUT '),
  );
  return out;
}
const chosen = [
  P('TAG_CHANGE Entity=You#0001 tag=MULLIGAN_STATE value=DEALING '),
  P('TAG_CHANGE Entity=5 tag=ZONE value=DECK '),
  P('SHOW_ENTITY - Updating Entity=7 CardID=NEW1_031'),
  P('    tag=ZONE value=HAND'),
  P('TAG_CHANGE Entity=You#0001 tag=MULLIGAN_STATE value=DONE '),
  P('TAG_CHANGE Entity=Opponent#0002 tag=MULLIGAN_STATE value=DONE '),
  P('TAG_CHANGE Entity=GameEntity tag=STEP value=MAIN_READY '),
  ...turn(1, true),
];
const played = [...turn(2, false), ...theyPlay(34, 'CORE_SW_441'), ...turn(4, false), ...theyPlay(35, 'CORE_EX1_193'), ...turn(5, true)];
const over = [P('TAG_CHANGE Entity=Opponent#0002 tag=PLAYSTATE value=LOST '), P('TAG_CHANGE Entity=You#0001 tag=PLAYSTATE value=WON '), P('TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE ')];

const two = (n) => String(n).padStart(2, '0');
const launchName = (d) => `Hearthstone_${d.getFullYear()}_${two(d.getMonth() + 1)}_${two(d.getDate())}_${two(d.getHours())}_${two(d.getMinutes())}_${two(d.getSeconds())}`;
const append = (page, folder, lines) =>
  page.evaluate(
    async ([name, text]) => {
      const root = await navigator.storage.getDirectory();
      const dir = await (await root.getDirectoryHandle('picked', { create: true })).getDirectoryHandle(name, { create: true });
      const handle = await dir.getFileHandle('Power.log', { create: true });
      const { size } = await handle.getFile();
      const writing = await handle.createWritable({ keepExistingData: true });
      await writing.seek(size);
      await writing.write(text);
      await writing.close();
    },
    [folder, `${lines.join('\r\n')}\r\n`],
  );

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
  const problems = [];
  const asked = [];
  /** CARDBOT's LIVE with a made-up folder connected; `code`: the deck picked, or none. */
  const live = async (code) => {
    const context = await browser.newContext({ viewport: { width: 1000, height: 1100 } });
    await context.addInitScript((deck) => {
      localStorage.setItem('debaser.tour.v2', 'skipped');
      if (deck) localStorage.setItem('debaser.cardbot.playing.v1', JSON.stringify({ code: deck, name: 'TEST HUNTER' }));
      window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('picked', { create: true });
    }, code);
    const page = await context.newPage();
    page.on('pageerror', (error) => problems.push(String(error).slice(0, 200)));
    page.on('request', (request) => asked.push(request.url()));
    await page.goto(`${BASE}/cardbot`, { waitUntil: 'domcontentloaded', timeout: 180_000 });
    // Pressed until it answers: the page's words come before its keys work.
    for (let tries = 0; tries < 60 && (await page.locator('[data-cardbot-live]').count()) === 0; tries += 1) {
      await page.locator('[data-cardbot-tab="live"]').click({ timeout: 120_000 });
      await page.waitForTimeout(1000);
    }
    await page.locator('[data-cardbot-key="CONNECT LOGS FOLDER"]').click({ timeout: 60_000 });
    return { page, folder: launchName(new Date(Date.now() - 10 * 60_000)), close: () => context.close() };
  };
  try {
    const one = await live(HUNTER);
    const { page, folder } = one;
    await append(page, folder, offered('FT_STANDARD'));
    const keep = page.locator('[data-cardbot-keep="MADE UP HUNTER"]');
    await keep.locator('[data-cardbot-advice]').first().waitFor({ timeout: 60_000 });
    const rows = await keep.locator('[data-cardbot-advice]').evaluateAll((all) => all.map((row) => [row.getAttribute('data-cardbot-advice'), row.getAttribute('data-card-id'), row.innerText.replace(/\s+/g, ' ').trim()]));
    assert.deepEqual(rows.map((row) => row.slice(0, 2)), [['KEEP', 'EX1_029'], ['THROW', 'DS1_185'], ['EITHER', 'EX1_539']]);
    ok(/^KEEP Leper Gnome \+\d+\.\d KEPT 90 %$/.test(rows[0][2]) && /^THROW Arcane Shot -\d+\.\d KEPT 30 %$/.test(rows[1][2]), `1 each card: ${rows.map((row) => row[2]).join(' | ')}`);
    const words = await keep.innerText();
    ok(/AGAINST PRIEST/.test(words) && /THIS DECK WINS 56\.0 % OF ITS GAMES, 48\.0 % AGAINST PRIEST, 58\.0 % GOING FIRST\./.test(words) && /COUNTED BY FIRESTONE/.test(words) && /30 OF YOUR 30 CARDS/.test(words) && /^PRIEST: NO CARD OF THEIRS SEEN YET$/.test((await page.locator('[data-cardbot-guess-line]').innerText()).trim()), '1 against this class, as this deck, and whose games they are');
    ok(await page.evaluate(() => document.querySelector('[data-cardbot-keep]').compareDocumentPosition(document.querySelector('[data-cardbot-your-deck]')) === Node.DOCUMENT_POSITION_FOLLOWING), '1 it stands before the deck');
    ok((await page.locator('[data-cardbot-probably]').count()) === 0, '3 nothing guessed before they show a card');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(SHOTS, 'cardbot-keep.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), '6 no sideways scroll at 390 wide');
    await page.screenshot({ path: path.join(SHOTS, 'cardbot-keep-phone.png') });
    await page.setViewportSize({ width: 1000, height: 1100 });

    await append(page, folder, chosen);
    await page.locator('[data-cardbot-keep]').waitFor({ state: 'detached', timeout: 30_000 });
    ok(true, '2 the choice in: the part is gone');
    await append(page, folder, played);
    const probably = page.locator('[data-cardbot-probably="MADE UP PRIEST"]');
    await probably.waitFor({ timeout: 30_000 });
    const guess = await probably.innerText();
    const line = (await page.locator('[data-cardbot-guess-line]').innerText()).trim();
    ok(/^PRIEST: PROBABLY MADE UP PRIEST: 9\d %$/.test(line) && !/100 %/.test(guess) && (await page.locator('[data-cardbot-guess-line]').boundingBox()).y < (await page.locator('[data-cardbot-your-deck]').boundingBox()).y, `3 at a glance, above the lists: ${line}`);
    const coming = await probably.locator('[data-cardbot-to-come]').evaluateAll((all) => all.map((row) => row.getAttribute('data-cardbot-to-come')));
    ok(/PROBABLY MADE UP PRIEST: \d+ %/.test(guess) && /A GUESS FROM THEIR CARDS SO FAR/.test(guess) && coming.length === 5 && coming[0] === 'Sister Svalna' && !coming.includes('Psychic Conjurer'), `3 ${guess.split('\n')[0]}; not seen yet: ${coming.join(', ')}`);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(SHOTS, 'cardbot-probably.png') });
    await append(page, folder, over);
    await page.locator('[data-cardbot-match="over"]').waitFor({ timeout: 30_000 });
    ok((await page.locator('[data-cardbot-probably]').count()) === 0, '4 the match over: no guess');
    await one.close();

    const none = await live(null);
    await append(none.page, none.folder, offered('FT_STANDARD'));
    await none.page.locator('[data-cardbot-keep]').waitFor({ timeout: 60_000 });
    ok(/PICK THE DECK YOU ARE PLAYING IN DECKS/.test(await none.page.locator('[data-cardbot-keep]').innerText()), '5 no deck picked: where to pick one');
    await none.close();
    const wild = await live(HUNTER);
    await append(wild.page, wild.folder, [...offered('FT_WILD'), ...chosen.slice(0, 0)]);
    await wild.page.locator('[data-cardbot-keep]').waitFor({ timeout: 60_000 });
    await wild.page.waitForTimeout(1500);
    ok(/NO COUNTED GAMES FOR THIS FORMAT/.test(await wild.page.locator('[data-cardbot-keep]').innerText()) && (await wild.page.locator('[data-cardbot-advice]').count()) === 0, '5 another format: no figures');
    await wild.close();

    const own = asked.filter((url) => url.startsWith(BASE));
    ok(!own.some((url) => /EX1_|DS1_|HUNTER|PRIEST|AAEC/i.test(decodeURIComponent(url)) && !/_next|\.js/.test(url)), '6 nothing asked of the site names a card, a deck or a class');
    ok(problems.length === 0, `no page error (${problems.join(' | ')})`);
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
