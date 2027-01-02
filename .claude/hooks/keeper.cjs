#!/usr/bin/env node
/*
 * The keeper's hooks (`send` is wired up in .claude/settings.json; `message` only in the coordinator's own folder, by its
 * settings.local.json, so that no other chat starts a program for it). The keeper itself lives outside this repository, on the host's own
 * disk; here is only the door to it. Each of these reads one or two small files made beforehand, and nothing else:
 *
 *   node keeper.cjs message   UserPromptSubmit: in the coordinator's chat, what is wrong now stands beside the message (five
 *                             lines at most; on a lane's report only what is new or has climbed). Every other chat: nothing.
 *   node keeper.cjs send      PreToolUse on SendUserFile: a picture goes out only once it has been laid beside the older ones.
 *
 * FAILS OPEN: no disk, no file, a broken keeper: work goes on, one line says the keeper is blind, and the time is noted so
 * that the keeper can count it. It touches no permission: it can only hold a send back, never let one through.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const ROOT = process.env.KEEPER_SESSIONS || 'I:/DEBASER/sessions/';
const DATA = process.env.KEEPER_DATA || `${ROOT}live/keeper/`;
const TOOL = `${ROOT}tools/keeper/keeper.cjs`;
const STALE_MS = 95 * 60 * 1000; // it is renewed every half hour: older than this, it is blind

const json = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const out = (value) => process.stdout.write(JSON.stringify(value));

function blind(event, why) {
  const line = `${new Date().toISOString()} hook ${event}: ${why}\n`;
  for (const file of [`${DATA}blind.log`, path.join(os.tmpdir(), 'keeper-blind.log')]) {
    try {
      fs.appendFileSync(file, line);
      return;
    } catch {
      /* the next place */
    }
  }
}

/** Somebody's own typed words, or a note from a chat, a run or the app? */
const fromAChat = (prompt) => /^\s*(Another Claude session sent|<(cross-session-message|task-notification|side-sessions-event))/.test(prompt) || (/^\s*<system-reminder>/.test(prompt) && !prompt.replace(/<(system-reminder|side-sessions-event|task-notification)\b[^>]*>[\s\S]*?<\/\1>/g, '').trim());

function message(input) {
  const me = process.env.CLAUDE_CODE_HOST_SESSION_ID || '';
  const who = json(`${DATA}coordinators.json`);
  if (!who.some((c) => c.id === me || c.cli === input.session_id)) return;
  const now = json(`${DATA}alarms.json`);
  const age = Date.now() - Date.parse(now.at);
  const lines = [];
  if (age > STALE_MS) lines.push(`THE KEEPER IS BLIND: its last look is ${Math.round(age / 60000)} minutes old. node ${TOOL} run`);
  const report = fromAChat(String(input.prompt || ''));
  let told = {};
  try {
    told = json(`${DATA}told.json`);
  } catch {
    /* the first time */
  }
  const before = told[me] || {};
  // Beside his own words all five; beside a lane's report only what was not said since its evidence moved, or grew heavier.
  const due = (now.alarms || []).slice(0, 5).filter((a) => !report || !before[a.id] || before[a.id].key !== a.key || a.weight >= before[a.id].weight + 10);
  due.forEach((a) => lines.push(`- ${a.line} [${a.id}]`));
  if (!lines.length) return;
  for (const a of due) before[a.id] = { key: a.key, weight: a.weight };
  told[me] = before;
  const seen = (() => {
    try {
      return json(`${DATA}seen.json`);
    } catch {
      return {};
    }
  })();
  for (const a of due) seen[a.id] = (seen[a.id] || 0) + 1;
  fs.writeFileSync(`${DATA}told.json`, JSON.stringify(told));
  fs.writeFileSync(`${DATA}seen.json`, JSON.stringify(seen));
  out({
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: `THE KEEPER (read from git, the live commit and the chats, ${now.at.slice(11, 16)}Z; not from anybody's word):\n${lines.join('\n')}\nEach goes by being done, or: keeper.cjs rest <id> <when to look again> "<why>"; wrong: keeper.cjs false <id> "<why>".`,
    },
  });
}

function send(input) {
  const files = (input.tool_input && input.tool_input.files) || [];
  const pictures = files.map((f) => path.resolve(input.cwd || process.cwd(), String(f))).filter((f) => /\.(png|jpe?g|webp|gif|mp4|webm|mov)$/i.test(f));
  if (!pictures.length) return;
  if (!fs.existsSync(DATA)) throw new Error('the keeper\'s folder is not there');
  let records = {};
  try {
    records = json(`${DATA}looked.json`);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const open = [];
  for (const file of pictures) {
    let stat;
    try {
      stat = fs.statSync(file);
    } catch {
      continue; // the send itself will say that there is no such file
    }
    const record = records[`${file.replace(/\\/g, '/').toLowerCase()}|${stat.size}|${Math.round(stat.mtimeMs)}`];
    if (!record || !(record.pass || record.looked)) open.push({ file: file.replace(/\\/g, '/'), sheet: record && record.sheet });
  }
  if (!open.length) return;
  out({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason: `THE KEEPER HOLDS THIS BACK: not yet laid beside what was judged before.\n${open
        .map((o) =>
          o.sheet
            ? `- ${o.file}: its sheet is ${o.sheet}. Open it, then: node ${TOOL} looked "${o.file}" --who <you> --1 "better: ...; worse: ..." (one for each older picture)`
            : `- ${o.file}: node ${TOOL} look "${o.file}" --piece <ending|opening|whole|web|map|holes|galaxies|nebulae|suns|worlds|land|valley|sky|people> --level <1 to 15> --cycle <n> --minute <mm:ss> --across "<how much lies across it>" --from "<where the eye stands>"`,
        )
        .join('\n')}\nNot a picture of the universe? node ${TOOL} pass "<file>" "<what it is>". Then send again.`,
    },
  });
}

const event = process.argv[2];
try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  if (event === 'message') message(input);
  else if (event === 'send') send(input);
} catch (error) {
  blind(event, error.message);
  // A chat in a worktree is never the coordinator's: a message there goes on without a word about it.
  const worktree = /[\\/]worktrees[\\/]/.test(process.env.CLAUDE_PROJECT_DIR || '');
  if (event === 'send') out({ systemMessage: 'The keeper is blind: this send was not looked at.' });
  else if (!worktree) out({ systemMessage: 'The keeper is blind: no alarms stand beside this message.' });
}
