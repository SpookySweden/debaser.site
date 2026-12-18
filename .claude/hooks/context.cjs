#!/usr/bin/env node
/*
 * Context hooks (wired up in .claude/settings.json; Luke, 2026-11-27: "Auto-shrink" at "300k tokens"; raised on
 * 2026-12-18: "overide the higher priority override and set the autocompact to 1m tokens now").
 *
 * Every session on this repo is compacted automatically when its conversation nears its auto-compact window
 * (`autoCompactWindow` in .claude/settings.json: 1,000,000 tokens since 2026-12-18; `idleCompaction` is off there, so a
 * session left idle is not compacted early). Claude Code compacts about 33k under the window: near 967k at 1M, 267k at
 * 300k (1,107 compactions on SERVER, measured 2026-12-18). These hooks make sure nothing is lost when that happens:
 *
 *   node context.cjs stop        Stop: once a session's conversation comes within one margin of its compaction point
 *                                (100k at 1M, so at about 867k), sends it back ONCE to bring its notes or hand-over up
 *                                to date first. Re-arms at its next compaction (or once the conversation is a second
 *                                margin lower). Never loops: it does nothing while `stop_hook_active` is set.
 *   node context.cjs precompact  PreCompact: tells the summary what it must keep (stdout becomes its instructions).
 *   node context.cjs start       SessionStart (after compact or clear): tells the session to re-read its notes.
 *
 * Where the compaction comes: where the settings put it now (compactWindow below, read the way Claude Code reads
 * them), unless the session's own last automatic compaction came lower. A running session keeps the window it started
 * with (on 2026-12-18 the coordinator went on compacting near 268k after the file said 1M), so a session started
 * before a change is still warned before its real point. The size is read from the session's own transcript: the last
 * main-conversation reply's `usage` (input plus cache reads and writes = everything it re-read). Fails open: anything it
 * can't read lets the session go on.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = path.join(os.tmpdir(), 'claude-context-warn');
const TAIL_BYTES = 512 * 1024;
// The first look back for a session's last compaction (once per session): at most this far from the end, in chunks.
const DEEP_BYTES = 64 * 1024 * 1024;
const CHUNK_BYTES = 4 * 1024 * 1024;
// "auto", or no setting anywhere: Claude Code's own window for the model, near 400k on a 1M model (its docs,
// "Default auto-compact thresholds").
const DEFAULT_WINDOW = 400000;
// Every model in use here has a 1M context window, and Claude Code caps the setting at the model's window.
const MAX_WINDOW = 1000000;
// How far under the window Claude Code compacts (at 300k: median 267.7k, the reply before it median 265.9k; at 1M:
// 965k and 969k).
const RESERVE = 33000;
// A compaction this long after the reply before it is the Code tab's idle compaction (after about an hour idle, 63 to
// 496 minutes on SERVER), not the window's: it says nothing about where the window is.
const IDLE_MS = 55 * 60 * 1000;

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

// A window as a setting or the variable may spell it. In a settings file: a token count. The variable may also say
// "500k" or "1M", or a bare 100 to 1000 meaning thousands. 0 when it isn't one (Claude Code takes nothing under
// 100,000); capped at the model's window.
function parseWindow(v, strings) {
  let n;
  if (typeof v === 'number') n = v;
  else if (strings && typeof v === 'string') {
    const m = v.trim().match(/^(\d+(?:\.\d+)?)\s*([km]?)$/i);
    if (!m) return 0;
    n = parseFloat(m[1]);
    if (m[2]) n *= m[2].toLowerCase() === 'm' ? 1e6 : 1e3;
    else if (n >= 100 && n <= 1000) n *= 1e3;
  } else return 0;
  return n >= 100000 ? Math.min(MAX_WINDOW, Math.round(n)) : 0;
}

// The auto-compact window the settings give now: CLAUDE_CODE_AUTO_COMPACT_WINDOW first, then the settings files from
// the highest rank down (managed, this checkout's settings.local.json and settings.json, the user's own); the first
// file that sets it decides, its `modelSettings` entry for the model before its top-level key (Claude Code's order).
// Not visible here: `--autocompact` on the command line.
function compactWindow(model, cwd) {
  const fromEnv = parseWindow(process.env.CLAUDE_CODE_AUTO_COMPACT_WINDOW, true);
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
      const n = parseWindow(v, false);
      if (n) return n;
    }
  }
  return DEFAULT_WINDOW;
}

// How far before the compaction the warning comes, and how much further down it re-arms: 100k at 1M (warn near 867k,
// re-arm below 767k), 15% of a smaller window (45k at 300k: warn near 222k, re-arm below 177k).
function margin(win) {
  return Math.min(100000, Math.round(win * 0.15));
}

// The last TAIL_BYTES of the transcript as lines ([] when it can't be read).
function tailLines(transcriptPath) {
  try {
    const stat = fs.statSync(transcriptPath);
    const start = Math.max(0, stat.size - TAIL_BYTES);
    const fd = fs.openSync(transcriptPath, 'r');
    try {
      const buf = Buffer.alloc(stat.size - start);
      fs.readSync(fd, buf, 0, buf.length, start);
      return buf.toString('utf8').split('\n');
    } finally {
      fs.closeSync(fd);
    }
  } catch {
    return [];
  }
}

// A main-conversation reply in this line: its context size, model and time; null if the line isn't one. An error
// stand-in ("<synthetic>", all zeros) is not a reply.
function replyIn(line) {
  if (!line.includes('"usage"') || !line.includes('"assistant"')) return null;
  let row;
  try {
    row = JSON.parse(line);
  } catch {
    return null; // the first line of a tail may be cut
  }
  if (!row || row.isSidechain || row.type !== 'assistant' || !row.message) return null;
  const u = row.message.usage;
  if (!u || row.message.model === '<synthetic>') return null;
  const size = (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
  if (!size) return null;
  return { size, model: row.message.model || '', when: Date.parse(row.timestamp) };
}

// The session's latest reply in these lines; size 0 when there is none.
function lastReply(lines) {
  for (let i = lines.length - 1; i >= 0; i--) {
    const r = replyIn(lines[i]);
    if (r) return r;
  }
  return { size: 0, model: '' };
}

// The session's latest compaction in these lines, or null: `at` names it; `pre` is the size it ran at (held to 10k
// over the reply before it, in case one big step overshot), given only for an automatic one that wasn't an idle one.
function lastCompaction(lines) {
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i];
    if (!line.includes('"compact_boundary"')) continue;
    let row;
    try {
      row = JSON.parse(line);
    } catch {
      continue;
    }
    // A message that only quotes the name is not one.
    if (!row || row.isSidechain || row.type !== 'system' || row.subtype !== 'compact_boundary') continue;
    const at = String(row.uuid || row.timestamp || 'compaction');
    const meta = row.compactMetadata || {};
    if (meta.trigger !== 'auto' || typeof meta.preTokens !== 'number') return { at };
    const when = Date.parse(row.timestamp);
    for (let j = i - 1; j >= 0; j--) {
      const r = replyIn(lines[j]);
      if (!r) continue;
      if (!(when - r.when <= IDLE_MS)) return { at }; // idle, or a time it can't read
      return { at, pre: Math.min(meta.preTokens, r.size + 10000) };
    }
    return { at };
  }
  return null;
}

// The same, looking back further than the tail (once per session, so a session that compacted long before this hook
// first ran for it still finds its point): chunk by chunk from the end, at most DEEP_BYTES.
function deepCompaction(transcriptPath) {
  let fd;
  try {
    const size = fs.statSync(transcriptPath).size;
    fd = fs.openSync(transcriptPath, 'r');
    let end = size;
    let carry = Buffer.alloc(0); // the cut first line of the last chunk looked at
    while (end > 0 && size - end < DEEP_BYTES) {
      const start = Math.max(0, end - CHUNK_BYTES);
      const buf = Buffer.alloc(end - start);
      fs.readSync(fd, buf, 0, buf.length, start);
      end = start;
      const block = Buffer.concat([buf, carry]);
      if (block.includes('"compact_boundary"')) {
        // One chunk more before it, for the reply before the compaction.
        const from = Math.max(0, start - CHUNK_BYTES);
        const before = Buffer.alloc(start - from);
        fs.readSync(fd, before, 0, before.length, from);
        const found = lastCompaction(Buffer.concat([before, block]).toString('utf8').split('\n'));
        if (found) return found;
      }
      const nl = block.indexOf(10);
      carry = nl < 0 ? block : block.subarray(0, nl + 1);
    }
  } catch {
    /* fail open */
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
  return null;
}

function markerFile(session) {
  return path.join(DIR, String(session).replace(/[^A-Za-z0-9_-]/g, '') + '.json');
}

function readMarker(file) {
  const m = readJson(file);
  return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
}

// A compaction the marker hasn't seen yet starts a new cycle: armed again, and an automatic one's size is the
// session's own point from then on. True when the marker changed.
function noteCompaction(m, found) {
  if (!found || found.at === m.compaction) return false;
  m.compaction = found.at;
  if (found.pre) m.seen = found.pre;
  m.armed = true;
  return true;
}

function stop(req) {
  if (req.stop_hook_active || !req.session_id || !req.transcript_path) return;
  const lines = tailLines(req.transcript_path);
  const { size, model } = lastReply(lines);
  if (!size) return;
  fs.mkdirSync(DIR, { recursive: true });
  const file = markerFile(req.session_id);
  const m = readMarker(file);
  let found = lastCompaction(lines);
  if (!found && !m.looked) found = deepCompaction(req.transcript_path);
  let dirty = noteCompaction(m, found);
  if (!m.looked) {
    m.looked = true;
    dirty = true;
  }
  const fromSettings = compactWindow(model, req.cwd) - RESERVE;
  const point = m.seen > 0 ? Math.min(fromSettings, m.seen) : fromSettings;
  const mg = margin(point + RESERVE);
  if (size < point - 2 * mg && m.armed === false) {
    m.armed = true;
    dirty = true;
  }
  if (size < point - mg || m.armed === false) {
    if (dirty) fs.writeFileSync(file, JSON.stringify(m));
    return;
  }
  Object.assign(m, { armed: false, at: size, point, when: new Date().toISOString() });
  fs.writeFileSync(file, JSON.stringify(m));
  process.stdout.write(
    JSON.stringify({
      decision: 'block',
      reason:
        `Context is about ${Math.round(size / 1000)}k tokens; this session is compacted automatically at about ` +
        `${Math.round(point / 1000)}k. Before that, bring your notes up to date in full (the \`handoff\` skill): your ` +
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
  // After a compaction, note where it came (the transcript's tail now holds it) before anything else can go wrong.
  try {
    if (req.source === 'compact' && req.session_id && req.transcript_path) {
      const found = lastCompaction(tailLines(req.transcript_path));
      if (found) {
        fs.mkdirSync(DIR, { recursive: true });
        const file = markerFile(req.session_id);
        const m = readMarker(file);
        if (noteCompaction(m, found)) fs.writeFileSync(file, JSON.stringify(m));
      }
    }
  } catch {
    /* fail open */
  }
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
