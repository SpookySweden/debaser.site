/*
 * FREE MODELS, `review` (R1201-17 step A): Gemini's second opinion on a diff or a plan (scripts/free-models/switchboard.mjs
 * `reviewInput` and the `review` kind). What may go out, what is refused before anything is sent, the day's share, and
 * that "nobody answered" never breaks the caller. No network: stand-in providers and a little repository of its own.
 *   node Temp/check-free-models-review.cjs
 */
const { mkdtempSync, rmSync, writeFileSync, mkdirSync, readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = join(__dirname, '..');
const load = (name) => import(pathToFileURL(join(ROOT, 'scripts', 'free-models', name)).href);

let passed = 0;
let failed = 0;
const ok = (label, good, detail = '') => {
  if (good) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
};

const base = mkdtempSync(join(tmpdir(), 'fm-review-'));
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
  const { makeSwitchboard, Refused } = board;
  const { reviewInput, REVIEW_DAY } = board;
  const { makeState } = await load('state.mjs');
  const { REVIEW_MODELS } = await load('hosted.mjs');
  const { Skip } = await load('providers.mjs');

  ok('the review job exists', typeof reviewInput === 'function' && Array.isArray(board.REVIEW_CHAIN));
  if (typeof reviewInput !== 'function') throw new Error('no reviewInput yet');
  ok('Gemini only, the newest free model first, and no paid tier asked', board.REVIEW_CHAIN.join() === 'gemini' && REVIEW_MODELS[0] === 'gemini-4-hydrogen' && !REVIEW_MODELS.some((model) => /pro|carbon|argon|neon/.test(model)), String(REVIEW_MODELS));

  mkdirSync(repo);
  execFileSync('git', ['init', '-q', repo]);
  // Built at run time, so this file holds nothing a scanner would stop at.
  const madeUpKey = ['sk', 'ant', 'api03', 'Zq9'.repeat(12)].join('-');
  const envSecret = `v-${'k3y'.repeat(6)}`;
  const secrets = [envSecret];
  const one = commit('one', { 'app/plain.ts': 'export const add = (a: number, b: number) => a + b;\n' });
  const two = commit('two', {
    'app/plain.ts': 'export const add = (a: number, b: number) => a - b;\n',
    'docs/notes.md': 'LUKE, 2026-12-01: "blue"\n',
    'app/lib/lore/mock-lore.ts': 'export const lore = "the secret of the tower";\n',
    'app/lib/ops/fixtures/people.ts': 'export const people = ["Mara"];\n',
    'supabase/migrations/1.sql': "insert into posts values ('a real row');\n",
    'scripts/drive-something.cjs': `const visitor = 'static moth', who = '${['TEST', 'ACCOUNT', 'B'].join(' ')}';\n`,
  });
  const make = (more) => reviewInput({ root: repo, cwd: repo, secrets, ...more });
  const refusedWhy = (more) => {
    try {
      make(more);
      return '';
    } catch (error) {
      return error instanceof Refused && !error.message.includes(madeUpKey) && !error.message.includes(envSecret) ? error.message : `not a refusal: ${error.message}`;
    }
  };

  const diff = make({ target: `${one}..${two}` });
  ok('a range gives the code diff', diff.what === 'diff' && diff.text.includes('a - b') && diff.files.join() === 'app/plain.ts', JSON.stringify(diff.files));
  ok('docs, mocks, fixtures, SQL and drive scripts are left out, and named as left out', !/blue|tower|Mara|real row|static moth/.test(diff.text) && diff.left.length === 5, JSON.stringify(diff.left));
  ok('a single commit is reviewed against its parent', make({ target: two }).text.includes('a - b'));

  // Red first (the coordinator's condition 3): an env file or a key-shaped string in the range sends nothing at all.
  const three = commit('three', { '.env.local': 'SOME_API_KEY=short\n', 'app/plain.ts': 'export const add = 1;\n' });
  ok('a diff naming .env.local is refused', /env file/.test(refusedWhy({ target: `${two}..${three}` })), refusedWhy({ target: `${two}..${three}` }));
  const four = commit('four', { 'app/plain.ts': `export const key = '${madeUpKey}';\n` });
  ok('a diff carrying a key-shaped string is refused', /API key/.test(refusedWhy({ target: `${three}..${four}` })), refusedWhy({ target: `${three}..${four}` }));
  const five = commit('five', { 'app/plain.ts': 'export const add = 2;\n' });
  ok('a key on a removed line is refused too', /API key/.test(refusedWhy({ target: `${four}..${five}` })));
  const six = commit('six', { 'docs/more.md': `${madeUpKey}\n`, 'app/plain.ts': 'export const add = 3;\n' });
  ok('a key in a file that would be left out still refuses the whole review', /API key/.test(refusedWhy({ target: `${five}..${six}` })));
  const seven = commit('seven', { 'app/plain.ts': `export const add = '${envSecret}';\n` });
  ok('a value from an env file is refused', /env file/.test(refusedWhy({ target: `${six}..${seven}` })));
  // (A commit between, or the env value on the removed line of this one would be what stops it.)
  const clean = commit('clean', { 'app/plain.ts': 'export const add = 0;\n' });
  const eight = commit('eight', { 'app/plain.ts': `export const to = '${['someone', 'gmail.com'].join('@')}';\n` });
  const nine = commit('nine', { 'app/plain.ts': 'export const add = 4;\n' });
  ok('an email address in the diff keeps it at home', /email/.test(refusedWhy({ target: `${clean}..${eight}` })), refusedWhy({ target: `${clean}..${eight}` }));
  const ten = commit('ten', { 'docs/only.md': 'words\n' });
  ok('a range with no program code sends nothing', /no program code/.test(refusedWhy({ target: `${nine}..${ten}` })));
  // The coordinator, 2026-12-02: hooks, skills' scripts and Temp checks are code every lane relies on, so they are
  // reviewed; a skill's .md is not, and neither is a script that names a test account or signs in (like a drive script),
  // whatever it is called, even when only a line far from the sign-in changed.
  const hooks = commit('hooks', {
    '.claude/hooks/guard.cjs': 'process.exit(1);\n',
    '.claude/skills/brief/make.mjs': 'export const make = () => 2;\n',
    '.claude/skills/brief/SKILL.md': '# words\n',
    '.claude/skills/brief/drive.mjs': 'await client.auth.signInWithPassword({});\n',
    'Temp/check-thing.cjs': 'console.log("ok");\n',
    'Temp/check-delivery.cjs': 'console.log("live is only a word in its name");\n',
    'Temp/check-comms-live.cjs': 'console.log("reads the live site");\n',
    'Temp/check-Foo_LIVE.cjs': 'console.log("reads the live site too");\n',
    'Temp/check-otp.cjs': 'await client.auth.signInWithOtp({});\n',
    'Temp/check-signs-in.cjs': `const who = '${['TEST', 'ACCOUNT', 'A'].join(' ')}';\nconst n = 1;\n`,
  });
  const later = commit('hooks later', { 'Temp/check-signs-in.cjs': `const who = '${['TEST', 'ACCOUNT', 'A'].join(' ')}';\nconst n = 2;\n` });
  const hooksWhy = refusedWhy({ target: `${ten}..${hooks}` });
  const hooksDiff = hooksWhy ? null : make({ target: `${ten}..${hooks}` });
  ok('a hooks-only range gets reviewed: hooks, skill scripts and Temp checks; not a skill .md, nor a script naming a test account or signing in',
    hooksDiff && hooksDiff.files.join() === '.claude/hooks/guard.cjs,.claude/skills/brief/make.mjs,Temp/check-delivery.cjs,Temp/check-thing.cjs'
      && hooksDiff.left.join() === '.claude/skills/brief/SKILL.md,.claude/skills/brief/drive.mjs,Temp/check-Foo_LIVE.cjs,Temp/check-comms-live.cjs,Temp/check-otp.cjs,Temp/check-signs-in.cjs'
      && !/ACCOUNT|signIn|live site/.test(hooksDiff.text),
    hooksWhy || JSON.stringify(hooksDiff && { files: hooksDiff.files, left: hooksDiff.left }));
  ok('a change far from the account line still leaves that check out', /no program code/.test(refusedWhy({ target: `${hooks}..${later}` })), refusedWhy({ target: `${hooks}..${later}` }));
  // The coordinator, 2026-12-02: ANDROID APP's Kotlin and FRONTEND's drive-only range were refused as "no program code".
  // One range per kind; each sends its code and keeps home what names accounts or was built.
  let from = later;
  for (const [kind, files, sent, left] of [
    ['a Kotlin-only range', {
      'android-app/app/src/main/java/a/Main.kt': 'fun main() = 1\n',
      'android-app/app/build.gradle.kts': 'plugins {}\n',
      'android-app/app/build/generated/X.kt': 'object X\n',
      'android-app/signing.gradle.kts': 'storePassword = "x"\n',
    }, 'android-app/app/build.gradle.kts,android-app/app/src/main/java/a/Main.kt', 'android-app/app/build/generated/X.kt,android-app/signing.gradle.kts'],
    ['a drive and check script range', {
      'scripts/drive-thing.cjs': 'console.log(1);\n',
      'scripts/check-thing.cjs': 'console.log(2);\n',
      'scripts/drive-signs-in.cjs': 'await client.auth.signInWithPassword({});\n',
    }, 'scripts/check-thing.cjs,scripts/drive-thing.cjs', 'scripts/drive-signs-in.cjs'],
  ]) {
    const to = commit(kind, files);
    const why = refusedWhy({ target: `${from}..${to}` });
    const got = why ? null : make({ target: `${from}..${to}` });
    ok(`${kind} gets reviewed, and what names accounts or was built stays home`, got && got.files.join() === sent && got.left.join() === left, why || JSON.stringify(got && { files: got.files, left: got.left }));
    from = to;
  }
  // R1204-09 (the coordinator, 2026-12-04): a drive that only MENTIONS test accounts in a comment was refused as "no program
  // code" (drive-settings-sheet.cjs, whose one match is a doc comment). What keeps a script home is a real account name in
  // code, a sign-in call, or the word password anywhere; an account or sign-in in a comment doesn't count, and a // inside
  // a string is not a comment.
  const pinned = (() => {
    try { return execFileSync('git', ['-C', ROOT, 'show', '153123fc:scripts/drive-settings-sheet.cjs'], { encoding: 'utf8' }); } catch { return readFileSync(join(ROOT, 'scripts', 'drive-settings-sheet.cjs'), 'utf8'); }
  })();
  const acct = ['TEST', 'ACCOUNT', 'C'].join(' ');
  const mentions = commit('mentions', {
    'scripts/drive-settings-sheet.cjs': pinned,
    'scripts/drive-block-comment.cjs': `/* runs as a guest, not as a ${acct}; no signInWithOtp here */\nconsole.log(1);\n`,
    // A comment can hold a real password (the review's point, 2026-12-04): "password" keeps a script home even there.
    'scripts/drive-password-comment.cjs': `// signs in as ${acct}, pass${'word'} Abc123\nconsole.log(1);\n`,
    'scripts/drive-line-comment.cjs': `const n = 1; // like ${acct}, but signs in as nobody\n`,
    'scripts/drive-names-one.cjs': `const url = 'http://localhost:3000/'; const who = '${acct}';\n`,
    'scripts/drive-calls-sign-in.cjs': 'const s = "a // b"; await client.auth.signInWithPassword({});\n',
    'scripts/drive-password-field.cjs': "const form = { email: 'x', password: process.env.X };\n",
  });
  const mentionsLater = commit('mentions later', { 'scripts/drive-settings-sheet.cjs': `${pinned}\n// one more line\n` });
  const mWhy = refusedWhy({ target: `${from}..${mentions}` });
  const mDiff = mWhy ? null : make({ target: `${from}..${mentions}` });
  ok('a drive that only mentions test accounts in comments gets reviewed; one naming an account in code, signing in or saying password (comments too) stays home',
    mDiff && mDiff.files.join() === 'scripts/drive-block-comment.cjs,scripts/drive-line-comment.cjs,scripts/drive-settings-sheet.cjs'
      && mDiff.left.join() === 'scripts/drive-calls-sign-in.cjs,scripts/drive-names-one.cjs,scripts/drive-password-comment.cjs,scripts/drive-password-field.cjs',
    mWhy || JSON.stringify(mDiff && { files: mDiff.files, left: mDiff.left }));
  const sheetWhy = refusedWhy({ target: `${mentions}..${mentionsLater}` });
  ok('a change to drive-settings-sheet.cjs alone is reviewed, not refused as "no program code"', sheetWhy === '' && make({ target: `${mentions}..${mentionsLater}` }).files.join() === 'scripts/drive-settings-sheet.cjs', sheetWhy);
  from = mentionsLater;
  ok('something that looks like a git option is refused', refusedWhy({ target: '--output=x' }) !== '' && refusedWhy({ target: 'nonsense..more' }) !== '');

  const other = join(base, 'other');
  mkdirSync(other);
  execFileSync('git', ['init', '-q', other]);
  ok('another repository is never read', /not this repository/.test(refusedWhy({ cwd: other, target: 'HEAD' })), refusedWhy({ cwd: other, target: 'HEAD' }));

  const plan = join(base, 'plan.md');
  put(plan, '# Plan\n1. Add a key to the new post form.\n');
  ok('a plan file goes as it is', make({ target: plan }).what === 'plan' && make({ target: plan }).text.includes('new post form'));
  for (const [label, words, why] of [
    ['quoted words of Luke', 'LUKE, 2026-12-01: "yes"\n', /quoted/],
    // The way this project's docs usually write it, which the first version let through.
    ['a quote written Luke, date', 'Luke, 2026-11-30: "yes"\n', /quoted/],
    ['their name at all', 'Ask Luke which colour.\n', /names Luke/],
    ['a test account', 'Sign in as TEST ACCOUNT A.\n', /account/],
    ['an email address', `Mail ${['someone', 'gmail.com'].join('@')}.\n`, /email/],
    ['a key', `Use ${madeUpKey}.\n`, /API key/],
  ]) {
    put(plan, words);
    ok(`a plan holding ${label} is refused`, why.test(refusedWhy({ target: plan })), refusedWhy({ target: plan }));
  }
  put(join(repo, '.env.test'), 'X=1\n');
  ok('an env file given as a plan is refused', /env file/.test(refusedWhy({ target: '.env.test' })));

  // The job itself, with stand-ins.
  const state = makeState(join(base, 'state'));
  const calls = [];
  let reply = 'one problem: line 1';
  let wait = 0;
  const stand = (name, outside) => ({
    name,
    outside,
    available: () => null,
    async ask(request) {
      calls.push({ name, ...request });
      if (reply === null) throw new Skip('it answered 503', wait);
      return { text: reply, model: 'gemini-stand-in', tokensIn: 900, tokensOut: 30 };
    },
  });
  const switchboard = makeSwitchboard({ root: repo, state, secrets, providers: [stand('local', false), stand('gemini', true), stand('openrouter', true)] });
  const asked = () => switchboard.ask('review', { text: diff.text, privacy: 'outside-ok', maxMs: 180_000 });
  let answer = await asked();
  ok('only Gemini is asked, with the diff and the reviewer\'s instruction', answer.ok && calls.map((c) => c.name).join() === 'gemini' && calls[0].prompt.includes('a - b') && /second reviewer/.test(calls[0].system), JSON.stringify(calls.map((c) => c.name)));
  const line = state.ledger().find((l) => l.kind === 'review');
  ok('a ledger line per ask, and a review claims no saving', line && line.ok && line.savedClaudeTokens === 0 && !readFileSync(state.ledgerFile, 'utf8').includes('a - b'), JSON.stringify(line));
  calls.length = 0;
  await switchboard.ask('review', { text: 'a plan', plan: true, privacy: 'outside-ok' });
  ok('a plan gets the plan instruction', /plan/i.test(calls[0].system) && !/diff/.test(calls[0].system), calls[0]?.system);

  reply = null;
  calls.length = 0;
  answer = await asked();
  ok('nobody answering says so and breaks nothing', answer.ok === false && answer.why === 'no free model available' && answer.tried.some((t) => /503/.test(t.why)));
  // Its models are not the other jobs' models: their limit must not take Gemini from the code map.
  wait = 3600;
  await asked();
  ok('a review that is rate limited does not set Gemini aside for the other jobs', !state.blocked('gemini'), JSON.stringify(state.blocked('gemini')));
  wait = 0;
  reply = 'fine';
  for (let i = 0; i < REVIEW_DAY; i += 1) state.record({ kind: 'review', provider: 'gemini', ok: true });
  calls.length = 0;
  answer = await asked();
  ok(`after ${REVIEW_DAY} reviews in a day no more are sent, so the code map keeps its Gemini asks`, REVIEW_DAY <= 10 && answer.ok === false && calls.length === 0 && /share of the day/.test(answer.tried[0]?.why ?? ''), JSON.stringify(answer.tried));
  answer = await switchboard.ask('explain', { files: ['app/plain.ts'], cwd: repo });
  ok('other jobs are not held by the review share', answer.ok);

  rmSync(base, { recursive: true, force: true });
  console.log(`free models review: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})().catch((error) => {
  console.log(`FAIL the check itself broke: ${error.message}`);
  console.log(`free models review: ${passed} passed, ${failed + 1} failed`);
  process.exit(1);
});
