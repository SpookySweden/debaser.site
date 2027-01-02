#!/usr/bin/env node
/*
 * Claude Code hook guard (wired up in .claude/settings.json).
 *
 *   node guard.cjs pre    PreToolUse: keeps .env.local out of reach and refuses secret-looking
 *                         text in files and commands. Database and connector changes are not
 *                         gated here: Luke approves those by typing in chat (.claude/rules/core.md, Safety).
 *   node guard.cjs stop   Stop: runs the typecheck once per turn and sends Claude back to
 *                         fix errors in files that session touched (only once in a row, so it
 *                         cannot loop). Errors elsewhere are other sessions' work in progress.
 *                         Only when the turn itself touched code, and incrementally (Luke, 2026-12-01).
 *
 * The hook reads its request as JSON on stdin and answers with JSON on stdout.
 * Secret values are compared here and never printed.
 */
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = process.env.CLAUDE_PROJECT_DIR || path.resolve(__dirname, '..', '..');

function readStdin() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function answer(decision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: decision,
        permissionDecisionReason: reason,
      },
    }),
  );
  process.exit(0);
}

// ---- 1. Secrets ------------------------------------------------------------------------

const ENV_FILE = /\.env\.local/i; // .env.local and .env.local.txt

// Values from .env.local that are not public. NEXT_PUBLIC_* values reach the browser anyway.
function privateEnvValues() {
  const values = [];
  for (const name of ['.env.local', '.env.local.txt']) {
    let text;
    try {
      text = fs.readFileSync(path.join(ROOT, name), 'utf8');
    } catch {
      continue;
    }
    for (const line of text.split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
      if (!m || m[1].startsWith('NEXT_PUBLIC_')) continue;
      const value = m[2].trim().replace(/^(['"])(.*)\1$/, '$2');
      if (value.length >= 12) values.push(value);
    }
  }
  return values;
}

const SECRET_SHAPES = [
  [/sbp_[A-Za-z0-9]{20,}/, 'a Supabase access token (sbp_...)'],
  [/sb_secret_[A-Za-z0-9_-]{16,}/, 'a Supabase secret key (sb_secret_...)'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/sk-ant-[A-Za-z0-9_-]{20,}/, 'an Anthropic API key'],
  [/\bsk_live_[A-Za-z0-9]{16,}/, 'a live Stripe key'],
  [/\bAKIA[0-9A-Z]{16}\b/, 'an AWS access key'],
  [/\bghp_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{40,}/, 'a GitHub token'],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/, 'a Slack token'],
];

// A Supabase JWT is only secret when its role is service_role; the anon key is public.
function hasServiceRoleJwt(text) {
  const jwt = /eyJ[A-Za-z0-9_-]{8,}\.(eyJ[A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+/g;
  let m;
  while ((m = jwt.exec(text))) {
    try {
      const payload = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8'));
      if (payload && payload.role === 'service_role') return true;
    } catch {
      // not a readable JWT; ignore
    }
  }
  return false;
}

function secretIn(text) {
  if (!text) return null;
  for (const value of privateEnvValues()) {
    if (text.includes(value)) return 'a value copied from .env.local';
  }
  for (const [shape, label] of SECRET_SHAPES) {
    if (shape.test(text)) return label;
  }
  if (hasServiceRoleJwt(text)) return 'a Supabase service_role key';
  return null;
}

// ---- PreToolUse ------------------------------------------------------------------------

function pre(input) {
  const tool = input.tool_name || '';
  const args = input.tool_input || {};

  if (tool.startsWith('mcp__')) return;

  // Paths a tool would touch.
  const paths = [args.file_path, args.notebook_path, args.path, args.pattern, args.glob].filter(
    (p) => typeof p === 'string',
  );
  if (paths.some((p) => ENV_FILE.test(p))) {
    answer('deny', '.env.local holds the secrets and is off limits. Ask Luke if a value in it needs changing.');
  }

  // Text a tool would write or run.
  let text = '';
  if (tool === 'Write') text = args.content;
  else if (tool === 'Edit') text = args.new_string;
  else if (tool === 'MultiEdit') text = (args.edits || []).map((e) => e.new_string).join('\n');
  else if (tool === 'NotebookEdit') text = args.new_source;
  else if (tool === 'Bash' || tool === 'PowerShell') text = args.command;
  text = typeof text === 'string' ? text : '';

  if (tool === 'Bash' || tool === 'PowerShell') {
    if (ENV_FILE.test(text)) {
      answer('deny', 'This command names .env.local, which holds the secrets and is off limits.');
    }
  }

  const secret = secretIn(text);
  if (secret) {
    answer('deny', `This contains what looks like ${secret}. Secrets live in .env.local only, never in code, commands or commits.`);
  }
}

// ---- Stop: typecheck once per turn -------------------------------------------------------
//
// Several sessions share this folder and the typecheck reads all of it, so it also sees other sessions'
// half-written files. Eight sessions were sent back to "fix" those (2026-10-30 .. 11-02), one of them a session
// that had only changed Edge settings. So an error is let go only when its file has uncommitted changes (git
// status) that this session's own tool calls never named (an Edit, a Write, a command, read from its transcript):
// another session's half-written file. An error in a committed file was caused by a change somewhere, perhaps
// this session's, so it still sends the session back, as does any error line that cannot be tied to a file.
// And a typecheck is not run again while no source has changed since the last one (it takes about 15 seconds):
// the last answer is kept per folder in the system temp folder, for every session's turn ends.

//
// SKIP + REUSE (Luke, 2026-12-01 ~18:35Z, the question box, "Skip + reuse (Recommended)": "Run it only when the turn
// itself touched code, and let it reuse its last result so it takes seconds instead of minutes."):
// - Skip: the typecheck runs only when this turn (the tool calls since the last prompt) touched code: an Edit/Write naming
//   a .ts/.tsx/.mts/.cts file, tsconfig.json or a package file; a command naming one, or one that swaps files (git
//   checkout/switch/restore/pull/merge/rebase/reset/stash/apply/cherry-pick/am/revert, npm install/ci/uninstall/update);
//   any subagent (Agent/Task: it may edit anything). Not readable, or a second stop in a row: it runs, as before.
// - Reuse: tsc runs incrementally with its own build-info file per folder in the system temp folder, never in the repo
//   (tsconfig's default file sits in the repo root and verify's typecheck rewrites it). A missing or unreadable file
//   means a full run; a run that fails with no error line is retried once from scratch, never taken as a pass.
// - One at a time (Luke, 2027-01-02, "you have my yes"): eight sessions whose turns ended together ran the same check of the
//   same folder eight times (7 GB, SERVER at 100 per cent). Now whoever finds one running waits for ITS answer and takes it,
//   if the files are still the ones it was about; else it runs its own. No check is taken from anybody: a wait that runs out
//   says "not judged" aloud, as a check cut off at the time limit does.

const FOLDER_KEY = crypto.createHash('sha1').update(ROOT).digest('hex');
const TYPECHECK_CACHE = path.join(os.tmpdir(), 'debaser-typecheck', `${FOLDER_KEY}.json`);
const TS_BUILD_INFO = path.join(os.tmpdir(), 'debaser-typecheck', `${FOLDER_KEY}.tsbuildinfo`);
const TYPECHECK_LOCK = path.join(os.tmpdir(), 'debaser-typecheck', `${FOLDER_KEY}.lock`);
const TSC_LIMIT = Number(process.env.GUARD_TSC_TIMEOUT_MS) || 170000;
const CODE_NAME = /\.(ts|tsx|mts|cts)\b|\b(tsconfig|package|package-lock)\.json\b/i;
const CODE_COMMAND = /\bgit\s+(?:-C\s+\S+\s+)?(checkout|switch|restore|pull|merge|rebase|reset|stash|apply|cherry-pick|am|revert)\b|\bnpm\s+(i|install|ci|uninstall|un|remove|rm|update|up|add)\b/i;

// Did this turn touch code? true / false; null when the transcript cannot be read (then the typecheck runs).
// A turn is the tool calls after the last prompt (a user entry with text and no tool result; meta entries and the
// summary written when a conversation is shrunk do not count as prompts).
function turnTouchedCode(transcriptPath) {
  let text;
  try {
    text = fs.readFileSync(transcriptPath, 'utf8');
  } catch {
    return null;
  }
  let calls = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    const content = entry && entry.message && entry.message.content;
    if (entry.type === 'user' && !entry.isMeta && !entry.isCompactSummary) {
      const blocks = Array.isArray(content) ? content : [];
      const prompt = (typeof content === 'string' && content.trim() !== '') || (blocks.some((b) => b && b.type === 'text') && !blocks.some((b) => b && b.type === 'tool_result'));
      if (prompt) calls = [];
      continue;
    }
    if (entry.type === 'assistant' && Array.isArray(content)) {
      for (const block of content) if (block && block.type === 'tool_use') calls.push(block);
    }
  }
  return calls.some((call) => {
    const name = call.name;
    const input = call.input || {};
    if (name === 'Agent' || name === 'Task') return true;
    if (name === 'Bash' || name === 'PowerShell') return CODE_NAME.test(String(input.command || '')) || CODE_COMMAND.test(String(input.command || ''));
    if (CHANGING_TOOLS.has(name)) return CODE_NAME.test(JSON.stringify(input)); // a Write's content counts: a script that edits .ts names it
    return false;
  });
}
// Tools that can change a file. Read, Grep and the rest only look, so a file a session only read is not "touched".
const CHANGING_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit', 'Bash', 'PowerShell', 'Agent', 'Task']);

// What the typecheck reads: every .ts/.tsx under the folder (dot-folders, node_modules and Temp skipped, as tsc
// skips them), the types Next generates, the config and the installed packages. The list of names catches a
// deleted file; the newest time catches an edit. Taken before a run, so an edit during it makes the next turn rerun.
function sourceStamp() {
  const names = [];
  let newest = 0;
  const note = (rel) => {
    try {
      newest = Math.max(newest, fs.statSync(path.join(ROOT, rel)).mtimeMs);
      names.push(rel);
    } catch {
      // not there
    }
  };
  const walk = (rel) => {
    let entries;
    try {
      entries = fs.readdirSync(path.join(ROOT, rel), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const child = rel ? `${rel}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && entry.name !== 'node_modules' && entry.name !== 'Temp') walk(child);
      } else if (/\.(ts|tsx|mts|cts)$/.test(entry.name)) note(child);
    }
  };
  walk('');
  walk('.next/types');
  walk('.next/dev/types');
  ['tsconfig.json', 'package.json', 'node_modules/.package-lock.json'].forEach(note);
  return `${crypto.createHash('sha1').update(names.sort().join('\n')).digest('hex')}:${newest}`;
}

function typecheck() {
  const tsc = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
  const once = () => {
    try {
      // Same as `npm run typecheck`, incremental from this folder's own build-info file in the system temp folder;
      // called through node because this machine cannot spawn .cmd shims.
      fs.mkdirSync(path.dirname(TS_BUILD_INFO), { recursive: true });
      execFileSync(process.execPath, [tsc, '--noEmit', '--incremental', '--tsBuildInfoFile', TS_BUILD_INFO], { cwd: ROOT, stdio: 'pipe', timeout: TSC_LIMIT });
      return { ok: true, out: '' };
    } catch (err) {
      // Ended at the time limit (or killed): not a run that exited by itself.
      const cutOff = err.code === 'ETIMEDOUT' || (err.signal !== null && err.signal !== undefined);
      return { ok: false, out: `${err.stdout || ''}${err.stderr || ''}`.trim(), cutOff };
    }
  };
  let result = once();
  // Exited by itself with no error line (a damaged build-info file, a crash): once more from scratch, never a pass.
  // Never after the time limit: a busy SERVER would only wait the whole limit a second time.
  if (!result.ok && !result.cutOff && errorsIn(result.out).length === 0 && !/error TS\d+:/.test(result.out)) {
    try {
      fs.rmSync(TS_BUILD_INFO, { force: true });
    } catch {
      // the full run below still decides
    }
    result = once();
  }
  return result;
}

// tsc's errors, each with its file: `app/x.ts(4,28): error TS2307: ...`, then any indented lines that belong to it.
// A folder name may hold brackets (`app/(group)/page.tsx`), so the path runs to the first `(line,col): error`.
function errorsIn(out) {
  const errors = [];
  for (const line of out.split(/\r?\n/)) {
    const match = line.match(/^(\S.*?)\(\d+,\d+\): error TS\d+:/);
    if (match) errors.push({ file: match[1].replace(/\\/g, '/').toLowerCase(), lines: [line] });
    else if (errors.length > 0 && line.trim() !== '') errors[errors.length - 1].lines.push(line);
  }
  return errors;
}

// Everything this session's file-changing tool calls named, lower-case with forward slashes; null when the
// transcript cannot be read, which means "cannot tell whose", so every error counts.
function touchedText(transcriptPath) {
  let text;
  try {
    text = fs.readFileSync(transcriptPath, 'utf8');
  } catch {
    return null;
  }
  const named = [];
  for (const line of text.split('\n')) {
    if (!line.includes('"type":"tool_use"')) continue; // skips the long tool results, which only say "tool_use_id"
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      continue;
    }
    const content = entry && entry.message && entry.message.content;
    if (!Array.isArray(content)) continue;
    for (const block of content) {
      if (block && block.type === 'tool_use' && CHANGING_TOOLS.has(block.name)) named.push(JSON.stringify(block.input || {}));
    }
  }
  // Whole inputs on purpose, a Write's content included: a scripted edit names its file only inside the script.
  return named.join('\n').replace(/\\\\/g, '/').toLowerCase();
}

// Files with uncommitted changes, lower-case with forward slashes; null when git cannot say (then every error counts).
function dirtyFiles() {
  try {
    const out = execFileSync('git', ['status', '--porcelain', '-z', '--untracked-files=all'], {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 20000,
    });
    return new Set(out.split('\0').filter(Boolean).map((entry) => entry.replace(/^.. /, '').replace(/\\/g, '/').toLowerCase()));
  } catch {
    return null;
  }
}

/** The answer kept for just these files, or null. */
function keptFor(stamp) {
  try {
    const kept = JSON.parse(fs.readFileSync(TYPECHECK_CACHE, 'utf8'));
    return kept.stamp === stamp ? kept : null;
  } catch {
    return null; // nothing kept yet, or another session is writing it
  }
}

/** Takes the folder's one turn: true when it is ours. A holder that is gone, or older than any check may be, is passed over. */
function takeTurn() {
  fs.mkdirSync(path.dirname(TYPECHECK_LOCK), { recursive: true });
  for (let go = 0; go < 2; go += 1) {
    try {
      fs.writeFileSync(TYPECHECK_LOCK, String(process.pid), { flag: 'wx' });
      return true;
    } catch (err) {
      if (err.code !== 'EEXIST') return true; // no lock to be had here at all: the check still runs
    }
    try {
      const holder = Number(fs.readFileSync(TYPECHECK_LOCK, 'utf8')), age = Date.now() - fs.statSync(TYPECHECK_LOCK).mtimeMs;
      let alive = holder > 0;
      if (alive) try { process.kill(holder, 0); } catch (err) { alive = err.code === 'EPERM'; }
      // Just made and not yet written (no number in it): its maker is about to write it.
      if (age < TSC_LIMIT * 2 + 10000 && (alive || (!(holder > 0) && age < 2000))) return false;
      fs.rmSync(TYPECHECK_LOCK, { force: true });
    } catch {
      // let go of in this very moment: once more
    }
  }
  return false;
}

function giveTurnBack() {
  try {
    if (Number(fs.readFileSync(TYPECHECK_LOCK, 'utf8')) === process.pid) fs.rmSync(TYPECHECK_LOCK, { force: true });
  } catch {
    // gone already
  }
}

/** One check for all who ask about the same files at once: `{ stamp, ok, out, cutOff }`. */
function sharedTypecheck(first) {
  const until = Date.now() + TSC_LIMIT - 5000;
  let stamp = first;
  for (;;) {
    if (takeTurn()) {
      try {
        // The files may have changed while we waited, and the one before us may just have answered for them.
        if (stamp !== first || Date.now() > until - TSC_LIMIT + 6000) stamp = sourceStamp();
        const kept = keptFor(stamp);
        if (kept !== null) return kept;
        const result = { stamp, ...typecheck() };
        // A run that failed without a single error line (a timeout, tsc missing) is not kept: the next turn tries again.
        if (result.ok || errorsIn(result.out).length > 0) {
          try {
            fs.writeFileSync(TYPECHECK_CACHE, JSON.stringify(result));
          } catch {
            // not kept: the next turn runs it again
          }
        }
        return result;
      } finally {
        giveTurnBack();
      }
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 1000);
    const kept = keptFor(stamp);
    if (kept !== null) return kept;
    if (Date.now() > until) return { stamp, ok: false, out: '', cutOff: true };
  }
}

function stop(input) {
  // Skip: a turn that touched no code runs no typecheck (a second stop in a row always runs, so a turn sent back stays honest).
  if (!input.stop_hook_active && turnTouchedCode(input.transcript_path) === false) process.exit(0);
  const stamp = sourceStamp();
  const result = keptFor(stamp) ?? sharedTypecheck(stamp);
  if (result.ok) process.exit(0);
  // Cut off at the time limit before a single error line: not judged, so nothing to fix and no send-back (Luke, 2026-12-02).
  if (result.cutOff && errorsIn(result.out).length === 0) {
    process.stdout.write(JSON.stringify({ systemMessage: 'Typecheck cut off at the time limit, not judged (SERVER was busy). npm run verify still checks it.' }));
    process.exit(0);
  }

  const errors = errorsIn(result.out);
  // An error line no file could be read from (a broken tsconfig, a missing type library) cannot be anyone else's.
  const tiedToFiles = errors.length > 0 && (result.out.match(/error TS\d+:/g) || []).length === errors.length;
  const touched = tiedToFiles ? touchedText(input.transcript_path) : null;
  const dirty = touched === null ? null : dirtyFiles();
  const mine = dirty === null ? null : errors.filter((error) => touched.includes(error.file) || !dirty.has(error.file));
  if (mine !== null && mine.length === 0) process.exit(0); // only other sessions' half-written files

  const out = (mine === null ? result.out.split('\n') : mine.flatMap((error) => error.lines)).slice(0, 40).join('\n');
  const others = mine === null ? 0 : errors.length - mine.length;
  const note = others > 0 ? `\n(${others} more in files another session is still writing, which this session never touched. Leave those alone.)` : '';
  if (input.stop_hook_active) {
    // Already sent back once this turn: let the turn end, but say so.
    process.stdout.write(JSON.stringify({ systemMessage: `Typecheck still failing at the end of the turn:\n${out}${note}` }));
    process.exit(0);
  }
  process.stdout.write(
    JSON.stringify({ decision: 'block', reason: `npm run typecheck failed. Fix these before finishing:\n${out}${note}` }),
  );
  process.exit(0);
}

const input = readStdin();
try {
  if (process.argv[2] === 'stop') stop(input);
  else pre(input);
} catch (err) {
  // A bug in the guard should make Luke look, not silently let things through.
  if (process.argv[2] !== 'stop') answer('ask', `The safety hook hit an error (${err.message}); approve only if this is safe.`);
}
process.exit(0);
