/*
 * /admin/ops (SPEC-free-models.md step 7; Luke, 2026-11-30: "Admin page on the site (Recommended)"): the board of
 * requests and what the free models did, read from SERVER's small files and shown to Luke's account only. And LIVE,
 * the first thing on the page: what is being built, what waits on him and where Claude goes.
 *   npx tsc app/api/admin/ops/route.ts app/lib/ops/ops-format.ts app/lib/ops/read-ops.ts app/components/OpsDesk.tsx --rootDir app --outDir Temp/ops-page-out --module commonjs --target es2022 --lib es2022,dom --moduleResolution node --jsx react-jsx --strict --skipLibCheck --esModuleInterop
 *   node Temp/check-ops-page.cjs
 *
 * Real files in a made-up folder, the route asked as a stranger, a guest and the owner (with a pretend auth server), and
 * the filler's two records. No database, no network, nothing outside a temporary folder. At the end it breaks the
 * built code on purpose, once for each fault LIVE must never have, and asks itself to fail each time.
 */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
const OUT = process.env.OPS_OUT || path.join(__dirname, 'ops-page-out');
let passed = 0;
const same = (actual, expected, what) => {
  assert.deepEqual(actual, expected, what);
  passed += 1;
};
const ok = (value, what) => same(Boolean(value), true, what);

(async () => {
  const format = require(path.join(OUT, 'lib/ops/ops-format.js'));
  const reader = require(path.join(OUT, 'lib/ops/read-ops.js'));

  /* ------------------------------------------------------------------ the board */
  same(format.cardFrom(null), null, 'nothing is not a card');
  same(format.cardFrom({ id: 'R0101-01' }), null, 'a card needs a title');
  same(format.cardFrom({ id: 'R0101-01', title: 'a', state: 'nonsense', commit: 'abcdef0123456' }).state, 'inbox', 'an unknown state reads as inbox');
  same(format.cardFrom({ id: 'R0101-01', title: 'a', commit: 'abcdef0123456' }).commit, 'abcdef01', 'a commit is cut to eight');
  const card = (id, state, updated) => format.cardFrom({ id, title: id, state, updated });
  const groups = format.boardGroups([card('R0101-01', 'done', '1'), card('R0101-02', 'working', '2'), card('R0101-03', 'question', '3'), card('R0101-04', 'working', '4')]);
  same(groups.map((g) => g.state), ['question', 'working', 'done'], 'what needs him first, finished last, empty states left out');
  same(groups[1].cards.map((c) => c.id), ['R0101-04', 'R0101-02'], 'newest change first');
  const many = format.boardGroups(Array.from({ length: 11 }, (_, n) => card(`R0101-${n + 10}`, 'done', String(n + 10))));
  same([many[0].cards.length, many[0].more], [8, 3], 'old finished cards are counted, not listed');

  /* ------------------------------------------------------------------ the ledger by day */
  const line = (at, provider, okay, extra = {}) => JSON.stringify({ at, provider, ok: okay, seconds: 10.4, ...extra });
  const usage = format.usageFrom(
    [
      line('2026-01-02T10:00:00Z', 'local', true, { savedClaudeTokens: 500 }),
      line('2026-01-03T10:00:00Z', 'local', true, { savedClaudeTokens: 1000 }),
      line('2026-01-03T11:00:00Z', 'local', false),
      line('2026-01-03T12:00:00Z', 'gemini', true, { savedClaudeTokens: 20 }),
      JSON.stringify({ at: '2026-01-03T13:00:00Z', ok: false, why: 'refused by the guard' }),
      // A question nobody could answer: the try at each model above it, then one line for the question itself.
      JSON.stringify({ at: '2026-01-03T14:00:00Z', ok: false, why: 'no free model available', seconds: 0 }),
      'half a line {',
      '',
    ].join('\n'),
  );
  same(usage.savedAll, 1520, 'tokens saved, all days');
  same(usage.days.map((d) => d.date), ['2026-01-03', '2026-01-02'], 'newest day first');
  same([usage.days[0].asked, usage.days[0].answered, usage.days[0].refused, usage.days[0].saved], [3, 2, 1, 1020], 'questions are counted once each, however many models were tried; a refusal asks none');
  same(usage.days[0].models, [{ provider: 'local', asked: 2, answered: 1 }, { provider: 'gemini', asked: 1, answered: 1 }], 'by model');
  same(format.usageFrom(Array.from({ length: 12 }, (_, n) => line(`2026-01-${String(n + 1).padStart(2, '0')}T00:00:00Z`, 'local', true)).join('\n')).days.length, 7, 'a week is shown');
  same([format.spanWords(45), format.spanWords(125)], ['45 min', '2 h 05'], 'minutes in words');
  same([format.shortCount(700), format.shortCount(90383), format.shortCount(1_250_000)], ['700', '90k', '1.3M'], 'counts in words');
  same(format.whenWords('2026-11-30T14:39:02Z'), '30 Nov 14:39', 'times in words');
  same(format.listFrom('2026-01-01', { lines: ['a', '', 3, ' b '] }), { date: '2026-01-01', lines: ['a', 'b'] }, 'a list keeps only words');
  same(format.listFrom('2026-01-01', { lines: [] }), null, 'an empty list is not a day');

  /* ------------------------------------------------------------------ the files */
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-page-'));
  const folders = { models: path.join(dir, 'free-models'), sessions: path.join(dir, 'sessions') };
  same(await reader.readOps(folders), null, 'a host with neither folder says so');
  const put = (name, value) => {
    const file = path.join(dir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, typeof value === 'string' ? value : JSON.stringify(value));
  };
  put('sessions/board/R0101-01.json', { id: 'R0101-01', title: 'one', state: 'working' });
  put('sessions/board/R0101-02.json', '{ half a ca');
  put('sessions/board/R0101-03.json.123.tmp', { id: 'R0101-03', title: 'not yet written' });
  let data = await reader.readOps(folders);
  same(data.board.map((c) => c.id), ['R0101-01'], 'half-written and unfinished card files are passed over');
  // Card names carry no year: after New Year the newest sorts first by name.
  const many300 = { models: folders.models, sessions: path.join(dir, 'many') };
  for (let n = 0; n < 300; n += 1) put(`many/board/R1231-${String(n).padStart(3, '0')}.json`, { id: `R1231-${n}`, title: 'old', updated: '2026-12-31T00:00:00Z' });
  put('many/board/R0102-01.json', { id: 'R0102-01', title: 'new', updated: '2027-01-02T00:00:00Z' });
  const crowded = (await reader.readOps(many300)).board;
  same([crowded.length, crowded.some((c) => c.id === 'R0102-01')], [300, true], 'the newest cards are the ones kept');
  same([data.days, data.card, data.map, data.changelog], [[], [], null, []], 'no free models folder yet reads as empty');
  put('free-models/ledger.jsonl', line('2026-01-03T10:00:00Z', 'local', true) + '\n');
  put('free-models/queue/waiting/a.json', {});
  put('free-models/queue/waiting/b.json.tmp', {});
  put('free-models/queue/ready/job/answer.txt', 'x');
  put('free-models/map-status.json', { left: 3, total: 10, at: '2026-01-03T00:00:00Z' });
  put('free-models/changelog/2026-01-02.json', { lines: ['old'] });
  put('free-models/changelog/2026-01-03.json', { lines: ['new'] });
  put('free-models/changelog/notes.txt', 'not a day');
  data = await reader.readOps(folders);
  same(data.queue, { waiting: 1, ready: 1, failed: 0 }, 'the queue counted, half-written jobs left out');
  same(data.map, { mapped: 7, total: 10, at: '2026-01-03T00:00:00Z' }, 'the code map');
  same(data.changelog.map((d) => d.lines[0]), ['new', 'old'], 'lists newest first');
  same(data.night, null, 'no night yet');
  put('sessions/night/2026-01-02.json', { finished: true, passed: 1, total: 2 });
  put('sessions/night/2026-01-03.json', { finished: true, passed: 2, total: 2, commit: 'abcdef0123456', minutes: 18, failed: [{ why: 'no name' }], knownRed: ['check-red.cjs', 3], notJudged: [{ name: 'check-build-trace.cjs', said: 'NOT JUDGED: stale build' }, { said: 'no name' }] });
  put('sessions/night/last-full.json', { at: '2026-01-04T00:00:00Z' });
  put('sessions/night/tried.json', { date: '2026-01-04' });
  same((await reader.readOps(folders)).night, { date: '2026-01-03', finished: true, stopped: '', commit: 'abcdef01', passed: 2, total: 2, minutes: 18, failed: [], knownRed: ['check-red.cjs'], notJudged: ['check-build-trace.cjs'] }, "the newest night, not the stamp's files");
  same(format.nightFrom('2026-01-01', { at: 'x' }), null, 'a file that is not a result');
  const fixtures = await reader.readOps(reader.fixtureFolders(ROOT));
  ok(fixtures && fixtures.board.length >= 4 && fixtures.days.length === 2 && fixtures.card.length === 2 && fixtures.map && fixtures.changelog.length && fixtures.bughunt.length && fixtures.lore.length && fixtures.queue.waiting === 1, 'the made-up files for the mock accounts fill every part');
  same(reader.SERVER_FOLDERS, { models: 'I:\\DEBASER\\free-models', sessions: 'I:\\DEBASER\\sessions' }, "SERVER's folders");

  /* ------------------------------------------------------------------ what the page shows */
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  // (A planted copy is asked for by its folder; the literal path is how check-structure sees what is rendered.)
  const { OpsView } = process.env.OPS_OUT ? require(path.join(OUT, 'components/OpsDesk.js')) : require('./ops-page-out/components/OpsDesk.js');
  const drawn = (seen) => renderToStaticMarkup(React.createElement(OpsView, { seen }));
  const text = (html) => html.replace(/<!--.*?-->/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const whole = drawn({ kind: 'here', data: fixtures });
  const shown = text(whole);
  for (const heading of ['THE BOARD', 'NIGHT CHECKS', 'FREE MODELS', 'GRAPHICS CARD', 'CHANGELOG', 'BUG HUNT', 'LORE']) ok(shown.includes(heading), `the ${heading} panel`);
  for (const line of ['281 OF 283 PASSED', '1 BROKE:', fixtures.night.failed[0].name, fixtures.night.failed[0].why, 'RED ON PURPOSE: check-hidden-accounts.cjs']) ok(shown.includes(line), `the night shows ${line}`);
  const green = text(drawn({ kind: 'here', data: { ...fixtures, night: { ...fixtures.night, failed: [] } } }));
  ok(green.includes('ALL GREEN.') && !green.includes('BROKE'), 'a green night says so');
  ok(!shown.includes('NOT JUDGED'), 'a night with every check judged says nothing about it');
  const unjudged = text(drawn({ kind: 'here', data: { ...fixtures, night: { ...fixtures.night, notJudged: ['check-build-trace.cjs'] } } }));
  ok(unjudged.includes('NOT JUDGED (STALE BUILD): check-build-trace.cjs'), 'a check the night could not judge (a stale build, R1201-08) is named apart');
  ok(text(drawn({ kind: 'here', data: { ...fixtures, night: { ...fixtures.night, finished: false, failed: [] } } })).includes('THE RUN DIDN&#x27;T FINISH.'), 'a broken-off night says so');
  const gamed = text(drawn({ kind: 'here', data: { ...fixtures, night: { ...fixtures.night, finished: false, stopped: 'a game started', failed: [] } } }));
  ok(gamed.includes('STOPPED: A GAME STARTED.') && !gamed.includes('FINISH.') && !gamed.includes('BROKE'), 'a night stopped for a game is not a red one');
  for (const [what, line] of [['a card', fixtures.board[0].title], ['the changelog', fixtures.changelog[0].lines[0]], ['the bug hunt', fixtures.bughunt[0].lines[0]], ['the lore list', fixtures.lore[0].lines[0]]]) {
    ok(shown.includes(line.replace(/\s+/g, ' ').replace(/'/g, '&#x27;')), `${what} is shown`);
  }
  ok(/<summary[^>]*data-explain[^>]*>/.test(whole), 'the one key says what it does');
  ok(!drawn({ kind: 'here', data: { ...fixtures, changelog: [] } }).includes(fixtures.changelog[0].lines[0]) && text(drawn({ kind: 'here', data: { ...fixtures, changelog: [] } })).includes('NOTHING YET.'), 'an empty panel says so');
  same(['loading', 'refused', 'elsewhere', 'failed'].map((kind) => text(drawn({ kind })).trim()), ['LOADING...', 'NOT FOR THIS ACCOUNT.', 'NOT ON THIS HOST.', 'THE PAGE DIDN&#x27;T LOAD.'], 'every other answer in a few words');

  /* ------------------------------------------------------------------ the filler's two records */
  const record = await import(pathToFileURL(path.join(ROOT, 'scripts/free-models/ops-record.mjs')).href);
  const guard = (state, age = 1) => ({ guard: { state, age } });
  same([record.cardKind(guard('busy')), record.cardKind(guard('lent')), record.cardKind(guard('idle')), record.cardKind(guard('paused-for-game'))], ['busy', 'busy', 'idle', 'game'], 'what the guard says');
  same([record.cardKind(null), record.cardKind(guard('idle', 60)), record.cardKind(guard('off')), record.cardKind({ league: true, guard: null })], ['away', 'away', 'away', 'game'], 'no PC, a stale guard, switched off, a match with no guard');
  const models = path.join(dir, 'records');
  fs.mkdirSync(models);
  record.addMinutes(models, 'busy', 1, new Date('2026-01-03T10:00:00Z'));
  record.addMinutes(models, 'busy', 90, new Date('2026-01-03T12:00:00Z'));
  record.addMinutes(models, 'game', 2, new Date('2026-01-03T12:02:00Z'));
  record.saveMapStatus(models, 4, 9);
  data = await reader.readOps({ models, sessions: path.join(dir, 'none') });
  same(data.card, [{ date: '2026-01-03', busy: 6, idle: 0, game: 2, away: 0 }], 'a long gap counts as five minutes at most');
  same([data.map.mapped, data.map.total], [5, 9], 'the map status as the page reads it');
  const filler = await import(pathToFileURL(path.join(ROOT, 'scripts/free-models/filler.mjs')).href);
  let left = null;
  await filler.mapRound({ board: { state: {} }, root: ROOT, failed: new Map(), stale: () => [{ hash: 'a' }, { hash: 'b' }], map: async () => 'mapped', left: (n) => (left = n) });
  same(left, 2, 'the filler says how many files are still to map');

  /* ------------------------------------------------------------------ who may ask */
  const route = require(path.join(OUT, 'api/admin/ops/route.js'));
  const asAccount = (token) => Buffer.from(JSON.stringify({ sub: token })).toString('base64url');
  const bearer = (id) => `Bearer x.${asAccount(id)}.y`;
  const get = (headers = {}) => route.GET(new Request('http://site/api/admin/ops', { headers }));
  Object.assign(process.env, { NEXT_PUBLIC_AUTH_BACKEND: 'supabase', NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:1', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'k', SCREENS_OWNER_ID: 'owner-account-id', SCREENS_DEV_OPEN: '1' });
  same((await get()).status, 403, 'a stranger is refused');
  same((await get({ authorization: bearer('somebody-else-id') })).status, 403, 'another account is refused');
  same((await get({ authorization: bearer('owner-account-id') })).status, 403, "a token that only claims to be the owner is refused (the auth server can't be reached)");
  same((await get({ 'sec-fetch-site': 'cross-site' })).status, 403, "another site's page is refused");
  const refused = await get();
  same(Object.keys(await refused.json()), ['error'], 'a refusal carries nothing');
  process.env.NEXT_PUBLIC_AUTH_BACKEND = 'mock';
  process.env.NODE_ENV = 'production';
  same((await get()).status, 403, 'a production server with mock accounts refuses everyone');
  process.env.NODE_ENV = 'development';
  const open = await get();
  const body = await open.json();
  ok(open.status === 200 && body.here === true && body.data.board.some((c) => c.title.startsWith('Example:')), 'a local drive reads the made-up files, never the real folders');
  same(open.headers.get('cache-control'), 'private, no-store', 'never kept');

  /* ------------------------------------------------------------------ LIVE: who may ask */
  const liveFormat = require(path.join(OUT, 'lib/ops/live-format.js'));
  const prices = require(path.join(OUT, 'lib/ops/live-prices.js'));
  const chats = require(path.join(OUT, 'lib/ops/live-chats.js'));
  const readLive = require(path.join(OUT, 'lib/ops/read-live.js')).readLive;
  const askLive = (headers = {}) => route.GET(new Request('http://site/api/admin/ops?view=live', { headers }));
  process.env.NEXT_PUBLIC_AUTH_BACKEND = 'supabase';
  process.env.NODE_ENV = 'development';
  same((await askLive()).status, 403, 'LIVE refuses a stranger');
  same((await askLive({ authorization: bearer('somebody-else-id') })).status, 403, 'and another account');
  same((await askLive({ 'sec-fetch-site': 'cross-site' })).status, 403, "and another site's page");
  same(Object.keys(await (await askLive()).json()), ['error'], 'with nothing in the refusal');
  process.env.NEXT_PUBLIC_AUTH_BACKEND = 'mock';
  process.env.NODE_ENV = 'production';
  same((await askLive()).status, 403, 'and a production server with mock accounts');
  process.env.NODE_ENV = 'development';
  const liveOpen = await askLive();
  const liveBody = await liveOpen.json();
  ok(liveOpen.status === 200 && liveBody.here === true && liveBody.live.notes.pieces.every((piece) => piece.name.startsWith('Example:')), 'a local drive reads the made-up files');
  same(liveOpen.headers.get('cache-control'), 'private, no-store', 'never kept');

  /* ------------------------------------------------------------------ the price list */
  const tokens = (input, write5, write1h, read, output) => ({ input, write5, write1h, read, output });
  same(prices.spendOf('claude-opus-5-6', tokens(1000, 0, 1000, 1_000_000, 1000)), { again: 0.2, fresh: 0.012, wrote: 0.02 }, 'Opus 5.6, by the published prices');
  same(prices.spendOf('claude-sonnet-5-6', tokens(1000, 1000, 0, 1_000_000, 1000)), { again: 0.1, fresh: 0.0045, wrote: 0.01 }, 'Sonnet 5.6');
  same(prices.spendOf('claude-haiku-5-5', tokens(5000, 20000, 0, 10000, 4000)), { again: 0.0001, fresh: 0.003, wrote: 0.002 }, 'Haiku 5.5, a short question');
  same(prices.spendOf('claude-haiku-5-5', tokens(5000, 20000, 0, 100000, 4000)).wrote, 0.01, 'Haiku 5.5 costs more over 100,000');
  same(prices.spendOf('claude-fable-5-2', tokens(0, 0, 0, 1_000_000, 0)).again, 0.2, 'Fable 5.2 reads its cache cheap');
  same(prices.spendOf('something-else', tokens(1, 1, 1, 1, 1)), null, 'a model with no price has none made up');

  /* ------------------------------------------------------------------ counting the saved chats */
  const chatRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-chats-'));
  const NOW = Date.parse('2026-01-03T12:00:00Z');
  const answer = (id, at, model, { input = 1000, write1h = 1000, read = 1_000_000, output = 1000, uuid } = {}) =>
    JSON.stringify({ type: 'assistant', uuid: uuid || `u-${id}-${output}`, timestamp: at, message: { id, model, content: [{ type: 'text', text: 'words never looked at' }], usage: { input_tokens: input, cache_creation_input_tokens: write1h, cache_read_input_tokens: read, output_tokens: output, cache_creation: { ephemeral_1h_input_tokens: write1h } } } });
  const write = (name, text) => {
    const file = path.join(chatRoot, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
    return file;
  };
  const person = JSON.stringify({ type: 'user', timestamp: '2026-01-03T11:00:00Z', message: { content: 'hello' } });
  const first = write('C--made-up/aaaaaaaa-1.jsonl', [person, answer('msg1', '2026-01-03T11:00:00Z', 'claude-opus-5-6', { output: 10 }), answer('msg1', '2026-01-03T11:00:01Z', 'claude-opus-5-6', { output: 1000 }), answer('old', '2025-12-01T00:00:00Z', 'claude-opus-5-6'), ''].join('\n'));
  write('C--made-up/aaaaaaaa-1/subagents/agent-x.jsonl', answer('helper', '2026-01-03T11:10:00Z', 'claude-opus-5-6') + '\n');
  const counter = chats.newCounter();
  const recount = async () => chats.count(counter, await chats.savedFiles(chatRoot), NOW);
  await recount();
  same([...counter.answers.keys()].sort(), ['helper', 'msg1'], 'an answer on two lines counts once; an old one not at all');
  same(counter.answers.get('msg1').wrote, 0.02, "the last line of an answer is the one that counts");
  same(counter.answers.get('helper').chat, 'aaaaaaaa', "a helper's file counts as its chat");
  ok(!JSON.stringify([...counter.answers.values()]).includes('never looked at'), 'no word of a chat is kept');
  const place = counter.places.get(first);
  ok(place > 0, 'the place in the file is kept');
  // A line half written waits; finished, it counts once.
  const half = answer('msg2', '2026-01-03T11:30:00Z', 'claude-opus-5-6');
  fs.appendFileSync(first, half.slice(0, 40));
  await recount();
  same(counter.answers.has('msg2'), false, 'half a line is left for next time');
  same(counter.places.get(first), place, 'and the place stays before it');
  fs.appendFileSync(first, half.slice(40) + '\n');
  await recount();
  same([counter.answers.has('msg2'), counter.answers.size], [true, 3], 'then it counts, once');
  // A chat carried on from another repeats its answers: they stay with the first.
  write('C--made-up/bbbbbbbb-1.jsonl', [answer('msg1', '2026-01-03T11:00:01Z', 'claude-opus-5-6'), answer('msg3', '2026-01-03T11:50:00Z', 'claude-sonnet-5-6'), ''].join('\n'));
  await recount();
  same([counter.answers.get('msg1').chat, counter.answers.get('msg3').chat, counter.answers.size], ['aaaaaaaa', 'bbbbbbbb', 4], 'a carried-on chat takes no answers of the old one');
  write('C--made-up/cccccccc-1.jsonl', answer('m4', '2026-01-03T11:50:00Z', 'claude-nothing-9') + '\n');
  await recount();
  same([[...counter.leftOut], counter.answers.has('m4')], [['claude-nothing-9'], false], 'a model with no price is named, not guessed');
  // Seconds: the file times say when a chat last wrote.
  const written = chats.lastWritten(await chats.savedFiles(chatRoot));
  ok(written.aaaaaaaa && written.bbbbbbbb && written.cccccccc, 'every chat has a time it was last written');
  same(await chats.savedFiles(path.join(chatRoot, 'nowhere')), null, 'no folder is said, not counted as nothing');

  /* ------------------------------------------------------------------ the notes file */
  const sessions = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-notes-'));
  const notesFile = path.join(sessions, 'live', 'now.json');
  fs.mkdirSync(path.dirname(notesFile), { recursive: true });
  // No check ever asks GitHub itself: this one never answers.
  const offline = async () => { throw new Error('offline'); };
  const none = path.join(sessions, 'none');
  const look = () => readLive({ sessions, chats: chatRoot, clock: '2026-01-03T12:00:00Z', models: none, steps: null }, { waitMs: 60_000, fetcher: offline });
  const noNotes = await look();
  same([noNotes.notes, noNotes.notesOld], [null, false], 'a missing notes file is no notes');
  same(liveFormat.verdict(noNotes).word, "CAN'T TELL", 'and the page says it cannot tell, never that all is well or quiet');
  fs.writeFileSync(notesFile, '{ "version": 1, "pie');
  same([(await look()).notes, liveFormat.verdict(await look()).word], [null, "CAN'T TELL"], 'half written is the same');
  fs.writeFileSync(notesFile, JSON.stringify({ version: 2, pieces: [] }));
  same((await look()).notes, null, 'a shape it does not know is not guessed at');
  const piece = (over) => ({ id: 'p', name: 'A made-up piece', see: 'x', state: 'working', steps: [{ name: 'one', done: true }, { name: 'two', done: false }], now: 'n', startedAt: '2026-01-03T10:00:00Z', chats: ['aaaaaaaa'], ...over });
  const notes = { version: 1, writtenAt: '2026-01-03T11:59:00Z', pieces: [piece({})], waitingOnYou: [], toLookAt: [], heldUpBy: [], coordinator: { chats: ['bbbbbbbb'] } };
  fs.writeFileSync(notesFile, JSON.stringify(notes));
  const good = await look();
  same([good.notes.pieces[0].name, good.notesOld], ['A made-up piece', false], 'a good file is read');
  fs.writeFileSync(notesFile, '{ half');
  const kept = await look();
  same([kept.notes.pieces[0].name, kept.notesOld], ['A made-up piece', true], 'while it is being written, the last good ones, and said to be old');
  fs.writeFileSync(notesFile, JSON.stringify(notes));
  const noChats = await readLive({ sessions, chats: path.join(chatRoot, 'nowhere'), clock: '2026-01-03T12:00:00Z', models: none, steps: null }, { waitMs: 60_000, fetcher: offline });
  same([noChats.chatsFound, noChats.shares, liveFormat.verdict(noChats).word], [false, null, "CAN'T TELL"], 'no chats folder: nothing is called quiet or 0');
  same(liveFormat.notesFrom({ version: 1, pieces: [{ name: 'a', chats: ['nonsense', 'ABCDEF0123'] }] }).pieces[0].chats, ['abcdef01'], 'chat names are cut to 8 signs and only real ones kept');

  /* ------------------------------------------------------------------ the one line */
  const at = (minutesAgo) => new Date(NOW - minutesAgo * 60_000).toISOString();
  const live = (pieces, wrote, extra = {}) => ({ now: at(0), notes: liveFormat.notesFrom({ version: 1, writtenAt: at(1), pieces }), notesOld: false, wrote, shares: null, countedAt: at(0), chatsFound: true, leftOut: [], ...extra });
  const two = [piece({ id: 'a', name: 'First', chats: ['aaaaaaaa'] }), piece({ id: 'b', name: 'Second', chats: ['bbbbbbbb'] })];
  same(liveFormat.verdict(live(two, { aaaaaaaa: at(2), bbbbbbbb: at(3) })), { word: 'GOING WELL', why: '2 of 2 pieces are being worked on right now.' }, 'both writing');
  same(liveFormat.verdict(live(two, { aaaaaaaa: at(2), bbbbbbbb: at(40) })).word, 'HELD UP', 'as many quiet as working');
  same(liveFormat.verdict(live(two, { aaaaaaaa: at(40), bbbbbbbb: at(55) })), { word: 'NOTHING RUNNING', why: 'Nothing has been written for 40 min.' }, 'a quiet chat is never counted as working');
  same(liveFormat.verdict(live([], {})).word, 'NOTHING RUNNING', 'no piece at all');
  same(liveFormat.verdict(live([piece({ state: 'done' })], {})).word, 'NOTHING RUNNING', 'a finished piece is not being built');
  same(liveFormat.verdict(live([piece({ chats: [] })], {})).word, "CAN'T TELL", 'a piece with no chat cannot be told');
  same(liveFormat.verdict(live([piece({ state: 'blocked', name: 'Third' }), ...two], { aaaaaaaa: at(1), bbbbbbbb: at(1) })), { word: 'HELD UP', why: 'Third is stopped.' }, 'a stopped piece is said');

  /* ------------------------------------------------------------------ the shares */
  const thirds = [{ key: 'a', name: 'a', share: 1 / 3 }, { key: 'b', name: 'b', share: 1 / 3 }, { key: 'c', name: 'c', share: 1 / 3 }];
  same(liveFormat.wholePercents(thirds).map((one) => one.percent), [34, 33, 33], 'whole per cents');
  for (let n = 1; n < 40; n += 1) {
    const slices = Array.from({ length: n }, (_, i) => ({ key: `${i}`, name: `${i}`, share: ((i * 7919) % 101) + 1 }));
    assert.equal(liveFormat.wholePercents(slices).reduce((sum, one) => sum + one.percent, 0), 100, `${n} shares add up to 100`);
  }
  passed += 1;
  const byChat = (chat, t, again, fresh, wrote, model = 'claude-opus-5-6', folder = 'C--made-up-site--claude-worktrees-side-errand-0a1b2c') => ({ t, chat, folder, model, again, fresh, wrote });
  const mine = [byChat('aaaaaaaa', NOW, 6, 2, 2), byChat('bbbbbbbb', NOW, 0, 1, 1, 'claude-sonnet-5-6'), byChat('dddddddd', NOW, 0, 0, 2, 'claude-fable-5-2'), byChat('eeeeeeee', NOW, 0, 0, 1), byChat('ffffffff', NOW - 10 * 86_400_000, 99, 99, 99)];
  const windowed = liveFormat.windowFrom(mine, NOW - 3_600_000, liveFormat.notesFrom({ version: 1, pieces: [piece({ chats: ['aaaaaaaa'] })], coordinator: { chats: ['bbbbbbbb'] } }));
  const shown100 = (slices) => liveFormat.wholePercents(slices).reduce((sum, one) => sum + one.percent, 0);
  same([shown100(windowed.pieces), shown100(windowed.models), shown100(windowed.kinds), shown100(windowed.spent)], [100, 100, 100, 100], 'every split is of the same whole');
  same(windowed.pieces.map((s) => s.name), ['A made-up piece', 'The coordinator', 'Side errand (chat dddddddd)', 'Side errand (chat eeeeeeee)'], 'a chat in no piece is shown as itself, and nothing old is counted');
  same(windowed.kinds.map((s) => s.name).sort(), ['Building', 'Coordinating', 'Other chats', 'Thinking'], 'the kinds of work');
  same(windowed.again, { name: 'A made-up piece', part: 1 }, 'reading the same chat again is named when it is large');
  same(liveFormat.windowFrom(mine.slice(1), NOW - 3_600_000, null).again, null, 'and not when it is small');
  same(liveFormat.chatName('C--DRIVES-G-debaser-site', 'abcdef01'), 'Main folder (chat abcdef01)', 'the main folder');
  const named = liveFormat.windowFrom(mine, NOW - 3_600_000, liveFormat.notesFrom({ version: 1, pieces: [], names: { dddddddd: 'A made-up thinker', nonsense: 'x' } }));
  ok(named.pieces.some((s) => s.name === 'A made-up thinker') && named.pieces.length === 4, 'a chat the notes name is shown by that name');
  same(liveFormat.verdict(live([...two, piece({ id: 'c', chats: [] })], { aaaaaaaa: at(1), bbbbbbbb: at(1) })).why, '2 pieces are being worked on right now.', 'a piece nobody can tell about is not counted as idle');

  /* ------------------------------------------------------------------ the made-up files, by hand */
  const filled = await readLive(reader.fixtureFolders(ROOT), { waitMs: 60_000, fetcher: offline });
  same([filled.notes.pieces.length, filled.notes.waiting.length, filled.notes.toLookAt.length], [4, 2, 1], 'the fixtures have something in every part');
  same([filled.shares.hour.answers, filled.shares.today.answers, filled.shares.week.answers], [5, 13, 16], 'counted by hand from the fixtures');
  for (const span of ['hour', 'today', 'week']) same(shown100(filled.shares[span].pieces), 100, `the ${span} adds up`);
  same(filled.shares.week.pieces.some((s) => s.name.includes('99999999')), false, 'a chat older than a week is not in it');

  /* ------------------------------------------------------------------ what LIVE shows */
  const { LiveBoard } = process.env.OPS_OUT ? require(path.join(OUT, 'components/ops/LiveView.js')) : require('./ops-page-out/components/ops/LiveView.js');
  const board = (liveData, span = 'today', stale = 0) => renderToStaticMarkup(React.createElement(LiveBoard, { seen: { kind: 'here', live: liveData, at: 0 }, span, onSpan: () => {}, stale }));
  const drawnLive = board(filled);
  const words = text(drawnLive);
  for (const heading of ['WAITING ON YOU', 'BEING BUILT', 'WHERE CLAUDE GOES']) ok(words.includes(heading), `LIVE shows ${heading}`);
  ok(drawnLive.indexOf('WAITING ON YOU') < drawnLive.indexOf('BEING BUILT') && drawnLive.indexOf('BEING BUILT') < drawnLive.indexOf('WHERE CLAUDE GOES'), 'in that order');
  ok(words.includes('A made-up question: fine dots, or solid lines?') && words.includes('Question, waiting 1 h 30') && words.includes('To look at, waiting 1 h 00'), 'the questions, with how long they have waited');
  ok(words.includes('2 of 5 steps done') && words.includes('Next: Somebody looks at it') && words.includes('Time left: can&#x27;t say yet.'), 'a piece says its steps and no made-up time');
  ok(words.includes('Quiet for 40 min'), 'a quiet chat is shown quiet');
  ok(words.includes('Can&#x27;t tell if its chat is working.'), 'a piece with no chat says so');
  const bars = (html, split) => {
    const part = html.split('data-split="').find((one) => one.startsWith(`${split}"`)) || '';
    return [...part.matchAll(/data-share="[^"]*"[\s\S]*?text-headline[^>]*>(\d+|under 1)%/g)].map((m) => (m[1] === 'under 1' ? 0 : Number(m[1])));
  };
  for (const span of ['hour', 'today', 'week']) {
    const html = board(filled, span);
    for (const split of ['By piece', 'By model', 'By kind of work', 'What it is spent on']) {
      const shown = bars(html, split);
      same([shown.length > 0, shown.reduce((sum, n) => sum + n, 0)], [true, 100], `${split}, ${span}: the numbers on the page add up to 100`);
    }
  }
  ok(!/\bsaved chats in all\b|tokens in all|TOTAL/i.test(words), "no total of Claude's use is shown");
  ok(text(board({ ...filled, notes: { ...filled.notes, waiting: [], toLookAt: [] } })).includes('Nothing waits on you.'), 'nothing waiting says so');
  ok(text(board({ ...filled, shares: null })).includes('Still counting the saved chats.'), 'still counting is said, not shown as 0');
  ok(text(board(noNotes)).includes('CAN&#x27;T TELL') && text(board(noNotes)).includes('Can&#x27;t tell right now.'), 'no notes: nothing is called empty');
  ok(text(board(kept)).includes('These are the last good ones.'), 'old notes are said to be old');
  ok(text(board(filled, 'today', 5)).includes('These are 5 min old.'), 'numbers that could not be refreshed say how old');
  ok(/<summary[^>]*data-explain[^>]*>/.test(drawnLive) && /<button[^>]*aria-pressed="true"[^>]*data-explain/.test(drawnLive), 'every key says what it does');
  same(['loading', 'refused', 'elsewhere', 'failed'].map((kind) => text(renderToStaticMarkup(React.createElement(LiveBoard, { seen: { kind }, span: 'today', onSpan: () => {} }))).trim()), ['LOADING...', 'NOT FOR THIS ACCOUNT.', 'NOT ON THIS HOST.', 'LIVE DIDN&#x27;T LOAD.'], 'every other answer in a few words');

  /* ------------------------------------------------------------------ done, and what it came to */
  const more = require(path.join(OUT, 'lib/ops/live-more.js'));
  same([filled.done.day.length, filled.done.week.length], [2, 1], 'done: the last 24 hours, the rest of the week; older left out');
  ok(!words.includes('change list') && Object.keys(filled.done).join() === 'day,week', 'the technical change list is not in DONE');
  same(filled.done.day[0].text, 'A made-up finished thing, out this morning', 'newest first');
  same(more.liveShare(mine, NOW - 7 * 86_400_000, liveFormat.notesFrom({ version: 1, pieces: [piece({ chats: ['aaaaaaaa'] })] })), null, 'nothing has gone live: not enough to count');
  same(more.liveShare(mine, NOW - 7 * 86_400_000, liveFormat.notesFrom({ version: 1, pieces: [piece({ state: 'live', chats: ['aaaaaaaa'] })] })), 10 / 15, 'the part that went into what is live');

  /* ------------------------------------------------------------------ the machines */
  const machines = require(path.join(OUT, 'lib/ops/read-machines.js'));
  const down = await machines.readGithub(NOW, offline);
  same([down.running, down.hours], [null, null], 'GitHub not answering is "can\'t tell", never 0');
  let asked = 0;
  const answerWith = (body, status = 200, left = '50') => async () => { asked += 1; return { ok: status === 200, status, headers: { get: (name) => (name === 'x-ratelimit-remaining' ? left : name === 'x-ratelimit-reset' ? String(NOW / 1000 + 3600) : null) }, json: async () => body }; };
  const empty = answerWith({ workflow_runs: [] });
  same((await machines.readGithub(NOW, empty)).running, 0, 'no run going is 0');
  await machines.readGithub(NOW + 30_000, empty);
  same(asked, 1, 'an answer is kept a minute');
  await machines.readGithub(NOW + 61_000, empty);
  same(asked, 2, 'then asked again');
  const full = answerWith({ message: 'rate limit' }, 403, '0');
  asked = 0;
  same((await machines.readGithub(NOW, full)).running, null, 'the limit reached is "can\'t tell"');
  same([(await machines.readGithub(NOW + 120_000, full)).running, asked], [null, 1], 'and nothing is asked until it lifts');
  const going = async (url) => answerWith(url.includes('/jobs') ? { jobs: [{ status: 'in_progress' }, { status: 'in_progress' }, { status: 'queued' }] } : { workflow_runs: [{ id: 7, status: 'in_progress', created_at: at(30) }, { id: 6, status: 'completed', created_at: at(90) }] })();
  const busy = await machines.readGithub(NOW, going);
  same([busy.running, busy.hours[23], busy.hours[22], busy.hours.reduce((a, b) => a + b, 0)], [2, 1, 1, 2], 'computers running, and runs by the hour');
  // Once it has answered, a GitHub that stops answering leaves the last count, with its age; in the end nothing.
  let answering = true;
  const flaky = async (url) => (answering ? going(url) : Promise.reject(new Error('down')));
  same((await machines.readGithub(NOW, flaky)).running, 2, 'counted');
  answering = false;
  const later = await machines.readGithub(NOW + 5 * 60_000, flaky);
  same([later.running, later.asOf], [2, new Date(NOW).toISOString()], 'then the last count, with when it was made');
  same((await machines.readGithub(NOW + 80 * 60_000, flaky)).running, null, 'an hour and more on, it is "can\'t tell"');
  const aged = text(board({ ...filled, machines: { ...filled.machines, github: { ...filled.machines.github, asOf: new Date(Date.parse(filled.now) - 5 * 60_000).toISOString() } } }));
  ok(aged.includes('7 of 40 running, counted 5 min ago.'), 'and the page says how old it is');
  const ledgerLine = (machine, from, to) => JSON.stringify({ started: from, ended: to, machine });
  same(machines.busyToday([ledgerLine('SERVER', at(120), at(60)), ledgerLine('SERVER-2', at(90), at(30)), ledgerLine('laptop', at(500), at(400))].join('\n'), /^SERVER/, NOW), 90, 'two steps side by side count their time once');
  const steps = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-steps-'));
  fs.writeFileSync(path.join(steps, 'heavy-step.ledger.jsonl'), ledgerLine('laptop', at(40), at(5)) + '\n');
  fs.mkdirSync(path.join(steps, 'heavy-step.out'));
  const worker = (name, pid) => fs.writeFileSync(path.join(steps, 'heavy-step.out', name + '.json'), JSON.stringify({ worker: name, pid, who: 'x', what: 'y', started: at(1) }));
  worker('gaming-pc', process.pid);
  worker('google', 999999999);
  const read = async () => Object.fromEntries((await machines.readMachines({ models: none, steps }, NOW, offline)).machines.map((m) => [m.key, m.word]));
  same(await read(), { server: 'Free', 'gaming-pc': 'Working', laptop: 'Free', google: 'Asleep' }, 'a step out on a worker is Working; one whose process has ended is not');
  fs.writeFileSync(path.join(steps, 'laptop.off'), 'x');
  fs.writeFileSync(path.join(steps, 'heavy-step.second.lock'), JSON.stringify({ started: at(3), pid: process.pid }));
  same([(await read()).laptop, (await read()).server], ['Off', 'Working'], 'switched off says Off; a held lane says Working');
  fs.writeFileSync(path.join(steps, 'server-game-hold.on'), '');
  same((await read()).server, 'Gaming', 'a game on SERVER');
  const blind = await machines.readMachines({ models: none, steps: null }, NOW, offline);
  same([...new Set(blind.machines.map((m) => m.word))], ["Can't tell"], 'with no record of steps, every machine is "can\'t tell", which is not "off"');
  same([blind.freeAnswers, blind.github.running], [null, null], 'and no number is made up');
  fs.rmSync(steps, { recursive: true, force: true });
  // The graphics card: what it is doing is what grew since a look a few minutes ago, and nothing older.
  const cardDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ops-card-'));
  const day = new Date(NOW).toISOString().slice(0, 10);
  const cardAt = async (minutes, ago) => {
    const file = path.join(cardDir, 'card-days.json');
    fs.writeFileSync(file, JSON.stringify({ [day]: { busy: 0, idle: 0, game: 0, away: 0, ...minutes } }));
    const when = new Date(NOW - ago * 60_000);
    fs.utimesSync(file, when, when);
    const seen = await machines.readMachines({ models: cardDir, steps: cardDir }, NOW - ago * 60_000, offline);
    return seen.machines.find((m) => m.key === 'gaming-pc').word;
  };
  same(await cardAt({ idle: 5 }, 90), "Can't tell", 'the first look cannot say what the card is doing');
  same(await cardAt({ idle: 5, game: 1 }, 89), 'Gaming', 'what grew a minute later is what it is doing');
  same(await cardAt({ idle: 60, game: 2 }, 1), "Can't tell", 'after an hour away, nothing is guessed');
  same(await cardAt({ idle: 60, game: 2, busy: 1 }, 0), 'Working', 'and then it knows again');
  fs.rmSync(cardDir, { recursive: true, force: true });
  same(filled.machines.machines.map((m) => [m.key, m.word]), [['server', 'Working'], ['gaming-pc', "Can't tell"], ['laptop', 'Off'], ['google', 'Asleep']], 'the made-up machines');
  same([filled.machines.github.running, filled.machines.github.of, filled.machines.machines[0].busy], [7, 40, 90], 'counted by hand: 5 and 2 computers; 90 minutes on SERVER');

  /* ------------------------------------------------------------------ the wishes */
  const readWishes = require(path.join(OUT, 'lib/ops/read-live.js')).readWishes;
  const wishFile = path.join(sessions, 'live', 'wishes.json');
  same(await readWishes(sessions), null, 'no list is said, not shown as empty');
  fs.writeFileSync(wishFile, '{ "version": 1, "wis');
  same(await readWishes(sessions), null, 'half written is the same');
  fs.writeFileSync(wishFile, JSON.stringify({ version: 1, asOf: 'x', wishes: [{ code: 'A', wish: 'a made-up wish', words: 'his own words', evidence: 'a file', state: 'something new', area: 'hills', when: '2026-01-01' }] }));
  const wished = await readWishes(sessions);
  same([wished.wishes.length, wished.wishes[0].state], [1, '?'], 'a state it does not know is not hidden');
  ok(!JSON.stringify(wished).includes('his own words') && !JSON.stringify(wished).includes('a file'), 'the words and the evidence stay where they are');
  fs.writeFileSync(wishFile, '{ half');
  same((await readWishes(sessions)).wishes.length, 1, 'while it is being written, the last good list');
  const wishAnswer = await route.GET(new Request('http://site/api/admin/ops?view=wishes'));
  const wishBody = await wishAnswer.json();
  same([wishAnswer.status, wishBody.wishes.wishes.length], [200, 12], 'a local drive reads the made-up list');
  process.env.NEXT_PUBLIC_AUTH_BACKEND = 'supabase';
  const noWishes = await route.GET(new Request('http://site/api/admin/ops?view=wishes'));
  same([noWishes.status, Object.keys(await noWishes.json())], [403, ['error']], 'a stranger is refused the list');
  process.env.NEXT_PUBLIC_AUTH_BACKEND = 'mock';
  const counted = more.countStates(wishBody.wishes.wishes);
  same(counted.reduce((sum, one) => sum + one.count, 0), 12, 'the bar is of every wish');
  same(counted.map((one) => one.name), ['Live', 'Half done', 'Being built', 'Built, waiting to go live', 'Built but switched off', 'Designed, not started', 'Nobody has it', 'Waits for you', 'Not wanted'], 'in plain names');
  const areas = more.wishAreas(wishBody.wishes.wishes);
  same(areas.find((a) => a.area === 'example hills').wishes.map((w) => w.code), ['X3', 'X2', 'X4', 'X1'], 'the forgotten first, the longest lain first');
  same(more.daysLain('2025-12-10', NOW), 24, 'days lain, by hand');

  /* ------------------------------------------------------------------ what the second half shows */
  const { WishList } = process.env.OPS_OUT ? require(path.join(OUT, 'components/ops/LiveWishes.js')) : require('./ops-page-out/components/ops/LiveWishes.js');
  for (const heading of ['DONE', 'MACHINES', 'HELD UP BY', 'WHAT IT CAME TO']) ok(words.includes(heading), 'LIVE shows ' + heading);
  const inOrder = ['WAITING ON YOU', 'BEING BUILT', 'DONE', 'WHERE CLAUDE GOES', 'MACHINES', 'HELD UP BY'].map((heading) => drawnLive.indexOf('>' + heading));
  same([...inOrder].sort((a, b) => a - b), inOrder, 'in the order asked for');
  ok(words.includes('A made-up finished thing, out this morning') && !words.includes('too old to show'), 'what is done, and nothing old');
  ok(words.includes('7 of 40 running now.') && words.includes('A made-up thing that is slow') && words.includes('Not enough to count yet'), 'machines, what is slow, and an honest no-figure');
  const silent = text(board({ ...filled, machines: { ...filled.machines, github: more.NO_GITHUB } }));
  ok(silent.includes("Can&#x27;t tell right now.") && !silent.includes('0 of 40'), 'GitHub not answering is never shown as 0');
  ok(/<span>WAITING ON YOU<span[^>]*> (?:<!-- -->)?3<\/span>/.test(drawnLive.replace(/<!-- -->/g, '')), 'the count stands with the words');
  const listed = renderToStaticMarkup(React.createElement(WishList, { seen: { kind: 'here', wishes: wishBody.wishes, now: '2026-01-03T12:00:00Z' } }));
  const listedWords = text(listed);
  const fills = [...listed.matchAll(/data-fill="[^"]*" style="[^"]*background:([^";]+)/g)].map((found) => found[1]);
  same([fills.length, new Set(fills).size], [9, 9], 'nine states in the bar, each with a fill of its own');
  ok(listedWords.includes('YOUR WISHES FOR THE UNIVERSE 12') && listedWords.includes('Nobody has it: lain 24 days') && listedWords.includes('Example hills: 4, 2 forgotten'), 'the wishes, by area, the forgotten counted');
  ok(listed.indexOf('data-area="example hills"') < listed.indexOf('data-area="example sea"') && !listed.includes('<details open'), 'areas with the forgotten first, folded');
  ok(text(renderToStaticMarkup(React.createElement(WishList, { seen: { kind: 'none' } }))).includes("The list can&#x27;t be read right now."), 'no list says so');

  fs.rmSync(dir, { recursive: true, force: true });
  fs.rmSync(chatRoot, { recursive: true, force: true });
  fs.rmSync(sessions, { recursive: true, force: true });

  /* ------------------------------------------------------------------ the faults, planted */
  if (!process.env.OPS_PLANT) {
    const PLANTS = [
      ['shares that do not add up to 100', 'lib/ops/live-format.js', '.slice(0, spare)', '.slice(0, 0)'],
      ['one answer counted twice', 'lib/ops/live-chats.js', 'entry.message?.id ?? entry.uuid', 'entry.uuid ?? entry.message?.id'],
      ['a missing notes file read as an empty one', 'lib/ops/read-live.js', 'read ?? kept.good', 'read ?? kept.good ?? { pieces: [], waiting: [], toLookAt: [], heldUpBy: [], coordinator: [], thinking: [] }'],
      ['a quiet chat shown as working', 'lib/ops/live-format.js', 'exports.QUIET_MINUTES = 20', 'exports.QUIET_MINUTES = 100000'],
      ['a stranger let in', 'api/admin/ops/route.js', 'if (!(await', 'if (false && !(await'],
      ['GitHub not answering shown as 0', 'lib/ops/live-more.js', 'NO_GITHUB = { running: null', 'NO_GITHUB = { running: 0'],
    ];
    const copy = path.join(__dirname, 'ops-page-plant');
    for (const [fault, file, from, to] of PLANTS) {
      fs.rmSync(copy, { recursive: true, force: true });
      fs.cpSync(OUT, copy, { recursive: true });
      const target = path.join(copy, file);
      const before = fs.readFileSync(target, 'utf8');
      ok(before.includes(from), `the plant for "${fault}" still finds its place`);
      fs.writeFileSync(target, before.replace(from, to));
      const run = spawnSync(process.execPath, [__filename], { env: { ...process.env, OPS_OUT: copy, OPS_PLANT: '1', NODE_ENV: 'test' }, encoding: 'utf8', timeout: 60_000 });
      same([run.status === 1, /FAIL check-ops-page/.test(run.stdout)], [true, true], `planted: ${fault} turns the check red`);
      console.log(`  planted ${fault}: red as it must be`);
    }
    fs.rmSync(copy, { recursive: true, force: true });
  }

  console.log(`check-ops-page: PASS ${passed}`);
  process.exit(0);
})().catch((error) => {
  console.log(`FAIL check-ops-page: ${error.stack}`);
  process.exit(1);
});
