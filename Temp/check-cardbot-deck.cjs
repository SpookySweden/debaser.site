/*
 * CARDBOT's DECKS (SPEC-cardbot.md, push 1), offline: deck codes both ways, the card facts, the saved-deck doors and the
 * list as it renders. Nothing here asks the network or a database.
 *   npx tsc app/lib/cardbot/hearthstone/deck.ts app/lib/cardbot/hearthstone/card-facts.ts app/lib/cardbot/mock-cardbot-repository.ts app/lib/cardbot/supabase-cardbot-repository.ts app/components/CardBotDecks.tsx app/components/CardBot.tsx app/components/CardBotLive.tsx --rootDir app --outDir Temp/cardbot-deck-out --module commonjs --target es2020 --moduleResolution node --jsx react-jsx --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-cardbot-deck.cjs
 *
 * - the five deck codes from deckstrings' own tests (CANONICAL, NONCANONICAL, PRESIDEBOARD, CLASSIC, SIDEBOARD) decode
 *   to the cards, hero and format its tests name, and write back out as the canonical code (the sideboard code keeps
 *   E.T.C.'s three band cards under him); a 40-card deck counts 40
 * - pasting the game's whole copied text (`### Name`, `# Class`, the code line, `# To use...`) reads the code and the
 *   name; nonsense, an empty box and a broken code each give their own words, never a throw
 * - the card facts: trimming keeps the fields CARDBOT uses and drops the rest, a token (CS2_101t) is indexed, a card
 *   the list doesn't know is shown by number and counted as unknown; card text loses its markup
 * - the mock door: save, list (newest first), rename, put away (gone from the list), a blank name refused, per account;
 *   the database door is on and never sends an owner; switched off, it saves nothing and says so without asking a database
 * - the list renders: each card's strip is HearthstoneJSON's tile at 256x59 from art.hearthstonejson.com (and nothing
 *   else of anyone's), a card the list doesn't know shows its line and no picture, a legendary shows a star for its one
 *   copy; the whole card is the 256x388 render; CARDBOT's window carries Blizzard's notice word for word
 * - LIVE (push 2) renders each state of its connection line with the one key it needs: CONNECT LOGS FOLDER and the
 *   setup steps by hand with no folder, RECONNECT when the browser wants a press, the line and the matches count when
 *   connected, NO NEW LOGS SINCE for an old newest folder; every key has its words; STATS still says when (HISTORY:
 *   Temp/check-cardbot-history.cjs, push 4)
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

const OUT = path.join(__dirname, 'cardbot-deck-out');
const SAMPLE = require('../app/lib/cardbot/fixtures/cards-sample.json');

function stub(rel, exports) {
  const resolved = require.resolve(path.join(OUT, rel));
  require.cache[resolved] = { id: resolved, filename: resolved, loaded: true, exports };
}
let account = null;
stub('components/AuthProvider.js', { default: ({ children }) => children, useAuth: () => ({ user: account, status: account ? 'signed-in' : 'anonymous' }) });

const deckLib = require(path.join(OUT, 'lib/cardbot/hearthstone/deck.js'));
const facts = require(path.join(OUT, 'lib/cardbot/hearthstone/card-facts.js'));
const { createMockCardbotRepository } = require(path.join(OUT, 'lib/cardbot/mock-cardbot-repository.js'));
const { createSupabaseCardbotRepository, SUPABASE_SAVING_ON } = require(path.join(OUT, 'lib/cardbot/supabase-cardbot-repository.js'));
const CardBotLive = require('./cardbot-deck-out/components/CardBotLive.js').default;
const { CardRow, WholeCard } = require('./cardbot-deck-out/components/CardBotDecks.js');
const CardBot = require('./cardbot-deck-out/components/CardBot.js').default;

let passed = 0;
async function check(name, fn) {
  try {
    await fn();
    passed++;
  } catch (error) {
    console.error(`FAIL ${name}\n  ${error.message}`);
    process.exitCode = 1;
  }
}

// ---- deckstrings' own test codes (github.com/HearthSim/npm-deckstrings, v3.1.2, test/DeckstringsTest.js) ----
const CANONICAL = 'AAECAR8GxwPJBLsFmQfZB/gIDI0B2AGoArUDhwSSBe0G6wfbCe0JgQr+DAAA';
const NONCANONICAL = 'AAECAR8GxwPJBLsFmQfZB/gIDJIF2AGoArUDhwSNAe0G6wfbCe0JgQr+DAAA';
const PRESIDEBOARD = 'AAECAR8GxwPJBLsFmQfZB/gIDJIF2AGoArUDhwSNAe0G6wfbCe0JgQr+DAA=';
const CLASSIC = 'AAEDAaa4AwTTlQSvlgT6oASPowQN25UE3JUEppYEsJYEtpYEvZYE1JYE3ZYE6aEE8KEE8aEE86EE1KIEAAA=';
const SIDEBOARD =
  'AAEBAZCaBgjlsASotgSX7wTvkQXipAX9xAXPxgXGxwUQvp8EobYElrcE+dsEuNwEutwE9vAEhoMFopkF4KQFlMQFu8QFu8cFuJ4Gz54G0Z4GAAED8J8E/cQFuNkE/cQF/+EE/cQFAAA=';

const HUNTER_CARDS = [
  [141, 2], [216, 2], [296, 2], [437, 2], [455, 1], [519, 2], [585, 1], [658, 2], [699, 1],
  [877, 2], [921, 1], [985, 1], [1003, 2], [1144, 1], [1243, 2], [1261, 2], [1281, 2], [1662, 2],
];
const CLASSIC_CARDS = [
  [68307, 1], [68315, 2], [68316, 2], [68390, 2], [68399, 1], [68400, 2], [68406, 2], [68413, 2], [68436, 2],
  [68445, 2], [69754, 1], [69865, 2], [69872, 2], [69873, 2], [69875, 2], [69972, 2], [70031, 1],
];
const SIDEBOARD_CARDS = [
  [69566, 2], [71781, 1], [72481, 2], [72488, 1], [72598, 2], [77305, 2], [77368, 2], [77370, 2], [79767, 1], [79990, 2],
  [82310, 2], [84207, 1], [85154, 2], [86624, 2], [86626, 1], [90644, 2], [90683, 2], [90749, 1], [90959, 1], [91067, 2],
  [91078, 1], [102200, 2], [102223, 2], [102225, 2],
];
const SIDEBOARD_BAND = [[69616, 1, 90749], [76984, 1, 90749], [78079, 1, 90749]];

const pairs = (deck) => deck.cards.map((c) => [c.dbfId, c.count]).sort((a, b) => a[0] - b[0]);

(async () => {
  await check('the canonical hunter code decodes to its 30 cards, Rexxar and Standard', () => {
    const deck = deckLib.decodeDeck(CANONICAL);
    assert.ok(deck, 'no deck');
    assert.deepEqual(pairs(deck), HUNTER_CARDS);
    assert.equal(deck.heroDbfId, 31);
    assert.equal(deck.format, 'STANDARD');
    assert.equal(deckLib.deckSize(deck), 30);
    assert.deepEqual(deck.sideboard, []);
  });
  await check('a non-canonical code and one from before sideboards read as the same deck, and write back canonical', () => {
    for (const code of [NONCANONICAL, PRESIDEBOARD]) {
      const deck = deckLib.decodeDeck(code);
      assert.ok(deck, `no deck from ${code}`);
      assert.deepEqual(pairs(deck), HUNTER_CARDS);
      assert.equal(deckLib.writeDeckCode(deck), CANONICAL);
    }
  });
  await check('each code writes back out as itself (canonical, classic, sideboard)', () => {
    for (const code of [CANONICAL, CLASSIC, SIDEBOARD]) assert.equal(deckLib.writeDeckCode(deckLib.decodeDeck(code)), code);
  });
  await check('the Classic code is Classic, Elise Starseeker and its 17 lines', () => {
    const deck = deckLib.decodeDeck(CLASSIC);
    assert.equal(deck.format, 'CLASSIC');
    assert.equal(deck.formatNumber, 3);
    assert.equal(deck.heroDbfId, 56358);
    assert.deepEqual(pairs(deck), CLASSIC_CARDS);
  });
  await check('the sideboard code is Wild, 40 cards (Renathal) and E.T.C.\'s band of three under him', () => {
    const deck = deckLib.decodeDeck(SIDEBOARD);
    assert.equal(deck.format, 'WILD');
    assert.equal(deck.heroDbfId, 101648);
    assert.deepEqual(pairs(deck), SIDEBOARD_CARDS);
    assert.deepEqual(deck.sideboard.map((s) => [s.dbfId, s.count, s.owner]).sort((a, b) => a[0] - b[0]), SIDEBOARD_BAND);
    assert.equal(deckLib.deckSize(deck), 40);
  });

  await check("the game's whole copied text reads the code and the deck's name", () => {
    const pasted = `### Big Hunter\n# Class: Hunter\n# Format: Standard\n#\n# 2x (1) Hunter's Mark\n#\n${CANONICAL}\n#\n# To use this deck, copy it to your clipboard and create a new deck in Hearthstone`;
    const read = deckLib.readDeckCode(pasted);
    assert.equal(read.ok, true, read.why);
    assert.equal(read.suggestedName, 'Big Hunter');
    assert.equal(read.code, CANONICAL);
  });
  await check('nonsense, an empty box and a broken code each say why, in words, without throwing', () => {
    const empty = deckLib.readDeckCode('   ');
    const words = deckLib.readDeckCode('hello there, this is not a deck');
    const broken = deckLib.readDeckCode(CANONICAL.slice(0, 30));
    for (const r of [empty, words, broken]) {
      assert.equal(r.ok, false);
      assert.match(r.why, /^[A-Z0-9 .,'":]+$/, `not house words: ${r.why}`);
    }
    assert.notEqual(empty.why, broken.why);
    assert.equal(deckLib.decodeDeck('AAAA'), null);
  });

  // ---- the card facts ----
  const index = facts.indexCards(facts.trimCards(SAMPLE));
  await check('trimming keeps the fields CARDBOT uses and drops the rest', () => {
    const raw = { id: 'X_1', dbfId: 999999, name: 'Test', cost: 3, cardClass: 'MAGE', rarity: 'EPIC', set: 'CORE', type: 'MINION', text: '<b>Hi</b>', collectible: true, flavor: 'drop me', artist: 'drop me too', mechanics: ['TAUNT'] };
    const kept = facts.trimCard(raw);
    assert.ok(kept);
    assert.equal(kept.name, 'Test');
    assert.equal(kept.cost, 3);
    for (const gone of ['flavor', 'artist', 'mechanics']) assert.ok(!(gone in kept), `${gone} kept`);
    assert.equal(facts.trimCard({ name: 'no ids' }), null);
  });
  await check('a token (CS2_101t, the hero power\'s Silver Hand Recruit) is in the index by id and by number', () => {
    const recruit = index.byId.get('CS2_101t');
    assert.ok(recruit, 'no CS2_101t');
    assert.equal(index.byDbf.get(recruit.dbfId).id, 'CS2_101t');
  });
  await check('card text loses its markup: tags, [x], $ and # number marks, line breaks', () => {
    assert.equal(facts.plainCardText('[x]<b>Battlecry:</b> Deal $3\ndamage.'), 'Battlecry: Deal 3 damage.');
    assert.equal(facts.plainCardText(null), '');
  });
  await check('a card the list does not know is shown by its number and counted as unknown', () => {
    const deck = deckLib.decodeDeck(CANONICAL);
    deck.cards.push({ dbfId: 987654321, count: 1 });
    const rows = deckLib.deckRows(deck, index);
    const stranger = rows.main.find((r) => r.dbfId === 987654321);
    assert.ok(stranger);
    assert.equal(stranger.cardId, null);
    assert.match(stranger.name, /987654321/);
    assert.deepEqual(rows.unknown, [987654321]);
    assert.equal(deckLib.deckClassWord(deck, index), 'HUNTER');
  });
  await check('the list is sorted by cost, then name', () => {
    const rows = deckLib.deckRows(deckLib.decodeDeck(CANONICAL), index).main;
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i - 1];
      const b = rows[i];
      assert.ok((a.cost ?? 99) < (b.cost ?? 99) || ((a.cost ?? 99) === (b.cost ?? 99) && a.name.localeCompare(b.name) <= 0), `${a.name} before ${b.name}`);
    }
  });

  // ---- the saved-deck doors ----
  const memory = new Map();
  const storage = { getItem: (k) => (memory.has(k) ? memory.get(k) : null), setItem: (k, v) => memory.set(k, v) };
  let tick = Date.parse('2026-12-06T12:00:00Z');
  const repo = createMockCardbotRepository(storage, () => new Date((tick += 1000)));
  await check('the mock door saves, lists newest first, renames and puts away, per account', async () => {
    const a = await repo.saveDeck('user-a', { name: '  Big Hunter  ', code: CANONICAL, heroClass: 'HUNTER', format: 'STANDARD' });
    const b = await repo.saveDeck('user-a', { name: 'Elise', code: CLASSIC, heroClass: 'DRUID', format: 'CLASSIC' });
    assert.equal(a.ok && b.ok, true);
    assert.equal(a.value.name, 'Big Hunter');
    let list = await repo.listDecks('user-a');
    assert.deepEqual(list.value.map((d) => d.name), ['Elise', 'Big Hunter']);
    assert.deepEqual((await repo.listDecks('user-b')).value, []);
    const renamed = await repo.renameDeck('user-a', a.value.id, 'Face Hunter');
    assert.equal(renamed.ok, true);
    list = await repo.listDecks('user-a');
    assert.equal(list.value[0].name, 'Face Hunter');
    assert.equal((await repo.putAwayDeck('user-a', b.value.id)).ok, true);
    list = await repo.listDecks('user-a');
    assert.deepEqual(list.value.map((d) => d.name), ['Face Hunter']);
    assert.equal((await repo.renameDeck('user-a', b.value.id, 'back')).ok, false);
  });
  await check('a blank name is refused in words', async () => {
    const got = await repo.saveDeck('user-a', { name: '   ', code: CANONICAL, heroClass: null, format: 'STANDARD' });
    assert.equal(got.ok, false);
    assert.equal(got.why, 'GIVE THE DECK A NAME FIRST.');
  });
  await check('the database door is on, and its insert never sends an owner (the database fills it in)', async () => {
    assert.equal(SUPABASE_SAVING_ON, true);
    const calls = [];
    const row = { id: 'd1', game: 'hearthstone', name: 'Big Hunter', code: CANONICAL, hero_class: 'HUNTER', format: 'STANDARD', created_at: 't', updated_at: 't' };
    const chain = {
      insert(v) { calls.push(['insert', v]); return chain; },
      select(c) { calls.push(['select', c]); return chain; },
      single: async () => ({ data: row, error: null }),
    };
    const db = createSupabaseCardbotRepository({ from: (t) => { calls.push(['from', t]); return chain; } });
    const saved = await db.saveDeck('user-a', { name: ' Big Hunter ', code: CANONICAL, heroClass: 'HUNTER', format: 'STANDARD' });
    assert.equal(saved.ok, true);
    assert.equal(saved.value.heroClass, 'HUNTER');
    const inserted = calls.find((c) => c[0] === 'insert')[1];
    assert.deepEqual(Object.keys(inserted).sort(), ['code', 'format', 'game', 'hero_class', 'name']);
    assert.equal(inserted.name, 'Big Hunter');
    assert.deepEqual(calls.find((c) => c[0] === 'from'), ['from', 'card_decks']);
    assert.ok(!/\*/.test(calls.find((c) => c[0] === 'select')[1]), 'select names its columns');
  });
  await check('with saving switched off, the database door says so in words without asking a database', async () => {
    const asked = [];
    const client = new Proxy({}, { get: (_t, prop) => { asked.push(prop); throw new Error('a database was asked'); } });
    const db = createSupabaseCardbotRepository(client, false);
    assert.equal(db.savingOn, false);
    const saved = await db.saveDeck('user-a', { name: 'X', code: CANONICAL, heroClass: null, format: 'STANDARD' });
    assert.equal(saved.ok, false);
    assert.equal(saved.why, 'SAVING DECKS COMES WITH MATCH HISTORY.');
    assert.deepEqual((await db.listDecks('user-a')).value, []);
    assert.deepEqual(asked, []);
  });

  // ---- the list as it renders ----
  const sideboardRows = deckLib.deckRows(deckLib.decodeDeck(SIDEBOARD), index);
  const html = renderToStaticMarkup(
    React.createElement('ul', null, ...sideboardRows.main.map((row) => React.createElement(CardRow, { key: row.dbfId, row, pointed: false, onPoint: () => {} }))),
  );
  await check("each card's strip is HearthstoneJSON's 256x59 tile, and no picture comes from anywhere else", () => {
    const srcs = [...html.matchAll(/<img [^>]*src="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(srcs.length, sideboardRows.main.filter((r) => r.cardId).length);
    for (const src of srcs) assert.match(src, /^https:\/\/art\.hearthstonejson\.com\/v1\/tiles\/[A-Za-z0-9_]+\.png$/);
    assert.match(html, /width="256" height="59"/);
    assert.ok(!/<svg|<canvas/.test(html), 'something drawn');
  });
  await check('a legendary shows a star for its one copy; a pair shows 2', () => {
    const etc = sideboardRows.main.find((r) => r.dbfId === 90749);
    assert.equal(etc.rarity, 'LEGENDARY');
    const row = renderToStaticMarkup(React.createElement(CardRow, { row: etc, pointed: false, onPoint: () => {} }));
    assert.match(row, /★/);
    const pair = sideboardRows.main.find((r) => r.count === 2);
    assert.match(renderToStaticMarkup(React.createElement(CardRow, { row: pair, pointed: false, onPoint: () => {} })), />2<\/span>/);
  });
  await check('a card the list does not know keeps its line and shows no picture', () => {
    const row = { dbfId: 4242, cardId: null, name: 'CARD 4242', cost: null, count: 1, rarity: null, text: null, owner: null };
    const out = renderToStaticMarkup(React.createElement(CardRow, { row, pointed: false, onPoint: () => {} }));
    assert.ok(!/<img/.test(out));
    assert.match(out, /CARD 4242/);
  });
  await check('the whole card is the 256x388 render, with the card in words beside it', () => {
    const etc = sideboardRows.main.find((r) => r.dbfId === 90749);
    const out = renderToStaticMarkup(React.createElement(WholeCard, { row: etc }));
    assert.match(out, /src="https:\/\/art\.hearthstonejson\.com\/v1\/render\/latest\/enUS\/256x\/[A-Za-z0-9_]+\.png"/);
    assert.match(out, /width="256" height="388"/);
    assert.match(out, /E\.T\.C\., BAND MANAGER/);
    assert.match(renderToStaticMarkup(React.createElement(WholeCard, { row: null })), /POINT AT A CARD/);
  });
  await check("CARDBOT's window: HEARTHSTONE, the four views, the paste box, Blizzard's notice word for word", () => {
    account = null;
    const out = renderToStaticMarkup(React.createElement(CardBot));
    assert.match(out, /\[ HEARTHSTONE \]/);
    for (const v of ['DECKS', 'LIVE', 'HISTORY', 'STATS']) assert.match(out, new RegExp(`\\[ ${v} \\]`));
    assert.match(out, /PASTE A DECK CODE/);
    assert.match(out, /SIGN IN TO SAVE DECKS/);
    const notice = '©2014 Blizzard Entertainment, Inc. All rights reserved. Heroes of Warcraft is a trademark, and Hearthstone is a registered trademark of Blizzard Entertainment, Inc. in the U.S. and/or other countries.';
    const footer = out.match(/<footer[^>]*>([\s\S]*?)<\/footer>/)[1].replace(/\s+/g, ' ');
    assert.ok(footer.includes(notice), `notice not word for word: ${footer}`);
    assert.ok(!/data-explain="[^"]*"[^>]*>[^<]*<\/footer/.test(out));
    for (const m of out.matchAll(/<button[^>]*>/g)) assert.match(m[0], /data-explain="/, `a key without words: ${m[0]}`);
  });

  await check("LIVE: each state's line and its one key, the setup steps with no folder, every key with words", () => {
    // Push 3 gave LIVE the [ FLOAT ] key (float.can: the browser floats a page; float.open: the float is up).
    const live = (status, float = { can: false, open: false, press: () => {} }) => renderToStaticMarkup(React.createElement(CardBotLive, { live: { status, lines: 3664, refused: 2 }, float }));
    const keysIn = (out) => [...out.matchAll(/data-cardbot-key="([^"]+)"/g)].map((m) => m[1]);
    let out = live({ kind: 'none' });
    assert.deepEqual(keysIn(out), ['CONNECT LOGS FOLDER']);
    assert.match(out, /data-cardbot-setup-steps/);
    assert.match(out, /mklink \/J &quot;C:\\Program Files \(x86\)\\Hearthstone\\Logs&quot; &quot;%USERPROFILE%\\Hearthstone-Logs&quot;/);
    assert.match(out, /FileSizeLimit\.Int=-1/);
    assert.match(out, /Verbose=true/);
    out = live({ kind: 'ask', picked: 'Hearthstone-Logs' });
    assert.deepEqual(keysIn(out), ['RECONNECT']);
    assert.doesNotMatch(out, /data-cardbot-setup-steps/);
    out = live({ kind: 'connected', picked: 'Hearthstone-Logs', folder: 'Hearthstone_2026_12_06_09_12_50', size: 2202010, inMatch: false, finished: 1, quietMs: 0 });
    assert.deepEqual(keysIn(out), []);
    assert.match(out, /CONNECTED: Hearthstone_2026_12_06_09_12_50, Power\.log 2\.1 MB, WAITING FOR A MATCH/);
    assert.match(out, /1 MATCH FINISHED IN THIS LOG/);
    assert.match(out, /data-live-finished="1"/);
    assert.match(out, /data-live-lines="3664"/);
    assert.match(out, /\[ FORGET FOLDER \]/);
    assert.match(out, /data-cardbot-float="unsupported"[^>]*>FLOAT NEEDS CHROME OR EDGE 116 OR LATER/);
    const connected = { kind: 'connected', picked: 'Hearthstone-Logs', folder: 'Hearthstone_2026_12_06_09_12_50', size: 2202010, inMatch: false, finished: 1, quietMs: 0 };
    const floats = (open) => live(connected, { can: true, open, press: () => {} });
    assert.match(floats(false), /data-cardbot-float="closed"[^>]*>\[ (<!-- -->)?FLOAT(<!-- -->)? \]/);
    assert.match(floats(true), /data-cardbot-float="open"[^>]*>\[ (<!-- -->)?FLOAT IS OPEN(<!-- -->)? \]/);
    for (const m of floats(false).matchAll(/<button[^>]*>/g)) assert.match(m[0], /data-explain="/, `a key without words: ${m[0]}`);
    out = live({ kind: 'connected', picked: 'Hearthstone-Logs', folder: 'Hearthstone_2020_01_01_09_12_50', size: 10, inMatch: false, finished: 0, quietMs: 120000 });
    assert.match(out, /NO NEW LOGS SINCE 2020-01-01: IF YOU&#x27;VE PLAYED SINCE, RUN RUN-ME-hearthstone-logs AGAIN/);
    assert.match(out, /data-cardbot-live="stale"/);
    out = live({ kind: 'unsupported' });
    assert.match(out, /LIVE TRACKING NEEDS CHROME OR EDGE/);
    assert.deepEqual(keysIn(out), []);
    for (const status of [{ kind: 'none' }, { kind: 'ask', picked: 'X' }, { kind: 'gone', picked: 'X' }, { kind: 'empty', picked: 'X' }]) {
      for (const m of live(status).matchAll(/<button[^>]*>/g)) assert.match(m[0], /data-explain="/, `a key without words: ${m[0]}`);
    }
    const window = renderToStaticMarkup(React.createElement(CardBot));
    assert.doesNotMatch(window, /LIVE COMES NEXT/);
  });

  console.log(`check-cardbot-deck: ${passed} passed${process.exitCode ? ', some FAILED' : ''}`);
})();
