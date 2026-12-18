#!/usr/bin/env node
/*
 * Context hooks (wired up in .claude/settings.json; Luke, 2026-11-27: "Auto-shrink" at "300k tokens"; raised on
 * 2026-12-18: "overide the higher priority override and set the autocompact to 1m tokens now").
 *
 * Every session on this repo is compacted automatically when its conversation reaches its auto-compact window
 * (`autoCompactWindow` in .claude/settings.json: 1,000,000 tokens since 2026-12-18; `idleCompaction` is off there, so a
 * session left idle is not compacted early). These hooks make sure nothing is lost when that happens:
 *
 *   node context.cjs stop        Stop: once a session's conversation comes within one margin of its window (100k at
 *                                1M, so at 900k), sends it back ONCE to bring its notes or hand-over up to date before
 *                                the compaction. Re-arms once the conversation is a second margin lower (after a
 *                                compaction). Never loops: it does nothing while `stop_hook_active` is set.
 *   node context.cjs precompact  PreCompact: tells the summary what it must keep (stdout becomes its instructions).
 *   node context.cjs start       SessionStart (after compact or clear): tells the session to re-read its notes.
 *
 * The window is read the way Claude Code reads it (compactWindow below), so changing the one number in settings.json
 * moves the warning with it. The size is read from the session's own transcript: the last main-conversation reply's
 * `usage` (input plus cache reads and writes = everything it re-read). Fails open: anything it can't read lets the
 * session go on.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = path.join(os.tmpdir(), 'claude-context-warn');
const TAIL_BYTES = 512 * 1024;
// "auto", or no setting anywhere: Claude Code's own window for the model, near 400k on a 1M model (its docs,
// "Default auto-compact thresholds").
const DEFAULT_WINDOW = 400000;

function readStdin() {
  try {
    return JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  } catch {
    return {};
  }
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

// A window as a setting or the variable may spell it: a token count, "500k" or "1M", or a bare 100 to 1000 meaning
// thousands. 0 when it isn't one (Claude Code takes nothing under 100,000).
function parseWindow(v) {
  let n;
  if (typeof v === 'number') n = v;
  else if (typeof v === 'string') {
    const m = v.trim().match(/^(\d+(?:\.\d+)?)\s*([km]?)$/i);
    if (!m) return 0;
    n = parseFloat(m[1]);
    if (m[2]) n *= m[2].toLowerCase() === 'm' ? 1e6 : 1e3;
    else if (n >= 100 && n <= 1000) n *= 1e3;
  } else return 0;
  return n >= 100000 ? Math.round(n) : 0;
}

// The auto-compact window this session runs with: CLAUDE_CODE_AUTO_COMPACT_WINDOW first, then the settings files from
// the highest rank down (managed, this checkout's settings.local.json and settings.json, the user's own); the first
// file that sets it decides, its `modelSettings` entry for the model before its top-level key (Claude Code's order).
// Not visible here: `--autocompact` on the command line, and a model whose own context window is smaller (it caps).
function compactWindow(model, cwd) {
  const fromEnv = parseWindow(process.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW);
  if (fromEnv) return fromEnv;
  const project = process.env.CLAUDE_PROJECT_DIR || cwd || process.cwd();
  const managed =
    process.platform === 'win32'
      ? 'C:/Program Files/ClaudeCode/managed-settings.json'
      : process.platform === 'darwin'
        ? '/Library/Application Support/ClaudeCode/managed-settings.json'
        : '/etc/claude-code/managed-settings.json';
  const user = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'settings.json');
  const files = [
    managed,
    path.join(project, '.claude', 'settings.local.json'),
    path.join(project, '.claude', 'settings.json'),
    user,
  ];
  // Entries are kept under the model's plain name: "claude-opus-5-5", not "claude-opus-5-5[1m]" or a dated id.
  const key = String(model || '')
    .replace(/\[.*?\]/g, '')
    .replace(/-\d{8}$/, '');
  for (const file of files) {
    const s = readJson(file);
    if (!s || typeof s !== 'object') continue;
    const own = key && s.modelSettings && s.modelSettings[key];
    for (const v of [own && own.autoCompactWindow, s.autoCompactWindow]) {
      if (v === undefined || v === null) continue;
      if (v === 'auto') return DEFAULT_WINDOW;
      const n = parseWindow(v);
      if (n) return n;
    }
  }
  return DEFAULT_WINDOW;
}

// How far before the window the warning comes, and how much further down it re-arms: 100k at 1M (warn at 900k,
// re-arm below 800k), 15% of a smaller window (45k at 300k: warn at 255k, re-arm below 210k).
function margin(win) {
  return Math.min(100000, Math.round(win * 0.15));
}

// The context size of the session's latest reply and the model that wrote it; size 0 when it can't be read.
function lastReply(transcriptPath) {
  try {
    const stat = fs.statSync(transcriptPath);
    const start = Math.max(0, stat.size - TAIL_BYTES);
    const fd = fs.openSync(transcriptPath, 'r');
    const buf = Buffer.alloc(stat.size - start);
    fs.readSync(fd, buf, 0, buf.length, start);
    fs.closeSync(fd);
    const lines = buf.toString('utf8').split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
      const line = lines[i];
      if (!line.includes('"usage"') || !line.includes('"assistant"')) continue;
      let row;
      try {
        row = JSON.parse(line);
      } catch {
        continue; // the first line of the tail may be cut
      }
      if (row.isSidechain || row.type !== 'assistant') continue;
      const u = row.message && row.message.usage;
      if (!u) continue;
      return {
        size: (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0),
        model: row.message.model || '',
      };
    }
  } catch {
    /* fail open */
  }
  return { size: 0, model: '' };
}

function markerFile(session) {
  return path.join(DIR, String(session).replace(/[^A-Za-z0-9_-]/g, '') + '.json');
}

function stop(req) {
  if (req.stop_hook_active || !req.session_id || !req.transcript_path) return;
  const { size, model } = lastReply(req.transcript_path);
  if (!size) return;
  const win = compactWindow(model, req.cwd);
  const warnAt = win - margin(win);
  const rearmAt = win - 2 * margin(win);
  fs.mkdirSync(DIR, { recursive: true });
  const file = markerFile(req.session_id);
  let armed = true;
  try {
    armed = JSON.parse(fs.readFileSync(file, 'utf8')).armed !== false;
  } catch {
    /* no marker yet: armed */
  }
  if (size < rearmAt) {
    if (!armed) fs.writeFileSync(file, JSON.stringify({ armed: true }));
    return;
  }
  if (size < warnAt || !armed) return;
  fs.writeFileSync(file, JSON.stringify({ armed: false, at: size, window: win, when: new Date().toISOString() }));
  const k = Math.round(size / 1000);
  process.stdout.write(
    JSON.stringify({
      decision: 'block',
      reason:
        `Context is about ${k}k tokens; this session is compacted automatically at about ${Math.round(win / 1000)}k ` +
        '(its auto-compact window). Before that, bring your notes up to date in full (the `handoff` skill): your ' +
        "hand-over or coordinator-notes.md in the group's notes folder, and docs/STATE.md if a line of it changed. " +
        'Anything not written there or in git is lost at the compaction. If you keep no notes file (a one-off task), ' +
        'say in one line what is done and left, then stop.',
    }),
  );
}

function precompact() {
  process.stdout.write(
    'Keep, word for word where it matters: the task and Luke\'s exact words for it; the list of changed files and commits; ' +
      'the current plan and which steps are done; the verification commands; the path of this session\'s notes or ' +
      'hand-over file and its notes folder; every session it started or talks to (name, id, task, what it waits on); ' +
      'Luke\'s open questions and his answers quoted with dates; anything waiting on Luke.\n',
  );
}

function start(req) {
  const how = req.source === 'clear' ? 'cleared' : 'compacted';
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'SessionStart',
        additionalContext:
          `This conversation was just ${how}. Before carrying on: read docs/STATE.md, then your own notes: ` +
          "the coordinator reads coordinator-notes.md in its notes folder and docs/sessions.md; a builder reads its " +
          '<task>-handover.md and brief in the notes folder named in the summary. Carry on from their Next list.',
      },
    }),
  );
}

const mode = process.argv[2];
const req = readStdin();
try {
  if (mode === 'stop') stop(req);
  else if (mode === 'precompact') precompact();
  else if (mode === 'start') start(req);
} catch {
  /* fail open */
}
