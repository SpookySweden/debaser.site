/*
 * CARDBOT's match reader (SPEC-cardbot.md, push 3), offline: Power.log lines -> what LIVE shows during a match.
 *   npx tsc app/lib/cardbot/hearthstone/events.ts app/lib/cardbot/hearthstone/odds.ts app/lib/cardbot/live/match-words.ts app/lib/cardbot/live/reader.ts --rootDir app --outDir Temp/cardbot-match-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --lib es2020,dom --strict
 *   node Temp/check-cardbot-match.cjs
 *
 * - the line parser: entity mentions (a number, `[...]` with a nested `[cardType=INVALID]`, GameEntity, a BattleTag with
 *   spaces), tags and block types written as numbers, old `ACTION_START` lines, only GameState lines
 * - every fixture's answer file (check A5): each entry names its source (hand-checked: by whom, when, which lines, how;
 *   or an hslog test: file and line) or the check fails; then the reader's view of the fixture matches every entry
 * - the opponent's cards, one case per kind (SPEC kinds 1-7) on a log made here: played; secret (named when it goes
 *   off) and quest; revealed (joust, and a start-of-game reveal); discarded; burned against milled (a full hand);
 *   pulled into play; known in hand (bounced, given) and played as known; created with its maker (an entity, a card
 *   number, DISPLAYED_CREATOR first); taken and copied from you; summoned straight onto the board (folded, not in the
 *   list); enchantments and hero powers never listed; a player first named later by BattleTag
 * - cards left and the odds (check A4), each asserting the count and one card's chance: a plain draw; a tutor; a card
 *   shuffled in by name; one shuffled in unnamed; a created card put into the deck; a card removed from the deck; a
 *   burned card; a card the opponent steals; no deck picked
 * - mode and format from DebugPrintGame; Battlegrounds and Mercenaries not tracked (A7)
 * - LIVE's words for each kind, the match line, the summoned fold, an unknown card shown by its id
 * - the reader hands the newest match to the page, and starts a new one at the next CREATE_GAME
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const OUT = path.join(__dirname, 'cardbot-match-out', 'lib', 'cardbot');
const { MatchTracker, matchesIn } = require(path.join(OUT, 'hearthstone', 'events.js'));
const { parsePowerLine, entityRef } = require(path.join(OUT, 'hearthstone', 'power-parser.js'));
const { deckOdds, chanceWords } = require(path.join(OUT, 'hearthstone', 'odds.js'));
const { seenWords, summonedWords, matchLine } = require(path.join(OUT, 'live', 'match-words.js'));
const { startReader } = require(path.join(OUT, 'live', 'reader.js'));

const FIXTURES = path.join(__dirname, '..', 'app', 'lib', 'cardbot', 'fixtures');
/** A fixture's text: the hslog test logs are kept gzipped (fixtures/README.md), unzipped here with Node's own zlib. */
const readFixture = (name) => {
  const buf = fs.readFileSync(path.join(FIXTURES, name));
  return (name.endsWith('.gz') ? zlib.gunzipSync(buf) : buf).toString('latin1');
};

let passed = 0;
const tests = [];
const test = (name, run) => tests.push([name, run]);

/* ---------------------------------------------------------------- a log made here */
// HAND-MADE: every log below this line is written here, in the shape real Power.log lines take. The twelve hslog test logs
// (fixtures/README.md) show played, revealed, secrets and summoned for real, through their answer files; discarded,
// burned, milled, pulled, took, copied and a joust have no real log yet, so these hand-made lines are their only proof
// until one (Luke's own first, the owed A5 run) shows them.

const P = (msg) => `D 12:00:00.0000000 GameState.DebugPrintPower() - ${msg}`;
const G = (msg) => `D 12:00:00.0000000 GameState.DebugPrintGame() - ${msg}`;
/** An opponent's hidden card as the log mentions it. */
const hidden = (id, zone = 'HAND') => `[entityName=UNKNOWN ENTITY [cardType=INVALID] id=${id} zone=${zone} zonePos=1 cardId= player=2]`;

/** The deck list of player 1 ("you"): 15 cards, two of each. */
const LIST = Array.from({ length: 15 }, (_, i) => ({ cardId: `C${String(i + 1).padStart(2, '0')}`, count: 2 }));

/**
 * A match's opening: you are player 1 (entity 2, entities 4-33 your deck), the opponent player 2 (entity 3, 34-63),
 * heroes 64 and 66. You go first; you draw C01, C02, C03 (entities 4, 5, 6), they draw 34-37.
 */
function opening({ gameType = 'GT_RANKED', format = 'FT_STANDARD' } = {}) {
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
  out.push(
    P('FULL_ENTITY - Creating ID=64 CardID=HERO_08'),
    P('    tag=CONTROLLER value=1'),
    P('    tag=CARDTYPE value=HERO'),
    P('    tag=ZONE value=PLAY'),
    P('FULL_ENTITY - Creating ID=65 CardID=HERO_08bp'),
    P('    tag=CONTROLLER value=1'),
    P('    tag=CARDTYPE value=HERO_POWER'),
    P('    tag=ZONE value=PLAY'),
    P('FULL_ENTITY - Creating ID=66 CardID=HERO_07'),
    P('    tag=CONTROLLER value=2'),
    P('    tag=CARDTYPE value=HERO'),
    P('    tag=ZONE value=PLAY'),
    P('FULL_ENTITY - Creating ID=67 CardID=HERO_07bp'),
    P('    tag=CONTROLLER value=2'),
    P('    tag=CARDTYPE value=HERO_POWER'),
    P('    tag=ZONE value=PLAY'),
    G('BuildNumber=999999'),
    G(`GameType=${gameType}`),
    G(`FormatType=${format}`),
    G('PlayerID=1, PlayerName=Me#1111'),
    G('PlayerID=2, PlayerName=UNKNOWN HUMAN PLAYER'),
    P('BLOCK_START BlockType=TRIGGER Entity=GameEntity EffectCardId=System.Collections.Generic.List`1[System.String] EffectIndex=-1 Target=0 SubOption=-1 TriggerKeyword=TAG_NOT_SET'),
    P('    TAG_CHANGE Entity=2 tag=FIRST_PLAYER value=1 '),
    P('    TAG_CHANGE Entity=GameEntity tag=TURN value=1 '),
  );
  [4, 5, 6].forEach((id, i) => out.push(P(`    SHOW_ENTITY - Updating Entity=${id} CardID=C0${i + 1}`), P('        tag=ZONE value=HAND')));
  [34, 35, 36, 37].forEach((id) => out.push(P(`    TAG_CHANGE Entity=${id} tag=ZONE value=HAND `)));
  out.push(P('BLOCK_END'));
  return out;
}

const turn = (n) => P(`TAG_CHANGE Entity=GameEntity tag=TURN value=${n} `);
const block = (type, entity, lines) => [P(`BLOCK_START BlockType=${type} Entity=${entity} EffectCardId=System.Collections.Generic.List\`1[System.String] EffectIndex=0 Target=0 SubOption=-1 `), ...lines.map((l) => P(`    ${l}`)), P('BLOCK_END')];
/** The opponent plays the hidden card `id` from hand as `card`, into `zone`. */
const oppPlays = (id, card, zone = 'PLAY', extra = []) => block('PLAY', hidden(id), [`SHOW_ENTITY - Updating Entity=${hidden(id)} CardID=${card}`, `    tag=ZONE value=${zone}`, ...extra.map((x) => `    ${x}`)]);

function view(lines) {
  const t = new MatchTracker();
  for (const l of lines) t.line(l);
  t.finish();
  return t.view();
}
const seen = (v) => v.opponent.seen.map((s) => ({ how: s.how, card: s.card, turn: s.turn }));

/* ---------------------------------------------------------------- the line parser */

test('parser: entity mentions, numbered tags and blocks, old ACTION_START, GameState only', () => {
  assert.deepEqual(entityRef('45'), { id: 45, cardId: null });
  assert.deepEqual(entityRef('[entityName=UNKNOWN ENTITY [cardType=INVALID] id=93 zone=DECK zonePos=0 cardId= player=1]'), { id: 93, cardId: null });
  assert.deepEqual(entityRef('[entityName=Biology Project id=52 zone=HAND zonePos=1 cardId=BOT_054 player=2]'), { id: 52, cardId: 'BOT_054' });
  assert.deepEqual(entityRef('Some Name#1234'), { name: 'Some Name#1234' });
  assert.deepEqual(parsePowerLine(P('TAG_CHANGE Entity=GameEntity tag=TURN value=3 ')), { kind: 'tag-change', entity: { name: 'GameEntity' }, tag: 'TURN', value: '3' });
  assert.deepEqual(parsePowerLine(P('        tag=313 value=7')), { kind: 'tag', tag: 'CREATOR', value: '7' });
  assert.deepEqual(parsePowerLine(P('TAG_CHANGE Entity=Some Name#1234 tag=PLAYSTATE value=WON ')).entity, { name: 'Some Name#1234' });
  assert.equal(parsePowerLine(P('BLOCK_START BlockType=7 Entity=12 EffectCardId= EffectIndex=0 Target=0 SubOption=-1')).blockType, 'PLAY');
  assert.deepEqual(parsePowerLine(P('ACTION_START Entity=[name=Fireball id=40 zone=HAND zonePos=2 cardId=CS2_029 player=2] BlockType=PLAY Index=0 Target=0')), {
    kind: 'block-start',
    blockType: 'PLAY',
    entity: { id: 40, cardId: 'CS2_029' },
  });
  assert.deepEqual(parsePowerLine(P('ACTION_END')), { kind: 'block-end' });
  assert.equal(parsePowerLine('D 12:00:00.0 PowerTaskList.DebugPrintPower() -     TAG_CHANGE Entity=GameEntity tag=TURN value=3'), null);
  assert.deepEqual(parsePowerLine(G('PlayerID=2, PlayerName=UNKNOWN HUMAN PLAYER')), { kind: 'player-name', playerId: 2, name: 'UNKNOWN HUMAN PLAYER' });
  assert.deepEqual(parsePowerLine(P('FULL_ENTITY - Creating ID=93 CardID=')), { kind: 'full-entity', id: 93, cardId: null });
});

/* ---------------------------------------------------------------- the fixtures and their answers (A5) */

/** A dotted path into the view; a `[key=value]` step keeps a list's entries whose key is that value (`opponent.seen[how=secret]`). */
function get(object, dotted) {
  return dotted.split('.').reduce((o, step) => {
    const [, k, key, value] = /^(\w+)(?:\[(\w+)=(.*)\])?$/.exec(step) ?? [];
    const got = o === undefined || o === null || k === undefined ? undefined : o[k];
    if (key === undefined) return got;
    return Array.isArray(got) ? got.filter((x) => String(x[key]) === value) : undefined;
  }, object);
}

function sourceProblem(source) {
  if (!source || typeof source !== 'object') return 'no source';
  if (source.kind === 'hand-checked') {
    if (!source.by || !source.date || !Array.isArray(source.lines) || !source.how) return 'hand-checked needs by, date, lines and how';
    return null;
  }
  if (source.kind === 'hslog test') return source.file && source.line ? null : 'hslog test needs file and line';  return `unknown source kind ${source.kind}`;
}

/** Each entry reads the match its own `match` names (0 = the log's first), else the answer file's, else the first. */
function checkAnswer(answer, matches) {
  for (const entry of answer.entries) {
    const why = sourceProblem(entry.source);
    assert.equal(why, null, `${answer.fixture}: ${entry.path}: ${why}`);
    const which = entry.match ?? answer.match ?? 0;
    assert.ok(matches[which], `${answer.fixture}: match ${which} is in the log (${matches.length} found)`);
    const got = get(matches[which], entry.path);
    if (Array.isArray(entry.expect)) {
      assert.ok(Array.isArray(got), `${entry.path} is a list`);
      assert.equal(got.length, entry.expect.length, `${entry.path}: ${got.length} entries, expected ${entry.expect.length}: ${JSON.stringify(got.map((g) => [g.how, g.card, g.turn]))}`);
      entry.expect.forEach((want, i) => {
        for (const [k, v] of Object.entries(want)) assert.deepEqual(got[i][k], v, `${entry.path}[${i}].${k}`);
      });
    } else {
      assert.deepEqual(got, entry.expect, `${entry.path} (match ${which})`);
    }
  }
}

test('A5: every answer entry names its source; an entry without one fails', () => {
  const answers = fs.readdirSync(FIXTURES).filter((f) => f.endsWith('.answer.json'));
  assert.ok(answers.length >= 1, 'at least one answer file');
  for (const file of answers) {
    const answer = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), 'utf8'));
    assert.ok(fs.existsSync(path.join(FIXTURES, answer.fixture)), `${file} names a fixture that is there`);
    for (const entry of answer.entries) assert.equal(sourceProblem(entry.source), null, `${file}: ${entry.path}`);
    if (answer.matches !== undefined) assert.equal(sourceProblem(answer.matches.source), null, `${file}: matches`);
  }
  // The rule itself catches an answer with no source, and a hand check that doesn't say which lines.
  assert.notEqual(sourceProblem(undefined), null);
  assert.notEqual(sourceProblem({ kind: 'hand-checked', by: 'x', date: 'y', how: 'z' }), null);
  assert.notEqual(sourceProblem({ kind: 'hslog test', file: 'tests/test_logs.py' }), null);
});

for (const file of fs.readdirSync(FIXTURES).filter((f) => f.endsWith('.answer.json'))) {
  test(`A5: ${file.replace('.answer.json', '')} matches its answer file`, () => {
    const answer = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), 'utf8'));
    const matches = matchesIn(readFixture(answer.fixture));
    assert.ok(matches.length >= 1);
    // How many matches the log holds is an entry too, with its own source.
    if (answer.matches !== undefined) assert.equal(matches.length, answer.matches.expect, `${answer.fixture}: ${matches.length} matches`);
    checkAnswer(answer, matches);
  });
}

/* ---------------------------------------------------------------- the opponent's cards, kind by kind */

test('kind 1: played from hand, with its turn; hero powers and your own plays are not listed', () => {
  const v = view([
    ...opening(),
    turn(2),
    ...oppPlays(34, 'O01'),
    ...block('PLAY', '[entityName=Life Tap id=67 zone=PLAY zonePos=0 cardId=HERO_07bp player=2]', []),
    turn(3),
    ...block('PLAY', '[entityName=Card id=4 zone=HAND zonePos=1 cardId=C01 player=1]', ['TAG_CHANGE Entity=4 tag=ZONE value=PLAY ']),
    turn(4),
    ...oppPlays(35, 'O02', 'PLAY'),
  ]);
  assert.deepEqual(seen(v), [
    { how: 'played', card: 'O01', turn: 1 },
    { how: 'played', card: 'O02', turn: 2 },
  ]);
  assert.equal(v.opponent.hand, 2);
  assert.equal(v.opponent.deck, 26);
});

test('kind 2: a secret shows its class unnamed, then its name and turn when it goes off; a quest is named', () => {
  const lines = [...opening(), turn(2), ...block('PLAY', hidden(34), ['TAG_CHANGE Entity=34 tag=CLASS value=MAGE ', 'TAG_CHANGE Entity=34 tag=219 value=1 ', 'TAG_CHANGE Entity=34 tag=ZONE value=SECRET '])];
  let v = view(lines);
  assert.deepEqual(seen(v), [{ how: 'secret', card: null, turn: 1 }]);
  assert.equal(v.opponent.seen[0].cls, 'MAGE');
  v = view([...lines, turn(5), ...block('TRIGGER', hidden(34, 'SECRET'), [`SHOW_ENTITY - Updating Entity=${hidden(34, 'SECRET')} CardID=O02`, '    tag=ZONE value=GRAVEYARD'])]);
  assert.deepEqual(seen(v), [{ how: 'secret', card: 'O02', turn: 1 }]);
  assert.equal(v.opponent.seen[0].triggered, 3);
  v = view([...opening(), turn(2), ...oppPlays(35, 'O03', 'SECRET', ['tag=QUEST value=1'])]);
  assert.deepEqual(seen(v), [{ how: 'quest', card: 'O03', turn: 1 }]);
});

test('kind 3: revealed in deck (joust, start of game), discarded, burned with a full hand, milled, pulled into play', () => {
  let v = view([...opening(), turn(2), ...block('JOUST', hidden(34), [`SHOW_ENTITY - Updating Entity=${hidden(40, 'DECK')} CardID=O05`, `HIDE_ENTITY - Entity=${hidden(40, 'DECK')} tag=ZONE value=DECK`])]);
  assert.deepEqual(seen(v), [{ how: 'revealed', card: 'O05', turn: 1 }]);
  assert.equal(v.opponent.seen[0].joust, true);
  assert.equal(v.opponent.deck, 26, 'the jousted card is still in their deck');
  v = view([...opening(), ...block('TRIGGER', hidden(41, 'DECK'), [`SHOW_ENTITY - Updating Entity=${hidden(41, 'DECK')} CardID=REV_018`, `HIDE_ENTITY - Entity=${hidden(41, 'DECK')} tag=ZONE value=DECK`])]);
  assert.deepEqual(seen(v), [{ how: 'revealed', card: 'REV_018', turn: 1 }]);
  assert.equal(v.opponent.seen[0].joust, false);
  v = view([...opening(), turn(2), ...block('TRIGGER', '12', [`SHOW_ENTITY - Updating Entity=${hidden(36)} CardID=O06`, '    tag=ZONE value=GRAVEYARD'])]);
  assert.deepEqual(seen(v), [{ how: 'discarded', card: 'O06', turn: 1 }]);
  const burn = (max) => [...opening(), turn(2), P(`TAG_CHANGE Entity=3 tag=MAXHANDSIZE value=${max} `), ...block('TRIGGER', '3', [`SHOW_ENTITY - Updating Entity=${hidden(50, 'DECK')} CardID=O07`, '    tag=ZONE value=GRAVEYARD'])];
  assert.deepEqual(seen(view(burn(4))), [{ how: 'burned', card: 'O07', turn: 1 }], 'four in hand, four the most: burned');
  assert.deepEqual(seen(view(burn(10))), [{ how: 'milled', card: 'O07', turn: 1 }], 'room in hand: milled');
  v = view([...opening(), turn(2), ...block('TRIGGER', '12', [`SHOW_ENTITY - Updating Entity=${hidden(51, 'DECK')} CardID=O08`, '    tag=ZONE value=PLAY'])]);
  assert.deepEqual(seen(v), [{ how: 'pulled', card: 'O08', turn: 1 }]);
  assert.equal(v.opponent.seen[0].from, 'DECK');
});

test('kind 4: a bounced card stays known in hand and is played "was known"; a card given to them is known in hand', () => {
  const bounced = [...opening(), turn(2), ...oppPlays(34, 'O01'), turn(3), ...block('TRIGGER', '4', ['TAG_CHANGE Entity=34 tag=ZONE value=HAND ', 'HIDE_ENTITY - Entity=34 tag=ZONE value=HAND'])];
  let v = view(bounced);
  assert.deepEqual(v.opponent.knownInHand.map((s) => s.card), ['O01']);
  v = view([...bounced, turn(4), ...oppPlays(34, 'O01')]);
  assert.deepEqual(seen(v), [
    { how: 'played', card: 'O01', turn: 1 },
    { how: 'played', card: 'O01', turn: 2 },
  ]);
  assert.deepEqual(v.opponent.seen.map((s) => s.wasKnown), [false, true]);
  assert.deepEqual(v.opponent.knownInHand, []);
  v = view([...opening(), turn(2), ...oppPlays(34, 'O01'), ...block('TRIGGER', '34', ['FULL_ENTITY - Creating ID=110 CardID=O10', '    tag=CONTROLLER value=2', '    tag=ZONE value=HAND', '    tag=CREATOR value=34'])]);
  assert.deepEqual(v.opponent.knownInHand.map((s) => [s.card, s.created, s.by]), [['O10', true, 'O01']]);
});

test('kind 5: a created card is marked with its maker (entity, DISPLAYED_CREATOR first, or a card number) and never counted as a starting card', () => {
  const made = (tags) => [...opening(), turn(2), ...oppPlays(34, 'O01'), ...block('TRIGGER', '34', ['FULL_ENTITY - Creating ID=111 CardID=', '    tag=CONTROLLER value=2', '    tag=ZONE value=HAND', ...tags.map((t) => `    ${t}`)]), turn(4), ...oppPlays(111, 'O11')];
  let v = view(made(['tag=CREATOR value=34']));
  assert.deepEqual(v.opponent.seen.map((s) => [s.how, s.card, s.created, s.by]), [
    ['played', 'O01', false, null],
    ['played', 'O11', true, 'O01'],
  ]);
  v = view(made(['tag=CREATOR value=34', 'tag=385 value=4']));
  assert.equal(v.opponent.seen[1].by, 'C01', 'DISPLAYED_CREATOR names what the game shows');
  v = view(made(['tag=CREATOR value=1', 'tag=1284 value=12345']));
  assert.deepEqual([v.opponent.seen[1].by, v.opponent.seen[1].byDbf], [null, 12345], 'the game entity is no maker; the card number is kept');
  assert.equal(v.opponent.startingSize, 30);
  assert.equal(v.opponent.startingUnseen, 26);
});

test('kind 6: a card taken from you, and a copy of yours', () => {
  let v = view([...opening(), turn(2), ...block('PLAY', hidden(34), [`SHOW_ENTITY - Updating Entity=${hidden(34)} CardID=O01`, '    tag=ZONE value=PLAY', 'TAG_CHANGE Entity=5 tag=CONTROLLER value=2 '])]);
  assert.deepEqual(seen(v), [
    { how: 'played', card: 'O01', turn: 1 },
    { how: 'took', card: 'C02', turn: 1 },
  ]);
  v = view([...opening(), turn(2), ...block('TRIGGER', '34', ['FULL_ENTITY - Creating ID=112 CardID=C01', '    tag=CONTROLLER value=2', '    tag=ZONE value=HAND', '    tag=CREATOR value=66', '    tag=1565 value=4'])]);
  assert.deepEqual(seen(v), [{ how: 'copied', card: 'C01', turn: 1 }]);
});

test('kind 7: tokens made straight onto the board are folded apart; enchantments never listed', () => {
  const v = view([
    ...opening(),
    turn(2),
    ...oppPlays(34, 'O01'),
    ...block('TRIGGER', '34', [
      'FULL_ENTITY - Creating ID=113 CardID=T01',
      '    tag=CONTROLLER value=2',
      '    tag=CARDTYPE value=MINION',
      '    tag=ZONE value=PLAY',
      '    tag=CREATOR value=34',
      'FULL_ENTITY - Creating ID=114 CardID=E01',
      '    tag=CONTROLLER value=2',
      '    tag=CARDTYPE value=ENCHANTMENT',
      '    tag=ZONE value=PLAY',
    ]),
  ]);
  assert.deepEqual(seen(v), [{ how: 'played', card: 'O01', turn: 1 }]);
  assert.deepEqual(v.opponent.summoned.map((s) => [s.card, s.by]), [['T01', 'O01']]);
});

test('players: the opponent named later by BattleTag is the player still unnamed; you are found by your shown cards', () => {
  const v = view([...opening(), P('TAG_CHANGE Entity=Them#2222 tag=PLAYSTATE value=WON '), P('TAG_CHANGE Entity=Me#1111 tag=PLAYSTATE value=LOST ')]);
  assert.equal(v.you.found, true);
  assert.equal(v.result, 'LOST');
  assert.equal(v.you.first, true);
  assert.equal(v.you.hero, 'HERO_08');
  assert.equal(v.opponent.hero, 'HERO_07');
});

test('A7: mode and format from DebugPrintGame; Battlegrounds and Mercenaries not tracked', () => {
  let v = view(opening({ gameType: 'GT_CASUAL', format: 'FT_TWIST' }));
  assert.deepEqual([v.mode, v.format, v.tracked], ['CASUAL', 'TWIST', true]);
  v = view(opening({ gameType: 'GT_TAVERNBRAWL' }));
  assert.deepEqual([v.mode, v.tracked], ['TAVERN BRAWL', true]);
  v = view(opening({ gameType: 'GT_BATTLEGROUNDS' }));
  assert.deepEqual([v.mode, v.tracked], ['BATTLEGROUNDS', false]);
  v = view(opening({ gameType: 'GT_MERCENARIES_PVP' }));
  assert.deepEqual([v.mode, v.tracked], ['MERCENARIES', false]);
  assert.equal(matchLine(v), 'NOT TRACKED: MERCENARIES');
});

/* ---------------------------------------------------------------- cards left and the odds (A4) */

const odds = (lines) => deckOdds(LIST, view(lines).you.deck);
const row = (o, id) => o.rows.find((r) => r.cardId === id);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`);

test('A4: after the opening, 27 left; a drawn card has one copy left', () => {
  const o = odds(opening());
  assert.equal(o.count, 27);
  assert.equal(row(o, 'C01').left, 1);
  near(row(o, 'C01').chance, 1 / 27);
  near(row(o, 'C04').chance, 2 / 27);
  assert.deepEqual([o.unknown, o.unseenLeft], [0, 0]);
});

test('A4: a plain draw', () => {
  const o = odds([...opening(), turn(3), ...block('TRIGGER', '2', ['SHOW_ENTITY - Updating Entity=7 CardID=C04', '    tag=ZONE value=HAND'])]);
  assert.equal(o.count, 26);
  near(row(o, 'C04').chance, 1 / 26);
});

test('A4: a tutor (a card pulled to hand by a card played)', () => {
  const o = odds([...opening(), turn(3), ...block('PLAY', '4', ['TAG_CHANGE Entity=4 tag=ZONE value=PLAY ', 'SHOW_ENTITY - Updating Entity=8 CardID=C05', '    tag=ZONE value=HAND'])]);
  assert.equal(o.count, 26);
  near(row(o, 'C05').chance, 1 / 26);
  assert.equal(row(o, 'C01').left, 1);
});

test('A4: a card shuffled in by name', () => {
  const o = odds([...opening(), turn(3), ...block('POWER', '4', ['FULL_ENTITY - Creating ID=100 CardID=X99', '    tag=CONTROLLER value=1', '    tag=ZONE value=DECK'])]);
  assert.equal(o.count, 28);
  near(row(o, 'X99').chance, 1 / 28);
  near(row(o, 'C04').chance, 2 / 28);
  assert.equal(row(o, 'X99').inList, 0);
});

test('A4: a card shuffled in unnamed', () => {
  const o = odds([...opening(), turn(3), ...block('POWER', '4', ['FULL_ENTITY - Creating ID=101 CardID=', '    tag=CONTROLLER value=1', '    tag=ZONE value=DECK'])]);
  assert.equal(o.count, 28);
  assert.equal(o.unknown, 1);
  near(row(o, 'C04').chance, 2 / 28);
});

test('A4: a created copy of a deck card put into the deck', () => {
  const o = odds([...opening(), turn(3), ...block('POWER', '4', ['FULL_ENTITY - Creating ID=102 CardID=C04', '    tag=CONTROLLER value=1', '    tag=ZONE value=DECK', '    tag=CREATOR value=4'])]);
  assert.equal(o.count, 28);
  assert.equal(row(o, 'C04').left, 3);
  near(row(o, 'C04').chance, 3 / 28);
});

test('A4: a card removed from the deck unseen', () => {
  const o = odds([...opening(), turn(3), ...block('POWER', '34', ['TAG_CHANGE Entity=9 tag=ZONE value=REMOVEDFROMGAME '])]);
  assert.equal(o.count, 26);
  assert.equal(o.unseenLeft, 1);
  near(row(o, 'C04').chance, 2 / 26);
});

test('A4: a burned card', () => {
  const o = odds([...opening(), turn(3), ...block('TRIGGER', '2', ['SHOW_ENTITY - Updating Entity=9 CardID=C06', '    tag=ZONE value=GRAVEYARD'])]);
  assert.equal(o.count, 26);
  near(row(o, 'C06').chance, 1 / 26);
  assert.equal(o.unseenLeft, 0);
});

test('A4: a card the opponent steals from your deck (unnamed, then named)', () => {
  let lines = [...opening(), turn(2), ...block('PLAY', hidden(34), [`SHOW_ENTITY - Updating Entity=${hidden(34)} CardID=O01`, '    tag=ZONE value=PLAY', 'TAG_CHANGE Entity=10 tag=CONTROLLER value=2 ', 'TAG_CHANGE Entity=10 tag=ZONE value=HAND '])];
  let o = odds(lines);
  assert.equal(o.count, 26);
  assert.equal(o.unseenLeft, 1);
  near(row(o, 'C04').chance, 2 / 26);
  lines = [...opening(), turn(2), ...block('PLAY', hidden(34), [`SHOW_ENTITY - Updating Entity=${hidden(34)} CardID=O01`, '    tag=ZONE value=PLAY', 'SHOW_ENTITY - Updating Entity=11 CardID=C07', '    tag=CONTROLLER value=2', '    tag=ZONE value=PLAY'])];
  o = odds(lines);
  assert.equal(o.count, 26);
  near(row(o, 'C07').chance, 1 / 26);
  assert.deepEqual(seen(view(lines)).map((s) => s.how), ['played', 'took']);
});

test('A4: no deck picked: the count and the unknown gap only; chance words', () => {
  const o = deckOdds([], view(opening()).you.deck);
  assert.deepEqual([o.count, o.rows.length, o.unknown], [27, 0, 27]);
  assert.equal(chanceWords(1 / 27), '4%');
  assert.equal(chanceWords(0.004), '<1%');
  assert.equal(chanceWords(0), '0%');
});

test('A4: a chance is never past 100% (starting cards left the deck unseen)', () => {
  const o = deckOdds([{ cardId: 'C01', count: 2 }], { count: 1, namedInDeck: [], openingNamed: [], openingUnnamedInDeck: 1, addedUnnamedInDeck: 0 });
  assert.equal(row(o, 'C01').left, 2);
  assert.equal(row(o, 'C01').chance, 1);
  assert.equal(chanceWords(row(o, 'C01').chance), '100%');
});

test('A4: a drawn card that turns into another still counts as the list card it was', () => {
  const o = odds([...opening(), turn(3), ...block('POWER', '34', ['CHANGE_ENTITY - Updating Entity=4 CardID=X50', '    tag=ZONE value=HAND'])]);
  assert.equal(row(o, 'C01').left, 1, 'C01 was drawn: one left');
  assert.equal(row(o, 'X50'), undefined, 'X50 is not in the deck');
});

/* ---------------------------------------------------------------- the reader reads while the game writes */

test('a packet cut between two reads: the page looking in between loses none of its lines', () => {
  // The opponent's card is named (SHOW_ENTITY) in one read and its zone line comes in the next.
  const lines = [...opening(), turn(2), ...oppPlays(34, 'O01')];
  const cut = lines.findIndex((l) => l.includes('SHOW_ENTITY') && l.includes('CardID=O01'));
  assert.ok(cut > 0 && lines[cut + 1].includes('tag=ZONE value=PLAY'));
  const t = new MatchTracker();
  for (const l of lines.slice(0, cut + 1)) t.line(l);
  assert.deepEqual(t.view().opponent.seen, [], 'nothing yet: the zone line is not written');
  for (const l of lines.slice(cut + 1)) t.line(l);
  assert.deepEqual(seen(t.view()), [{ how: 'played', card: 'O01', turn: 1 }]);
  assert.equal(t.view().opponent.hand, 3);
  // A log that ends on an open packet (a token made as the file ends): the page reads without closing it, and
  // finish() (the whole file read, or the next match begun) settles it.
  const u = new MatchTracker();
  const token = ['FULL_ENTITY - Creating ID=113 CardID=T01', '    tag=CONTROLLER value=2', '    tag=CARDTYPE value=MINION', '    tag=ZONE value=PLAY', '    tag=CREATOR value=34'];
  for (const l of [...lines, ...token.map(P)]) u.line(l);
  assert.equal(u.view().opponent.summoned.length, 0, 'still open: the page reads, it never closes the packet');
  u.finish();
  assert.equal(u.view().opponent.summoned.length, 1);
});

/* ---------------------------------------------------------------- LIVE's words */

const NAMES = { O01: 'Fireball', C01: 'Frostbolt', O02: 'Counterspell', T01: 'Silver Hand Recruit' };
const nameOf = { id: (id) => NAMES[id] ?? id, dbf: (n) => (n === 12345 ? 'Cinderstorm Mage' : null) };
const entry = (over) => ({ entity: 1, card: 'O01', how: 'played', turn: 5, created: false, byEntity: null, by: null, byDbf: null, wasKnown: false, triggered: null, cls: null, from: null, joust: false, ...over });

test('words: each kind as LIVE writes it; an unknown card by its id; the summoned fold; the match line', () => {
  assert.equal(seenWords(entry({}), nameOf), 'T5 PLAYED Fireball');
  assert.equal(seenWords(entry({ created: true, byDbf: 12345 }), nameOf), 'T5 PLAYED Fireball (created by Cinderstorm Mage)');
  assert.equal(seenWords(entry({ created: true }), nameOf), 'T5 PLAYED Fireball (created)');
  assert.equal(seenWords(entry({ wasKnown: true }), nameOf), 'T5 PLAYED Fireball (was known)');
  assert.equal(seenWords(entry({ how: 'secret', card: null, turn: 4, cls: 'MAGE' }), nameOf), 'T4 SECRET (MAGE, unknown)');
  assert.equal(seenWords(entry({ how: 'secret', card: 'O02', turn: 4, triggered: 6 }), nameOf), 'T4 SECRET Counterspell (triggered T6)');
  assert.equal(seenWords(entry({ how: 'revealed', joust: true }), nameOf), 'T5 REVEALED (joust), in deck: Fireball');
  assert.equal(seenWords(entry({ how: 'discarded' }), nameOf), 'T5 DISCARDED Fireball');
  assert.equal(seenWords(entry({ how: 'burned' }), nameOf), 'T5 BURNED Fireball');
  assert.equal(seenWords(entry({ how: 'milled' }), nameOf), 'T5 MILLED / DESTROYED FROM DECK Fireball');
  assert.equal(seenWords(entry({ how: 'pulled', from: 'DECK' }), nameOf), 'T5 PULLED FROM DECK Fireball');
  assert.equal(seenWords(entry({ how: 'took', card: 'C01', turn: 7 }), nameOf), 'T7 TOOK your Frostbolt');
  assert.equal(seenWords(entry({ how: 'copied', card: 'C01', turn: 3, by: 'O01' }), nameOf), 'T3 COPIED your Frostbolt (Fireball)');
  assert.equal(seenWords(entry({ card: 'NEW_999' }), nameOf), 'T5 PLAYED NEW_999', 'a card newer than the card data shows its id');
  const recruits = [1, 2, 3, 4].map((e) => entry({ entity: e, how: 'summoned', card: 'T01' }));
  assert.equal(summonedWords([...recruits, entry({ how: 'summoned', card: 'O01' })], nameOf), '+ 5 summoned (Silver Hand Recruit x4, Fireball)');
  const fixture = matchesIn(readFixture('186852_hearthstone_access_eoe.power.log'))[0];
  assert.equal(matchLine(fixture), 'RANKED · WILD · MATCH OVER: LOST · YOU HAD THE COIN');
  assert.equal(matchLine(view([...opening(), turn(3)])), 'RANKED · STANDARD · TURN 2 · YOU WENT FIRST', 'whose turn unknown until the log marks it');
  const marked = [...opening(), turn(3), P('TAG_CHANGE Entity=Me#1111 tag=CURRENT_PLAYER value=1 '), P('TAG_CHANGE Entity=UNKNOWN HUMAN PLAYER tag=CURRENT_PLAYER value=0 ')];
  assert.equal(matchLine(view(marked)), 'RANKED · STANDARD · TURN 2 · YOUR TURN · YOU WENT FIRST');
  assert.equal(matchLine(view([...marked, turn(4), P('TAG_CHANGE Entity=Me#1111 tag=CURRENT_PLAYER value=0 ')])), 'RANKED · STANDARD · TURN 2 · THEIR TURN · YOU WENT FIRST');
});

/* ---------------------------------------------------------------- the reader hands the match to the page */

test('reader: the newest match goes to the page with each status; a new CREATE_GAME starts a new one', async () => {
  const text = [...opening(), turn(2), ...oppPlays(34, 'O01'), P('TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE '), ...opening({ gameType: 'GT_CASUAL' }), turn(2)].join('\r\n') + '\r\n';
  const bytes = Buffer.from(text, 'latin1');
  const file = { kind: 'file', name: 'Power.log', getFile: async () => ({ size: bytes.length, lastModified: 1, slice: (a, b) => ({ arrayBuffer: async () => bytes.subarray(a, b) }) }) };
  const launch = { kind: 'directory', name: 'Hearthstone_2026_12_06_12_00_00', async *values() { yield file; }, getFileHandle: async () => file };
  const folder = { kind: 'directory', name: 'Hearthstone-Logs', async *values() { yield launch; }, getDirectoryHandle: async () => launch };
  const said = [];
  const timers = [];
  const clock = { now: () => 0, later: (run) => (timers.push(run), timers.length), cancel: () => undefined };
  const reader = startReader(folder, 'Hearthstone-Logs', (m) => said.push(m), clock, () => null, async () => undefined);
  for (let i = 0; i < 50 && said.length === 0; i += 1) await new Promise((r) => setImmediate(r));
  reader.stop();
  assert.ok(said.length >= 1, 'the reader said something');
  const last = said[said.length - 1];
  assert.equal(last.status.kind, 'connected', JSON.stringify(last.status));
  assert.ok(last.match, 'a match is handed over');
  assert.equal(last.match.mode, 'CASUAL', 'the newest match');
  assert.deepEqual(last.match.opponent.seen, []);
});

(async () => {
  for (const [name, run] of tests) {
    try {
      await run();
      passed += 1;
      console.log(`ok   ${name}`);
    } catch (error) {
      console.log(`FAIL ${name}\n     ${error.message.split('\n').join('\n     ')}`);
      process.exitCode = 1;
    }
  }
  console.log(`\n${passed} passed, ${tests.length - passed} failed`);
})();
