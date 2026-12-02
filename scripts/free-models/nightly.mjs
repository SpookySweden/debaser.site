/*
 * FREE MODELS step 6: the three jobs behind the CHANGELOG, BUG HUNT and LORE lists on /admin/ops (Luke, 2026-11-30:
 * "Plain-English changelog, Failed-check explainer, Nightly bug hunt, Lore consistency reader"). The idle filler runs
 * them; each writes `<state folder>/<list>/YYYY-MM-DD.json` = `{ "lines": [...] }`.
 *
 *   changelog  after each deploy: what the newly live commits change, in plain words.
 *   bughunt    once a night: the last day's changed code, likely bugs listed. Suspicions, never fixes.
 *   lore       once a night, only when the lore changed: places where two lore pages disagree. Suggestions; the lore is
 *              only ever read (one select), and its words only ever go to the model on the gaming PC.
 *
 *   node scripts/free-models/nightly.mjs <changelog|bughunt|lore>     one by hand
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { claudeBatches } from './claude-batch.mjs';
import { localProvider } from './providers.mjs';
import { makeState } from './state.mjs';
import { makeSwitchboard, ROOT } from './switchboard.mjs';

const VERSION_URL = 'https://debaser.site/api/version';
const LORE_FOLDER = '00000000-0000-4000-8000-00000000d0c1';
/** Every document in the LORE folder and the folders inside it. One line, one select. */
export const LORE_SQL = `with recursive tree as (select id from public.doc_folders where id = '${LORE_FOLDER}' union all select f.id from public.doc_folders f join tree on f.parent_id = tree.id) select title, body_text from public.docs where folder_id in (select id from tree) order by title limit 400;`;
/** Room for one question to the local model (it holds about 37,000 characters; the instructions need some). */
const CHUNK = 28_000;
/** Files read in one turn with the card; a night's hunt takes as many turns as it needs. */
const FILES_A_TURN = 4;
const MOST_FILES = 150;
/** A file or a part of the lore the model fails on this often is passed over, so it never holds back the rest. */
const TRIES = 3;

const day = (now) => now.toISOString().slice(0, 10);

function readJson(file, fallback) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${file}.tmp`, file);
}

/** Adds lines to a day's file, newest first, never the same line twice. */
export function addLines(dir, list, lines, now = new Date()) {
  if (lines.length === 0) return;
  const file = join(dir, list, `${day(now)}.json`);
  const had = readJson(file, { lines: [] }).lines ?? [];
  writeJson(file, { lines: [...new Set([...lines, ...had])].slice(0, 60) });
}

/** A short line with no full stop or colon is a heading the model added, not a thing to read. */
const heading = (line) => !/[.!?:]/.test(line) && line.split(/\s+/).length <= 5;

/** A model's answer as plain lines: bullets, numbers, headings and "NONE" taken off. */
export function linesOf(answer, most = 20) {
  return String(answer)
    .split('\n')
    .map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').replace(/\*\*|`/g, '').trim())
    .filter((line) => line.length > 8 && !/^#|^none\b|^here (is|are)\b|:$/i.test(line) && !heading(line))
    .map((line) => line.slice(0, 400))
    .slice(0, most);
}

const git = (root, ...args) => {
  const out = spawnSync('git', ['-C', root, ...args], { encoding: 'utf8', timeout: 60_000, windowsHide: true, maxBuffer: 20_000_000 });
  return out.status === 0 ? out.stdout : '';
};

export async function liveCommit(get = fetch) {
  try {
    const response = await get(VERSION_URL, { signal: AbortSignal.timeout(10_000), cache: 'no-store' });
    const commit = (await response.json())?.commit;
    return /^[0-9a-f]{40}$/.test(commit) ? commit : null;
  } catch {
    return null;
  }
}

/** The guard will not hand some words to any model (a key quoted in them): `refused`, so they are passed over for good. */
async function askLocal(board, kind, request) {
  try {
    return await board.ask(kind, { ...request, privacy: 'local-only' });
  } catch (error) {
    if (error?.name === 'Refused') return { ok: false, refused: true };
    throw error;
  }
}

/** True when it wrote lines. */
export async function changelog({ board, root = ROOT, now = new Date(), live = liveCommit, log = git }) {
  const dir = board.state.dir;
  const done = join(dir, 'changelog', 'done.json');
  const commit = await live();
  if (!commit) return false;
  const before = readJson(done, {}).commit;
  if (before === commit) return false;
  // The first time, the last day's commits; after that, what has gone live since.
  const range = before ? [`${before}..${commit}`] : ['--since=24 hours ago', commit];
  const commits = log(root, 'log', '--no-merges', '--format=--- %s%n%b', '-n', '40', ...range).replace(/^Co-Authored-By:.*$/gm, '').trim();
  if (!commits) return false;
  const answer = await askLocal(board, 'summarise', {
    question: 'These commits have just gone live on a website. Write the changelog for its owner, who does not read code: one short line per change a visitor or the owner would notice, in plain English, what they will see. No code names, no file names, no commit ids. Leave out checks, notes and housekeeping. No headings, no groups.',
    text: commits.slice(0, CHUNK),
  });
  if (answer.refused) writeJson(done, { commit });
  if (!answer.ok) return false;
  const lines = linesOf(answer.text);
  addLines(dir, 'changelog', lines, now);
  writeJson(done, { commit });
  return lines.length > 0;
}

/** A claim worded as a guess is not listed. */
const GUESS = /\b(may|might|could|potentially|possibly)\b/i;

/** Once per day: false while today's turn is done. `mark` is called when it ends. */
function turn(dir, list, now) {
  const file = join(dir, list, 'done.json');
  const kept = readJson(file, {});
  return {
    kept,
    due: kept.date !== day(now),
    // Where today's unfinished turn has got to.
    keep: (run) => writeJson(file, { ...kept, run }),
    mark: (extra = {}) => writeJson(file, { date: day(now), ...extra }),
  };
}

/** The files changed since the last hunt (the last day, the first time). */
function newRun(root, kept, log) {
  const head = log(root, 'rev-parse', 'origin/main').trim();
  const base = kept.upto || log(root, 'rev-list', '-1', '--before=24 hours ago', 'origin/main').trim();
  if (!head || !base) return null;
  const files = log(root, 'diff', '--name-only', '--diff-filter=AM', base, head, '--', 'app', 'scripts', 'extension')
    .split('\n')
    .filter((name) => /\.(tsx?|[cm]?js)$/.test(name));
  return { base, head, left: files.slice(0, MOST_FILES), over: Math.max(0, files.length - MOST_FILES), fails: 0, unread: 0 };
}

/** The claims about one file that a second look bears out, or null when the model did not answer. */
async function huntOne(board, root, run, name, log) {
  const diff = log(root, 'diff', '-U12', run.base, run.head, '--', name);
  if (!diff) return [];
  const answer = await askLocal(board, 'question', {
    question: `Below is a day's change to ${name}. The code type-checks and is running on a live site. List only bugs you can point to in the changed lines: what input or state makes what go wrong, one per line, at most three. If you are not sure of one, leave it out. If you see none, answer NONE.`,
    text: diff.slice(0, CHUNK),
  });
  if (answer.refused) return [];
  if (!answer.ok) return null;
  const claims = linesOf(answer.text, 3).filter((line) => !GUESS.test(line));
  if (claims.length === 0) return [];
  const whole = log(root, 'show', `${run.head}:${name}`) || diff;
  const found = [];
  for (const claim of claims) {
    // A second look with the whole file in front of it: most first claims are guarded a few lines away.
    const second = await askLocal(board, 'question', {
      question: `A reviewer says this about the file below: "${claim}" Check it against the whole file, looking for the lines that would stop it happening. Answer with one word first, REAL or FALSE, then why.`,
      text: whole.slice(0, CHUNK),
    });
    if (second.refused) continue;
    if (!second.ok) return null;
    if (/^\W*REAL\b/i.test(second.text)) found.push(`${name}: ${claim}`);
  }
  return found;
}

const files = (n) => `${n} changed file${n === 1 ? '' : 's'}`;

/**
 * R1202-09: the hunt through the Message Batches API (half price, Sonnet, the whole file beside the day's change so one
 * request does what the local route's two looks do). Only the idle filler's own night turn uses it (`FM_CALLER=filler`,
 * which it sets), and only while the credit's key is there; a hand run or a check keeps the local route.
 */
export const claudeBatchFor = (board, env = process.env) => (env.FM_CALLER === 'filler' && env.FM_CLAUDE_BATCH !== '0' ? claudeBatches({ state: board.state }) : null);

const HUNT_SYSTEM = [
  "You review one day's change to one file of a Next.js and Node project that is running live; the code type-checks.",
  'List only bugs you can point to in the changed lines: what input or state makes what go wrong, one per line, at most three, each starting with a plain sentence (no headings, no numbering).',
  'Check each against the whole file given after the change, and drop any that code a few lines away already guards against. If you are not sure of one, leave it out. If you see none, answer NONE. No fixes, no code.',
].join('\n');
const HUNT_ROOM = 60_000;

/**
 * One turn of the hunt by batch: submits the day's files once, and a later turn collects. `null` means "not by batch this
 * turn" (nothing could be sent), and the local route takes the turn; otherwise what bugHunt returns.
 */
async function huntByBatch({ board, root, now, log, batch }) {
  const dir = board.state.dir;
  const today = turn(dir, 'bughunt', now);
  const pending = today.kept.batch;
  if (pending) {
    let got;
    try {
      got = await batch.collect(pending.id);
    } catch {
      return false;
    }
    if (!got.done) return false;
    let unread = pending.refused ?? 0;
    for (const name of pending.names) {
      const answer = got.results.get(name);
      if (!answer?.ok) {
        unread += 1;
        continue;
      }
      const claims = linesOf(answer.text, 3).filter((line) => !GUESS.test(line));
      addLines(dir, 'bughunt', claims.map((line) => (line.startsWith(name) ? line : `${name}: ${line}`)), now);
    }
    const notes = [];
    if (unread) notes.push(`${files(unread)} could not be read by the night's batch.`);
    if (pending.over) notes.push(`${files(pending.over)} more than one night reads: not looked at.`);
    addLines(dir, 'bughunt', notes, now);
    today.mark({ upto: pending.head });
    return true;
  }
  if (!today.due || today.kept.run) return null;
  const run = newRun(root, today.kept, log);
  if (!run) return false;
  const jobs = [];
  for (const name of run.left) {
    const diff = log(root, 'diff', '-U12', run.base, run.head, '--', name);
    if (!diff) continue;
    const whole = log(root, 'show', `${run.head}:${name}`) || '';
    jobs.push({ id: name, kind: 'question', prompt: `File: ${name}\n\nTHE CHANGE:\n${diff.slice(0, HUNT_ROOM)}\n\nTHE WHOLE FILE AS IT IS NOW:\n${whole.slice(0, HUNT_ROOM)}` });
  }
  if (jobs.length === 0) {
    today.mark({ upto: run.head });
    return false;
  }
  try {
    const sent = await batch.submit({ jobs, system: HUNT_SYSTEM, label: `bug hunt ${run.head.slice(0, 8)}` });
    if (!sent.id) return null;
    writeJson(join(dir, 'bughunt', 'done.json'), { ...today.kept, batch: { id: sent.id, head: run.head, names: jobs.filter((job) => !sent.refused.some((r) => r.id === job.id)).map((job) => job.id), refused: sent.refused.length, over: run.over } });
    return true;
  } catch {
    return null;
  }
}

/** One turn of the night's hunt: a few files, what is found listed as it goes. True when it read some. */
export async function bugHunt({ board, root = ROOT, now = new Date(), log = git, batch = claudeBatchFor(board) }) {
  if (batch && !batch.available()) {
    const done = await huntByBatch({ board, root, now, log, batch });
    if (done !== null) return done;
  }
  const dir = board.state.dir;
  const today = turn(dir, 'bughunt', now);
  // A hunt that ran out of day is finished before a new one starts.
  const run = today.kept.run ?? (today.due ? newRun(root, today.kept, log) : null);
  if (!run) return false;
  let read = 0;
  while (run.left.length > 0 && read < FILES_A_TURN) {
    const found = await huntOne(board, root, run, run.left[0], log);
    if (found === null) {
      // The card went to someone else, or this file is too much for the model: come back, a few times.
      run.fails += 1;
      if (run.fails < TRIES) {
        today.keep(run);
        return false;
      }
      run.unread += 1;
    } else addLines(dir, 'bughunt', found, now);
    run.left.shift();
    run.fails = 0;
    read += 1;
    today.keep(run);
  }
  if (run.left.length === 0) {
    const notes = [];
    if (run.unread) notes.push(`${files(run.unread)} could not be read by the local model.`);
    if (run.over) notes.push(`${files(run.over)} more than one night reads: not looked at.`);
    addLines(dir, 'bughunt', notes, now);
    today.mark({ upto: run.head });
  }
  return read > 0;
}

/** `[{ title, body_text }]` through `npm run db`'s script (a read), or null when it cannot be read. */
export function readLore(root = ROOT, run = spawnSync) {
  const out = run(process.execPath, [join(root, 'scripts', 'db.cjs'), '--json', LORE_SQL], { cwd: root, encoding: 'utf8', timeout: 120_000, windowsHide: true, maxBuffer: 20_000_000 });
  if (out.status !== 0) return null;
  const text = String(out.stdout);
  const from = text.search(/[[{]/);
  if (from < 0) return null;
  try {
    const read = JSON.parse(text.slice(from));
    const rows = Array.isArray(read) ? read : read.rows;
    return Array.isArray(rows) ? rows.filter((row) => typeof row?.body_text === 'string' && row.body_text.trim()) : null;
  } catch {
    return null;
  }
}

/** The pages in as few questions as will hold them. */
export function loreChunks(pages, size = CHUNK) {
  const chunks = [];
  let now = '';
  for (const page of pages) {
    const words = `=== ${page.title} ===\n${page.body_text.trim()}\n\n`.slice(0, size);
    if (now && now.length + words.length > size) {
      chunks.push(now);
      now = '';
    }
    now += words;
  }
  if (now) chunks.push(now);
  return chunks;
}

export async function lore({ board, root = ROOT, now = new Date(), read = readLore }) {
  const dir = board.state.dir;
  const today = turn(dir, 'lore', now);
  if (!today.due) return false;
  const pages = await read(root);
  if (!pages) return false;
  const hash = createHash('sha1').update(JSON.stringify(pages)).digest('hex');
  if (today.kept.hash === hash || pages.length === 0) {
    today.mark({ hash });
    return false;
  }
  const chunks = loreChunks(pages);
  let { at, fails } = today.kept.run?.hash === hash ? today.kept.run : { at: 0, fails: 0 };
  for (; at < chunks.length; at += 1, fails = 0) {
    const answer = await askLocal(board, 'question', {
      question: 'These are pages of a comic book\'s lore. List places where they contradict each other or themselves (names, dates, ages, places, who did what), one per line, naming the pages. Do not rewrite or suggest new story. If you find none, answer NONE.',
      text: chunks[at],
    });
    if (answer.refused) continue;
    if (!answer.ok) {
      fails += 1;
      if (fails >= TRIES) continue;
      today.keep({ hash, at, fails });
      return false;
    }
    addLines(dir, 'lore', linesOf(answer.text, 10), now);
    today.keep({ hash, at: at + 1, fails: 0 });
  }
  today.mark({ hash });
  return true;
}

export const NIGHTLY = { changelog, bughunt: bugHunt, lore };

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const job = NIGHTLY[process.argv[2]];
  if (!job) console.log(`say which: ${Object.keys(NIGHTLY).join(', ')}`);
  else {
    const state = makeState();
    const board = makeSwitchboard({ state, providers: [localProvider({ stateDir: state.dir })] });
    job({ board }).then((wrote) => console.log(wrote ? 'wrote lines' : 'nothing to write (or the card was not free)'));
  }
}
