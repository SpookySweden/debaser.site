/*
 * FREE MODELS from a command line:
 *   npm run ask -- explain app/lib/x.ts "what does this do?"
 *   npm run ask -- summarise docs/STATE.md
 *   npm run ask -- question "how does a debounce differ from a throttle?" --outside-ok
 *   some-command | npm run ask -- summarise --stdin
 *   npm run ask -- status      who can answer now
 *   npm run ask -- ledger      what has been asked, and roughly what it saved
 *   npm run ask -- cloud-models    which of Ollama's hosted models the free plan answers (one tiny request each)
 * Options: --outside-ok (this text is repository code or docs), --local-only, --stdin, --text "...".
 * Exit: 0 answered, 3 no free model (carry on without it), 2 refused by the guard, 1 a mistake in the command.
 */
import { existsSync, statSync } from 'node:fs';
import { CHAINS, makeSwitchboard, Refused } from './switchboard.mjs';

const args = process.argv.slice(2);
const kind = args.shift();

async function readStdin() {
  let out = '';
  for await (const chunk of process.stdin) out += chunk;
  return out;
}

function ledger(board) {
  const lines = board.state.ledger();
  const rows = new Map();
  for (const line of lines.filter((l) => l.provider)) {
    const row = rows.get(line.provider) ?? { calls: 0, answered: 0, seconds: 0, saved: 0 };
    row.calls += 1;
    row.answered += line.ok ? 1 : 0;
    row.seconds += line.ok ? line.seconds ?? 0 : 0;
    row.saved += line.savedClaudeTokens ?? 0;
    rows.set(line.provider, row);
  }
  console.log(`Ledger: ${board.state.ledgerFile} (${lines.length} lines)`);
  for (const [name, row] of rows) console.log(`  ${name.padEnd(13)} ${row.answered}/${row.calls} answered, ${Math.round(row.seconds)} s, about ${row.saved} Claude tokens saved`);
  console.log(`  refused by the guard: ${lines.filter((l) => l.why === 'refused by the guard').length}`);
}

function status(board) {
  for (const provider of board.providers) {
    const absent = provider.available();
    const limit = board.state.blocked(provider.name);
    const now = absent ? `absent: ${absent}` : limit ? `skipped until ${new Date(limit.until).toISOString().slice(11, 16)}Z: ${limit.why}` : 'ready to be tried';
    console.log(`  ${provider.name.padEnd(13)} ${provider.outside ? 'hosted' : 'gaming PC'}  ${now}`);
  }
}

async function main() {
  const board = makeSwitchboard();
  if (kind === 'status') return status(board);
  if (kind === 'ledger') return ledger(board);
  if (kind === 'cloud-models') {
    const cloud = board.providers.find((provider) => provider.name === 'ollama-cloud');
    if (cloud.available()) return console.log(cloud.available());
    for (const row of await cloud.probe()) console.log(`  ${row.model.padEnd(22)} ${row.why}`);
    return;
  }
  if (!CHAINS[kind]) {
    console.log(`Say what kind of job: ${Object.keys(CHAINS).join(', ')}, status, ledger or cloud-models. (node scripts/free-models/ask.mjs explain <file> "question")`);
    process.exitCode = 1;
    return;
  }

  const files = [];
  const words = [];
  let text = '';
  let privacy;
  while (args.length > 0) {
    const arg = args.shift();
    if (arg === '--outside-ok') privacy = privacy === 'local-only' ? privacy : 'outside-ok';
    else if (arg === '--local-only') privacy = 'local-only';
    else if (arg === '--stdin') text += await readStdin();
    else if (arg === '--text') text += args.shift() ?? '';
    else if (arg === '--file') files.push(args.shift() ?? '');
    else if (!/\s/.test(arg) && ((existsSync(arg) && statSync(arg).isFile()) || /(^|[\\/])\.env/.test(arg))) files.push(arg);
    else words.push(arg);
  }
  const question = words.join(' ') || (kind === 'explain' ? 'Explain this.' : kind === 'summarise' ? 'Summarise this.' : '');

  const answer = await board.ask(kind, { question, text, files, privacy });
  if (answer.ok) {
    console.log(answer.text);
    console.log(`\n[free model: ${answer.provider} ${answer.model}, ${answer.seconds} s, ${answer.privacy}. A draft: check it before relying on it.]`);
    return;
  }
  console.log(`No free model available; carry on without it. (${answer.privacy}${answer.privacyReasons?.length ? `: ${answer.privacyReasons.join('; ')}` : ''})`);
  for (const t of answer.tried) console.log(`  ${t.provider}: ${t.why}`);
  process.exitCode = 3;
}

main().catch((error) => {
  console.log(error instanceof Refused ? `Refused: ${error.message}` : `Failed: ${error.message}`);
  process.exitCode = error instanceof Refused ? 2 : 1;
});
