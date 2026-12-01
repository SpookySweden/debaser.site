/*
 * /admin/ops (SPEC-free-models.md step 7; Luke, 2026-11-30: "Admin page on the site (Recommended)"): the board of
 * requests and what the free models did, read from SERVER's small files and shown to Luke's account only.
 *   npx tsc app/api/admin/ops/route.ts app/lib/ops/ops-format.ts app/lib/ops/read-ops.ts app/components/OpsDesk.tsx --rootDir app --outDir Temp/ops-page-out --module commonjs --target es2022 --lib es2022,dom --moduleResolution node --jsx react-jsx --strict --skipLibCheck --esModuleInterop
 *   node Temp/check-ops-page.cjs
 *
 * Real files in a made-up folder, the route asked as a stranger, a guest and the owner (with a pretend auth server), and
 * the filler's two records. No database, no network, nothing outside a temporary folder.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'ops-page-out');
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
  const { OpsView } = require('./ops-page-out/components/OpsDesk.js');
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

  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`check-ops-page: PASS ${passed}`);
  process.exit(0);
})().catch((error) => {
  console.log(`FAIL check-ops-page: ${error.stack}`);
  process.exit(1);
});
