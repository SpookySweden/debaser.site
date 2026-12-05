/*
 * FREE MODELS, lever E (2026-12-05): the tools that make the free models carry the routine parts of every lane without
 * the lane having to remember them. One check for all five, grown a piece at a time:
 *   2. the one-sentence ledger line (`npm run ask -- ledger --line`)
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
