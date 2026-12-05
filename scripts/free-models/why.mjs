/*
 * A FAILED STEP EXPLAINS ITSELF (lever E 1, 2026-12-05; coordinator-1205: "tail only, 12k at most, anything key-, address-,
 * row- or email-like refused, 20 s, never blocking"):
 *   node scripts/free-models/why.mjs <log file> [--command "npm run verify"] [--seconds 20]
 * Reads the end of a failed log through the HOSTED free models (fast ones first, never Claude's credit) and prints one short
 * block: "FREE-MODEL GUESS (unchecked): ...". Written beside the log as <log>.cause.txt. A guess to check, never a verdict.
 * It never blocks: no answer in 20 seconds, no free model, or a log that may not leave the house means no output and exit 3.
 *
 * What may leave the house, and nothing else: only the log of a build, type check, lint, check or token run (when the command
 * is given, it must be on the list below), only its last 12,000 characters, with this machine's user name taken out of paths,
 * and never a log that shows a database id (UUID), a table of rows, a row count or an email or password field. On top of that
 * every call still goes through the guard (guard.mjs): a key, a token, an env value, an email address or a public internet
 * address in the text keeps it home, and with the gaming PC's model off that means no answer.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { makeSwitchboard, Refused } from './switchboard.mjs';

export const TAIL_CHARS = 12_000;
export const DEFAULT_SECONDS = 20;

/** The commands whose logs may be read: builds, type checks, lint, tokens and checks. Never a database or live-site command. */
export const ALLOWED_COMMANDS = /^\s*(?:npm(?:\.cmd)?\s+(?:run\s+)?(?:verify|verify:clean|checks|checks:changed|tokens|lint|typecheck|build)\b|npx\s+tsc\b|tsc\b|next\s+build\b|node\s+(?:\.\/)?Temp[\\/]check-[\w-]+\.cjs\b|node\s+(?:\.\/)?scripts[\\/](?:verify|checks)[\w.-]*)/i;

const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/i;
const TABLE_ROW = /^\s*[\w.]+\s*\|\s*\S.*\|/m; // psql: "id | name | ..."
const BOX_ROW = /^\s*[│┃|]\s*\S.*[│┃]\s*\S/m;
const ROW_COUNT = /\(\d+ rows?\)|\b\d+ rows? (?:returned|affected|inserted|deleted|updated)\b/i;
const PERSON_FIELD = /["']?(?:email|e-mail|password|encrypted_password|password_hash|phone)["']?\s*[:=]/i;
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;?]*[ -/]*[@-~]/g;

/**
 * The text to send, or the reason it may not be. `command`: what ran (when known); `log`: its whole output.
 * Never returns anything that was refused.
 */
export function screenLog(log, { command } = {}) {
  if (command && !ALLOWED_COMMANDS.test(command)) return { ok: false, why: 'that command is not on the list (builds, type checks, lint, tokens and checks only)' };
  let tail = String(log ?? '').replace(ANSI, '').replace(/\r\n?/g, '\n');
  if (tail.length > TAIL_CHARS) tail = tail.slice(-TAIL_CHARS);
  tail = tail.replace(/([A-Za-z]:[\\/]+Users[\\/]+)[^\\/\s'"]+/gi, '$1<user>').replace(/(\/(?:Users|home)\/)[^/\s'"]+/g, '$1<user>');
  if (!tail.trim()) return { ok: false, why: 'the log is empty' };
  if (UUID.test(tail)) return { ok: false, why: 'the log shows a database id' };
  if (TABLE_ROW.test(tail) || BOX_ROW.test(tail) || ROW_COUNT.test(tail)) return { ok: false, why: 'the log shows rows of a table' };
  if (PERSON_FIELD.test(tail)) return { ok: false, why: 'the log shows an email or password field' };
  return { ok: true, text: tail };
}

const QUESTION = 'This is the end of a failed build, type check, lint or check log. In at most 5 lines: the likely cause, the file and line if the log shows them, and what to look at first. Say "not sure" rather than guess.';

/**
 * `{ ok: true, text, file }` or `{ ok: false, why }`. Never throws for a refusal or a missing model.
 * `board`: a switchboard; `path`: the log; `command`: what produced it, when known.
 */
export async function whyLog({ board, path, command, seconds = DEFAULT_SECONDS, write = true }) {
  const screened = screenLog(readFileSync(path, 'utf8'), { command });
  if (!screened.ok) return { ok: false, why: screened.why };
  let answer;
  try {
    answer = await board.ask('why', { question: QUESTION, text: screened.text, privacy: 'outside-ok', totalMs: Math.max(6, seconds) * 1000, maxMs: Math.max(5, seconds - 3) * 1000 });
  } catch (error) {
    if (error instanceof Refused) return { ok: false, why: `the guard kept it home: ${error.message}` };
    return { ok: false, why: `no answer: ${error.message}` };
  }
  if (!answer.ok) return { ok: false, why: 'no free model answered in time' };
  if (answer.privacy !== 'outside-ok') return { ok: false, why: 'the guard kept it home' };
  const text = answer.text.trim().split(/\n/).slice(0, 8).join('\n').slice(0, 1200);
  const note = `${answer.provider} ${answer.model}, ${answer.seconds} s`;
  let file;
  if (write) {
    try {
      writeFileSync(`${path}.cause.txt`, `${text}\n(${note}: a guess, check it)\n`);
      file = `${path}.cause.txt`;
    } catch {
      file = undefined;
    }
  }
  return { ok: true, text, note, file };
}

async function main() {
  const args = process.argv.slice(2);
  const flag = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const path = args.find((a, i) => !a.startsWith('--') && !['--command', '--seconds'].includes(args[i - 1]));
  if (!path || !existsSync(resolve(path))) {
    console.log('Say which log: node scripts/free-models/why.mjs <log file> [--command "npm run verify"] [--seconds 20]');
    process.exitCode = 1;
    return;
  }
  process.env.FM_CALLER ||= 'heavy-step';
  const result = await whyLog({ board: makeSwitchboard(), path: resolve(path), command: flag('--command'), seconds: Number(flag('--seconds')) || DEFAULT_SECONDS });
  if (!result.ok) {
    process.exitCode = 3;
    return;
  }
  console.log(`FREE-MODEL GUESS (unchecked, ${result.note}):\n${result.text}`);
  if (result.file) console.log(`(also in ${result.file})`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(`why: ${error.message}`);
    process.exitCode = 3;
  });
}
