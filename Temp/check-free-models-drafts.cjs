/*
 * FREE MODELS step 4: the job queue and the failed-log explainer, with a stand-in model. What matters: refused files
 * never queue, a draft is a patch that really applies, a bad answer is never half-applied, logs stay at home.
 */
const { spawnSync } = require('node:child_process');
const { existsSync, mkdtempSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = join(__dirname, '..');
const load = (name) => import(pathToFileURL(join(ROOT, 'scripts', 'free-models', name)).href);

let passed = 0;
let failed = 0;
const ok = (name, truth, detail = '') => {
  if (truth) passed += 1;
  else {
    failed += 1;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ''}`);
  }
};
const block = (search, replace, file) => `${file ? `FILE: ${file}\n` : ''}<<<<<<< SEARCH\n${search}\n=======\n${replace}\n>>>>>>> REPLACE\n`;

async function main() {
  const drafts = await load('drafts.mjs');
  const base = mkdtempSync(join(tmpdir(), 'fm-drafts-'));
  const repo = join(base, 'repo');
  mkdirSync(join(repo, 'app'), { recursive: true });
  const git = (...args) => spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8', windowsHide: true });
  git('init', '-q');
  git('config', 'core.autocrlf', 'false');
  const plain = 'export const one = 1;\r\nexport const two = 3;\r\nexport const three = 3;\r\n';
  writeFileSync(join(repo, 'app', 'plain.ts'), plain);
  writeFileSync(join(repo, '.env.local'), 'SERVICE_ROLE_KEY=stand-in-secret-value\n');
  const queue = drafts.queueAt(join(base, 'state'));
  const queued = (more) => drafts.add({ queue, root: repo, cwd: repo, secrets: [], kind: 'fix', files: ['app/plain.ts'], ask: 'make two equal 2', ...more });

  let refused = false;
  try {
    queued({ files: ['.env.local'] });
  } catch (error) {
    refused = error.name === 'Refused';
  }
  ok('an env file never reaches the queue', refused && queue.list('waiting').length === 0);

  const asked = [];
  const board = (text, more = {}) => ({ ask: async (kind, request) => (asked.push({ kind, ...request }), { ok: true, text, provider: 'stand', model: 'in', ...more }) });
  const first = queued();
  ok('a queued job carries the text it was given', queue.list('waiting')[0].files[0].content === plain && first.privacy === 'outside-ok', first.privacy);
  await drafts.workOne({ queue, board: board(`${block('export const two = 3;', 'export const two = 2;')}NOTE: only the one line`) });
  const ready = queue.list('ready')[0];
  ok('the draft is ready with its note and who wrote it', ready?.note === 'only the one line' && ready.model === 'stand in' && ready.draft.endsWith('draft.patch'), JSON.stringify(ready));
  ok('asked as a code job, with the way to answer', asked[0].kind === 'code' && asked[0].privacy === 'outside-ok' && asked[0].question.includes('<<<<<<< SEARCH') && !asked[0].text.includes('\r'));
  ok('the file is untouched until Claude applies it', readFileSync(join(repo, 'app', 'plain.ts'), 'utf8') === plain);
  const applied = git('apply', ready.draft);
  ok('the patch applies to the working copy, keeping its line endings', applied.status === 0 && readFileSync(join(repo, 'app', 'plain.ts'), 'utf8') === plain.replace('two = 3', 'two = 2'), applied.stderr);

  writeFileSync(join(repo, 'app', 'plain.ts'), plain);
  queued();
  await drafts.workOne({ queue, board: board(block('export const nine = 9;', 'x')) });
  queued();
  // "= 3;" ends two of the lines, so the model has not said which it means.
  await drafts.workOne({ queue, board: board(block('= 3;', '= 4;')) });
  const bad = queue.list('failed');
  ok('a block that matches nothing, or twice, fails the job whole', bad.length === 2 && bad.every((job) => /exactly once/.test(job.why)), JSON.stringify(bad.map((job) => job.why)));

  queued({ kind: 'test', out: 'Temp/check-new.cjs', ask: 'a check for it' });
  await drafts.workOne({ queue, board: board('```js\nconsole.log(1);\n```\nNOTE: untried') });
  const made = queue.list('ready').find((job) => job.kind === 'test');
  ok('a new file comes back beside the queue, not into the repository', !!made && readFileSync(made.draft, 'utf8') === 'console.log(1);\n' && !existsSync(join(repo, 'Temp', 'check-new.cjs')));
  queued({ kind: 'test', out: 'Temp/check-new.cjs', ask: 'a check' });
  await drafts.workOne({ queue, board: board('```js\nconsole.log(1);') });
  ok('a cut-off new file is a failure, not a draft', queue.list('failed').some((job) => /did not come back whole/.test(job.why)));

  queued();
  const none = { ask: async () => ({ ok: false, why: 'no free model available' }) };
  const kept = await drafts.workOne({ queue, board: none });
  ok('with no free model the job waits', kept === false && queue.list('waiting')[0]?.tries === 1);
  await drafts.workOne({ queue, board: none });
  await drafts.workOne({ queue, board: none });
  ok('and gives up after three goes', queue.list('waiting').length === 0 && queue.list('failed').some((job) => job.why === 'no free model available'));

  const log = join(base, 'run.log');
  writeFileSync(log, ['ok   check-a.cjs', ...Array.from({ length: 3000 }, (_, i) => `noise ${i}`), 'FAIL check-b.cjs: expected 2, got 3', ...Array.from({ length: 3000 }, (_, i) => `more ${i}`), 'CHECKS FAILED'].join('\n'));
  const trimmed = drafts.trimLog(readFileSync(log, 'utf8'));
  ok('a long log is cut to the telling lines and its end', trimmed.includes('expected 2, got 3') && trimmed.includes('CHECKS FAILED') && trimmed.length < 24_100 && !trimmed.includes('noise 10\n'), String(trimmed.length));
  asked.length = 0;
  const said = await drafts.why({ board: board('the cause'), path: log });
  ok('a log never leaves the house, and the cause is written beside it', asked[0].privacy === 'local-only' && said.ok && readFileSync(`${log}.cause.txt`, 'utf8').startsWith('the cause'));

  const two = [{ name: 'a.ts', content: 'const x = 1;\n' }, { name: 'b.ts', content: 'const x = 1;\n' }];
  const refuses = (answer, files = two) => {
    try {
      drafts.applyBlocks(answer, files);
      return false;
    } catch {
      return true;
    }
  };
  const one = block('const x = 1;', 'const x = 2;', 'a.ts');
  ok('a cut-off second block fails the whole answer', refuses(`${one}FILE: b.ts\n<<<<<<< SEARCH\nconst x = 1;\n=======\nconst x`));
  ok('a first block missing its end never writes markers into the file', refuses(`FILE: a.ts\n<<<<<<< SEARCH\nconst x = 1;\n=======\nconst x = 2;\n${one}`));
  const spaced = drafts.applyBlocks(`${one}\nFILE: b.ts\n\n${block('const x = 1;', 'const x = 3;')}`, two);
  ok('a blank line after FILE: still names the file', spaced.length === 2 && spaced[1].name === 'b.ts' && spaced[1].after === 'const x = 3;\n', JSON.stringify(spaced.map((c) => c.name)));

  const md = '# T\n\n```js\nx();\n```\n\nthe end';
  ok('a new document keeps the code blocks inside it', drafts.newFile(`\`\`\`markdown\n${md}\n\`\`\`\nNOTE: ok`) === `${md}\n`);

  const outsideFile = join(base, 'package.json');
  writeFileSync(outsideFile, '{}\n');
  let aimed = false;
  try {
    queued({ kind: 'edit', files: [outsideFile] });
  } catch {
    aimed = true;
  }
  ok('no patch is made for a file outside the repository', aimed);

  git('add', 'app/plain.ts');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'one');
  writeFileSync(join(repo, '.env.production'), 'NEXT_PUBLIC_A=1\n');
  git('add', '-f', '.env.production');
  git('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-qm', 'two');
  writeFileSync(join(repo, '.env.production'), 'NEXT_PUBLIC_A=changed\n');
  writeFileSync(join(repo, 'app', 'plain.ts'), `${plain}// later\r\n`);
  const diff = drafts.repoDiff(repo, [], 'HEAD');
  ok('the diff never carries an env file', diff.includes('later') && !diff.includes('NEXT_PUBLIC_A'), diff.slice(0, 200));
  writeFileSync(join(repo, 'app', 'plain.ts'), `${'// x\r\n'.repeat(20_000)}// stand-in-secret-value\r\n`);
  let caught = false;
  try {
    drafts.repoDiff(repo, ['stand-in-secret-value'], 'HEAD');
  } catch (error) {
    caught = error.name === 'Refused';
  }
  ok('a key past the cut of a long diff still refuses it', caught);

  const fresh = drafts.queueAt(join(base, 'state-2'));
  const put = (more) => drafts.add({ queue: fresh, root: repo, cwd: repo, secrets: [], kind: 'fix', files: ['app/plain.ts'], ask: 'a', ...more });
  const stuck = put({ ask: 'stuck' });
  await new Promise((done) => setTimeout(done, 1100));
  put({ ask: 'fine', kind: 'test-ideas' });
  const picky = { ask: async (kind, request) => (request.question.startsWith('stuck') ? { ok: false, why: 'no free model available' } : { ok: true, text: '1. a case', provider: 'stand', model: 'in' }) };
  await drafts.work({ queue: fresh, board: picky });
  ok('one job no model will take does not hold up the next', fresh.list('ready').length === 1 && fresh.list('waiting')[0]?.id === stuck.id && fresh.list('waiting')[0].tries === 1);
  await drafts.workOne({ queue: fresh, board: picky, counts: false });
  ok('a miss by the filler\'s one model is not counted against the job', fresh.list('waiting')[0]?.tries === 1);

  const lock = join(queue.dir, 'worker.lock');
  let ran = 0;
  const go = () => drafts.alone(queue, async () => (ran += 1));
  writeFileSync(lock, String(process.pid));
  await go();
  ok('a second worker leaves the queue to the one holding it', ran === 0);
  writeFileSync(lock, '999999999');
  await go();
  writeFileSync(lock, '');
  await go();
  ok('a dead or half-written lock does not block the queue for good', ran === 2 && !existsSync(lock), String(ran));

  const { makeJobs } = await load('filler.mjs');
  ok('the filler does queued drafts before anything of its own', makeJobs({ pc: {}, state: { dir: join(base, 'state') }, board: {} })[0].name === 'drafts');

  console.log(`free models (drafts): ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((error) => {
  console.log(`FAIL the check itself broke: ${error.stack}`);
  process.exit(1);
});
