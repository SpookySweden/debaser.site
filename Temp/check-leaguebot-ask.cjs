/*
 * LEAGUEBOT's ASK FOR A BUILD (SPEC-leaguebot-builds.md, push 4), offline: the quick matcher over a frozen copy of the real
 * lexicon (patch 16_23's tag words, also.json, Data Dragon's names: Temp/leaguebot-ask-fixture.json), a hand-made index,
 * no model and no network. Red first in the same call: six planted bugs (in copies of the compiled files) must each make
 * a section fail, or the check itself fails.
 *   npx tsc app/lib/leaguebot/builds/ask.ts --rootDir app --outDir Temp/leaguebot-ask-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-ask.cjs
 *
 * A. readings: tags, lanes and champions for questions players type; stop words neither placed nor listed; lanes before
 *    tags ("jungler"); "beats / vs / counter to" turn a tag into its counter; a champion after "vs" is a matchup, left
 *    unplaced; typos within the limit placed ("tnaky", "supprot"), beyond it left ("torky"); contradicting tags: the
 *    first stands, the second is listed as clashed and the reading is not sure
 * B. how many it reads: of the 80 tuning questions at least 80% sure (the coordinator's line for no fallback library);
 *    the 20 held-out questions, written before they were run and never tuned on, printed as they come
 * C. ranking and picking: in the lanes and champions named, most tags first, then most played; at most 12 listed and the
 *    total still counted; nothing read is nothing found; tags taken off are searched again from the index's own tags only
 * D. limits: 20 an hour and 60 a day per visitor, in memory; the 21st in an hour refused with when it lifts; another
 *    visitor unaffected; the words on screen ("20 ASKS AN HOUR: AGAIN AT 14:05")
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const out = path.join(__dirname, 'leaguebot-ask-out', 'lib/leaguebot/builds');
const fixture = require('./leaguebot-ask-fixture.json');

/** A copy of a compiled file with one line changed, loaded beside the original so its requires still resolve. */
function planted(file, from, to) {
  const text = fs.readFileSync(path.join(out, file), 'utf8');
  if (!text.includes(from)) throw new Error(`planted bug: "${from}" not found in ${file}`);
  const copy = path.join(out, file.replace(/\.js$/, `.planted${(planted.n = (planted.n ?? 0) + 1)}.js`));
  fs.writeFileSync(copy, text.replace(from, to));
  delete require.cache[copy];
  return require(copy);
}

const real = { m: require(path.join(out, 'match.js')), a: require(path.join(out, 'ask.js')) };

const lexiconOf = (m) => m.buildLexicon({ words: fixture.words, also: fixture.also, champions: fixture.names });
const id = (name) => Number(Object.keys(fixture.names).find((k) => fixture.names[k] === name));

/** Expected readings: [question, tags, lanes, champion names, unplaced, clashed, sure]. */
const READINGS = [
  ['tanky ap top', ['tanky', 'magic-damage'], ['TOP'], [], [], [], true],
  ['adc that beats assassins', ['vs-burst'], ['BOTTOM'], [], [], [], true],
  ['easy jungler for a new player', ['low-difficulty'], ['JUNGLE'], [], [], [], true],
  ['mid with lots of poke', ['poke'], ['MID'], [], [], [], true],
  ['what should i play to climb', ['solo-queue-friendly'], [], [], [], [], true],
  ['good against tanks top', ['vs-tanks'], ['TOP'], [], [], [], true],
  ['counter to splitpushers', ['vs-splitpush'], [], [], [], [], true],
  ['jungler with good ganks', ['gank-ready'], ['JUNGLE'], [], [], [], true],
  ['buffed champions this patch', ['n:buffed'], [], [], [], [], true],
  ['squishy and tanky top', ['fragile'], ['TOP'], [], [], ['tanky'], false],
  ['tanky and squishy', ['tanky'], [], [], [], ['squishy'], false],
  ['tnaky top', ['tanky'], ['TOP'], [], [], [], true],
  ['supprot that heals', ['healing'], ['SUPPORT'], [], [], [], true],
  ['torky top', [], ['TOP'], [], ['torky'], [], false],
  ['vs zed mid', [], ['MID'], [], ['zed'], [], false],
  ['ahri mid', [], ['MID'], ['Ahri'], [], [], true],
  ['monkey king jungle', [], ['JUNGLE'], ['Wukong'], [], [], true],
  ["kai'sa adc", [], ['BOTTOM'], ["Kai'Sa"], [], [], true],
  ['best champ', [], [], [], [], [], false],
  ['the and of', [], [], [], [], [], false],
  ['hard counter to akali mid lane', [], ['MID'], [], ['akali'], [], false],
  ['can i solo gank with trundle', ['gank-ready'], [], ['Trundle'], [], [], true],
  ['what runes for zed solo queue', ['solo-queue-friendly'], [], ['Zed'], [], [], true],
  ['best yasuo build 2024', [], [], ['Yasuo'], [], [], true],
  ['how to AP feed morde', ['magic-damage'], [], ['Mordekaiser'], ['feed'], [], false],
];

/** The tuning set (B): read while the HOUSE words were chosen, 2026-12-06. */
const TUNING = fs.readFileSync(path.join(__dirname, 'leaguebot-ask-questions.txt'), 'utf8').split(/\r?\n/).filter(Boolean);
/** Another writer's (a free model's, read by the builder), SPEC proof 4: first read 18/60 sure, then tuned on (2026-12-06). */
const OTHER = fs.readFileSync(path.join(__dirname, 'leaguebot-ask-questions-other.txt'), 'utf8').split(/\r?\n/).filter(Boolean);
/** Written before they were first run and never tuned on (2026-12-06). */
const HELD_OUT = [
  'squishy mage with lots of burst', 'easy tank for top', 'jungle champ that ganks a lot early', 'safe adc that scales',
  'support that can carry', 'assassin that is hard to catch', 'champion good vs ranged', 'mid that roams to bot',
  'beginner friendly support', 'ap bruiser top', 'kiting champ with lifesteal', 'lethal tempo adc',
  'electrocute mid assassin', 'tank that peels for carries', 'duo with my friend bot', 'something that shreds tanks',
  'fun mechanical jungler', 'anti heal support', 'split pusher who can escape', 'zed mid',
];

function sectionA(L) {
  const lex = lexiconOf(L.m);
  for (const [q, tags, lanes, champs, unplaced, clashed, sure] of READINGS) {
    const r = L.m.matchQuestion(q, lex);
    assert.deepEqual(r.tags, tags, `"${q}" tags`);
    assert.deepEqual(r.lanes, lanes, `"${q}" lanes`);
    assert.deepEqual(r.champions, champs.map(id), `"${q}" champions`);
    assert.deepEqual(r.unplaced, unplaced, `"${q}" unplaced`);
    assert.deepEqual(r.clashed, clashed, `"${q}" clashed`);
    assert.equal(r.sure, sure, `"${q}" sure`);
  }
  // The limits of a typo: none under five letters, one to eight, two from nine; one swapped pair forgiven.
  assert.deepEqual([4, 5, 8, 9].map(L.m.typoLimit), [0, 1, 1, 2]);
  assert.equal(L.m.swapped('tnaky', 'tanky'), true);
  assert.equal(L.m.swapped('tnayk', 'tanky'), false);
  assert.equal(L.m.questionWords('x'.repeat(250)).join('').length, L.m.QUESTION_MAX);
}

function share(L, questions) {
  const lex = lexiconOf(L.m);
  return questions.filter((q) => L.m.matchQuestion(q, lex).sure).length;
}

function sectionB(L, print) {
  const sure = share(L, TUNING);
  if (print) console.log(`  tuning: ${sure}/${TUNING.length} sure (${Math.round((100 * sure) / TUNING.length)}%)`);
  assert.ok(TUNING.length >= 80, 'eighty tuning questions');
  assert.ok(sure / TUNING.length >= 0.8, `tuning share ${sure}/${TUNING.length} under 80%`);
  if (print) {
    const lex = lexiconOf(L.m);
    const held = HELD_OUT.map((q) => [q, L.m.matchQuestion(q, lex)]);
    console.log(`  another writer: ${share(L, OTHER)}/${OTHER.length} sure (first read 18/60; the top-3 judgement is in the SPEC)`);
    console.log(`  held out: ${held.filter(([, r]) => r.sure).length}/${HELD_OUT.length} sure`);
    for (const [q, r] of held) if (!r.sure) console.log(`    not sure: "${q}" (${[...r.unplaced.map((w) => `NOT ${w}`), ...r.clashed.map((w) => `CLASH ${w}`)].join(', ') || 'nothing read'})`);
  }
}

const WORDS = { tanky: { word: 'TANKY' }, burst: { word: 'BURST' }, poke: { word: 'POKE' }, 'magic-damage': { word: 'MAGIC DAMAGE' } };
const build = (championId, lane, games, tags) => ({ championId, lane, games, wins: Math.round(games / 2), tags });
const INDEX = {
  ugg: '16_23',
  built: '2026-12-06T00:00:00Z',
  words: WORDS,
  builds: [
    build(1, 'TOP', 100, ['tanky']),
    build(2, 'TOP', 50, ['tanky', 'magic-damage']),
    build(3, 'MID', 900, ['tanky', 'magic-damage']),
    build(4, 'TOP', 5000, ['burst']),
    build(5, 'TOP', 70, ['magic-damage']),
    ...Array.from({ length: 20 }, (_, n) => build(100 + n, 'MID', 10 + n, ['poke'])),
  ],
};

function sectionC(L) {
  const r = L.a.rankBuilds(INDEX, { tags: ['tanky', 'magic-damage'], lanes: ['TOP'], champions: [] });
  assert.deepEqual(r.builds.map((b) => b.championId), [2, 1, 5], 'top only, both tags first, then most played');
  assert.deepEqual(r.builds[0].fits, ['tanky', 'magic-damage']);
  assert.equal(r.total, 3);
  const poke = L.a.rankBuilds(INDEX, { tags: ['poke'], lanes: [], champions: [] });
  assert.equal(poke.builds.length, L.a.ASK_LIST_MAX);
  assert.equal(poke.total, 20);
  assert.equal(poke.builds[0].championId, 119, 'most played first');
  assert.deepEqual(L.a.rankBuilds(INDEX, { tags: [], lanes: [], champions: [] }), { builds: [], total: 0 });
  assert.deepEqual(L.a.rankBuilds(INDEX, { tags: [], lanes: [], champions: [3] }).builds.map((b) => b.championId), [3]);
  // A champion named keeps their builds without the tags, after any that carry them.
  assert.deepEqual(L.a.rankBuilds(INDEX, { tags: ['burst'], lanes: [], champions: [3, 4] }).builds.map((b) => b.championId), [4, 3]);
  // Nothing read is nothing found, and not sure.
  const lex = L.a.lexiconFor(INDEX, null, {});
  const none = L.a.answerQuestion('zzzz qqqq', INDEX, lex);
  assert.equal(none.kind, 'asked');
  assert.equal(none.total, 0);
  assert.equal(none.sure, false);
  assert.deepEqual(none.read.unplaced, ['zzzz', 'qqqq']);
  // Tags taken off: searched again from the index's own tags, real lanes, champion numbers only.
  const p = L.a.answerPicked({ tags: ['tanky', 'made-up', 'magic-damage', 'tanky'], lanes: ['TOP', 'SPACE'], champions: ['2', 'x', '-4'] }, INDEX);
  assert.deepEqual(p.read.tags.map((t) => t.id), ['tanky', 'magic-damage']);
  assert.equal(p.read.tags[0].word, 'TANKY');
  assert.deepEqual(p.read.lanes, ['TOP']);
  assert.deepEqual(p.read.champions, [2]);
  assert.equal(p.by, 'picked');
  assert.deepEqual(p.builds.map((b) => b.championId), [2]);
  // A tag the index no longer has never empties the search: the lane alone still answers.
  const stale = L.a.answerPicked({ tags: ['made-up'], lanes: ['TOP'], champions: [] }, INDEX);
  assert.deepEqual(stale.builds.map((b) => b.championId), [4, 1, 5, 2], 'a stale tag is dropped, the lane stands');
}

function sectionD(L) {
  let t = Date.parse('2026-12-06T13:05:00Z');
  const limits = L.a.createAskLimits(() => t);
  const first = t;
  for (let n = 0; n < 20; n += 1) {
    assert.deepEqual(limits.take('a'), { ok: true }, `ask ${n + 1}`);
    t += 60_000;
  }
  const no = limits.take('a');
  assert.equal(no.ok, false, 'the 21st ask in an hour is refused');
  assert.equal(no.per, 'hour');
  assert.equal(no.max, 20);
  assert.equal(no.againAt, new Date(first + 3_600_000).toISOString(), 'lifts an hour after the first');
  assert.deepEqual(limits.take('b'), { ok: true }, 'another visitor is not stopped');
  const words = L.a.limitWords({ kind: 'limit', ...no }, (iso) => iso.slice(11, 16));
  assert.ok(words.startsWith('20 ASKS AN HOUR: AGAIN AT 14:05.'), words);
  // A day: 60, then the day limit speaks even when the hour has room.
  t = first + 3_600_000 + 20 * 60_000;
  for (let n = 0; n < 40; n += 1) {
    if (n === 20) t += 3_600_000;
    assert.equal(limits.take('a').ok, true, `day ask ${21 + n}`);
    t += 1000;
  }
  t += 3_600_000;
  const day = limits.take('a');
  assert.equal(day.ok, false);
  assert.equal(day.per, 'day');
  assert.equal(day.max, 60);
  assert.equal(day.againAt, new Date(first + 86_400_000).toISOString());
}

const SECTIONS = { A: sectionA, B: (L) => sectionB(L, false), C: sectionC, D: sectionD };

function main() {
  let failed = 0;
  for (const [name, fn] of Object.entries(SECTIONS)) {
    try {
      if (name === 'B') sectionB(real, true);
      else fn(real);
      console.log(`ok - ${name}`);
    } catch (e) {
      failed += 1;
      console.error(`not ok - ${name}: ${e.message}`);
    }
  }

  console.log('--- planted bugs (each must be caught) ---');
  const plantedMatch = (from, to) => {
    const m = planted('match.js', from, to);
    return { m, a: real.a };
  };
  const plants = [
    ['the stop-word list emptied', 'A', plantedMatch('exports.STOP_WORDS = new Set([', 'exports.STOP_WORDS = new Set([]); void new Set([')],
    ['contradicting tags both kept (TANKY and FRAGILE)', 'A', plantedMatch('if (group && tags.some((t) => group.includes(t))) {', 'if (false) {')],
    ['a typo beyond the edit limit placed anyway', 'A', plantedMatch('(0, words_1.editDistance)(key, e.key, limit) <= limit', '(0, words_1.editDistance)(key, e.key, limit + 2) <= limit + 2')],
    ['a champion after "vs" taken as wanted', 'A', plantedMatch("if (found && found.target.kind === 'champion' && afterAgainst(i))", 'if (false)')],
    ['the per-visitor limit off', 'D', { m: real.m, a: planted('ask.js', 'if (hour.length >= exports.ASKS_PER_HOUR)', 'if (false)') }],
    ['a made-up tag searched after a take-off', 'C', { m: real.m, a: planted('ask.js', 'vocabulary_1.ANY_TAG_ID.test(t) && own(index.words, t)', 'vocabulary_1.ANY_TAG_ID.test(t)') }],
  ];
  for (const [what, want, lib] of plants) {
    try {
      SECTIONS[want](lib);
      failed += 1;
      console.error(`not ok - planted bug NOT caught by ${want}: ${what}`);
    } catch {
      console.log(`ok - planted bug caught by ${want}: ${what}`);
    }
  }
  for (const f of fs.readdirSync(out)) if (f.includes('.planted')) fs.rmSync(path.join(out, f));
  if (failed) {
    console.error(`${failed} failed`);
    process.exit(1);
  }
  console.log('all passed');
}

main();
