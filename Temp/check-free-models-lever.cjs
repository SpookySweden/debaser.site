/*
 * FREE MODELS, lever E (2026-12-05): the tools that make the free models carry the routine parts of every lane without
 * the lane having to remember them. One check for all five, grown a piece at a time:
 *   2. the one-sentence ledger line (`npm run ask -- ledger --line`)
 *   3. prereview: the lane's own free first read of its diff (no Claude credit, never a gate)
 *   4. best: who answers each kind of job fastest and most reliably, printed from the ledger
 *   5. tests: a check drafted from a pure module's exports (`fm:drafts -- tests <module>`)
 *   1. a failed step explains itself (`why.mjs`: the screen, the hosted chain, no Claude credit, never blocking)
 *   node Temp/check-free-models-lever.cjs
 */
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { spawnSync } = require('node:child_process');
const { tmpdir, hostname } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = join(__dirname, '..');
const load = (name) => import(pathToFileURL(join(ROOT, 'scripts', 'free-models', name)).href);

let passed = 0;
let failed = 0;
let finished = false;
process.on('exit', () => {
  if (finished) return;
  console.log(`FAIL the check stopped before its end (${passed} passed, ${failed} failed so far)`);
  process.exitCode = 1;
});
const ok = (label, good, detail = '') => {
  if (good) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
};

(async () => {
  const work = mkdtempSync(join(tmpdir(), 'fm-lever-'));
  // ---- 2. the ledger line
  const { ledgerLine, parseSince } = await load('ledger-line.mjs');
  const now = Date.parse('2026-12-05T12:00:00Z');
  const at = (hoursAgo) => new Date(now - hoursAgo * 3_600_000).toISOString();
  const rows = [
    { at: at(1), kind: 'explain', caller: 'TOOLING', provider: 'groq', ok: true, savedClaudeTokens: 4200 },
    { at: at(2), kind: 'explain', caller: 'TOOLING', provider: 'gemini', ok: true, savedClaudeTokens: 5000 },
    { at: at(3), kind: 'question', caller: 'TOOLING', provider: 'openrouter', ok: true, savedClaudeTokens: 0 },
    { at: at(3), kind: 'explain', caller: 'TOOLING', provider: 'openrouter', ok: false },
    { at: at(2), kind: 'gpt', caller: 'TOOLING', provider: 'cloudflare', ok: true, savedClaudeTokens: 0 },
    { at: at(2), kind: 'review', caller: 'TOOLING', provider: 'claude', ok: true, usd: 0.0123 },
    { at: at(1), kind: 'review', caller: 'TOOLING', ok: false, why: 'refused by the guard' },
    { at: at(1), kind: 'explain', caller: 'ANDROID', provider: 'groq', ok: true, savedClaudeTokens: 900 },
    { at: at(1), kind: 'explain', caller: 'filler', provider: 'local', ok: true, savedClaudeTokens: 0 },
    { at: at(30), kind: 'explain', caller: 'TOOLING', provider: 'groq', ok: true, savedClaudeTokens: 777000 },
  ];
  const line = ledgerLine(rows, { caller: 'TOOLING', since: '6h', now });
  ok('the line says how many free answers there were, by provider', /4 answers \(groq 1, gemini 1, openrouter 1, cloudflare 1\)/.test(line), line);
  ok('reading and drafting are told apart from second opinions', /3 reading or drafting, 1 second opinion or review/.test(line), line);
  ok('the saved tokens are only what the ledger credited (9.2k), and the 30-hour-old row is outside the window', /about 9\.2k Claude tokens/.test(line) && !/777/.test(line), line);
  ok('a failed try and a guard refusal are counted, not hidden', /1 failed or skipped try/.test(line) && /1 refused by the guard/.test(line), line);
  ok('Claude\'s own answer is kept out of the free count and its dollars shown', /1 Claude-credit answer/.test(line) && /\$0\.0123/.test(line), line);
  ok('another lane\'s calls and the idle filler\'s are not in this lane\'s line', !/groq 2/.test(line) && !/local/.test(line));
  const all = ledgerLine(rows, { caller: '', since: '6h', now });
  ok('with no caller every session counts, the filler still does not', /5 answers \(groq 2, /.test(all) && !/local/.test(all), all);
  ok('with nothing in the window it says "none used" in plain words', ledgerLine(rows, { caller: 'BROWSER', since: '6h', now }) === 'Free models (last 6h, BROWSER): none used.');
  ok('a lane that only used Claude credit is told so', /none used \(1 Claude-credit answer only\)/.test(ledgerLine([rows[5]], { caller: 'TOOLING', since: '6h', now })), ledgerLine([rows[5]], { caller: 'TOOLING', since: '6h', now }));
  ok('the caller name matches in any letter case', /4 answers/.test(ledgerLine(rows, { caller: 'tooling', since: '6h', now })));
  ok('"today" means since 00:00 UTC and is named so', parseSince('today', now) === Date.parse('2026-12-05T00:00:00Z') && /today UTC/.test(ledgerLine(rows, { caller: 'TOOLING', since: 'today', now })));
  ok('a bad window is refused, not guessed', parseSince('soon', now) === null && parseSince('5x', now) === null && parseSince('99999h', now) === null);
  // the command itself, against a ledger of our own
  const dir = join(work, 'fm');
  require('node:fs').mkdirSync(dir, { recursive: true });
  const recent = new Date(Date.now() - 600_000).toISOString();
  writeFileSync(join(dir, 'ledger.jsonl'), [{ at: recent, kind: 'explain', caller: 'TESTLANE', provider: 'groq', ok: true, savedClaudeTokens: 2500 }].map((r) => JSON.stringify(r)).join('\n') + '\n');
  const run = (...args) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'free-models', 'ask.mjs'), ...args], { encoding: 'utf8', env: { ...process.env, FM_HOME: dir, FM_CALLER: '' }, timeout: 60_000 });
  const cli = run('ledger', '--line', '--caller', 'TESTLANE', '--since', '1h');
  ok('npm run ask -- ledger --line prints one line for the lane named', cli.status === 0 && /Free models \(last 1h, TESTLANE\): 1 answer \(groq 1\)/.test(cli.stdout) && cli.stdout.trim().split('\n').length === 1, `exit ${cli.status} ${cli.stdout.slice(0, 200)} ${cli.stderr.slice(0, 200)}`);
  const bad = run('ledger', '--line', '--since', 'soon');
  ok('a bad --since is a mistake in the command (exit 1)', bad.status === 1, `exit ${bad.status}`);


  // ---- 1. a failed step explains itself (why.mjs)
  const why = await load('why.mjs');
  const { screenLog, whyLog, TAIL_CHARS, ALLOWED_COMMANDS } = why;
  for (const cmd of ['npm run verify', 'npm run checks:changed', 'npm run checks -- --only check-x', 'npx tsc --noEmit', 'node Temp/check-free-models-lever.cjs', 'npm run tokens', 'npm run lint', 'npm run build']) ok('the command is on the list: ' + cmd, ALLOWED_COMMANDS.test(cmd));
  for (const cmd of ['npm run db -- "select 1"', 'npm run web:fetch', 'npm run read', 'node scripts/db.cjs', 'npm run shot', 'curl https://x.test', 'npm run verifyx']) ok('the command is NOT on the list: ' + cmd, !ALLOWED_COMMANDS.test(cmd));
  ok('a command off the list is refused before the log is even looked at', screenLog('error TS2304', { command: 'npm run db -- "select 1"' }).ok === false);
  const long = 'START-MARK\n' + 'filler line of build output\n'.repeat(3000) + 'END-MARK error TS2322 in app/x.ts(4,1)';
  const kept = screenLog(long, { command: 'npm run verify' });
  ok('only the last ' + TAIL_CHARS + ' characters are kept, the start of the log is not', kept.ok && kept.text.length <= TAIL_CHARS && /END-MARK/.test(kept.text) && !/START-MARK/.test(kept.text), String(kept.text && kept.text.length));
  const pathLog = screenLog('\u001b[31merror\u001b[0m at C:\\Users\\lukek\\Docs\\x.ts and /Users/someone/y.ts and C:/Users/lukek/z', {});
  ok('colour codes go and this machine\'s user name is taken out of paths', pathLog.ok && !/lukek|someone/.test(pathLog.text) && !/\u001b/.test(pathLog.text) && /C:\\Users\\<user>\\Docs/.test(pathLog.text), pathLog.text);
  for (const [what, bad] of [
    ['a database id', 'row ' + '3f2b8c1e-9a4d-4c7e-8b21-0d5e6f7a8b9c' + ' failed'],
    ['a table of rows', ' id | name | role\n----+------+-----\n 1 | ann | admin\n(1 row)'],
    ['a row count', 'INSERT done: 4 rows affected'],
    ['a box-drawn table', '│ id │ name │\n│ 1 │ ann │'],
    ['an email field', '{"email": "a@b.co", "id": 1}'],
    ['a password field', 'password = hunter2'],
  ]) ok('a log that shows ' + what + ' is refused', screenLog(bad, { command: 'npm run verify' }).ok === false, JSON.stringify(screenLog(bad)));
  ok('a plain failing log passes the screen', screenLog('app/x.ts(4,1): error TS2322: Type string is not assignable to type number.\nFound 1 error.', { command: 'npm run verify' }).ok === true);
  ok('an empty log is not asked', screenLog('   \n', {}).ok === false);

  const logPath = join(work, 'verify.log');
  writeFileSync(logPath, 'app/x.ts(4,1): error TS2322: Type string is not assignable to type number.\nFound 1 error.\n');
  const asked = [];
  const stubBoard = { ask: async (kind, req) => { asked.push({ kind, req }); return { ok: true, text: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((n) => 'line ' + n).join('\n'), provider: 'groq', model: 'm', seconds: 1.2, privacy: 'outside-ok' }; } };
  const good = await whyLog({ board: stubBoard, path: logPath, command: 'npm run verify' });
  ok('a clean log is put to the "why" kind, as outside-ok, with a 20 second ceiling', good.ok && asked[0].kind === 'why' && asked[0].req.privacy === 'outside-ok' && asked[0].req.totalMs === 20000, JSON.stringify(asked[0] && { k: asked[0].kind, p: asked[0].req.privacy, t: asked[0].req.totalMs }));
  ok('the guess is cut to 8 lines and written beside the log as a guess to check', good.ok && good.text.split('\n').length === 8 && require('node:fs').readFileSync(logPath + '.cause.txt', 'utf8').includes('a guess, check it'));
  asked.length = 0;
  const badLog = join(work, 'db.log');
  writeFileSync(badLog, 'select done\n id | email\n 1 | a@b.co\n(1 row)\n');
  const refusedRun = await whyLog({ board: stubBoard, path: badLog, command: 'npm run verify' });
  ok('a refused log never reaches any model', refusedRun.ok === false && asked.length === 0, JSON.stringify(refusedRun));

  // through the real switchboard with stand-in providers: the order, the credit, the guard
  const { makeSwitchboard, CHAINS } = await load('switchboard.mjs');
  const { makeState } = await load('state.mjs');
  const { Skip } = await load('providers.mjs');
  const calls = [];
  const stand = (name, outside, answer) => ({ name, outside, available: () => null, async ask(request) { calls.push({ name, prompt: request.prompt }); if (answer === null) throw new Skip('busy'); return { text: answer, model: 'stand-in', tokensIn: 400, tokensOut: 20 }; } });
  const stateDir = join(work, 'state');
  const mk = (answers) => makeSwitchboard({ root: work, secrets: [], state: makeState(stateDir), providers: ['groq', 'openrouter', 'cloudflare', 'ollama-cloud', 'gemini', 'claude'].map((n) => stand(n, true, answers[n] === undefined ? null : answers[n])) });
  ok('the "why" chain is the fast hosted ones and has no Claude and no local model', CHAINS.why.join() === 'groq,openrouter,cloudflare,ollama-cloud,gemini');
  const firstGroq = await whyLog({ board: mk({ groq: 'it is the type', gemini: 'slow one' }), path: logPath, command: 'npm run verify', write: false });
  ok('Groq is asked first, and nothing else when it answers', firstGroq.ok && calls.map((c) => c.name).join() === 'groq', calls.map((c) => c.name).join());
  calls.length = 0;
  const allDown = await whyLog({ board: mk({}), path: logPath, command: 'npm run verify', write: false });
  ok('when every free model is down it says so and Claude\'s credit is never touched', allDown.ok === false && !calls.some((c) => c.name === 'claude') && calls.length === 5, calls.map((c) => c.name).join());
  calls.length = 0;
  const mailLog = join(work, 'mail.log');
  writeFileSync(mailLog, 'error: could not send to someone.real@gmail.com in app/mail.ts(3,1)\n');
  const mailRun = await whyLog({ board: mk({ groq: 'x', gemini: 'y' }), path: mailLog, command: 'npm run verify', write: false });
  ok('an email address in the log keeps it home: no hosted model is asked', mailRun.ok === false && calls.length === 0, calls.map((c) => c.name).join() + ' ' + JSON.stringify(mailRun));
  const keyLog = join(work, 'key.log');
  writeFileSync(keyLog, 'error: request failed with key ' + 'gsk_' + 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4' + '\n');
  const keyRun = await whyLog({ board: mk({ groq: 'x' }), path: keyLog, command: 'npm run verify', write: false });
  ok('a key in the log is refused by the guard and nothing is asked', keyRun.ok === false && calls.length === 0 && /guard/.test(keyRun.why), JSON.stringify(keyRun));

  // fm:drafts why, with the gaming PC's model off, falls back to the same screened hosted route
  const drafts = await load('drafts.mjs');
  const seen = [];
  const fallbackBoard = { ask: async (kind, req) => { seen.push(kind + ':' + req.privacy); return kind === 'why' ? { ok: true, text: 'the type is wrong', provider: 'groq', model: 'm', seconds: 1, privacy: 'outside-ok' } : { ok: false, tried: [] }; } };
  const viaDrafts = await drafts.why({ board: fallbackBoard, path: logPath });
  ok('fm:drafts why: the PC first (local-only), then the screened hosted route', viaDrafts.ok && seen.join() === 'explain:local-only,why:outside-ok', seen.join() + ' ' + JSON.stringify(viaDrafts));
  const viaDraftsRefused = await drafts.why({ board: fallbackBoard, path: badLog });
  ok('fm:drafts why: a log with rows is not sent to the hosted route either', viaDraftsRefused.ok === false && /read the log yourself/.test(viaDraftsRefused.text), JSON.stringify(viaDraftsRefused));

  // the command line: no network is touched by either of these
  const whyCli = (...args) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'free-models', 'why.mjs'), ...args], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, FM_HOME: join(work, 'cli-home') } });
  const noFile = whyCli(join(work, 'nope.log'));
  ok('no such log is a mistake in the command (exit 1)', noFile.status === 1, 'exit ' + noFile.status);
  const refusedCli = whyCli(badLog, '--command', 'npm run verify');
  ok('a refused log prints nothing and exits 3, so a heavy step is never held up', refusedCli.status === 3 && refusedCli.stdout.trim() === '', 'exit ' + refusedCli.status + ' ' + refusedCli.stdout.slice(0, 100));
  const wrongCmd = whyCli(logPath, '--command', 'npm run db -- x');
  ok('a command off the list prints nothing and exits 3', wrongCmd.status === 3 && wrongCmd.stdout.trim() === '', 'exit ' + wrongCmd.status);

  // ---- 3. prereview: the lane's own first read of its diff, free models only
  const { PREREVIEW_CHAIN } = await load('switchboard.mjs');
  ok('the prereview chain is free hosted models, fast ones first, and has no Claude', PREREVIEW_CHAIN[0] === 'groq' && !PREREVIEW_CHAIN.includes('claude') && !PREREVIEW_CHAIN.includes('local'), PREREVIEW_CHAIN.join());
  const prLedger = [];
  const prState = { dir: stateDir, ledgerFile: join(stateDir, 'ledger.jsonl'), record: (l) => prLedger.push(l), ledger: () => prLedger, blocked: () => null, block() {} };
  const prBoard = (answers) => makeSwitchboard({ root: work, secrets: [], state: prState, providers: ['groq', 'openrouter', 'cloudflare', 'ollama-cloud', 'gemini', 'claude'].map((n) => stand(n, true, answers[n] === undefined ? null : answers[n])) });
  calls.length = 0;
  const pr1 = await prBoard({ groq: '- app/x.ts:4 breaks', claude: 'paid' }).ask('prereview', { text: 'diff --git a/app/x.ts b/app/x.ts\n+let a = 1;', privacy: 'outside-ok' });
  ok('prereview asks Groq first and stops when it answers', pr1.ok && pr1.provider === 'groq' && calls.map((c) => c.name).join() === 'groq', calls.map((c) => c.name).join());
  ok('a prereview is an extra look: the ledger credits it no saved Claude tokens', prLedger.some((l) => l.kind === 'prereview' && l.ok && l.savedClaudeTokens === 0), JSON.stringify(prLedger.slice(-1)));
  calls.length = 0;
  const pr2 = await prBoard({ claude: 'paid answer' }).ask('prereview', { text: 'diff --git a/app/x.ts b/app/x.ts\n+let a = 1;', privacy: 'outside-ok' });
  ok('when every free model is down there is no pre-review and Claude\'s credit is never touched', pr2.ok === false && !calls.some((c) => c.name === 'claude'), calls.map((c) => c.name).join());
  const prLine = ledgerLine(prLedger.map((l) => ({ ...l, at: new Date().toISOString(), caller: 'X', provider: l.provider })), { caller: 'X', since: '1h' });
  ok('the ledger line counts a prereview with the second opinions, not as saved reading', /0 reading or drafting, 1 second opinion or review/.test(prLine), prLine);
  const askCli = (...args) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'free-models', 'ask.mjs'), ...args], { encoding: 'utf8', timeout: 60_000, env: { ...process.env, FM_HOME: join(work, 'ask-home') } });
  const notThing = askCli('prereview', 'no-such-range-xyz');
  ok('a target that is no plan, commit or range is refused before any model (exit 2)', notThing.status === 2, 'exit ' + notThing.status + ' ' + notThing.stdout.slice(0, 120) + notThing.stderr.slice(0, 160));
  const namePlan = join(work, 'plan.md');
  writeFileSync(namePlan, 'Ask Luke about the build.\n');
  const namedPlan = askCli('prereview', namePlan);
  ok('a plan that names Luke is refused exactly as for review (exit 2)', namedPlan.status === 2, 'exit ' + namedPlan.status);

  // ---- 4. best: who is fastest for what, printed from the ledger
  const { bestTable } = await load('best.mjs');
  const bnow = Date.parse('2026-12-05T12:00:00Z');
  const bat = (h) => new Date(bnow - h * 3_600_000).toISOString();
  const mkRow = (provider, seconds, ok = true, caller = 'TOOLING', h = 1, kind = 'explain') => ({ at: bat(h), kind, caller, provider, ok, seconds });
  const brows = [
    ...[1.4, 1.2, 1.6, 1.3].map((s) => mkRow('groq', s)),
    ...[13, 14, 12, 15, 13].map((s) => mkRow('openrouter', s)),
    mkRow('gemini', 0.5), mkRow('gemini', 0.6),
    ...[2, 2.5, 3].map((s) => mkRow('local', s, true, 'filler')),
    ...[20, 21, 22].map((s) => mkRow('claude', s, true, 'TOOLING', 100)),
    ...[5, 5, 5].map((s) => mkRow('cloudflare', s, false)),
  ];
  const table = bestTable(brows, { days: 3, now: bnow, chains: { explain: ['local', 'openrouter', 'groq', 'gemini'] } }).join('\n');
  ok('the fastest provider that is also reliable is named (Groq 1.2-1.6 s over OpenRouter 13 s)', /Fastest reliable: groq \(1\.4 s, 4\/4\)/.test(table), table);
  ok('a provider that is fast but has only 2 answers is not called reliable (Gemini)', !/Fastest reliable: gemini/.test(table));
  ok('a provider that never answered is shown with its tries and no speed (Cloudflare 0/3)', /cloudflare\s+0\/3\s+answered\s+median -/.test(table), table);
  ok('rows older than the window and the idle filler\'s are left out', !/claude/.test(table) && !/\blocal\b.*answered/.test(table.split('the pool asks')[0]), table);
  ok('--all brings the filler\'s calls in so every provider has a speed', /local\s+3\/3\s+answered\s+median 2\.5 s/.test(bestTable(brows, { days: 3, now: bnow, all: true }).join('\n')));
  ok('it says when the pool\'s first choice is not the fastest reliable one, and that nothing was changed', /groq is the fastest reliable one but not first/.test(table) && /not made here/.test(table));
  ok('with no calls in the window it says there is nothing to compare', /nothing to compare yet/.test(bestTable([], { now: bnow }).join('\n')));
  const bestCli = askCli('best', '--days', '0');
  ok('a bad --days is a mistake in the command (exit 1)', bestCli.status === 1, 'exit ' + bestCli.status);

  // ---- 5. tests: a check drafted from a pure module's exports
  const td = await load('test-draft.mjs');
  const sample = [
    '// export const notThis = 1;',
    '/* export function nor() {} */',
    'export function alpha() {}',
    'export async function beta() {}',
    'export const gamma = () => 1, delta = 2;',
    'export class Epsilon {}',
    'export type Shape = { a: number };',
    'export { zeta, eta as theta };',
    'export default function () {}',
    'exports.iota = 1;',
    'module.exports = { kappa, lambda: 2 };',
  ].join('\n');
  const found = td.exportsOf(sample);
  ok('the exports are found: functions, async, const, class, lists, default and CommonJS', ['alpha', 'beta', 'gamma', 'Epsilon', 'zeta', 'theta', 'default', 'iota', 'kappa', 'lambda'].every((n) => found.includes(n)), found.join());
  ok('comments are not read as exports, and a type is marked as one', !found.includes('notThis') && !found.includes('nor') && found.includes('type Shape'), found.join());
  ok('a React file is not a pure module', /React/.test(td.notPure('import { useState } from "react";\nexport const a = 1;')) && /browser/.test(td.notPure('"use client";\nexport const a = 1;')) && /browser/.test(td.notPure('export const a = () => window.innerWidth;')));
  ok('a plain module is pure', td.notPure('export const a = (x) => x + 1;') === null);
  const ask = td.testAsk({ path: 'app/lib/x.ts', names: ['alpha', 'type Shape', 'beta'] });
  ok('the question names the exports (not the types), asks for cases that can fail, and gives the repo\'s loader', /exports: alpha, beta\./.test(ask) && /able to fail/.test(ask) && /transpileModule/.test(ask) && !/Shape/.test(ask), ask.slice(0, 160));
  ok('the draft\'s default place is Temp/check-<name>-draft.cjs', td.defaultOut('app/lib/Ledger Line.ts') === 'Temp/check-ledger-line-draft.cjs', td.defaultOut('app/lib/Ledger Line.ts'));
  const draftsMod = await load('drafts.mjs');
  const qdir = join(work, 'queue-home');
  require('node:fs').mkdirSync(qdir, { recursive: true });
  const queue = draftsMod.queueAt(qdir);
  const job = draftsMod.queueTests({ queue, module: 'scripts/free-models/ledger-line.mjs', secrets: [] });
  ok('a pure module queues a test draft with the default place, the file text, and the exports in the question', job.kind === 'test' && job.out === 'Temp/check-ledger-line-draft.cjs' && job.files[0].name === 'scripts/free-models/ledger-line.mjs' && /parseSince, ledgerLine/.test(job.ask), JSON.stringify({ k: job.kind, o: job.out, a: job.ask.slice(0, 120) }));
  ok('the queued draft stays outside-ok only because it is repository code', job.privacy === 'outside-ok', job.privacy);
  const reactFile = join(work, 'comp.tsx');
  writeFileSync(reactFile, 'import { useState } from "react";\nexport function Comp() { return useState(0); }\n');
  let refusal = '';
  try { draftsMod.queueTests({ queue, module: reactFile, secrets: [] }); } catch (error) { refusal = error.message; }
  ok('a module that is not pure is refused with the reason, and --force is offered', /not a pure module/.test(refusal) && /--force/.test(refusal), refusal);
  const typesOnly = join(work, 'types.ts');
  writeFileSync(typesOnly, 'export type A = { a: number };\nexport interface B { b: string }\n');
  let none = '';
  try { draftsMod.queueTests({ queue, module: typesOnly, secrets: [] }); } catch (error) { none = error.message; }
  ok('a module that exports only types is refused: nothing a check can call', /exports nothing a check can call/.test(none), none);
  let missing = '';
  try { draftsMod.queueTests({ queue, module: join(work, 'nope.ts'), secrets: [] }); } catch (error) { missing = error.message; }
  ok('a file that is not there is a plain mistake', /no file/.test(missing), missing);

  rmSync(work, { recursive: true, force: true });
  console.log(`free models lever E: ${passed} passed, ${failed} failed (${hostname()})`);
  finished = true;
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.log(`FAIL the check itself broke: ${error.message}`);
  console.log(`free models lever E: ${passed} passed, ${failed + 1} failed`);
  finished = true;
  process.exit(1);
});
