/*
 * LEAGUEBOT's ASK FOR A BUILD (SPEC-leaguebot-builds.md, push 4), offline: the quick matcher over a frozen copy of the real
 * lexicon (patch 16_23's tag words, also.json, Data Dragon's names: Temp/leaguebot-ask-fixture.json), a hand-made index,
 * no model and no network. Red first in the same call: six planted bugs (in copies of the compiled files) must each make
 * a section fail, or the check itself fails.
 *   npx tsc app/lib/leaguebot/builds/ask.ts app/lib/leaguebot/builds/free-rungs.ts --rootDir app --outDir Temp/leaguebot-ask-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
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
 * E. the free rungs (push 5), with fake providers and temporary files: the exact request (frame, question, tag ids; no
 *    field that could say who asked); a free answer checked against the index; a sure reading stands, a free answer
 *    replaces the tags, none is A QUICK GUESS with the matcher's builds; saved answers (same words in any order come back
 *    saved, a different question never; nothing about who asked on disk; one the index has outgrown dropped; a late
 *    answer saved; the least recently used go past the cap); providers down (the next answers, or nothing within the
 *    time); the site's 120 calls an hour; each provider's day share, kept across a restart, new at midnight UTC
 * F. no built browser chunk names a key (the scan proved on a planted chunk first)
 * Planted bugs for push 5 (the coordinator's three, and more): the guess removed (a free model down shows an error); a
 * rung's fault thrown up the ladder; the time limit gone; the hour's ceiling off; the day share off; the saved answers'
 * key ignored; a made-up tag let through; a field naming the visitor sent.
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

const real = { m: require(path.join(out, 'match.js')), a: require(path.join(out, 'ask.js')), f: require(path.join(out, 'free-rungs.js')) };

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

/* ---- push 5: the free rungs (fake providers, temporary files, no network) ---- */

const os = require('node:os');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'lb-ask-'));
const KEYS = ['GROQ_API_KEY', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_AI_TOKEN'];
/** A rung that answers `text` (or throws, or never answers) after `wait` ms, counting its calls. */
function fakeRung(name, o) {
  const r = { name, ms: o.ms ?? 60, ready: o.ready ?? true, calls: 0, asked: [] };
  r.ask = (system, user) => {
    r.calls += 1;
    r.asked.push({ system, user });
    if (o.never) return new Promise(() => {});
    return new Promise((resolve, reject) => setTimeout(() => (o.fail ? reject(Object.assign(new Error('down'), { status: o.status })) : resolve({ text: typeof o.text === 'function' ? o.text(r.calls) : o.text, tokens: 100 })), o.wait ?? 0));
  };
  return r;
}
const BIG = { groq: { calls: 1e6, tokens: 1e12 }, cloudflare: { calls: 1e6, tokens: 1e12 } };
const noBackoff = () => ({ waiting: () => null, refused() {}, refusals: () => 0, answered() {} });
const within = (ms, p) => Promise.race([p, new Promise((_, reject) => setTimeout(() => reject(new Error(`took longer than ${ms} ms`)), ms))]);

async function sectionE(L) {
  const { f, a } = L;
  const lex = a.lexiconFor(INDEX, null, {});
  const ctx = (q) => ({ index: INDEX, lexicon: lex, read: a.answerQuestion(q, INDEX, lex).read });
  // The saved answers' key: order and case don't matter, different words do.
  assert.equal(f.normaliseQuestion('Tanky AP top'), f.normaliseQuestion('top  tanky ap'));
  assert.notEqual(f.normaliseQuestion('tanky ap top'), f.normaliseQuestion('tanky ap mid'));

  // What goes out: the fixed frame, the question and tag ids only; the exact body, no field that could say who asked.
  const sent = [];
  const fakeFetch = async (url, init) => {
    sent.push({ url, body: JSON.parse(init.body), headers: init.headers });
    return new Response(JSON.stringify({ choices: [{ message: { content: '{"tags":["poke"]}' } }], usage: { total_tokens: 321 } }), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  const frame = f.framePrompt('poke mid', ['poke', 'tanky'], INDEX);
  assert.equal(frame.user, 'Tags: poke, tanky\nQuestion: poke mid');
  const g = await f.groqRung('k', fakeFetch).ask(frame.system, frame.user);
  assert.deepEqual(g, { text: '{"tags":["poke"]}', tokens: 321 });
  assert.equal(new URL(sent[0].url).host, 'api.groq.com');
  assert.deepEqual(Object.keys(sent[0].body).sort(), ['max_completion_tokens', 'messages', 'model', 'reasoning_effort', 'temperature']);
  assert.equal(sent[0].body.reasoning_effort, 'low', "Groq's reasoning kept low, or it uses the answer's tokens");
  assert.deepEqual(sent[0].body.messages, [{ role: 'system', content: frame.system }, { role: 'user', content: frame.user }]);
  await f.cloudflareRung('0123456789abcdef0123456789abcdef', 't', fakeFetch).ask(frame.system, frame.user);
  assert.equal(new URL(sent[1].url).host, 'api.cloudflare.com');
  assert.deepEqual(Object.keys(sent[1].body).sort(), ['max_tokens', 'messages', 'model', 'reasoning_effort']);
  // Measured 12-06: without low reasoning Cloudflare's model spent all 400 tokens thinking and never answered.
  assert.equal(sent[1].body.reasoning_effort, 'low', "Cloudflare's reasoning kept low, or no answer comes back");
  // Measured 12-06: at 400 Groq cut off before answering in 5 of 8 hard questions; at 1,000 in none (the longest used 691).
  assert.ok(sent[0].body.max_completion_tokens >= 1000 && sent[1].body.max_tokens >= 1000, 'room for a long think before the answer: 1,000 tokens on both');
  assert.equal(f.cloudflareRung('not-an-account', 't').ready, false);
  assert.equal(f.groqRung(undefined).ready, false, 'no key: the rung is skipped');

  // A free answer checked: tags the index knows only, the first of contradicting tags stands, real lanes only.
  assert.deepEqual(a.checkFree({ tags: ['tanky', 'made-up', 'fragile', 'poke'], lanes: ['TOP', 'SPACE'] }, { ...INDEX, words: { ...WORDS, fragile: { word: 'FRAGILE' } } }), { tags: ['tanky', 'poke'], lanes: ['TOP'], clashed: ['fragile'] });
  assert.equal(a.checkFree({ tags: ['made-up'], lanes: [] }, INDEX), null);
  // After the ladder: a sure reading stands; a free answer replaces the tags (lanes join, champions stay); none is A QUICK GUESS.
  const sure = a.answerQuestion('tanky top', INDEX, lex);
  assert.equal(a.answerAfterLadder(sure, { by: 'groq', tags: ['burst'], lanes: [] }, INDEX), sure);
  const unsure = a.answerQuestion('tanky torky top', INDEX, lex);
  assert.equal(unsure.sure, false);
  const viaGroq = a.answerAfterLadder(unsure, { by: 'groq', tags: ['magic-damage'], lanes: ['MID'] }, INDEX);
  assert.equal(viaGroq.by, 'groq');
  assert.equal(viaGroq.sure, true);
  assert.deepEqual(viaGroq.read.tags.map((t) => t.id), ['magic-damage']);
  assert.deepEqual(viaGroq.read.lanes, ['MID', 'TOP']);
  const guess = a.answerAfterLadder(unsure, null, INDEX);
  assert.equal(guess.by, 'guess');
  assert.deepEqual(guess.builds, unsure.builds, 'the matcher\'s builds still shown');

  // The ladder: Groq answers, its answer is saved, the same question in other words comes back saved without a call.
  let dir = tmp();
  let groq = fakeRung('groq', { text: '{"tags":["tanky","made-up"],"lanes":["TOP","SPACE"]}' });
  let cloud = fakeRung('cloudflare', { text: '{"tags":["burst"]}' });
  let ladder = f.createLadder({ rungs: [groq, cloud], cache: f.createAsksCache(path.join(dir, 'asks.json')), day: f.createFreeDay(path.join(dir, 'day.json'), BIG), backoff: noBackoff() });
  assert.deepEqual(await ladder.ask('tanky torky top', ctx('tanky torky top')), { by: 'groq', tags: ['tanky'], lanes: ['TOP'] });
  assert.deepEqual(await ladder.ask('TOP torky tanky', ctx('TOP torky tanky')), { by: 'saved', tags: ['tanky'], lanes: ['TOP'] });
  assert.equal(groq.calls, 1, 'a saved answer costs no call');
  assert.ok(!groq.asked[0].user.includes('visitor') && groq.asked[0].user.endsWith('\nQuestion: tanky torky top'), 'only the question goes out');
  // A different question is never served another's saved answer.
  groq = fakeRung('groq', { text: '{"tags":["burst"]}' });
  ladder = f.createLadder({ rungs: [groq, cloud], cache: f.createAsksCache(path.join(dir, 'asks.json')), day: f.createFreeDay(path.join(dir, 'day.json'), BIG), backoff: noBackoff() });
  assert.deepEqual(await ladder.ask('tanky torky', ctx('tanky torky')), { by: 'groq', tags: ['burst'], lanes: [] }, 'a shorter question is its own');
  assert.deepEqual(await ladder.ask('squishy mid', ctx('squishy mid')), { by: 'groq', tags: ['burst'], lanes: [] });
  assert.deepEqual((await ladder.ask('top tanky torky', ctx('top tanky torky'))).by, 'saved', 'kept on disk for a new server');
  const kept = JSON.parse(fs.readFileSync(path.join(dir, 'asks.json'), 'utf8'));
  for (const v of Object.values(kept.asks)) assert.deepEqual(Object.keys(v).sort(), ['at', 'by', 'lanes', 'tags'], 'nothing about who asked is saved');

  // Free models down: Groq refuses, Cloudflare answers; both down: nothing, within the time, and the route shows the guess.
  dir = tmp();
  groq = fakeRung('groq', { fail: true, status: 500 });
  cloud = fakeRung('cloudflare', { text: '{"tags":["poke"]}' });
  ladder = f.createLadder({ rungs: [groq, cloud], cache: f.createAsksCache(path.join(dir, 'asks.json')), day: f.createFreeDay(path.join(dir, 'day.json'), BIG), backoff: noBackoff() });
  assert.deepEqual(await within(2000, ladder.ask('poke torky', ctx('poke torky'))), { by: 'cloudflare', tags: ['poke'], lanes: [] });
  groq = fakeRung('groq', { never: true, ms: 80 });
  cloud = fakeRung('cloudflare', { never: true, ms: 80 });
  ladder = f.createLadder({ rungs: [groq, cloud], cache: f.createAsksCache(path.join(dir, 'asks.json')), day: f.createFreeDay(path.join(dir, 'day.json'), BIG), backoff: noBackoff() });
  assert.equal(await within(2000, ladder.ask('wobble florp', ctx('wobble florp'))), null, 'nothing answers in time: no free answer');
  assert.equal(groq.calls + cloud.calls, 2);
  // An answer that arrives after the ladder moved on is saved for next time.
  groq = fakeRung('groq', { text: '{"tags":["tanky"]}', ms: 30, wait: 120 });
  ladder = f.createLadder({ rungs: [groq], cache: f.createAsksCache(path.join(dir, 'asks.json')), day: f.createFreeDay(path.join(dir, 'day.json'), BIG), backoff: noBackoff() });
  assert.equal(await ladder.ask('slow tanky thing', ctx('slow tanky thing')), null);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal((await ladder.ask('slow tanky thing', ctx('slow tanky thing'))).by, 'saved', 'the late answer was saved');
  // A saved answer whose tags the index no longer has is dropped and asked again.
  dir = tmp();
  fs.writeFileSync(path.join(dir, 'asks.json'), JSON.stringify({ version: 1, asks: { [f.normaliseQuestion('old words here')]: { tags: ['gone'], lanes: [], by: 'groq', at: 'x' } } }));
  groq = fakeRung('groq', { text: '{"tags":["poke"]}' });
  ladder = f.createLadder({ rungs: [groq], cache: f.createAsksCache(path.join(dir, 'asks.json')), day: f.createFreeDay(path.join(dir, 'day.json'), BIG), backoff: noBackoff() });
  assert.equal((await ladder.ask('old words here', ctx('old words here'))).by, 'groq');

  // The site's hour: 120 calls, then no more (each question new, each answer unusable so nothing is saved).
  dir = tmp();
  groq = fakeRung('groq', { text: '{}' });
  ladder = f.createLadder({ rungs: [groq], cache: f.createAsksCache(path.join(dir, 'asks.json')), day: f.createFreeDay(path.join(dir, 'day.json'), BIG), backoff: noBackoff() });
  for (let n = 0; n < f.FREE_CALLS_PER_HOUR + 5; n += 1) await ladder.ask(`question number w${n}x`, ctx(`question number w${n}x`));
  assert.equal(groq.calls, f.FREE_CALLS_PER_HOUR, `the site's hour stops at ${f.FREE_CALLS_PER_HOUR} calls`);
  // A provider's day: its share, counted in the day file (counts only), kept across a restart, new at midnight UTC.
  dir = tmp();
  let t = Date.parse('2026-12-06T22:00:00Z');
  const shares = { groq: { calls: 3, tokens: 1e9 }, cloudflare: { calls: 0, tokens: 1e9 } };
  groq = fakeRung('groq', { text: '{}' });
  cloud = fakeRung('cloudflare', { text: '{}' });
  const dayFile = path.join(dir, 'free-day.json');
  ladder = f.createLadder({ rungs: [groq, cloud], cache: f.createAsksCache(path.join(dir, 'asks.json')), day: f.createFreeDay(dayFile, shares, () => t), backoff: noBackoff(), ceiling: { take: () => true } });
  for (let n = 0; n < 5; n += 1) await ladder.ask(`day ask q${n}z`, ctx(`day ask q${n}z`));
  assert.equal(groq.calls, 3, 'Groq stops at its share');
  assert.equal(cloud.calls, 0, 'a share of nothing is never asked');
  assert.deepEqual(JSON.parse(fs.readFileSync(dayFile, 'utf8')), { day: '2026-12-06', groq: { calls: 3, tokens: 300 }, cloudflare: { calls: 0, tokens: 0 } });
  ladder = f.createLadder({ rungs: [groq], cache: f.createAsksCache(path.join(dir, 'asks.json')), day: f.createFreeDay(dayFile, shares, () => t), backoff: noBackoff(), ceiling: { take: () => true } });
  await ladder.ask('after a restart q9z', ctx('after a restart q9z'));
  assert.equal(groq.calls, 3, 'the day survives a restart');
  t = Date.parse('2026-12-07T00:00:01Z');
  await ladder.ask('a new day q10z', ctx('a new day q10z'));
  assert.equal(groq.calls, 4, 'a new UTC day starts at nothing');

  // The saved answers' size: the least recently used go first; reading one keeps it.
  dir = tmp();
  const small = f.createAsksCache(path.join(dir, 'asks.json'), 3);
  for (const k of ['a', 'b', 'c']) await small.put(k, { tags: ['poke'], lanes: [], by: 'groq', at: 'x' });
  await small.get('a');
  await small.put('d', { tags: ['poke'], lanes: [], by: 'groq', at: 'x' });
  assert.equal(await small.size(), 3);
  assert.equal(await small.get('b'), null, 'the least recently used went');
  assert.ok(await small.get('a'), 'one read lately stays');
  assert.equal(f.ASKS_SAVED_MAX, 20000);
}

/** Built browser chunks that name a key (they must not exist). */
function chunksNaming(dir) {
  const hits = [];
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(js|mjs|html|json)$/.test(e.name) && KEYS.some((k) => fs.readFileSync(p, 'utf8').includes(k))) hits.push(p);
    }
  };
  if (fs.existsSync(dir)) walk(dir);
  return hits;
}

function sectionF() {
  // The scan finds a planted name, so its silence on the real build means something.
  const dir = tmp();
  fs.writeFileSync(path.join(dir, 'chunk.js'), 'var k=process.env.GROQ_API_KEY;');
  assert.equal(chunksNaming(dir).length, 1, 'the scan finds a key name in a chunk');
  const built = path.join(__dirname, '..', '.next', 'static');
  if (fs.existsSync(built)) assert.deepEqual(chunksNaming(built), [], 'no browser chunk names a key');
  else console.log('  (no .next/static here: the build-side scan skipped)');
}

const SECTIONS = { A: sectionA, B: (L) => sectionB(L, false), C: sectionC, D: sectionD, E: sectionE, F: sectionF };

async function main() {
  let failed = 0;
  for (const [name, fn] of Object.entries(SECTIONS)) {
    try {
      if (name === 'B') sectionB(real, true);
      else await fn(real);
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
    // push 5
    ['a free model down shows an error, not the guess', 'E', { ...real, a: planted('ask.js', "return { ...matched, by: 'guess' };", "throw new Error('no free answer');") }],
    ["a rung's fault thrown up the ladder (Cloudflare never asked)", 'E', { ...real, f: planted('free-rungs.js', 'await o.day.spent(rung.name, 0);', "throw new Error('down');") }],
    ['the time limit gone (a stalled provider holds the visitor)', 'E', { ...real, f: planted('free-rungs.js', 'Math.min(rung.ms, left)', '1e9') }],
    ["the site's hourly ceiling off", 'E', { ...real, f: planted('free-rungs.js', 'if (!ceiling.take())', 'if (false)') }],
    ["a provider's day share off", 'E', { ...real, f: planted('free-rungs.js', 'return d[rung].calls < shares[rung].calls && d[rung].tokens < shares[rung].tokens;', 'return true;') }],
    ["the saved answers serve another question's answer", 'E', { ...real, f: planted('free-rungs.js', 'const found = map.get(key);', 'const found = map.get(key) ?? map.values().next().value;') }],
    ['a made-up tag let through from a model', 'E', { ...real, a: planted('ask.js', ' || !own(index.words, t) || tags.includes(t)', ' || tags.includes(t)') }],
    ['a field naming the visitor sent with the question', 'E', { ...real, f: planted('free-rungs.js', 'temperature: 0 }', "temperature: 0, user: 'visitor-1' }") }],
    ["Cloudflare's low reasoning dropped (its answers never arrive)", 'E', { ...real, f: planted('free-rungs.js', "max_tokens: exports.ANSWER_TOKENS, reasoning_effort: 'low' }", 'max_tokens: exports.ANSWER_TOKENS }') }],
    ['the answer cap back at 400 (a long think leaves no answer)', 'E', { ...real, f: planted('free-rungs.js', 'exports.ANSWER_TOKENS = 1000;', 'exports.ANSWER_TOKENS = 400;') }],
  ];
  for (const [what, want, lib] of plants) {
    try {
      await SECTIONS[want](lib);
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
  // A planted stall leaves a long timer behind: end here rather than wait for it.
  process.exit(0);
}

main();
