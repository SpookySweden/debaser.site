/*
 * FREE MODELS step 4: the job queue. A session hands a routine draft to a free model and carries on; it comes back as a
 * patch (or a new file) with a note, for Claude to review, apply in its own worktree and prove. Free models never commit
 * (Luke, 2026-11-30: "routine file edits, simple bug fixes, documentation, generating tests, repetative refactoring").
 *   npm run fm:drafts                                            what is waiting, ready or failed
 *   npm run fm:drafts -- add <kind> <file...> --ask "what to do" [--out new/file/path] [--diff]
 *   npm run fm:drafts -- show <id>                               the note and the draft
 *   npm run fm:drafts -- done <id>                               reviewed (used or thrown away): leaves the list
 *   npm run fm:drafts -- why <log file>                          a failed log's likely cause, written next to it
 *   npm run fm:drafts -- tests <module> [--out Temp/check-x-draft.cjs] [--force]   a check drafted from a pure module's exports (lever E 5)
 *   npm run fm:drafts -- work                                    run what is waiting (`add` starts this by itself)
 * Kinds: edit, fix, docs (a patch of the files given, or a new file with --out), test (a new file with --out),
 * test-ideas (what a check should cover; --diff looks at everything changed since origin/main).
 * The job carries the files' text from the moment it was queued, so a worker anywhere can do it.
 */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { envFiles, inspect, knownSecrets, Refused, secretIn } from './guard.mjs';
import { makeState } from './state.mjs';
import { mainRoot, makeSwitchboard, ROOT } from './switchboard.mjs';
import { defaultOut, exportsOf, notPure, testAsk } from './test-draft.mjs';
import { whyLog } from './why.mjs';

export const KINDS = ['edit', 'fix', 'docs', 'test', 'test-ideas'];
const TRIES = 3;
const FOLDERS = ['waiting', 'ready', 'failed', 'seen'];
const DIFF_ROOM = 60_000;
const LOCK_STALE_MS = 15 * 60_000;

export function queueAt(stateDir) {
  const dir = join(stateDir, 'queue');
  for (const name of FOLDERS) mkdirSync(join(dir, name), { recursive: true });
  const file = (where, id) => join(dir, where, `${id}.json`);
  const read = (path) => {
    try {
      return [JSON.parse(readFileSync(path, 'utf8'))];
    } catch {
      return [];
    }
  };
  return {
    dir,
    list: (where) => readdirSync(join(dir, where)).filter((name) => name.endsWith('.json')).sort().flatMap((name) => read(join(dir, where, name))),
    // Written beside and renamed, so a worker never reads half a job.
    put(where, job) {
      const tmp = `${file(where, job.id)}.${process.pid}.tmp`;
      writeFileSync(tmp, JSON.stringify(job, null, 1));
      renameSync(tmp, file(where, job.id));
    },
    move(from, to, job) {
      this.put(from, job);
      renameSync(file(from, job.id), file(to, job.id));
    },
  };
}

const newId = (kind) => `${new Date().toISOString().slice(5, 19).replace(/[-:]/g, '').replace('T', '-')}-${kind}-${Math.random().toString(36).slice(2, 5)}`;

/** Queues one job. The guard reads the files now: a refused one (env file, key) never reaches the queue. */
export function add({ queue, kind, files = [], ask, out, diff = '', root = ROOT, cwd = process.cwd(), secrets }) {
  if (!KINDS.includes(kind)) throw new Error(`kinds: ${KINDS.join(', ')}`);
  if (!ask?.trim()) throw new Error('say what to do: --ask "..."');
  if (kind === 'test' && !out) throw new Error('a test needs --out <new file>');
  if (kind !== 'test-ideas' && files.length === 0) throw new Error('give at least one file');
  const known = secrets ?? knownSecrets(envFiles(root, mainRoot(root)));
  // A diff of the repository's own changes is code; anything personal in it still keeps the job at home.
  const seen = inspect({ files, text: diff, question: ask, wanted: files.length === 0 && !diff ? undefined : 'outside-ok', root, cwd, secrets: known });
  // A patch is written against the repository's root: a file with no place there would aim it at another file.
  if (!out && kind !== 'test-ideas') {
    files.forEach((given, i) => {
      const place = relative(root, resolve(cwd, given)).split('\\').join('/');
      if (place.startsWith('..') || isAbsolute(place) || seen.files[i].name !== place) throw new Error(`${given} has no place in this repository: no patch can be made for it`);
    });
  }
  const given = diff ? [...seen.files, { name: 'changes.diff', content: diff }] : seen.files;
  if (given.length === 0) throw new Error('nothing to read: give files or --diff');
  const job = { id: newId(kind), kind, ask: ask.trim(), out: out ?? null, files: given, privacy: seen.privacy, from: cwd, caller: process.env.FM_CALLER ?? '', at: new Date().toISOString(), tries: 0 };
  queue.put('waiting', job);
  return job;
}

const BLOCKS = [
  'Reply only with edit blocks, each exactly like this, then one line starting NOTE: with anything you were unsure of.',
  'FILE: the file path as given',
  '<<<<<<< SEARCH',
  '(lines copied exactly from the file, enough to be unique)',
  '=======',
  '(what replaces them)',
  '>>>>>>> REPLACE',
].join('\n');
const WHOLE = (path) => `Reply with the whole content of the new file ${path} in one \`\`\` block, then one line starting NOTE: with anything you were unsure of.`;
const IDEAS = 'Reply with a short numbered list of the cases a check should cover, the riskiest first, each saying what is done and what must be true. Name line numbers or functions. No code.';

export const questionFor = (job) => `${job.ask}\n\n${job.kind === 'test-ideas' ? IDEAS : job.out ? WHOLE(job.out) : BLOCKS}`;
const textFor = (job) => job.files.map((file) => `--- ${file.name} ---\n${file.content.replace(/\r\n/g, '\n')}`).join('\n\n');
const noteIn = (answer) => /^NOTE:\s*([\s\S]*)$/m.exec(answer)?.[1].trim().slice(0, 600) ?? '';

/** What changed since `base`, for a test-ideas job. Env files are left out; a key anywhere in it refuses the lot. */
export function repoDiff(root = ROOT, secrets = knownSecrets(envFiles(root, mainRoot(root))), base = 'origin/main') {
  const diff = spawnSync('git', ['-C', root, 'diff', base, '--', '.', ':(exclude,glob)**/.env*'], { encoding: 'utf8', windowsHide: true, maxBuffer: 40_000_000 }).stdout ?? '';
  const found = secretIn(diff, secrets);
  if (found) throw new Refused(`the changes hold ${found}: they are never given to a model`);
  return diff.length > DIFF_ROOM ? `${diff.slice(0, DIFF_ROOM)}\n...(cut: the changes are longer than this)\n` : diff;
}

const MARKER = /^(<{7} SEARCH|={7}$|>{7} REPLACE)/m;

/** The edit blocks applied to the queued text. Throws when one is cut off or does not match exactly once. */
export function applyBlocks(answer, files) {
  const said = answer.replace(/\r\n/g, '\n');
  const blocks = [...said.matchAll(/(?:^FILE:[ \t]*`?([^\n`]+?)`?[ \t]*\n(?:[ \t]*\n|```[^\n]*\n)*)?^<{7} SEARCH\n([\s\S]*?)^={7}\n([\s\S]*?)^>{7} REPLACE/gm)];
  if (blocks.length === 0) throw new Error('no edit block in the answer');
  if ((said.match(/^<{7} SEARCH/gm)?.length ?? 0) !== blocks.length || blocks.some(([, , search, replace]) => MARKER.test(search) || MARKER.test(replace))) throw new Error('an edit block is cut off or broken');
  const next = new Map();
  let name = files.length === 1 ? files[0].name : null;
  for (const [, named, search, replace] of blocks) {
    name = named?.trim() ?? name;
    const file = files.find((f) => f.name === name);
    if (!file) throw new Error(`a block names a file that was not given: ${name}`);
    const now = next.get(name) ?? file.content.replace(/\r\n/g, '\n');
    if (!search.trim() || now.split(search).length !== 2) throw new Error(`a block does not match ${name} exactly once`);
    next.set(name, now.replace(search, () => replace));
  }
  // The file's own line endings, so the patch applies to the working copy it came from.
  return [...next].map(([changed, content]) => {
    const before = files.find((f) => f.name === changed).content;
    return { name: changed, before, after: before.includes('\r\n') ? content.replace(/\n/g, '\r\n') : content };
  });
}

/** A patch `git apply` takes from the repository's root. */
export function patchOf(changes) {
  const dir = mkdtempSync(join(tmpdir(), 'fm-patch-'));
  try {
    return changes
      .map(({ name, before, after }) => {
        for (const [side, content] of [['a', before], ['b', after]]) {
          mkdirSync(dirname(join(dir, side, name)), { recursive: true });
          writeFileSync(join(dir, side, name), content);
        }
        const out = spawnSync('git', ['-c', 'core.autocrlf=false', '-c', 'core.safecrlf=false', 'diff', '--no-index', '--no-prefix', '--', `a/${name}`, `b/${name}`], { cwd: dir, encoding: 'utf8', windowsHide: true });
        return out.stdout;
      })
      .join('');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** From the first fence to the last one before the note, so a document keeps the code blocks inside it. */
export const newFile = (answer) => {
  const said = answer.replace(/\r\n/g, '\n').split(/^NOTE:/m)[0];
  const open = /^```[^\n]*\n/m.exec(said);
  const close = [...said.matchAll(/^```[ \t]*$/gm)].at(-1);
  if (!open || !close || close.index <= open.index) throw new Error('the new file did not come back whole (no closed ``` block)');
  const inside = said.slice(open.index + open[0].length, close.index);
  // An odd number of fences inside means the last one belongs to the document, so its own end is missing.
  if ((inside.match(/^```/gm)?.length ?? 0) % 2 !== 0) throw new Error('the new file did not come back whole (no closed ``` block)');
  return inside;
};

/**
 * The oldest waiting job not in `skip`, done by whichever free model will take it. True: dealt with. False: no model took
 * it (it joins `skip`; counted against it unless `counts` is false). Null: nothing left to try.
 */
export async function workOne({ queue, board, skip = new Set(), counts = true }) {
  const job = queue.list('waiting').find((waiting) => !skip.has(waiting.id));
  if (!job) return null;
  let answer;
  try {
    answer = await board.ask('code', { question: questionFor(job), text: textFor(job), privacy: job.privacy });
  } catch (error) {
    if (!(error instanceof Refused)) throw error;
    queue.move('waiting', 'failed', { ...job, why: `refused: ${error.message}` });
    return true;
  }
  if (!answer.ok) {
    skip.add(job.id);
    if (!counts) return false;
    const tries = job.tries + 1;
    if (tries >= TRIES) queue.move('waiting', 'failed', { ...job, tries, why: answer.why });
    else queue.put('waiting', { ...job, tries });
    return false;
  }
  const done = { ...job, files: job.files.map((file) => ({ name: file.name })), model: `${answer.provider} ${answer.model}`, finished: new Date().toISOString() };
  const folder = join(queue.dir, 'ready', job.id);
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, 'answer.txt'), answer.text);
  try {
    if (job.kind === 'test-ideas') {
      queue.move('waiting', 'ready', { ...done, note: answer.text.slice(0, 200), draft: join(folder, 'answer.txt') });
    } else if (job.out) {
      const draft = join(folder, job.out.replace(/[\\/:]+/g, '__'));
      writeFileSync(draft, newFile(answer.text));
      queue.move('waiting', 'ready', { ...done, note: noteIn(answer.text), draft });
    } else {
      const draft = join(folder, 'draft.patch');
      writeFileSync(draft, patchOf(applyBlocks(answer.text, job.files)));
      queue.move('waiting', 'ready', { ...done, note: noteIn(answer.text), draft });
    }
  } catch (error) {
    queue.move('waiting', 'failed', { ...done, why: error.message, draft: join(folder, 'answer.txt') });
  }
  return true;
}

/** One worker at a time, a session's or the filler's: `run` is skipped while another holds the queue. */
export async function alone(queue, run) {
  const lock = join(queue.dir, 'worker.lock');
  const take = () => writeFileSync(lock, String(process.pid), { flag: 'wx' });
  try {
    take();
  } catch {
    try {
      const holder = Number(readFileSync(lock, 'utf8'));
      // 0 would mean "everyone" to process.kill, so a half-written lock counts as dead. An old one too: after a restart
      // its number can belong to something else.
      if (holder > 0 && Date.now() - statSync(lock).mtimeMs < LOCK_STALE_MS) {
        process.kill(holder, 0);
        return false;
      }
    } catch {
      // The worker that held it has gone.
    }
    rmSync(lock, { force: true });
    try {
      take();
    } catch {
      return false;
    }
  }
  try {
    return await run(() => utimesSync(lock, new Date(), new Date()));
  } finally {
    rmSync(lock, { force: true });
  }
}

export const work = ({ queue, board }) => alone(queue, async (stillHere) => {
  const skip = new Set();
  while ((await workOne({ queue, board, skip })) !== null) stillHere();
  return true;
});

const ROOM = 24_000;
const TELLTALE = /\bFAIL|\berror\b|Error:|✖|failed|Cannot |expected|TS\d{4}/i;

/** What of a long log is worth reading: the telling lines with their neighbours, and the end. */
export function trimLog(log) {
  const lines = log.split(/\r?\n/);
  const keep = new Set();
  lines.forEach((line, i) => {
    if (TELLTALE.test(line) && !/^ok\b/.test(line)) for (let j = i - 2; j <= i + 4; j += 1) keep.add(j);
  });
  const telling = [...keep].filter((i) => i >= 0 && i < lines.length).sort((a, b) => a - b).map((i) => `${i + 1}: ${lines[i].slice(0, 300)}`).join('\n');
  const end = lines.slice(-40).map((line) => line.slice(0, 300)).join('\n');
  return `${telling.slice(0, ROOM - 6000)}\n--- the end of the log ---\n${end.slice(-6000)}`;
}

/** A failed log's likely cause. Logs can hold addresses, so this never leaves the house. */
export async function why({ board, path }) {
  const answer = await board.ask('explain', { question: 'This is a failed check or build log. In at most 5 lines: the likely cause, the file and line if the log shows them, and what to look at first. Say "not sure" rather than guess.', text: trimLog(readFileSync(path, 'utf8')), privacy: 'local-only' });
  if (!answer.ok) {
    // Lever E (2026-12-05): with the gaming PC's model off, the hosted free models read it after the screen in why.mjs (the end of the log only, nothing that shows rows, ids, emails or keys).
    const hosted = await whyLog({ board, path });
    return hosted.ok ? { ok: true, text: hosted.text, file: hosted.file } : { ok: false, text: `No free model: read the log yourself (${hosted.why}).` };
  }
  writeFileSync(`${path}.cause.txt`, `${answer.text}\n(${answer.provider} ${answer.model}: a guess, check it)\n`);
  return { ok: true, text: answer.text, file: `${path}.cause.txt` };
}

/** `tests <module>`: finds the module's exports and queues a `test` draft for them. Returns the job. Refuses a module that is not pure unless `force`. */
export function queueTests({ queue, module, out, force = false, root = ROOT, cwd = process.cwd(), secrets }) {
  if (!module) throw new Error('give the module: fm:drafts -- tests app/lib/x/y.ts');
  const file = resolve(cwd, module);
  if (!existsSync(file)) throw new Error(`no file ${module}`);
  const source = readFileSync(file, 'utf8');
  const names = exportsOf(source);
  if (names.filter((n) => !n.startsWith('type ')).length === 0) throw new Error(`${module} exports nothing a check can call`);
  const impure = notPure(source);
  if (impure && !force) throw new Error(`${module} is not a pure module (${impure}). A draft would be guesswork; use --force to ask anyway.`);
  const place = relative(root, file).split('\\').join('/');
  return add({ queue, kind: 'test', files: [module], ask: testAsk({ path: place, names }), out: out ?? defaultOut(module), root, cwd, secrets });
}

const line = (where, job) => `  ${where.padEnd(7)} ${job.id}  ${(job.files.map((f) => f.name).join(', ') || job.kind).slice(0, 60)}  ${where === 'failed' ? job.why : (job.note ?? job.ask).replace(/\s+/g, ' ').slice(0, 70)}`;

async function main() {
  const [command = 'list', ...rest] = process.argv.slice(2);
  const state = makeState();
  const queue = queueAt(state.dir);
  if (command === 'list') {
    const lines = ['waiting', 'ready', 'failed'].flatMap((where) => queue.list(where).map((job) => line(where, job)));
    return console.log(lines.length ? `${lines.join('\n')}\nshow <id> to read one; done <id> once reviewed.` : 'No drafts waiting or ready.');
  }
  if (command === 'add') {
    const options = { files: [] };
    for (let i = 1; i < rest.length; i += 1) {
      if (rest[i] === '--ask') options.ask = rest[(i += 1)];
      else if (rest[i] === '--out') options.out = rest[(i += 1)];
      else if (rest[i] === '--diff') options.diff = repoDiff();
      else options.files.push(rest[i]);
    }
    const job = add({ queue, kind: rest[0], ...options });
    spawn(process.execPath, [fileURLToPath(import.meta.url), 'work'], { detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, FM_CALLER: process.env.FM_CALLER || 'drafts' } }).unref();
    return console.log(`Queued ${job.id} (${job.privacy}). Carry on; look later with: npm run fm:drafts`);
  }
  if (command === 'tests') {
    const options = { module: undefined };
    for (let i = 0; i < rest.length; i += 1) {
      if (rest[i] === '--out') options.out = rest[(i += 1)];
      else if (rest[i] === '--force') options.force = true;
      else options.module ??= rest[i];
    }
    const job = queueTests({ queue, ...options });
    spawn(process.execPath, [fileURLToPath(import.meta.url), 'work'], { detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, FM_CALLER: process.env.FM_CALLER || 'drafts' } }).unref();
    return console.log(`Queued ${job.id} (${job.privacy}): a check for ${job.files[0].name}, to be written as ${job.out}. Carry on; look later with: npm run fm:drafts. A draft: run it, then prove it can fail before keeping it.`);
  }
  if (command === 'work') return work({ queue, board: makeSwitchboard({ state }) });
  if (command === 'why') {
    const path = resolve(rest[0] ?? '');
    if (!existsSync(path)) throw new Error('give the log file');
    const result = await why({ board: makeSwitchboard({ state }), path });
    console.log(result.text);
    if (result.file) console.log(`Written to ${result.file}`);
    return;
  }
  const found = ['ready', 'failed', 'waiting'].flatMap((where) => queue.list(where).map((job) => ({ where, job }))).find(({ job }) => job.id === rest[0]);
  if (!found) throw new Error(`no job ${rest[0] ?? '(give an id)'}`);
  const { where, job } = found;
  if (command === 'done') {
    queue.move(where, 'seen', job);
    return console.log(`${job.id} put away.`);
  }
  if (command !== 'show') throw new Error('add, list, show, done, why or work');
  console.log(`${job.id}  ${where}  ${job.model ?? ''}\nasked: ${job.ask}\n${job.why ? `why it failed: ${job.why}\n` : ''}note: ${job.note ?? ''}`);
  if (job.draft && existsSync(job.draft)) console.log(`draft: ${job.draft}${job.out ? `  (for ${job.out})` : ''}\n\n${readFileSync(job.draft, 'utf8')}`);
  if (job.draft?.endsWith('.patch')) console.log(`\nAfter reading it, from your worktree: git apply "${job.draft}"`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.log(error instanceof Refused ? `Refused: ${error.message}` : `Failed: ${error.message}`);
    process.exitCode = 1;
  });
}
