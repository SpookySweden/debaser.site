/*
 * CARDBOT's counted games (SPEC-cardbot.md, "The counted games"): KEEP OR THROW and WHAT THEY PROBABLY PLAY. From the root:
 *   npx tsc app/lib/cardbot/counts/table.ts app/lib/cardbot/counts/words.ts app/lib/cardbot/hearthstone/events.ts app/lib/cardbot/hearthstone/deck.ts app/lib/cardbot/hearthstone/card-facts.ts app/api/cardbot/counts/route.ts --rootDir app --outDir Temp/cardbot-counts-out --module commonjs --target es2022 --lib es2022,dom --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *   node Temp/check-cardbot-counts.cjs
 *
 *   1. the file read back whole, and refused when a number or a row is missing;
 *   2. which known deck a list is, and none when it is like none;
 *   3. KEEP, THROW, EITHER WAY: against the deck's own usual card, never against half; this class and the coin count as far as
 *      they have games; a card with few games says nothing;
 *   4. their deck: nothing before a card is seen; the class's favourite gives way to what was seen; a home-made deck is none of
 *      the known; the chances add up; only cards of their own deck count;
 *   5. when you are choosing, and which cards, on real logs (the repo's public ones), three cards and four, and never after;
 *   6. the words; 7. the route opens three files and no other;
 *   8. the script on made-up gathered files: the counts as they were put in, no top-2000 twice, a thin new patch leaves the old.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const zlib = require('node:zlib');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'cardbot-counts-out');
const { readTable, nearestDeck, adviseHand, guessDecks } = require(path.join(OUT, 'lib/cardbot/counts/table.js'));
const { openingHand, theirOwn, guessLine, guessPercent, pointsWords, chanceLine, likeWords, sourceWords } = require(path.join(OUT, 'lib/cardbot/counts/words.js'));
const { MatchTracker } = require(path.join(OUT, 'lib/cardbot/hearthstone/events.js'));
const { decodeDeck } = require(path.join(OUT, 'lib/cardbot/hearthstone/deck.js'));
const { trimCards, indexCards } = require(path.join(OUT, 'lib/cardbot/hearthstone/card-facts.js'));
const FIXTURES = path.join(ROOT, 'app/lib/cardbot/fixtures');
const sample = () => JSON.parse(fs.readFileSync(path.join(FIXTURES, 'counts-sample.json'), 'utf8'));
const HUNTER = 'AAECAR8GxwPJBLsFmQfZB/gIDI0B2AGoArUDhwSSBe0G6wfbCe0JgQr+DAAA';
const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'cards-sample.json'), 'utf8'));
const index = indexCards(trimCards(raw));

(async () => {
  // 1.
  const table = readTable(sample());
  assert.equal(table.decks.length, 3);
  assert.deepEqual(table.decks[0].cards.find((card) => card.id === 'EX1_029').hand, [4000, 2480]);
  for (const spoil of [(t) => void (t.version = 2), (t) => void t.decks[0].t.pop(), (t) => void t.decks[1].k[0].pop(), (t) => void (t.decks[0].k[2][6] = null), (t) => void (t.decks[0].k[0][0] = 999), (t) => void (t.decks = [])]) {
    const spoilt = sample();
    spoil(spoilt);
    assert.equal(readTable(spoilt), null, String(spoil));
  }
  for (const not of [null, 'x', [], {}]) assert.equal(readTable(not), null);
  console.log('  ok  1. the file is read back whole, or not at all');

  // 2.
  const list = new Map(decodeDeck(HUNTER).cards.map((card) => [index.byDbf.get(card.dbfId).name, card.count]));
  const near = nearestDeck(table, 'HUNTER', list);
  assert.equal(near.deck.name, 'MADE UP HUNTER');
  assert.ok(near.likeness > 0.95 && near.size === 30 && near.shared === 30, JSON.stringify([near.likeness, near.shared, near.size]));
  const changed = new Map([...list].slice(4).concat([['Something New', 2], ['Another New One', 2]]));
  assert.equal(nearestDeck(table, 'HUNTER', changed)?.deck.name, 'MADE UP HUNTER', 'a few cards changed: still it');
  assert.equal(nearestDeck(table, 'HUNTER', new Map([['A', 2], ['B', 2], ['Kill Command', 1]])), null, 'a home-made list is nobody\'s');
  assert.equal(nearestDeck(table, 'PRIEST', list), null, 'never another class\'s deck');
  assert.equal(nearestDeck(table, 'HUNTER', new Map()), null);
  console.log('  ok  2. a list finds its known deck, or none');

  // 3.
  const deck = near.deck;
  const ask = (names, game = { against: null, first: null }) => adviseHand(table, deck, names, game);
  const [gnome, shot, kill, raptor, none] = ask(['Leper Gnome', 'Arcane Shot', 'Kill Command', 'Bloodfen Raptor', 'Never Heard Of It']);
  assert.deepEqual([gnome.word, shot.word, kill.word, raptor.word, none.word], ['KEEP', 'THROW', 'EITHER', 'UNKNOWN', 'UNKNOWN']);
  // Arcane Shot wins exactly half its games: against half it would be "either way".
  assert.ok(shot.points < -3 && gnome.points > 4, JSON.stringify([shot, gnome]));
  assert.equal(raptor.points, null, 'too few games: no figure');
  const priest = ask(['Arcane Shot', 'Leper Gnome'], { against: 'PRIEST', first: null });
  assert.ok(priest[0].points < shot.points - 0.5, 'worse still against Priest, where it loses more');
  assert.ok(Math.abs(priest[1].points - gnome.points) < 1, 'a card no different there stays about the same, though the deck wins less there');
  assert.deepEqual(ask(['Arcane Shot'], { against: 'NOT A CLASS', first: null })[0], shot, 'an unknown class changes nothing');
  assert.equal(ask(['Leper Gnome', 'Leper Gnome']).length, 2, 'two copies, two rows');
  // A difference smaller than chance alone is not called one.
  const small = { ...deck, cards: deck.cards.map((card) => (card.name === 'Leper Gnome' ? { ...card, hand: [400, 232] } : card)) };
  assert.equal(adviseHand(table, small, ['Leper Gnome'], { against: null, first: null })[0].word, 'EITHER');
  console.log('  ok  3. keep, throw, either way, or not known');

  // 4.
  assert.equal(guessDecks(table, 'PRIEST', new Set()), null);
  assert.equal(guessDecks(table, 'MAGE', new Set(['Fireball'])), null);
  const early = guessDecks(table, 'PRIEST', new Set(['Dirty Rat']));
  assert.equal(early.decks[0].deck.name, 'THE USUAL PRIEST');
  const later = guessDecks(table, 'PRIEST', new Set(['Shard of the Naaru', 'Psychic Conjurer', 'Prince Renathal']));
  assert.equal(later.decks[0].deck.name, 'MADE UP PRIEST');
  assert.ok(later.decks[0].chance > 0.95, String(later.decks[0].chance));
  assert.ok(Math.abs(later.decks.reduce((sum, each) => sum + each.chance, 0) - 1) < 1e-9);
  assert.deepEqual(later.toCome.map((card) => card.name), ['Sister Svalna', 'Whirlpool', 'Clean the Scene', 'Theotar, the Mad Duke', 'Love Everlasting']);
  assert.ok(later.toCome.every((card) => card.chance <= 0.95), 'never more than the lists themselves say');
  const odd = guessDecks(table, 'PRIEST', new Set(['Odd One', 'Odder', 'Oddest', 'Odd Still']));
  assert.equal(odd.decks[0].deck, null, 'four cards no known deck holds: none of them');
  const seen = (how, card, created = false) => ({ how, card, created });
  const name = (id) => index.byId.get(id)?.name ?? null;
  assert.deepEqual(
    [...theirOwn([seen('played', 'CORE_SW_441'), seen('played', 'EX1_534', true), seen('took', 'DS1_070'), seen('copied', 'EX1_534'), seen('secret', null), seen('revealed', 'REV_018'), seen('played', 'NOT_A_CARD')], name)],
    ['Shard of the Naaru', 'Prince Renathal'],
  );
  console.log('  ok  4. their deck, guessed from their own cards alone');

  // 5.
  const choices = (file) => {
    const bytes = fs.readFileSync(path.join(FIXTURES, file));
    const out = [];
    let tracker = null;
    let after = false;
    let offered = false; // in this match
    for (const line of (file.endsWith('.gz') ? zlib.gunzipSync(bytes) : bytes).toString('latin1').split(/\r?\n/)) {
      if (/GameState\.DebugPrintPower\(\) -\s+CREATE_GAME\s*$/.test(line)) {
        tracker = new MatchTracker();
        after = false;
        offered = false;
      }
      if (!tracker || !/GameState/.test(line)) continue;
      tracker.line(line);
      // (A look at every line of a long log takes minutes; the marks that can change the answer are enough.)
      if (!/MULLIGAN_STATE|value=MAIN_READY|tag=TURN /.test(line)) continue;
      const view = tracker.view();
      const hand = openingHand(view);
      if (hand.length > 0) {
        offered = true;
        assert.equal(after, false, `${file}: choosing again after the choice`);
        if (JSON.stringify(out.at(-1)) !== JSON.stringify([view.you.first, ...hand])) out.push([view.you.first, ...hand]);
      } else if (offered) after = true;
    }
    return out;
  };
  assert.deepEqual(choices('186852_hearthstone_access_eoe.power.log'), [[false, 'TSC_654', 'AV_205', 'CFM_308', 'OG_283']]);
  const three = choices('23576_debugprintgame.power.log.gz');
  assert.deepEqual(three, [[false, 'CS2_023', 'KAR_076', 'KAR_092', 'CFM_066'], [true, 'LOOT_101', 'KAR_076', 'EX1_295'], [false, 'EX1_287', 'LOOT_101', 'KAR_076', 'CFM_760']]);
  assert.deepEqual(choices('25770_inferrable_player.power.log.gz'), [], 'a log that never says you are choosing');
  console.log('  ok  5. choosing, on real logs: the three or four cards offered, and nothing after the choice');

  // 6.
  assert.equal(pointsWords(gnome)[0], '+');
  assert.equal(pointsWords({ ...shot, points: -5.25 }), '-5.3');
  assert.equal(pointsWords(raptor), '');
  assert.equal(chanceLine(table, near, { against: 'PRIEST', first: false }), 'THIS DECK WINS 56.0 % OF ITS GAMES, 48.0 % AGAINST PRIEST, 54.0 % WITH THE COIN.');
  assert.equal(chanceLine(table, near, { against: null, first: null }), 'THIS DECK WINS 56.0 % OF ITS GAMES.');
  assert.equal(likeWords(near), 'READ AS MADE UP HUNTER (30 OF YOUR 30 CARDS).');
  assert.equal(sourceWords(table), 'COUNTED BY FIRESTONE, ALL RANKS, PATCH 0.0.0, 2 JANUARY 2027.');
  assert.deepEqual([0, 0.004, 0.5, 0.994, 0.9999, 1].map(guessPercent), ['1 %', '1 %', '50 %', '99 %', '99 %', '99 %'], 'a guess is never a certainty');
  const [one, two] = [{ deck, chance: 0.84 }, { deck: null, chance: 0.12 }];
  assert.equal(guessLine([one, two]), 'PROBABLY MADE UP HUNTER: 84 %, OR NO KNOWN DECK: 12 %');
  assert.equal(guessLine([{ ...one, chance: 0.45 }, { ...two, chance: 0.05 }]), 'PERHAPS MADE UP HUNTER: 45 %');
  const drawn = fs.readFileSync(path.join(ROOT, 'app/components/CardBotMatch.tsx'), 'utf8');
  assert.equal((drawn.match(/\{sourceWords\(table\)\}/g) ?? []).length, 2, 'whose games, beside both');
  assert.match(drawn, /A GUESS FROM THEIR CARDS SO FAR\./);
  console.log('  ok  6. the words, with whose games they are');

  // 7.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cardbot-counts-'));
  process.env.CARDBOT_COUNTS_DIR = path.join(dir, 'made');
  fs.mkdirSync(process.env.CARDBOT_COUNTS_DIR);
  fs.writeFileSync(path.join(process.env.CARDBOT_COUNTS_DIR, 'standard.json'), JSON.stringify(sample()));
  fs.writeFileSync(path.join(dir, 'secret.json'), '{"no":1}');
  const { GET } = require(path.join(OUT, 'api/cardbot/counts/route.js'));
  const get = async (query) => GET(new Request(`http://localhost/api/cardbot/counts${query}`));
  const good = await get('?format=standard');
  assert.equal(good.status, 200);
  assert.ok(readTable(await good.json()) !== null);
  assert.equal((await get('?format=wild')).status, 404, 'not made yet');
  for (const bad of ['', '?format=', '?format=../secret', '?format=STANDARD', '?format=standard.json']) assert.equal((await get(bad)).status, 400, bad);
  console.log('  ok  7. the route opens three files and no other');

  // 8.
  const gz = (file, value) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(value)));
  };
  const data = path.join(dir, 'data');
  const hs = path.join(data, 'raw', 'hearthstone');
  gz(path.join(hs, 'hearthstonejson', '1', '2027-01-01', 'cards.json.gz'), raw);
  const card = (cardId, inStartingDeck, hand, won) => ({ cardId, inStartingDeck, wins: 1, drawnBeforeMulligan: 10, keptInMulligan: 4, inHandAfterMulligan: hand, inHandAfterMulliganThenWin: won, drawn: 1, drawnThenWin: 1 });
  const arch = (games, wins) => ({
    id: 7, name: 'trial-hunter', heroCardClass: 'hunter', totalGames: games, totalWins: wins,
    cardsData: [card('EX1_029', games * 2, 1000, 600), card('EX1_539', games, 900, 500), card('EX1_543', 10, 5, 5)],
    coinPlayInfo: [{ coinPlay: 'play', totalGames: 60, wins: 40, cardsData: [card('EX1_029', 1, 50, 30)] }, { coinPlay: 'coin', totalGames: 40, wins: 20, cardsData: [] }],
    matchupInfo: [{ opponentClass: 'priest', totalGames: 30, wins: 9, cardsData: [card('EX1_029', 1, 20, 6)] }],
  });
  const put = (patch, day, games) => {
    const top = path.join(hs, 'firestone', patch, day, 'constructed', 'standard');
    for (const rank of ['bronze-gold', 'platinum', 'diamond', 'legend', 'top-2000-legend']) gz(path.join(top, 'archetype', rank, '7.json.gz'), arch(games, games / 2));
    gz(path.join(top, 'decks.diamond.last-patch.json.gz'), { deckStats: [{ archetypeId: 7, playerClass: 'hunter', totalGames: 900, decklist: HUNTER }] });
  };
  put('1.0-1', '2027-01-01', 100_000);
  const made = path.join(dir, 'out');
  const run = () => spawnSync(process.execPath, ['--no-warnings', path.join(ROOT, 'scripts/cardbot-counts.mjs'), '--data', data, '--out', made], { encoding: 'utf8' });
  let ran = run();
  assert.equal(ran.status, 0, ran.stderr);
  const first = JSON.parse(fs.readFileSync(path.join(made, 'standard.json'), 'utf8'));
  const got = readTable(first);
  assert.equal(got.patch, '1.0');
  assert.deepEqual(got.decks.map((each) => [each.name, each.cls, each.all, each.first, each.coin]), [['TRIAL HUNTER', 'HUNTER', [400_000, 200_000], [240, 160], [160, 80]]], 'four ranks added up; the top 2,000 are in legend already');
  const leper = got.decks[0].cards.find((each) => each.name === 'Leper Gnome');
  assert.deepEqual([leper.copies, leper.held, leper.offered, leper.kept, leper.hand, leper.first, leper.against[got.classes.indexOf('PRIEST')]], [2, 1, 40, 16, [4000, 2400], [200, 120], [80, 24]]);
  assert.ok(!got.decks[0].cards.some((each) => each.name === 'King Krush'), 'a card in next to no list is left out');
  // A new patch with few games: the older file stays, and says so.
  put('2.0-2', '2027-01-05', 2000);
  fs.rmSync(path.join(hs, 'firestone', '1.0-1'), { recursive: true });
  ran = run();
  assert.match(ran.stdout, /standard: only 8000 games on 2027-01-05, the older file stays/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(made, 'standard.json'), 'utf8')).patch, '1.0');
  assert.ok(!fs.readdirSync(made).some((file) => file.endsWith('.part')));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('  ok  8. the script: added up as put in, and a thin new patch leaves the old');
  console.log('check-cardbot-counts: 8 steps passed');
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
