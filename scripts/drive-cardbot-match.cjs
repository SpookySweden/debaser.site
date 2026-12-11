/*
 * CARDBOT LIVE, push 3 (SPEC-cardbot.md): the match itself, in a real browser against this folder's build (`next start` on
 * :3215, after a build), mock data, with the folder picker answered by a folder in the browser's private file system (as
 * scripts/drive-cardbot-live.cjs does), so no real folder and no real game is involved.
 *
 *   node scripts/drive-cardbot-match.cjs [--pictures <dir>]
 *
 * The log is made here, as the game writes it, with real card numbers so the page shows real names and card pictures: you
 * play the Hunter deck of deckstrings' own test code (picked in DECKS first), the opponent a Priest. By the middle of your
 * fifth turn their side has shown each kind LIVE lists: a start-of-game reveal, cards played, a copy of one of your cards
 * (and that copy played later, "created by"), a secret (unnamed, then named when it goes off), a discard, a card milled
 * from their deck, a card pulled from deck into play, a card taken from your hand, a card given to them (known in hand) and
 * a token summoned onto the board (folded). Then the match ends and LIVE says WON.
 *
 * Asserts: the match line (mode, format, turn, whose turn, the coin), the cards left and one chance (27 named in the deck
 * list less those drawn), the opponent's counts, every kind in the list in order, the summoned fold, the card pictures are
 * plain <img> from art.hearthstonejson.com, [ FLOAT ] opens the float with the same match in it, the result after the end,
 * and no console errors. Pictures: 1 in a match mid-turn, 2 the whole page (every kind), 3 a card pointed at, 4 FLOAT open
 * (when the browser opens it headless), 5 the match over.
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const sharp = require('sharp');
const { open, goto, capture, close, sleep } = require('./browser.cjs');

const PORT = 3215;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const args = process.argv.slice(2);
const PICTURES = args.includes('--pictures') ? args[args.indexOf('--pictures') + 1] : null;
/** deckstrings' own canonical test code: a Hunter deck (HERO_05), every card in app/lib/cardbot/fixtures/cards-sample.json. */
const HUNTER = 'AAECAR8GxwPJBLsFmQfZB/gIDI0B2AGoArUDhwSSBe0G6wfbCe0JgQr+DAAA';

/* ---------------------------------------------------------------- the log */

const P = (msg) => `D 12:00:00.0000000 GameState.DebugPrintPower() - ${msg}`;
const G = (msg) => `D 12:00:00.0000000 GameState.DebugPrintGame() - ${msg}`;
const hidden = (id, zone = 'HAND') => `[entityName=UNKNOWN ENTITY [cardType=INVALID] id=${id} zone=${zone} zonePos=1 cardId= player=2]`;
const block = (type, entity, lines) => [P(`BLOCK_START BlockType=${type} Entity=${entity} EffectCardId=System.Collections.Generic.List\`1[System.String] EffectIndex=0 Target=0 SubOption=-1 `), ...lines.map((l) => P(`    ${l}`)), P('BLOCK_END')];
const turn = (n, yours) => [P(`TAG_CHANGE Entity=GameEntity tag=TURN value=${n} `), P(`TAG_CHANGE Entity=You#0001 tag=CURRENT_PLAYER value=${yours ? 1 : 0} `), P(`TAG_CHANGE Entity=Opponent#0002 tag=CURRENT_PLAYER value=${yours ? 0 : 1} `)];
const youDraw = (id, card) => block('TRIGGER', '2', [`SHOW_ENTITY - Updating Entity=${id} CardID=${card}`, '    tag=ZONE value=HAND']);
const youPlay = (id, card) => block('PLAY', `[entityName=x id=${id} zone=HAND zonePos=1 cardId=${card} player=1]`, [`TAG_CHANGE Entity=${id} tag=ZONE value=PLAY `]);
const theyDraw = (id) => block('TRIGGER', '3', [`TAG_CHANGE Entity=${id} tag=ZONE value=HAND `]);
const theyPlay = (id, card, zone = 'PLAY', more = []) => block('PLAY', hidden(id), [`SHOW_ENTITY - Updating Entity=${hidden(id)} CardID=${card}`, `    tag=ZONE value=${zone}`, ...more]);

/** Up to the middle of your fifth turn. You are player 1 (entity 2, deck 4-33, hero 64), the opponent player 2 (3, 34-63, 66). */
function midMatch() {
  const out = [
    P('CREATE_GAME'),
    P('    GameEntity EntityID=1'),
    P('        tag=ZONE value=PLAY'),
    P('    Player EntityID=2 PlayerID=1 GameAccountId=[hi=1 lo=1]'),
    P('        tag=HERO_ENTITY value=64'),
    P('        tag=MAXHANDSIZE value=10'),
    P('    Player EntityID=3 PlayerID=2 GameAccountId=[hi=1 lo=2]'),
    P('        tag=HERO_ENTITY value=66'),
    P('        tag=MAXHANDSIZE value=10'),
  ];
  for (let id = 4; id <= 63; id += 1) out.push(P(`FULL_ENTITY - Creating ID=${id} CardID=`), P('    tag=ZONE value=DECK'), P(`    tag=CONTROLLER value=${id <= 33 ? 1 : 2}`));
  for (const [id, card, owner, type] of [
    [64, 'HERO_05', 1, 'HERO'],
    [65, 'HERO_05bp', 1, 'HERO_POWER'],
    [66, 'HERO_09', 2, 'HERO'],
    [67, 'HERO_09bp', 2, 'HERO_POWER'],
  ]) out.push(P(`FULL_ENTITY - Creating ID=${id} CardID=${card}`), P(`    tag=CONTROLLER value=${owner}`), P(`    tag=CARDTYPE value=${type}`), P('    tag=ZONE value=PLAY'));
  out.push(
    G('BuildNumber=999999'),
    G('GameType=GT_RANKED'),
    G('FormatType=FT_WILD'),
    G('PlayerID=1, PlayerName=You#0001'),
    G('PlayerID=2, PlayerName=UNKNOWN HUMAN PLAYER'),
    ...block('TRIGGER', 'GameEntity', [
      'TAG_CHANGE Entity=2 tag=FIRST_PLAYER value=1 ',
      'TAG_CHANGE Entity=GameEntity tag=TURN value=1 ',
      'SHOW_ENTITY - Updating Entity=4 CardID=EX1_029',
      '    tag=ZONE value=HAND',
      'SHOW_ENTITY - Updating Entity=5 CardID=DS1_185',
      '    tag=ZONE value=HAND',
      'SHOW_ENTITY - Updating Entity=6 CardID=EX1_539',
      '    tag=ZONE value=HAND',
      ...[34, 35, 36, 37].map((id) => `TAG_CHANGE Entity=${id} tag=ZONE value=HAND `),
    ]),
    // Prince Renathal, shown from their deck at the start.
    ...block('TRIGGER', hidden(40, 'DECK'), [`SHOW_ENTITY - Updating Entity=${hidden(40, 'DECK')} CardID=REV_018`, `HIDE_ENTITY - Entity=${hidden(40, 'DECK')} tag=ZONE value=DECK`]),
    P('TAG_CHANGE Entity=Opponent#0002 tag=PLAYSTATE value=PLAYING '),
    // Your turn 1, theirs 1.
    ...turn(1, true),
    ...youDraw(7, 'CS2_172'),
    ...youPlay(4, 'EX1_029'),
    ...turn(2, false),
    ...theyDraw(38),
    ...theyPlay(34, 'CORE_SW_441', 'GRAVEYARD'),
    // Your turn 2; their turn 2: Psychic Conjurer copies a card from your deck.
    ...turn(3, true),
    ...youDraw(8, 'NEW1_031'),
    ...youPlay(7, 'CS2_172'),
    ...turn(4, false),
    ...theyDraw(39),
    ...theyPlay(35, 'CORE_EX1_193', 'PLAY', ['    tag=CARDTYPE value=MINION']),
    ...block('TRIGGER', '35', ['FULL_ENTITY - Creating ID=110 CardID=EX1_534', '    tag=CONTROLLER value=2', '    tag=ZONE value=HAND', '    tag=CREATOR value=35', '    tag=1565 value=20']),
    // Your turn 3; their turn 3: a secret, a discard, a card milled, one pulled from deck, a token.
    ...turn(5, true),
    ...youDraw(9, 'DS1_070'),
    ...youPlay(8, 'NEW1_031'),
    ...turn(6, false),
    ...theyDraw(41),
    ...block('PLAY', hidden(38), ['TAG_CHANGE Entity=38 tag=CLASS value=HUNTER ', 'TAG_CHANGE Entity=38 tag=SECRET value=1 ', 'TAG_CHANGE Entity=38 tag=ZONE value=SECRET ']),
    ...block('TRIGGER', '4', [`SHOW_ENTITY - Updating Entity=${hidden(37)} CardID=REV_253`, '    tag=ZONE value=GRAVEYARD']),
    ...block('TRIGGER', '3', [`SHOW_ENTITY - Updating Entity=${hidden(50, 'DECK')} CardID=REV_946`, '    tag=ZONE value=GRAVEYARD']),
    ...block('TRIGGER', '35', [`SHOW_ENTITY - Updating Entity=${hidden(51, 'DECK')} CardID=RLK_816`, '    tag=CARDTYPE value=MINION', '    tag=ZONE value=PLAY']),
    ...block('TRIGGER', '51', ['FULL_ENTITY - Creating ID=111 CardID=CS2_101t', '    tag=CONTROLLER value=2', '    tag=CARDTYPE value=MINION', '    tag=ZONE value=PLAY', '    tag=CREATOR value=51']),
    // Your turn 4: their secret goes off.
    ...turn(7, true),
    ...youDraw(10, 'EX1_536'),
    ...block('PLAY', '[entityName=x id=9 zone=HAND zonePos=1 cardId=DS1_070 player=1]', [
      'TAG_CHANGE Entity=9 tag=ZONE value=PLAY ',
      `SHOW_ENTITY - Updating Entity=${hidden(38, 'SECRET')} CardID=EX1_611`,
      '    tag=ZONE value=GRAVEYARD',
      'TAG_CHANGE Entity=9 tag=ZONE value=HAND ',
    ]),
    // Their turn 4: Theotar takes a card from your hand and gives them one; the copy is played.
    ...turn(8, false),
    ...theyDraw(42),
    ...theyPlay(39, 'REV_238', 'PLAY', ['    tag=CARDTYPE value=MINION', 'TAG_CHANGE Entity=9 tag=CONTROLLER value=2 ']),
    ...block('TRIGGER', '39', ['FULL_ENTITY - Creating ID=112 CardID=CORE_CFM_790', '    tag=CONTROLLER value=2', '    tag=ZONE value=HAND', '    tag=CREATOR value=39']),
    ...block('PLAY', '[entityName=Savannah Highmane id=110 zone=HAND zonePos=3 cardId=EX1_534 player=2]', ['TAG_CHANGE Entity=110 tag=ZONE value=PLAY ']),
    // The middle of your turn 5.
    ...turn(9, true),
    ...youDraw(11, 'EX1_611'),
  );
  return out;
}

function theEnd() {
  return [P('TAG_CHANGE Entity=Opponent#0002 tag=PLAYSTATE value=CONCEDED '), P('TAG_CHANGE Entity=Opponent#0002 tag=PLAYSTATE value=LOST '), P('TAG_CHANGE Entity=You#0001 tag=PLAYSTATE value=WON '), P('TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE ')];
}

const bytes = (lines) => Buffer.from(lines.join('\r\n') + '\r\n', 'latin1');

/* ---------------------------------------------------------------- the browser */

async function up() {
  try {
    const r = await fetch(`${ORIGIN}/cardbot`, { signal: AbortSignal.timeout(3000) });
    return r.status < 500;
  } catch {
    return false;
  }
}

const write = (page, parts, name, data, append = false) =>
  page.evaluate(
    async ([where, file, b64, more]) => {
      let dir = await navigator.storage.getDirectory();
      for (const part of where) dir = await dir.getDirectoryHandle(part, { create: true });
      const handle = await dir.getFileHandle(file, { create: true });
      const size = more ? (await handle.getFile()).size : 0;
      const writing = await handle.createWritable({ keepExistingData: more });
      if (more) await writing.seek(size);
      const text = atob(b64);
      const out = new Uint8Array(text.length);
      for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
      await writing.write(out);
      await writing.close();
    },
    [parts, name, Buffer.from(data).toString('base64'), append],
  );
const clearAll = (page) =>
  page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    for await (const name of root.keys()) await root.removeEntry(name, { recursive: true });
  });

const STUB = () => {
  window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('picked', { create: true });
};

const two = (n) => String(n).padStart(2, '0');
const launchName = (d) => `Hearthstone_${d.getFullYear()}_${two(d.getMonth() + 1)}_${two(d.getDate())}_${two(d.getHours())}_${two(d.getMinutes())}_${two(d.getSeconds())}`;

/** What the page shows of the match, read from its markers. */
const shown = (root) =>
  root.evaluate(() => {
    const q = (s) => document.querySelector(s);
    const match = q('[data-cardbot-match]');
    if (match === null) return null;
    return {
      state: match.getAttribute('data-cardbot-match'),
      line: q('[data-cardbot-match-line]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
      result: q('[data-cardbot-result]')?.getAttribute('data-cardbot-result') ?? null,
      deck: q('[data-cardbot-your-deck]')?.getAttribute('data-cardbot-your-deck') ?? null,
      rows: [...document.querySelectorAll('[data-cardbot-left]')].map((r) => ({ text: r.textContent.replace(/\s+/g, ' ').trim(), left: Number(r.getAttribute('data-cardbot-left')) })),
      counts: q('[data-cardbot-opponent-counts]')?.getAttribute('data-cardbot-opponent-counts') ?? null,
      known: Number(q('[data-cardbot-known-in-hand]')?.getAttribute('data-cardbot-known-in-hand') ?? 0),
      seen: [...document.querySelectorAll('[data-cardbot-seen-list] [data-cardbot-seen]')].map((s) => ({ how: s.getAttribute('data-cardbot-seen'), text: s.textContent.replace(/\s+/g, ' ').trim() })),
      summoned: Number(q('[data-cardbot-summoned]')?.getAttribute('data-cardbot-summoned') ?? 0),
      imgs: [...document.querySelectorAll('[data-cardbot-match] img')].map((i) => i.getAttribute('src')),
      canvases: document.querySelectorAll('[data-cardbot-match] canvas').length,
    };
  });

async function until(root, what, test, timeout = 30000) {
  const end = Date.now() + timeout;
  let last = null;
  while (Date.now() < end) {
    last = await shown(root);
    if (last !== null && test(last)) return last;
    await sleep(250);
  }
  throw new Error(`${what}: not reached in ${timeout} ms; last ${JSON.stringify(last)}`);
}

async function drive({ page, context, log }) {
  const shoot = async (name, opts = {}) => {
    if (PICTURES !== null) await capture(page, { out: path.join(PICTURES, name), ...opts });
  };
  await goto(page, `${ORIGIN}/cardbot`, { settle: 1500, waitFor: '[data-cardbot-tab="live"]' });
  await clearAll(page);
  // The deck picked to play next, as DECKS keeps it.
  await page.evaluate((code) => localStorage.setItem('debaser.cardbot.playing.v1', JSON.stringify({ code, name: 'TEST HUNTER' })), HUNTER);
  await goto(page, `${ORIGIN}/cardbot`, { settle: 1500, waitFor: '[data-cardbot-tab="live"]' });
  await page.locator('[data-cardbot-tab="live"]').click();
  await page.locator('[data-cardbot-key="CONNECT LOGS FOLDER"]').click();

  const folder = launchName(new Date(Date.now() - 10 * 60 * 1000));
  await write(page, ['picked', folder], 'Power.log', bytes(midMatch()));
  let it = await until(page, 'in a match', (s) => s.seen.length >= 10 && s.rows.length > 0 && s.imgs.length > 0);
  // Let the card pictures load before looking.
  await page.waitForFunction(() => [...document.querySelectorAll('[data-cardbot-match] img')].every((i) => i.complete), null, { timeout: 30000 }).catch(() => undefined);
  await sleep(1500);
  it = await shown(page);
  console.log(`ok   match line: ${it.line}`);
  assert.equal(it.state, 'playing');
  assert.equal(it.line, 'RANKED · WILD · TURN 5 · YOUR TURN · YOU WENT FIRST');

  // You drew 3 + 5 (entities 4-11); Houndmaster went to them: 22 left in your deck.
  assert.equal(it.deck, '22', 'cards left in your deck');
  const left = (word) => it.rows.find((r) => r.text.includes(word));
  assert.equal(left('Kill Command').left, 1, 'one Kill Command drawn, one left');
  assert.match(left('Kill Command').text, /1\/2.*5%/, `Kill Command 1 of 2 left, 1/22 = 5%: ${left('Kill Command').text}`);
  assert.equal(left('King Krush').left, 1);
  assert.match(left('Leper Gnome').text, /1\/2/);
  console.log(`ok   cards left: 22; Kill Command ${left('Kill Command').text}`);

  // Their hand: 4 + 4 drawn, less 34, 35, 39 played, 38 the secret, 37 discarded, plus Dirty Rat and your Houndmaster (the copy came and went). Deck: 30 - 8 drawn - 1 milled - 1 pulled.
  assert.equal(it.counts, '5/20', `their hand/deck: ${it.counts}`);
  assert.equal(it.known, 2, 'known in hand: the card given and the card taken');
  const kinds = it.seen.map((s) => s.how);
  assert.deepEqual(kinds, ['revealed', 'played', 'played', 'copied', 'secret', 'discarded', 'milled', 'pulled', 'played', 'took', 'played']);
  for (const s of it.seen) console.log(`     ${s.how.padEnd(9)} ${s.text}`);
  assert.match(it.seen[4].text, /SECRET Freezing Trap \(triggered T4\)/);
  // The copy was named as it reached their hand (the COPIED line above), so it was known before it was played.
  assert.match(it.seen[10].text, /PLAYED Savannah Highmane \(was known\) \(created by Psychic Conjurer\)/);
  assert.equal(it.summoned, 1, 'the token folded apart');
  assert.ok(it.imgs.every((src) => src.startsWith('https://art.hearthstonejson.com/')), `pictures only from art.hearthstonejson.com: ${it.imgs.filter((s) => !s.startsWith('https://art.hearthstonejson.com/'))}`);
  assert.equal(it.canvases, 0, 'no canvas');
  const broken = await page.evaluate(() => [...document.querySelectorAll('[data-cardbot-match] img')].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src));
  console.log(`ok   ${it.imgs.length} card pictures, ${broken.length} not loaded${broken.length ? `: ${broken.join(', ')}` : ''}`);
  await shoot('1-in-a-match.png');
  await page.locator('[data-cardbot-summoned] summary').click();
  await shoot('2-every-kind.png', { fullPage: true });

  // No picture starts with the blank white HearthstoneJSON leaves at the left of some (seen with the crop taken off).
  const blanks = async () => {
    let blank = 0;
    for (const strip of await page.locator('[data-cardbot-match] img[data-cardbot-strip]:visible').all()) {
      const { data, info } = await sharp(await strip.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let white = true;
      for (let y = 2; y < info.height - 2; y += 1) for (let k = 0; k < 3; k += 1) if (data[(y * info.width + 2) * info.channels + k] < 235) white = false;
      if (white) blank += 1;
    }
    return blank;
  };
  const cropped = await blanks();
  const off = await page.addStyleTag({ content: '[data-cardbot-strip] { aspect-ratio: 256 / 59 !important; }' });
  const whole = await blanks();
  await off.evaluate((style) => style.remove());
  assert.ok(whole > 0, 'this look sees a blank strip where there is one');
  assert.equal(cropped, 0, 'a card picture starts with a blank white strip');
  console.log(`ok   no picture starts blank (${whole} do with the crop off)`);

  // A card pointed at: the whole card in the side box.
  const row = page.locator('[data-cardbot-seen-list] [data-cardbot-seen]').nth(8);
  const before = await row.boundingBox();
  await row.hover();
  await page.locator('[data-cardbot-live-whole] img').first().waitFor({ state: 'visible', timeout: 20000 });
  await sleep(1500);
  const after = await row.boundingBox();
  console.log(`ok   whole card shown; the row moved ${Math.abs(before.y - after.y) + Math.abs(before.x - after.x)} px`);
  await shoot('3-card-pointed-at.png');

  // FLOAT.
  const floatKey = await page.locator('[data-cardbot-float]').getAttribute('data-cardbot-float');
  console.log(`     float key: ${floatKey}`);
  let floated = 'unsupported in this browser';
  if (floatKey === 'closed') {
    await page.locator('[data-cardbot-float]').click();
    await page.waitForFunction(() => document.querySelector('[data-cardbot-float]')?.getAttribute('data-cardbot-float') === 'open', null, { timeout: 10000 }).catch(() => undefined);
    const state = await page.evaluate(() => {
      const w = window.documentPictureInPicture?.window ?? null;
      const view = w?.document.querySelector('[data-cardbot-float-view]') ?? null;
      return {
        key: document.querySelector('[data-cardbot-float]')?.getAttribute('data-cardbot-float'),
        open: w !== null,
        size: w ? [w.innerWidth, w.innerHeight] : null,
        seen: view ? view.querySelectorAll('[data-cardbot-seen]').length : 0,
        line: view?.querySelector('[data-cardbot-match-line]')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
        styled: w ? w.document.styleSheets.length : 0,
        contrast: (() => {
          // The match line's ink against the first painted background behind it, each turned into plain RGB by a 1-pixel
          // fill (the page's colours may be oklch or color-mix), then the WCAG contrast ratio.
          const text = view?.querySelector('[data-cardbot-match-line]');
          if (!w || !text) return null;
          const rgb = (c) => {
            const k = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
            k.fillStyle = c;
            k.fillRect(0, 0, 1, 1);
            return [...k.getImageData(0, 0, 1, 1).data];
          };
          let back = null;
          for (let el = text; el; el = el.parentElement) {
            const c = w.getComputedStyle(el).backgroundColor;
            if (rgb(c)[3] > 0) {
              back = c;
              break;
            }
          }
          const lum = ([r, g, b]) =>
            [r, g, b].map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
          const a = lum(rgb(w.getComputedStyle(text).color));
          const b = lum(rgb(back ?? 'white'));
          return Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100;
        })(),
      };
    });
    console.log(`     float: ${JSON.stringify(state)}`);
    if (state.open) {
      assert.equal(state.key, 'open');
      assert.equal(state.line, it.line, 'the float shows the same match');
      assert.ok(state.seen >= 10, 'the float lists their cards');
      assert.ok(state.styled > 0, 'the float has the page\'s styles');
      assert.ok(state.contrast >= 4.5, `the float's words are readable on its own background (contrast ${state.contrast}, at least 4.5)`);
      floated = `open, ${state.size.join('x')}, ${state.seen} cards listed, ${state.styled} stylesheets, contrast ${state.contrast}`;
      // The float's own lettering and pictures, once loaded: the site's face (a loaded font of the family its words ask
      // for, not a fallback), and the thin card strips in view.
      const look = await page.evaluate(async () => {
        const w = window.documentPictureInPicture.window;
        await w.document.fonts.ready;
        const line = w.document.querySelector('[data-cardbot-match-line]');
        const family = w.getComputedStyle(line).fontFamily.split(',')[0].replace(/["']/g, '').trim();
        const loaded = [...w.document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, ''));
        const until = Date.now() + 10000;
        const strips = () => [...w.document.querySelectorAll('img')].filter((i) => i.getBoundingClientRect().top < w.innerHeight);
        while (Date.now() < until && !strips().every((i) => i.complete && i.naturalWidth > 0)) await new Promise((r) => setTimeout(r, 200));
        return { family, loaded: loaded.includes(family), strips: strips().length, stripsLoaded: strips().filter((i) => i.complete && i.naturalWidth > 0).length };
      });
      console.log(`     float look: ${JSON.stringify(look)}`);
      assert.ok(look.loaded, `the float's words are in the site's own face (${look.family}), loaded, not a fallback`);
      assert.ok(look.strips > 0 && look.stripsLoaded === look.strips, `the float's card strips load (${look.stripsLoaded}/${look.strips})`);
      floated += `, face ${look.family}, ${look.stripsLoaded} strips loaded`;
      // The % column never cut off (coordinator-1206: "5%" and "9%" were clipped at the float's edge). What clipped them:
      // the text ended flush on the row's right line, and the % sign's ink runs past its letter box onto that line, so a
      // test of boxes alone passed while the picture was cut (proved: it passed on the clipped build). So the measure is of
      // the letters themselves (a Range over the text), with its value and with its widest, 100%, written in and put back
      // after: the letters end at least 2 px inside the row's line, every framed or clipping box around it, and the window,
      // and 100% fits its column, in the float and on the page.
      const room = await page.evaluate(() => {
        const out = { bad: [], least: Infinity };
        for (const [where, doc, win] of [['float', window.documentPictureInPicture.window.document, window.documentPictureInPicture.window], ['page', document, window]]) {
          for (const span of doc.querySelectorAll('[data-cardbot-chance]')) {
            const was = span.textContent;
            for (const text of [was, '100%']) {
              if (!text) continue;
              span.textContent = text;
              const range = doc.createRange();
              range.selectNodeContents(span);
              const letters = range.getBoundingClientRect();
              const box = span.getBoundingClientRect();
              let edge = win.innerWidth;
              for (let el = span.parentElement; el; el = el.parentElement) {
                const st = win.getComputedStyle(el);
                const b = el.getBoundingClientRect();
                if (st.overflowX !== 'visible' || parseFloat(st.borderRightWidth) > 0) edge = Math.min(edge, b.right - parseFloat(st.borderRightWidth));
              }
              const gap = edge - letters.right;
              out.least = Math.min(out.least, gap);
              if (gap < 2 || letters.left < box.left - 0.5 || span.scrollWidth > span.clientWidth) out.bad.push(`${where} "${text}": ends ${gap.toFixed(1)} px inside the edge, starts ${(letters.left - box.left).toFixed(1)} px into its column`);
            }
            span.textContent = was;
          }
        }
        return out;
      });
      assert.deepEqual(room.bad, [], `the % column is cut off: ${room.bad.slice(0, 3).join('; ')}`);
      floated += `, % column clear (${room.least.toFixed(1)} px to spare)`;
      const pip = context.pages().find((p) => p !== page);
      if (pip && PICTURES !== null) await capture(pip, { out: path.join(PICTURES, '4-float-open.png') });
      else if (PICTURES !== null) await shoot('4-float-key-open.png');
      if (!pip) floated += ' (the float window is not a page Playwright can photograph: picture 4 is the page with the key reading FLOAT IS OPEN)';
    } else {
      floated = `the key was pressed but no float window opened (headless): ${JSON.stringify(state)}`;
    }
  }
  console.log(`ok   FLOAT: ${floated}`);

  // The end.
  await write(page, ['picked', folder], 'Power.log', bytes(theEnd()), true);
  it = await until(page, 'match over', (s) => s.state === 'over');
  assert.equal(it.result, 'WON');
  assert.match(it.line, /MATCH OVER/);
  console.log(`ok   match over: ${it.line}`);
  await shoot('5-match-over.png');

  const errors = [...log.errors, ...log.console.filter((m) => m.type === 'error').map((m) => m.text)];
  assert.deepEqual(errors, [], 'no console errors');
  console.log('ok   no console errors');
}

module.exports = { midMatch, theEnd, HUNTER };
if (require.main === module) (async () => {
  const server = spawn(process.execPath, [path.join('node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(PORT)], { stdio: 'ignore' });
  let session = null;
  try {
    for (let i = 0; i < 40 && !(await up()); i += 1) await sleep(1000);
    if (!(await up())) throw new Error(`nothing serving ${ORIGIN}`);
    session = await open({ size: [1366, 900] });
    await session.context.addInitScript(STUB);
    await drive(session);
    console.log('drive-cardbot-match: passed');
  } catch (error) {
    console.log(`FAIL ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (session !== null) await close(session);
    server.kill();
  }
})();
