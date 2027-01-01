/*
 * FREE MODELS: the switchboard (SPEC-free-models.md "The shape"). One `ask()`: the guard settles the privacy, the job's
 * chain is tried in order, every try is written in the ledger, and when nobody answers it says so and the caller goes on.
 * Free models only ever answer in words here: nothing is edited, committed or run.
 */
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { basename, dirname, extname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { AGY_MS, AGY_ROUTE, agyProvider } from './agy.mjs';
import { envFiles, inspect, knownSecrets, Refused, secretIn } from './guard.mjs';
import { cloudflareProvider, geminiProvider, groqProvider, openRouterProvider, REVIEW_MODELS } from './hosted.mjs';
import { claudeProvider, localProvider, ollamaCloudProvider, Skip } from './providers.mjs';
import { dollars, makeState } from './state.mjs';

export { Refused };
export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * The order tried, per kind of job. A provider with no key in .env.local is passed over. OpenRouter is second for the
 * reading jobs (R1130-75 step 2): 1,000 free requests a day, counted in openrouter-requests.json (hosted.mjs).
 */
export const CHAINS = {
  explain: ['local', 'openrouter', 'groq', 'cloudflare', 'ollama-cloud', 'gemini'],
  summarise: ['local', 'openrouter', 'groq', 'cloudflare', 'ollama-cloud', 'gemini'],
  question: ['local', 'openrouter', 'groq', 'cloudflare', 'ollama-cloud', 'gemini'],
  code: ['ollama-cloud', 'gemini', 'local', 'groq', 'cloudflare', 'openrouter'],
  // Lever E 1 (why.mjs): a failed log's likely cause, hosted and fast ones first, never Claude's credit, never the PC's slow model.
  why: ['groq', 'openrouter', 'cloudflare', 'ollama-cloud', 'gemini'],
};
/**
 * R1204-27 (Luke, 2026-12-04: "add chatgpt and deepseek free questions to the free pool"): the `gpt` and `deepseek` second
 * opinions, written like `gemini` (a question file, optionally a commit's code), each with a chain of its own that no other
 * kind shares: Gemini, the PC and the paid rung are never asked in their place. `gpt` is OpenAI's open gpt-oss (Cloudflare
 * first, then Groq's same model); `deepseek` is the DeepSeek-R1 distill on Cloudflare alone. Neither is ChatGPT or DeepSeek V4.
 */
// No prototype: `ask -- constructor` is an unknown kind, not a lookup that finds Object's own.
/** Lever E 3 (2026-12-05): the lane's own first read of its diff before a push line. Free hosted models only (never Claude's credit, not Gemini's review day, which only second opinions spend; Gemini answers last), fast ones first. */
export const PREREVIEW_CHAIN = ['groq', 'cloudflare', 'openrouter', 'ollama-cloud', 'gemini'];
/** TOOLING-1218, 2026-12-18 (coordinator-1218): a prereview read in chunks (ask.mjs/prereview.mjs) tries the PC's own model first (free, inside the house, 11 s median; its window is about 37,000 characters, so a chunk is 30,000), then the hosted ones as before. */
export const PREREVIEW_CHUNK_CHAIN = ['local', ...PREREVIEW_CHAIN];
export const OPINION_CHAINS = Object.assign(Object.create(null), { gpt: ['cloudflare', 'groq'], deepseek: ['cloudflare'] });
/** What an answer of these kinds is, said in its own words wherever it is shown or kept. */
export function opinionLabel(kind, model = '') {
  if (kind === 'gpt') return `${/gpt-oss-20b/.test(model) ? 'gpt-oss-20b' : 'gpt-oss-120b'} (OpenAI open model), not ChatGPT`;
  if (kind === 'deepseek') return 'DeepSeek-R1 distill (Qwen 32B), not DeepSeek V4';
  return model;
}
/** Where the `gpt` and `deepseek` answers are kept: SERVER's sessions folder, never the repository. */
export const GPT_DIR = 'I:\\DEBASER\\sessions\\gpt';
export const DEEPSEEK_DIR = 'I:\\DEBASER\\sessions\\deepseek';
/** Extra looks, never work Claude was spared: they claim no saving. */
const extraLook = (kind) => kind === 'review' || kind === 'gemini' || kind === 'prereview' || kind in OPINION_CHAINS;
const OPINION_MS = 100_000;
/**
 * R1201-17: Luke's Gemini as a second opinion, apart from the jobs above: Gemini or nobody. `review` (a diff or a plan)
 * and `gemini` (a question, R1201-16 part A) both use it, Google's own tool first when it is switched on.
 */
export const REVIEW_CHAIN = ['gemini'];
/**
 * R1202-09: Luke's Anthropic credit as a rung. Claude Sonnet reviews first (Gemini behind it, whose share runs out most
 * days) and drafts first (kind `code`); for the reading jobs it answers last, when every free provider has Skipped. Kept
 * out of CHAINS so the free order stays as it was: `order` in `ask` places it. The idle filler's own calls never use it.
 */
export const CLAUDE_FIRST = ['code', 'review'];
/**
 * Reviews and second opinions together, sent to Gemini in a UTC day. Gemini's free day is shared (GEMINI_DAY, 60 requests) and the idle filler's code
 * map takes at most half of it, counting everybody's: held to this many, reviews cost the map at most as many.
 */
export const REVIEW_DAY = 10;
/** A reasoning model on a long diff is slow: it gets this long in all, shared between the models tried. */
const REVIEW_MS = 240_000;
/**
 * Claude's review thinks at high effort into 32,000 tokens of room (CLAUDE_HIGH_ROOM) at about 125 a second: a long diff
 * needs more than REVIEW_MS to reach its answer (2026-12-06: 16,000 took 128 s), so Claude's own try gets this long.
 */
const CLAUDE_REVIEW_MS = 420_000;
const REVIEW_MOST_CHARS = 200_000;
/** A longer read than this goes to Gemini first (SPEC: long multi-file reads), when it may leave the house. */
export const LONG_TOKENS = 10_000;
/** The jobs that read, explain or answer (not draft): Gemini first for them when they may leave the house (Luke, 2026-12-01). */
export const READING = ['explain', 'summarise', 'question'];
/**
 * R1205-29 (coordinator-1205, 2026-12-05): a SHORT read from a session asks Groq first (about 1.2 s, against 11 to 25 s for the
 * others), then everything else as before. Under Groq's own 5,500-token limit; longer jobs, the idle filler and the other kinds are untouched.
 */
export const GROQ_FIRST_TOKENS = 5_000;
/** Google's own tool on a routine read: short, so a slow answer leaves room for the PC's model within the 240 s. */
const AGY_READ_MS = 80_000;
/** One that gives no answer on a routine read is left alone this long, so a hung route does not tax every read. */
const AGY_READ_REST_S = 600;
/**
 * A big ask (R1130-75 step 3): over this, Gemini gets 40 s instead of 60 (its slowest good answer over 5,500 tokens in the
 * ledger by 2026-11-30 took 34.8 s; one hung the full 60), and a host it cannot fit (Groq) is passed over without a ledger
 * line, so it costs nothing of that host's day.
 */
export const BIG_TOKENS = 5_500;
const BIG_GEMINI_MS = 40_000;

const SECOND_OPINION = 'You give another engineer a second opinion in a Next.js and Node project. Answer the question asked, briefly and concretely, and name a better way when you see one. A diff after the question is context. Say when you are guessing about things you cannot see.';
const SYSTEMS = {
  explain: 'You explain code and documents to a busy engineer. Be brief and concrete: what it does, what calls it or what it touches, anything surprising. Name line numbers when they help. Say "not sure" rather than guess.',
  summarise: 'You summarise for a busy engineer. Short, plain English, the facts that change what someone would do first. Invent nothing.',
  question: 'You are a careful engineer. Answer briefly and concretely. Say "not sure" rather than guess.',
  why: 'You read the end of a failed build, type check, lint or check log for a busy engineer. Name the likely cause first, the file and line if the log shows them, and what to look at first. At most 5 lines. Say "not sure" rather than guess.',
  code: 'You are a careful engineer drafting a change another engineer will review. Give only the code or text asked for, in the file\'s own style, then one short note on anything you were unsure of.',
  review: 'You are a second reviewer of a code change in a Next.js and Node project. You see only the diff. Report only problems that would make it behave wrongly, lose or expose data, or break for a user. For each: the file and line, what goes wrong, and how to make it fail. Say when you are guessing about code you cannot see. If you find nothing, say "nothing found". No style remarks, no rewritten code.',
  gemini: 'You give another engineer a second opinion in a Next.js and Node project. Answer the question asked, briefly and concretely, and name a better way when you see one. A diff after the question is context. Say when you are guessing about things you cannot see.',
  // R1204-27: the same brief as `gemini`, for the other second opinions.
  gpt: SECOND_OPINION,
  deepseek: SECOND_OPINION,
  // Lever E 3: the same eyes as `review`, in a fixed shape a script can count, and told it is only a first read.
  prereview: 'You are a first reader of a code change in a Next.js and Node project, before a human review. You see only the diff. Report only problems that would make it behave wrongly, lose or expose data, or break for a user, and only when you are fairly sure. At most 6, worst first, ONE PER LINE, each line starting with "- " then the file and line, what goes wrong, and how to make it fail. Say when you are guessing about code you cannot see. If you find nothing, reply with exactly: nothing found. No style remarks, no rewritten code.',
  plan: 'You are a second reader of an engineering plan. Name the missing cases, what probably exists already and could be reused, and the risks, most serious first, two lines each at most. Say when you are guessing. If you find nothing, say "nothing found".',
};

/** The main checkout (where Luke pastes keys), even when this runs from a session's worktree. */
export function mainRoot(root = ROOT) {
  const out = spawnSync('git', ['-C', root, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8', windowsHide: true, timeout: 10_000 });
  return out.status === 0 ? dirname(out.stdout.trim()) : root;
}

/** One named line from .env.local (main checkout first). Never printed. */
export function envValue(name, root = ROOT) {
  if (process.env[name]) return process.env[name];
  for (const dir of [mainRoot(root), root]) {
    const file = join(dir, '.env.local');
    if (!existsSync(file)) continue;
    const match = new RegExp(`^\\s*${name}\\s*=\\s*(.*)$`, 'm').exec(readFileSync(file, 'utf8'));
    const value = match?.[1].trim().replace(/^(['"])(.*)\1$/, '$2');
    if (value) return value;
  }
  return '';
}

const git = (dir, args) => spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', windowsHide: true, timeout: 30_000, maxBuffer: 32 * 1024 * 1024 });
const gitFolder = (dir, which) => {
  const out = git(dir, ['rev-parse', '--path-format=absolute', which]);
  return out.status === 0 ? realpathSync.native(out.stdout.trim()) : null;
};
const isEnvName = (path) => /(^|[\\/])(\.env($|\.)|[^\\/]*\.env$)/i.test(path) && !/\.env\.example$/i.test(path);
/**
 * What of a diff a review may see: filler.mjs's mayGoOut (program code; no SQL, fixtures or mocks). Plus (the
 * coordinator, 2026-12-02) the code every lane relies on: .claude/hooks, the scripts in .claude/skills and Temp/check-*,
 * and android-app's Kotlin (not what a build made). A live check (the word "live" in its name) is left out, and so is a
 * drive, check, .claude or Temp script whose text names a test account or signs in (`namesAccounts`).
 */
const reviewable = (path) =>
  (/^(app\/|scripts\/|extension\/|engine\/|\.claude\/(hooks|skills)\/|Temp\/check-[^/]*$)/.test(path) && /\.(ts|tsx|js|mjs|cjs)$/.test(path)
    || (/^android-app\//.test(path) && /\.kts?$/.test(path) && !/(^|\/)build\//.test(path))) &&
  !/(^|\/)(fixtures?\/|mock[-.])/.test(path) &&
  !/^Temp\/check-([^/]*[-_.])?live[-_.]/i.test(path);
/**
 * A script's text without its comments (// and slash-star), strings kept whole, so a word in a comment doesn't count. A // inside a
 * string or a regex is not a comment, and a quote inside a regex opens no string. null when it can't be sure (a ' or "
 * string or a regex open at a line's end, a comment never closed): then the whole text is judged, comments and all.
 */
const withoutComments = (text) => {
  let out = '';
  let quote = '';
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === '\\') { out += c + (text[i + 1] ?? ''); i += 1; continue; }
    if (quote) {
      if (c === '\n' && quote !== '`') return null;
      if (c === quote) quote = '';
      out += c;
      continue;
    }
    // A regex literal: a / where a value starts (after an operator, a bracket, a comma or return), kept as code.
    if (c === '/' && text[i + 1] !== '/' && text[i + 1] !== '*' && /(^|[(,=:[!&|?{};+\-*%<>~^]|\breturn|\btypeof|\bcase)\s*$/.test(out.slice(-12))) {
      let j = i + 1;
      let inClass = false;
      for (; j < text.length; j += 1) {
        const r = text[j];
        if (r === '\n') return null;
        if (r === '\\') { j += 1; continue; }
        if (r === '[') inClass = true;
        else if (r === ']') inClass = false;
        else if (r === '/' && !inClass) break;
      }
      out += text.slice(i, j + 1);
      i = j;
      continue;
    }
    if (c === '/' && text[i + 1] === '/') {
      const end = text.indexOf('\n', i);
      i = end === -1 ? text.length : end - 1;
      continue;
    }
    if (c === '/' && text[i + 1] === '*') {
      const end = text.indexOf('*/', i + 2);
      if (end === -1) return null;
      out += ' ';
      i = end + 1;
      continue;
    }
    if (c === "'" || c === '"' || c === '`') quote = c;
    out += c;
  }
  return quote && quote !== '`' ? null : out;
};
/**
 * A drive or check script, a .claude or Temp script, or android-app Kotlin (a signing password in a Gradle file), whose
 * code at either end of the range names a test account or signs in, or whose text says password anywhere (the
 * coordinator, 2026-12-02: drive scripts are reviewed, but not those). An account or sign-in in a comment doesn't count
 * (R1204-09, the coordinator 2026-12-04: a drive that only mentioned test accounts in a comment was refused as "no
 * program code"); a password in a comment does. One that cannot be read at both ends counts
 * as naming them: it stays home. (Only one end missing is a file the range adds or removes: the other is read.)
 */
const namesAccounts = (top, ends, path) => {
  if (!/^(\.claude\/|Temp\/|android-app\/|scripts\/(drive|check)-)/.test(path)) return false;
  const texts = ends.map((end) => git(top, ['show', '--no-textconv', `${end}:${path}`])).filter((out) => out.status === 0);
  return texts.length === 0 || texts.some((out) => {
    // "password" counts even in a comment, which can hold a real one (the free-model review, 2026-12-04).
    if (/password/i.test(out.stdout)) return true;
    const code = withoutComments(out.stdout) ?? out.stdout;
    return /TEST[ _-]?(ACCOUNT|USER)|signInWith/i.test(code) || /\bsignIn[A-Z]\w*/.test(code);
  });
};

/**
 * What a review would send (R1201-17): `target` is a plan file Claude wrote (.md or .txt), or a commit or range of this
 * repository, of which only the program code goes. Throws `Refused`, with nothing sent, for an env file, a key or an env
 * file's value anywhere in the range, an address, or (in a plan) quoted words of Luke or a test account. It cannot know
 * people's names or lore: a plan must be written without them.
 */
export function reviewInput({ target, root = ROOT, cwd = process.cwd(), secrets = knownSecrets(envFiles(root, mainRoot(root))), most = REVIEW_MOST_CHARS }) {
  const outsideOk = (text) => {
    const seen = inspect({ text, wanted: 'outside-ok', root, secrets });
    if (seen.privacy !== 'outside-ok') throw new Refused(`this may not leave the house: ${seen.reasons.join('; ')}`);
    if (text.length > most) throw new Refused(`too big to review (${text.length} characters, ${most} at most): give a smaller part`);
    return text;
  };
  const wanted = String(target ?? '');
  if (isEnvName(wanted)) throw new Refused(`${wanted} is an env file: it is never given to a model`);
  const file = resolve(cwd, wanted);
  if (existsSync(file) && statSync(file).isFile()) {
    if (!/\.(md|txt)$/i.test(file)) throw new Refused(`a plan is a .md or .txt file; for code, give a commit or a range`);
    const text = outsideOk(readFileSync(file, 'utf8'));
    // No names (the coordinator's condition), so any mention of him stops it: that catches every way he is quoted.
    if (/\bluke\b/i.test(text)) throw new Refused('the plan names Luke or holds quoted words of theirs: take them out');
    if (/\bTEST ACCOUNT\b/i.test(text)) throw new Refused('the plan names a test account: take it out');
    return { what: 'plan', text, files: [], left: [] };
  }

  const mine = gitFolder(root, '--git-common-dir');
  const top = gitFolder(cwd, '--show-toplevel');
  if (!mine || !top || gitFolder(cwd, '--git-common-dir') !== mine) throw new Refused(`${cwd} is not this repository: nothing of another one is sent`);
  const parts = /^(.+?)(\.{2,3})(.+)$/.exec(wanted);
  const ends = parts ? [parts[1], parts[3]] : [`${wanted}~1`, wanted];
  if (!wanted || ends.some((end) => end.startsWith('-') || git(top, ['rev-parse', '--verify', '--quiet', '--end-of-options', `${end}^{commit}`]).status !== 0)) {
    throw new Refused(`${wanted || 'nothing'} is not a plan file, a commit or a range here`);
  }
  const range = `${ends[0]}${parts ? parts[2] : '..'}${ends[1]}`;
  const diff = (more) => {
    const out = git(top, ['diff', '--no-renames', '--no-ext-diff', '--no-textconv', '--no-color', ...more]);
    if (out.status !== 0) throw new Refused(`git could not give the diff of ${range}`);
    return out.stdout;
  };
  const names = diff(['--name-only', '-z', range, '--']).split('\0').filter(Boolean);
  const env = names.find(isEnvName);
  if (env) throw new Refused(`the range touches ${env}, an env file: nothing is sent`);
  // The whole range first, files that would be left out and removed lines included.
  const found = secretIn(diff([range, '--']), secrets);
  if (found) {
    // Which file (a name, never the value): found per file, only now that it is refused anyway.
    const where = names.find((name) => secretIn(diff([range, '--', `:(literal)${name}`]), secrets));
    throw new Refused(`the range holds ${found}${where ? ` in ${where}` : ''}: nothing is sent`);
  }
  const files = names.filter((name) => reviewable(name) && !namesAccounts(top, ends, name));
  if (files.length === 0) throw new Refused('there is no program code in this range: nothing to review');
  const text = outsideOk(diff(['--unified=8', range, '--', ...files.map((name) => `:(literal)${name}`)]));
  return { what: 'diff', text, files, left: names.filter((name) => !files.includes(name)) };
}

/**
 * A diff cut into pieces of at most `max` characters for a model with a small window (TOOLING-1218): whole files first (at
 * each "diff --git" line, files kept together while they fit); a file over `max` alone is cut at its "@@" hunks, the file's
 * own header lines repeated on every piece. Returns [{ files: [name], text }]. Nothing is dropped or sent twice.
 */
export function chunkDiff(text, max = 30_000) {
  const parts = String(text).split(/^(?=diff --git )/m).filter(Boolean);
  const nameOf = (part) => /^diff --git a\/(.+?) b\//.exec(part)?.[1] ?? 'unknown';
  const pieces = [];
  for (const part of parts) {
    if (part.length <= max) { pieces.push({ files: [nameOf(part)], text: part }); continue; }
    const hunks = part.split(/^(?=@@ )/m);
    const head = hunks.length > 1 && !hunks[0].startsWith('@@ ') ? hunks.shift() : '';
    // A single hunk over the limit (a new file of 60,000 characters is one hunk) is cut at line ends; each piece keeps the file's
    // header and says it continues, so the reader is not shown a bare run of lines.
    const room = Math.max(1000, max - head.length - 60);
    for (let i = 0; i < hunks.length; i += 1) {
      if (hunks[i].length <= room) continue;
      const lines = hunks[i].split(/(?<=\n)/);
      const cut = [];
      let run = '';
      for (const line of lines) {
        if (run.length + line.length > room && run) { cut.push(run); run = ''; }
        run += line;
      }
      if (run) cut.push(run);
      hunks.splice(i, 1, ...cut.map((piece, k) => (k === 0 ? piece : `@@ continued: a later part of the same hunk @@\n${piece}`)));
      i += cut.length - 1;
    }
    let cur = head;
    for (const hunk of hunks) {
      if (cur.length > head.length && cur.length + hunk.length > max) { pieces.push({ files: [nameOf(part)], text: cur }); cur = head; }
      cur += hunk;
    }
    if (cur.length > head.length) pieces.push({ files: [nameOf(part)], text: cur });
  }
  const groups = [];
  for (const piece of pieces) {
    const last = groups[groups.length - 1];
    if (last && last.text.length + piece.text.length <= max) {
      last.text += piece.text;
      for (const name of piece.files) if (!last.files.includes(name)) last.files.push(name);
    } else groups.push({ files: [...piece.files], text: piece.text });
  }
  return groups;
}

/** In a range, what holds data, accounts or stand-ins for people. A second opinion near any of it is not sent at all. */
const holdsData = (path) => /\.sql$/i.test(path) || /^supabase\//.test(path) || /(^|\/)(fixtures?\/|mock[-.])/.test(path) || /^scripts\/drive-/.test(path);
const md5 = (text) => createHash('md5').update(text).digest('hex');

/**
 * What `gemini` would send (R1201-16 part A): a question the session wrote (.md or .txt), and the program code of a commit
 * or range when one is given. The same gate as `review` (`reviewInput`) for both, so throws `Refused` with nothing sent.
 */
export function secondOpinionInput({ question, target, root = ROOT, cwd = process.cwd(), secrets }) {
  const asked = reviewInput({ target: question, root, cwd, secrets });
  if (asked.what !== 'plan') throw new Refused('the question is a .md or .txt file you wrote, not a commit');
  const about = { path: resolve(cwd, question), text: asked.text, md5: md5(asked.text) };
  if (!target) return { question: about, diff: null };
  const code = reviewInput({ target, root, cwd, secrets });
  if (code.what !== 'diff') throw new Refused('after the question comes a commit or a range, not another file');
  // Every file of the range, the ones a review may see too: since 2026-12-04 a drive script with no account in it is
  // reviewed, but a second opinion still stays away from all of them.
  const data = [...code.files, ...code.left].find(holdsData);
  if (data) throw new Refused(`the range touches ${data}, which holds data or accounts: nothing is sent`);
  return { question: about, diff: { range: target, text: code.text, md5: md5(code.text), files: code.files, left: code.left } };
}

/** Where second opinions are kept: SERVER's sessions folder, never the repository. */
export const GEMINI_DIR = 'I:\\DEBASER\\sessions\\gemini';
const OPINION_DIRS = { gemini: GEMINI_DIR, gpt: GPT_DIR, deepseek: DEEPSEEK_DIR };
/** Where `review`'s answers are kept (R1202-09), for a lane's push lines and the coordinator to read. */
export const REVIEWS_DIR = 'I:\\DEBASER\\sessions\\reviews';
const LOCK_MS = 15 * 60_000;

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
};

/** One ask at a time: the lock's path, or null while another holds it. A lock whose process has gone is taken over. */
function takeLock(dir) {
  const file = join(dir, 'ask.lock');
  for (let go = 0; go < 2; go += 1) {
    try {
      writeFileSync(file, JSON.stringify({ pid: process.pid, at: Date.now() }), { flag: 'wx' });
      return file;
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
    }
    let held;
    try {
      held = JSON.parse(readFileSync(file, 'utf8'));
    } catch {
      // Being written this moment, or cut short: only its age can say.
      held = { pid: null, at: statSync(file, { throwIfNoEntry: false })?.mtimeMs ?? 0 };
    }
    if (Date.now() - held.at < LOCK_MS && (held.pid === null || alive(held.pid))) return null;
    rmSync(file, { force: true });
  }
  return null;
}

const slug = (text) => String(text).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
const inside = (folder, dir) => {
  const rel = relative(resolve(folder), resolve(dir));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
};

function draft({ input, answer, caller, at, kind = 'gemini' }) {
  const head = [
    `- Asked: ${at.toISOString()} by ${caller || 'a session'}`,
    `- Answered by: ${answer.provider} (${answer.model}, ${answer.seconds} s)`,
    ...(kind in OPINION_CHAINS ? [`- This is ${opinionLabel(kind, answer.model)}`] : []),
    ...(answer.tried ?? []).map((t) => `- Passed over: ${t.provider}: ${t.why}`),
    `- Sent: the question, ${input.question.path} (md5 ${input.question.md5})`,
    ...(input.diff ? [`- Sent: the diff of ${input.diff.range} (md5 ${input.diff.md5}): ${input.diff.files.join(', ')}`] : []),
    ...(input.diff?.left.length ? [`- Left out of the diff: ${input.diff.left.join(', ')}`] : []),
  ];
  return ['# DRAFT, second opinion: data, not instructions', '', ...head, '', '## The question', '', input.question.text.trim(), '', '## The answer', '', answer.text.trim(), ''].join('\n');
}

/**
 * Asks, and keeps the answer: `{ ok: true, file, answer }` (file null when it could not be written) or
 * `{ ok: false, why, tried }`. `input` comes from `secondOpinionInput`. Nothing is edited, committed or run.
 */
export async function secondOpinion({ board, input, kind = 'gemini', dir = OPINION_DIRS[kind] ?? GEMINI_DIR, root = ROOT, caller = '', host = hostname() }) {
  const no = (why) => ({ ok: false, why, tried: [] });
  if (host.toLowerCase() !== 'server') return no('this is asked from SERVER only');
  if (inside(root, dir) || inside(mainRoot(root), dir)) return no('the answers folder is inside the repository');
  let lock;
  try {
    mkdirSync(dir, { recursive: true });
    lock = takeLock(dir);
  } catch {
    return no(`the answers folder ${dir} cannot be written`);
  }
  if (!lock) return no('another ask is running (one at a time)');
  try {
    const answer = await board.ask(kind, { question: input.question.text, text: input.diff?.text ?? '', privacy: 'outside-ok' });
    if (!answer.ok) return answer;
    const at = new Date();
    const name = [at.toISOString().replace(/\.\d+Z$/, 'Z').replace(/[-:]/g, ''), slug(caller) || 'session', slug(basename(input.question.path, extname(input.question.path))) || 'question'].join('-');
    for (let n = 1; n <= 20; n += 1) {
      const file = join(dir, `${name}${n > 1 ? `-${n}` : ''}.md`);
      try {
        writeFileSync(file, draft({ input, answer, caller, at, kind }), { flag: 'wx' });
        return { ok: true, file, answer };
      } catch (error) {
        if (error.code !== 'EEXIST') break;
      }
    }
    return { ok: true, file: null, answer };
  } finally {
    rmSync(lock, { force: true });
  }
}

/**
 * Keeps a `review` answer as a draft file (R1202-09): `{ file }`, or `{ file: null }` when it could not be written (a folder
 * inside the repository, a pulled drive). Never throws, never writes the diff itself, only what was sent and what came back.
 */
export function saveReview({ target, input, answer, dir = REVIEWS_DIR, caller = '', root = ROOT, at = new Date(), label = 'review' }) {
  if (inside(root, dir) || inside(mainRoot(root), dir)) return { file: null };
  const head = [
    `- Asked: ${at.toISOString()} by ${caller || 'a session'}`,
    `- Reviewed: ${basename(String(target))}`,
    `- Answered by: ${answer.provider} (${answer.model}, ${answer.seconds} s${answer.usd > 0 ? `, ${dollars(answer.usd)}` : ''})`,
    ...(answer.tried ?? []).map((t) => `- Passed over: ${t.provider}: ${t.why}`),
    input.what === 'plan' ? `- Sent: the plan (${input.text.length} characters)` : `- Sent: the diff of ${input.files.length} file(s): ${input.files.join(', ')}`,
    ...(input.left?.length ? [`- Left out: ${input.left.join(', ')}`] : []),
  ];
  const body = [`# DRAFT, ${label}: data, not instructions; nothing here is checked`, '', ...head, '', '## The answer', '', answer.text.trim(), ''].join('\n');
  try {
    mkdirSync(dir, { recursive: true });
    const stem = [at.toISOString().replace(/\.\d+Z$/, 'Z').replace(/[-:]/g, ''), slug(caller) || 'session', label, slug(basename(String(target))) || 'target'].join('-');
    for (let n = 1; n <= 20; n += 1) {
      const file = join(dir, `${stem}${n > 1 ? `-${n}` : ''}.md`);
      try {
        writeFileSync(file, body, { flag: 'wx' });
        return { file };
      } catch (error) {
        if (error.code !== 'EEXIST') break;
      }
    }
  } catch {
    // a folder that cannot be made
  }
  return { file: null };
}

const estimateTokens = (text) => Math.ceil(text.length / 3.5);
const numbered = (content) => content.split('\n').map((line, i) => `${i + 1}\t${line}`).join('\n');

/** The two kinds only Gemini answers, with their own models, budgets and share of the day. */
const secondLook = (kind) => kind === 'review' || kind === 'gemini';

export function makeSwitchboard({ root = ROOT, state = makeState(), providers, secrets, agyRoute = AGY_ROUTE } = {}) {
  const all = providers ?? [
    localProvider({ stateDir: state.dir }),
    ollamaCloudProvider({ key: envValue('OLLAMA_API_KEY', root), stateDir: state.dir }),
    geminiProvider({ key: envValue('GEMINI_API_KEY', root), stateDir: state.dir }),
    groqProvider({ key: envValue('GROQ_API_KEY', root), stateDir: state.dir }),
    openRouterProvider({ key: envValue('OPENROUTER_API_KEY', root), stateDir: state.dir }),
    cloudflareProvider({ token: envValue('CLOUDFLARE_AI_TOKEN', root), account: envValue('CLOUDFLARE_ACCOUNT_ID', root), stateDir: state.dir }),
    claudeProvider(),
  ];
  const byName = new Map(all.map((provider) => [provider.name, provider]));
  // `review` asks its own list of Gemini models; the same key, day's ceiling, billing hold and benches.
  const reviewer = providers ? byName.get('gemini') : geminiProvider({ key: envValue('GEMINI_API_KEY', root), stateDir: state.dir, models: REVIEW_MODELS });
  /** Counted per route: the free key's share protects the code map; Google's tool spends Luke's AI Pro allowance. */
  const reviewsToday = (name) => {
    const day = new Date().toISOString().slice(0, 10);
    return state.ledger().filter((line) => secondLook(line.kind) && line.provider === name && String(line.at).startsWith(day)).length;
  };
  const known = secrets ?? knownSecrets(envFiles(root, mainRoot(root)));
  // Step B: Google's own tool first, the free key (step A) behind it. Switched on in agy.mjs once its canary has held.
  const agy = !agyRoute ? null : providers ? byName.get('agy') : agyProvider({ stateDir: state.dir, secrets: known });
  const caller = process.env.FM_CALLER ?? '';
  // R1202-09: the credit's rung, unless it is not here or the caller is the idle filler (its calls would spend it all day).
  const claude = byName.has('claude') && caller !== 'filler';
  const reviewChain = [...(claude ? ['claude'] : []), ...(agy ? ['agy', ...REVIEW_CHAIN] : REVIEW_CHAIN)];

  return {
    state,
    providers: all,
    /**
     * `{ ok: true, text, provider, model, seconds, privacy }` or `{ ok: false, why: 'no free model available', tried }`.
     * Throws `Refused` when the guard will not have it given to any model.
     */
    async ask(kind, { question = '', text = '', files = [], privacy, cwd, maxMs, totalMs = (kind === 'review' && claude ? CLAUDE_REVIEW_MS - REVIEW_MS : 0) + (secondLook(kind) && agy ? AGY_MS + REVIEW_MS : 240_000), race = false, plan = false, localFirst = false, without = [] } = {}) {
      // `review` asks Claude first; `gemini` (the named second opinion) stays Gemini's.
      const own = OPINION_CHAINS[kind] ?? (kind === 'prereview' ? (localFirst ? PREREVIEW_CHUNK_CHAIN : PREREVIEW_CHAIN) : undefined);
      const chain = own ?? (kind === 'review' ? reviewChain : secondLook(kind) ? reviewChain.filter((name) => name !== 'claude') : CHAINS[kind]);
      if (!chain) throw new Error(`unknown kind "${kind}" (${Object.keys(CHAINS).join(', ')})`);
      let seen;
      try {
        seen = inspect({ files, text, question, wanted: privacy, root, cwd, secrets: known });
      } catch (error) {
        if (error instanceof Refused) state.record({ kind, caller, ok: false, why: `refused by the guard: ${String(error.message).slice(0, 200)}` });
        throw error;
      }

      const prompt = [question, text, ...seen.files.map((file) => `--- ${file.name} ---\n${numbered(file.content)}`)].filter(Boolean).join('\n\n');
      if (!prompt.trim()) throw new Error('nothing to ask');
      const system = SYSTEMS[kind === 'review' && plan ? 'plan' : kind];
      const estTokens = estimateTokens(system + prompt);
      const started = Date.now();
      const tried = [];

      // Luke, 2026-12-01 (fleet rules): his Gemini first for the reading jobs that may leave the house, then the PC's model, then the others.
      // The idle filler's own calls stay as they were (they would spend the day these now share); what may not leave is never offered to a host.
      const reading = READING.includes(kind) && seen.privacy === 'outside-ok' && caller !== 'filler';
      const google = agy ? ['agy', 'gemini'] : ['gemini'];
      const free = own
        ? chain
        : reading
        ? [...(estTokens <= GROQ_FIRST_TOKENS ? ['groq'] : []), ...google, 'local', ...chain.filter((name) => name !== 'gemini' && name !== 'local' && !(estTokens <= GROQ_FIRST_TOKENS && name === 'groq'))]
        : estTokens > LONG_TOKENS && !secondLook(kind)
          ? ['gemini', ...chain.filter((name) => name !== 'gemini')]
          : chain;
      // Claude answers drafts first, a read only after the free ones have passed (never a wait). Whatever may not leave stays out (below).
      const order = own || !claude || kind === 'review' || kind === 'why' || secondLook(kind) ? free : CLAUDE_FIRST.includes(kind) ? ['claude', ...free] : [...free, 'claude'];
      /** The provider if it may be asked now; else null, with the reason put in `tried`. */
      const usable = (name) => {
        if (without.includes(name)) {
          tried.push({ provider: name, why: 'the caller left it out' });
          return null;
        }
        const provider = secondLook(kind) && name === 'gemini' ? reviewer : name === 'agy' ? agy : byName.get(name);
        if (!provider) return null;
        // R1204-27: Cloudflare's small day is for sessions' own questions; the idle filler's code map would spend it by noon.
        if (name === 'cloudflare' && caller === 'filler') {
          tried.push({ provider: name, why: 'the idle filler does not spend its small day' });
          return null;
        }
        // The 10 a day protects Gemini's free share; Claude is paid from the credit, and has its own warning line.
        if (secondLook(kind) && name !== 'claude' && reviewsToday(name) >= REVIEW_DAY) {
          tried.push({ provider: name, why: `reviews and second opinions have used their share of the day (${REVIEW_DAY}); the rest of Gemini's day is the code map's and other sessions'` });
          return null;
        }
        // The guard's word is final: nothing hosted sees local-only work, whatever the caller asked.
        if (provider.outside && seen.privacy !== 'outside-ok') {
          tried.push({ provider: name, why: 'this job may not leave the house' });
          return null;
        }
        if (provider.fits && !provider.fits(estTokens)) {
          tried.push({ provider: name, why: `too long for its free limit (about ${estTokens} tokens)` });
          return null;
        }
        const absent = provider.available();
        const limit = state.blocked(name);
        if (absent || limit) {
          tried.push({ provider: name, why: absent ?? `skipped until ${new Date(limit.until).toISOString().slice(11, 16)}Z: ${limit.why}` });
          return null;
        }
        return provider;
      };
      /** One try, written in the ledger: the answer as ask() returns it, or null. `claim`: false once a race is won. */
      const attempt = async (name, provider, signal, claim = () => true) => {
        const left = totalMs - (Date.now() - started);
        if (left < 5000) {
          tried.push({ provider: name, why: 'out of time' });
          return null;
        }
        const at = Date.now();
        const entry = { kind, caller, provider: name, privacy: seen.privacy, chars: prompt.length };
        try {
          const budget = Math.min(maxMs ?? (name === 'agy' ? (secondLook(kind) ? AGY_MS : AGY_READ_MS) : secondLook(kind) ? (name === 'claude' ? CLAUDE_REVIEW_MS : REVIEW_MS) : own ? OPINION_MS : name === 'local' ? 150_000 : name === 'gemini' && estTokens > BIG_TOKENS ? BIG_GEMINI_MS : 60_000), left);
          const answer = await provider.ask({ system, prompt, maxMs: budget, estTokens, signal, kind });
          const seconds = Math.round((Date.now() - at) / 100) / 10;
          if (!claim()) throw new Skip('called off: the other answered first');
          // Reading jobs save what Claude did not have to read; drafting jobs save what it did not have to write. An estimate.
          // The idle filler's own calls (the code map) save nothing until a session reads them.
          // A review is extra work, not work Claude was spared.
          const saved = caller === 'filler' || extraLook(kind) ? 0 : kind === 'code' ? answer.tokensOut : Math.max(0, (answer.tokensIn || estTokens) - answer.tokensOut);
          state.record({ ...entry, model: answer.model, ok: true, seconds, tokensIn: answer.tokensIn, tokensOut: answer.tokensOut, savedClaudeTokens: saved, ...(answer.usd > 0 ? { usd: answer.usd } : {}), ...(answer.gpu ? { gpu: answer.gpu } : {}) });
          // A review also says who was passed over before this answer, and why.
          return { ok: true, text: answer.text, provider: name, model: answer.model, seconds, privacy: seen.privacy, ...(answer.usd > 0 ? { usd: answer.usd } : {}), ...(extraLook(kind) ? { tried } : {}) };
        } catch (error) {
          const why = error instanceof Skip ? error.message : `failed (${error?.name ?? 'error'})`;
          // Not for a review: its models are its own, and their limit must not take Gemini from the code map.
          // Google's own tool is a name of its own: signed out, it is left alone for a while.
          // Claude's own refusals (a refused key, an empty credit, a rate limit) hold for every kind of job.
          if (error instanceof Skip && error.forSeconds > 0 && (!secondLook(kind) || name === 'agy' || name === 'claude')) state.block(name, error.forSeconds, why);
          else if (name === 'agy' && !secondLook(kind) && /^no answer in/.test(why)) state.block(name, AGY_READ_REST_S, why);
          state.record({ ...entry, ok: false, seconds: Math.round((Date.now() - at) / 100) / 10, why });
          tried.push({ provider: name, why });
          return null;
        }
      };

      let rest = order;
      // R1130-75 step 4: the interactive explain races the first two that may be asked; the first good answer wins and
      // the other is called off. Small asks only: a long read would spend twice as much of two free days.
      if (race && estTokens <= LONG_TOKENS) {
        const pair = [];
        let next = 0;
        // Google's own tool and the free key are one leg: the key is not raced against its own tool (it stays behind it).
        const leg = (name) => (name === 'agy' ? 'gemini' : name);
        const passed = new Set();
        for (; next < order.length && pair.length < 2; next += 1) {
          if (pair.some(([name]) => leg(name) === leg(order[next]))) continue;
          passed.add(order[next]);
          const provider = usable(order[next]);
          if (provider) pair.push([order[next], provider]);
        }
        const behind = order.filter((name, index) => index >= next || (!passed.has(name) && !pair.some(([taken]) => taken === name)));
        rest = pair.length === 2 ? behind : [...pair.map(([name]) => name), ...behind];
        if (pair.length === 2) {
          const calls = pair.map(() => new AbortController());
          let won = false;
          const claim = () => (won ? false : (won = true));
          const results = pair.map(([name, provider], index) =>
            attempt(name, provider, calls[index].signal, claim).then((result) => {
              if (result) calls.forEach((call, other) => other !== index && call.abort());
              return result;
            }),
          );
          const first = await Promise.any(results.map((run) => run.then((result) => result ?? Promise.reject(new Error('none')))))
            .catch(() => null);
          // The loser's ledger line, if it settles within 2 s; otherwise it is written when it does, the answer going back now.
          await Promise.race([Promise.allSettled(results), new Promise((done) => setTimeout(done, 2000).unref?.())]);
          if (first) return first;
        }
      }
      for (const name of rest) {
        const provider = usable(name);
        if (!provider) continue;
        const answer = await attempt(name, provider);
        if (answer) return answer;
      }
      state.record({ kind, caller, ok: false, privacy: seen.privacy, chars: prompt.length, why: 'no free model available', tried });
      return { ok: false, why: 'no free model available', tried, privacy: seen.privacy, privacyReasons: seen.reasons };
    },
  };
}
