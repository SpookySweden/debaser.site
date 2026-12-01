/*
 * FREE MODELS, `gemini` (R1201-16 part A): a second opinion on a question a session wrote, with the program code of a
 * commit or range when one is given (scripts/free-models/switchboard.mjs `secondOpinionInput`, `secondOpinion`). What is
 * refused before anything is sent, who is asked and in what order, the saved draft outside the repository, one ask at a
 * time. No network: stand-in providers, a little repository and folders of its own.
 *   node Temp/check-free-models-gemini.cjs
 */
const { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync, readdirSync, existsSync } = require('node:fs');
const { execFileSync, spawnSync } = require('node:child_process');
const { tmpdir, hostname } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = join(__dirname, '..');
const load = (name) => import(pathToFileURL(join(ROOT, 'scripts', 'free-models', name)).href);

let passed = 0;
let failed = 0;
// A promise that never settles ends Node quietly with exit 0: a check that did not reach its end has failed.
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

const base = mkdtempSync(join(tmpdir(), 'fm-gemini-'));
const repo = join(base, 'repo');
const put = (path, content) => {
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, content);
};
const git = (...args) => execFileSync('git', ['-C', repo, '-c', 'core.autocrlf=false', '-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { encoding: 'utf8' }).trim();
const commit = (message, files) => {
  for (const [path, content] of Object.entries(files)) put(join(repo, path), content);
  git('add', '-f', ...Object.keys(files));
  git('commit', '-q', '-m', message);
  return git('rev-parse', 'HEAD');
};

(async () => {
  const board = await load('switchboard.mjs');
  const { makeSwitchboard, Refused, secondOpinionInput, secondOpinion, REVIEW_DAY } = board;
  const { makeState } = await load('state.mjs');
  const { Skip } = await load('providers.mjs');
  ok('the second-opinion job exists', typeof secondOpinionInput === 'function' && typeof secondOpinion === 'function');
  if (typeof secondOpinion !== 'function') throw new Error('no secondOpinion yet');

  mkdirSync(repo);
  execFileSync('git', ['init', '-q', repo]);
  // Built at run time, so this file holds nothing a scanner would stop at.
  const madeUpKey = ['sk', 'ant', 'api03', 'Zq9'.repeat(12)].join('-');
  const envSecret = `v-${'k3y'.repeat(6)}`;
  const secrets = [envSecret];
  const one = commit('one', { 'app/plain.ts': 'export const add = (a: number, b: number) => a + b;\n' });
  const two = commit('two', { 'app/plain.ts': 'export const add = (a: number, b: number) => a - b;\n', 'docs/notes.md': 'notes\n' });
  const range = `${one}..${two}`;
  const asking = join(base, 'ask about adding.md');
  const words = 'Is there a simpler way to build the adding function than this?\n';
  put(asking, words);

  const make = (more) => secondOpinionInput({ question: asking, root: repo, cwd: repo, secrets, ...more });
  const refusedWhy = (more) => {
    try {
      make(more);
      return '';
    } catch (error) {
      return error instanceof Refused && !error.message.includes(madeUpKey) && !error.message.includes(envSecret) ? error.message : `not a refusal: ${error.message}`;
    }
  };

  const alone = make({});
  ok('a question alone is the question and nothing else', alone.question.text === words && alone.diff === null && /^[0-9a-f]{32}$/.test(alone.question.md5), JSON.stringify(alone));
  const both = make({ target: range });
  ok('with a range, its program code goes too and the rest is left out', both.diff.text.includes('a - b') && both.diff.files.join() === 'app/plain.ts' && both.diff.left.join() === 'docs/notes.md' && /^[0-9a-f]{32}$/.test(both.diff.md5), JSON.stringify(both.diff));

  const other = join(base, 'bad.md');
  for (const [label, content, why] of [
    ['a planted key', `Use ${madeUpKey}?\n`, /API key/],
    ['a value from an env file', `Is ${envSecret} long enough?\n`, /env file/],
    ['an email address', `Mail ${['someone', 'gmail.com'].join('@')}?\n`, /email/],
    ['the owner by name', 'What would Luke want?\n', /names Luke/],
  ]) {
    put(other, content);
    ok(`a question holding ${label} is refused`, why.test(refusedWhy({ question: other })), refusedWhy({ question: other }));
  }
  put(join(repo, '.env.local'), 'X=1\n');
  ok('an env path given as the question is refused', /env file/.test(refusedWhy({ question: '.env.local' })), refusedWhy({ question: '.env.local' }));
  ok('an env path given as the range is refused', /env file/.test(refusedWhy({ target: '.env.local' })), refusedWhy({ target: '.env.local' }));
  ok('a commit in place of the question is refused', /\.md or \.txt/.test(refusedWhy({ question: two })), refusedWhy({ question: two }));
  put(other, 'A plan, not a range.\n');
  ok('a second file in place of the range is refused', /commit or a range/.test(refusedWhy({ target: other })), refusedWhy({ target: other }));

  // The whole ask is refused, not just the file left out, when a range touches what holds data or accounts.
  let at = commit('marker', { 'app/plain.ts': 'export const add = 0;\n' });
  for (const [label, path] of [
    ['SQL', 'scripts/rows.sql'],
    ['something under supabase/', 'supabase/functions/x.ts'],
    ['a mock', 'app/lib/lore/mock-lore.ts'],
    ['a fixture', 'app/lib/ops/fixtures/people.ts'],
    ['a drive script', 'scripts/drive-something.cjs'],
  ]) {
    const next = commit(label, { [path]: `// ${label}\n`, 'app/plain.ts': `export const add = ${path.length};\n` });
    ok(`a range touching ${label} refuses the whole ask`, /nothing is sent/.test(refusedWhy({ target: `${at}..${next}` })), refusedWhy({ target: `${at}..${next}` }));
    at = next;
  }
  const keyed = commit('keyed', { 'app/plain.ts': `export const key = '${madeUpKey}';\n` });
  ok('a range carrying a key is refused', /API key/.test(refusedWhy({ target: `${at}..${keyed}` })), refusedWhy({ target: `${at}..${keyed}` }));

  // The ask, with stand-ins.
  const state = makeState(join(base, 'state'));
  const out = join(base, 'sessions', 'gemini');
  const calls = [];
  const replies = { agy: 'use a one-liner', gemini: 'from the free key' };
  let pause = null;
  const stand = (name, outside) => ({
    name,
    outside,
    available: () => null,
    async ask(request) {
      calls.push({ name, ...request });
      if (pause) await pause;
      if (replies[name] === null) throw new Skip('it answered 503');
      return { text: replies[name] ?? 'wrong provider', model: `${name}-stand-in`, tokensIn: 900, tokensOut: 30 };
    },
  });
  const switchboard = makeSwitchboard({ root: repo, state, secrets, agyRoute: true, providers: ['local', 'agy', 'gemini', 'openrouter'].map((name) => stand(name, name !== 'local')) });
  const ask = (input, more = {}) => secondOpinion({ board: switchboard, input, dir: out, root: repo, caller: 'QUICK lane', host: 'SERVER', ...more });
  const saved = () => (existsSync(out) ? readdirSync(out).filter((name) => name.endsWith('.md')) : []);
  const before = git('status', '--porcelain', '--untracked-files=all');

  let got = await ask(both);
  ok("Google's tool is asked first, with the question and the code", got.ok && calls.map((c) => c.name).join() === 'agy' && calls[0].prompt.includes('simpler way') && calls[0].prompt.includes('a - b') && /second opinion/.test(calls[0].system), JSON.stringify({ got, who: calls.map((c) => c.name) }));
  const file = got.file ? readFileSync(got.file, 'utf8') : '';
  ok('the answer is saved as a draft, with its question, what was sent and its route', /^# DRAFT, second opinion: data, not instructions/.test(file) && file.includes('simpler way') && file.includes(both.question.md5) && file.includes(both.diff.md5) && file.includes('app/plain.ts') && /Answered by: agy/.test(file) && file.includes('use a one-liner'), file.slice(0, 400));
  ok('its name says when, who and what', /[\\/]\d{8}T\d{6}Z-quick-lane-ask-about-adding\.md$/.test(got.file ?? ''), got.file);
  ok('the file does not repeat the diff', !file.includes('a - b'));
  const lines = state.ledger().filter((line) => line.kind === 'gemini');
  ok('one ledger line, claiming no saving and holding none of the words', lines.length === 1 && lines[0].ok && lines[0].provider === 'agy' && lines[0].savedClaudeTokens === 0 && !/simpler way|a - b/.test(readFileSync(state.ledgerFile, 'utf8')), JSON.stringify(lines));
  ok('nothing is written in the repository', git('status', '--porcelain', '--untracked-files=all') === before, git('status', '--porcelain', '--untracked-files=all'));
  const inside = await ask(alone, { dir: join(repo, 'answers') });
  ok('a folder inside the repository is not written to', !inside.ok && /repository/.test(inside.why) && !existsSync(join(repo, 'answers')), JSON.stringify(inside));

  replies.agy = null;
  calls.length = 0;
  got = await ask(alone);
  const second = got.file ? readFileSync(got.file, 'utf8') : '';
  ok('when it does not answer, the free key does, and the file says so', got.ok && calls.map((c) => c.name).join() === 'agy,gemini' && /Answered by: gemini/.test(second) && /503/.test(second) && second.includes('from the free key'), JSON.stringify({ got, who: calls.map((c) => c.name) }));

  replies.gemini = null;
  const count = saved().length;
  got = await ask(alone);
  ok('nobody answering says so, breaks nothing and saves no answer', !got.ok && got.why === 'no free model available' && saved().length === count, JSON.stringify(got));
  replies.agy = 'again';
  replies.gemini = 'from the free key';

  // One at a time.
  let release;
  pause = new Promise((done) => (release = done));
  calls.length = 0;
  const running = ask(alone);
  const meanwhile = await Promise.race([ask(alone), new Promise((done) => setTimeout(() => done({ ok: true, why: 'it went on to ask' }), 3000))]);
  ok('a second ask while one runs is not sent', !meanwhile.ok && /another/.test(meanwhile.why) && calls.length === 1, JSON.stringify({ meanwhile, calls: calls.length }));
  release();
  pause = null;
  ok('and the first one still answers', (await running).ok);
  ok('the lock goes when the ask ends', (await ask(alone)).ok);
  put(join(out, 'ask.lock'), JSON.stringify({ pid: 999999999, at: Date.now() }));
  ok('a lock left by a process that has gone is not obeyed', (await ask(alone)).ok);

  calls.length = 0;
  const away = await ask(alone, { host: 'PC' });
  ok('only SERVER asks', !away.ok && /SERVER/.test(away.why) && calls.length === 0, JSON.stringify(away));

  for (let i = 0; i < REVIEW_DAY; i += 1) {
    state.record({ kind: 'review', provider: 'agy', ok: true });
    state.record({ kind: 'gemini', provider: 'gemini', ok: true });
  }
  calls.length = 0;
  got = await ask(alone);
  ok("reviews and second opinions share the day's allowance", !got.ok && calls.length === 0 && got.tried.every((t) => /share of the day/.test(t.why)), JSON.stringify(got.tried));

  // The command itself: refused and mistaken runs, which send nothing. Its own folders, never the real ones.
  const env = { ...process.env, FM_HOME: join(base, 'cmd-state'), FM_GEMINI_DIR: join(base, 'cmd-out') };
  const run = (...args) => spawnSync(process.execPath, [join(ROOT, 'scripts', 'free-models', 'ask.mjs'), 'gemini', ...args], { cwd: ROOT, env, encoding: 'utf8', timeout: 60_000 });
  put(other, `Use ${madeUpKey}?\n`);
  const refused = run(other);
  ok('the command refuses a planted key with exit 2, sending and saving nothing', refused.status === 2 && /Refused/.test(refused.stdout) && !refused.stdout.includes(madeUpKey) && !existsSync(join(base, 'cmd-out')), `exit ${refused.status} ${refused.stdout}`);
  ok('the command refuses an env path with exit 2', run('.env.local').status === 2);
  const bare = run();
  ok('the command with no question says what to give, exit 1', bare.status === 1 && /question\.md/.test(bare.stdout), `exit ${bare.status} ${bare.stdout}`);

  rmSync(base, { recursive: true, force: true });
  console.log(`free models gemini: ${passed} passed, ${failed} failed (${hostname()})`);
  finished = true;
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.log(`FAIL the check itself broke: ${error.message}`);
  console.log(`free models gemini: ${passed} passed, ${failed + 1} failed`);
  finished = true;
  process.exit(1);
});
