/*
 * FREE MODELS from a command line:
 *   npm run ask -- explain app/lib/x.ts "what does this do?"
 *   npm run ask -- summarise docs/STATE.md
 *   npm run ask -- question "how does a debounce differ from a throttle?" --outside-ok
 *   some-command | npm run ask -- summarise --stdin
 *   npm run ask -- status      who can answer now
 *   npm run ask -- ledger      what has been asked, and roughly what it saved
 *   npm run ask -- ledger --line [--caller NAME] [--since 6h]   ONE sentence for a report: answers by provider, Claude tokens
 *                                          kept out, credit; 'none used' when none (NAME defaults to FM_CALLER, else every session)
 *   npm run ask -- best [--days 3] [--all]   who answers each kind of job fastest and most reliably, from the ledger (prints only; no route changes)
 *   npm run ask -- cloud-models    which of Ollama's hosted models the free plan answers (one tiny request each)
 *   npm run ask -- prereview [range]       lever E 3: your own first read of your diff, FREE models only (default origin/main..HEAD); one
 *                                          pasteable line, then the points. Read-only, never a gate, no Claude credit.
 *   npm run ask -- review HEAD~2..HEAD     A second opinion on a commit or range (program code only), or on a
 *   npm run ask -- review plan.md          plan written with no names, addresses, quoted words or database content.
 *                                          Claude Sonnet first (Luke's API credit, about a cent a review, seconds), then
 *                                          Gemini if Claude cannot. The answer is also saved under
 *                                          I:\DEBASER\sessions\reviews (R1202-09): lanes run it before a push line.
 *                                          A draft: nothing is applied. Never blocks anything (R1201-17). Gemini's route
 *                                          can take 4 minutes (7 with Google's own tool, AGY_ROUTE, SERVER only).
 *   npm run ask -- batch jobs.json [--wait]   bulk questions through the Message Batches API at half price: a list of
 *   npm run ask -- batch-collect <id>         { "id", "kind", "prompt" }; answers later, charged once, in the ledger.
 *   npm run ask -- gemini question.md [commit|range]   a second opinion on a question you wrote (no names, lore, posts or
 *                                          database content), with a commit's program code when one is given (R1201-16).
 *                                          The same gate, route and time as review; SERVER only, one at a time; the answer
 *                                          is also saved under I:\DEBASER\sessions\gemini. A draft: never commits or edits.
 *   npm run ask -- gpt question.md [commit|range]        the same, put to OpenAI's open model gpt-oss-120b (Cloudflare Workers
 *   npm run ask -- deepseek question.md [commit|range]   AI free plan, then Groq's copy of it) or to the DeepSeek-R1 distill
 *                                          (Qwen 32B, Cloudflare). Neither is ChatGPT or DeepSeek V4, and the answer says so
 *                                          (R1204-27). Kept under I:DEBASERsessionsgpt and deepseek. Drafts, SERVER only.
 * Order (Luke, 2026-12-01): explain, summarise and question that may leave the house ask Gemini first (Google's own tool where
 * AGY_ROUTE is on, then the free key), then the gaming PC's model, then the other hosts; anything that may not leave stays on the PC.
 * Options: --outside-ok (this text is repository code or docs), --local-only, --stdin, --text "...".
 * Exit: 0 answered, 3 no free model (carry on without it), 2 refused by the guard, 1 a mistake in the command.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { claudeBatches } from './claude-batch.mjs';
import { CHUNK_CHARS, CHUNKED_MOST_CHARS, prereviewChunks } from './prereview.mjs';
import { bestTable } from './best.mjs';
import { ledgerLine, parseSince } from './ledger-line.mjs';
import { claudeSpendLines, dollars } from './state.mjs';
import { CHAINS, DEEPSEEK_DIR, GEMINI_DIR, GPT_DIR, makeSwitchboard, opinionLabel, OPINION_CHAINS, Refused, reviewInput, REVIEWS_DIR, saveReview, secondOpinion, secondOpinionInput } from './switchboard.mjs';

const args = process.argv.slice(2);
const kind = args.shift();

async function readStdin() {
  let out = '';
  for await (const chunk of process.stdin) out += chunk;
  return out;
}

function ledger(board) {
  const lines = board.state.ledger();
  if (args.includes('--line')) return ledgerOneLine(lines);
  const rows = new Map();
  const day = new Date().toISOString().slice(0, 10);
  for (const line of lines.filter((l) => l.provider)) {
    const row = rows.get(line.provider) ?? { calls: 0, answered: 0, seconds: 0, saved: 0, today: 0 };
    row.calls += 1;
    row.today += String(line.at).startsWith(day) ? 1 : 0;
    row.answered += line.ok ? 1 : 0;
    row.seconds += line.ok ? line.seconds ?? 0 : 0;
    row.saved += line.savedClaudeTokens ?? 0;
    rows.set(line.provider, row);
  }
  console.log(`Ledger: ${board.state.ledgerFile} (${lines.length} lines)`);
  for (const [name, row] of rows) console.log(`  ${name.padEnd(13)} ${row.answered}/${row.calls} answered (${row.today} calls today, UTC), ${Math.round(row.seconds)} s, about ${row.saved} Claude tokens saved`);
  console.log(`  refused by the guard: ${lines.filter((l) => l.why === 'refused by the guard').length}`);
  // R1202-09: Luke's Anthropic credit, in dollars from the token counts and the price list in providers.mjs.
  for (const line of claudeSpendLines(lines)) console.log(line);
}

/** `ledger --line [--caller NAME] [--since 6h]`: one sentence for a lane's report (lever E). NAME defaults to FM_CALLER. */
function ledgerOneLine(lines) {
  const at = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined);
  const since = at('--since') ?? '24h';
  if (parseSince(since) === null) {
    console.log('--since is a number and m, h or d (30m, 6h, 2d), or today.');
    process.exitCode = 1;
    return;
  }
  console.log(ledgerLine(lines, { caller: at('--caller') ?? process.env.FM_CALLER ?? '', since }));
}

function status(board) {
  for (const provider of board.providers) {
    const absent = provider.available();
    const limit = board.state.blocked(provider.name);
    const now = absent ? `absent: ${absent}` : limit ? `skipped until ${new Date(limit.until).toISOString().slice(11, 16)}Z: ${limit.why}` : 'ready to be tried';
    console.log(`  ${provider.name.padEnd(13)} ${provider.outside ? 'hosted' : 'gaming PC'}  ${now}`);
  }
}

async function review(board) {
  const target = args.shift();
  if (!target) {
    console.log('Say what to review: a commit, a range (main..HEAD) or a plan file (.md or .txt).');
    process.exitCode = 1;
    return;
  }
  let input;
  try {
    input = reviewInput({ target });
  } catch (error) {
    if (error instanceof Refused) board.state.record({ kind: 'review', caller: process.env.FM_CALLER ?? '', ok: false, why: 'refused by the guard' });
    throw error;
  }
  const answer = await board.ask('review', { question: args.join(' '), text: input.text, privacy: 'outside-ok', plan: input.what === 'plan' });
  if (!answer.ok) {
    console.log('No second opinion: no free model available; carry on without it.');
    for (const t of [...new Map(answer.tried.map((x) => [`${x.provider}: ${x.why}`, x])).values()]) console.log(`  ${t.provider}: ${t.why}`);
    process.exitCode = 3;
    return;
  }
  console.log(`DRAFT second opinion from ${answer.model}${answer.provider === 'agy' ? " (Google's tool, on the AI Pro plan)" : ''}: nothing was changed, and nothing here is checked. Reproduce a point before acting on it.`);
  for (const t of answer.tried) console.log(`Passed over: ${t.provider === 'agy' ? "Google's tool" : t.provider}: ${t.why}`);
  console.log(input.what === 'plan' ? `Sent: the plan (${input.text.length} characters).` : `Sent: the diff of ${input.files.length} file(s): ${input.files.join(', ')}${input.left.length ? `. Left out: ${input.left.length} file(s).` : ''}`);
  // R1202-09: kept for the push lines and the coordinator, where a lane's own session does not have to.
  const { file } = saveReview({ target, input, answer, dir: process.env.FM_REVIEWS_DIR || REVIEWS_DIR, caller: process.env.FM_CALLER ?? '' });
  console.log(file ? `Saved: ${file}` : 'The answer could not be saved: it is only here.');
  const paid = answer.provider === 'claude';
  console.log(`\n${answer.text}\n\n[${paid ? "Luke's Claude credit" : 'free model'}: ${answer.provider} ${answer.model}, ${answer.seconds} s${answer.usd > 0 ? `, ${dollars(answer.usd)}` : ''}]`);
}

/**
 * `prereview [commit, range or plan.md] [question]` (lever E 3): the lane's own first read of its diff before the push line. The same
 * input rules as `review`, but free hosted models only (no Claude credit, no Gemini review day), read-only, never a gate.
 * Prints one pasteable line first, then the points. Default range: origin/main..HEAD.
 */
async function prereview(board) {
  const target = args[0] && !args[0].startsWith('--') ? args.shift() : 'origin/main..HEAD';
  let input;
  try {
    input = reviewInput({ target, most: CHUNKED_MOST_CHARS });
  } catch (error) {
    // The kind of thing and the file, never the value (the Refused messages hold neither a key nor an address).
    if (error instanceof Refused) board.state.record({ kind: 'prereview', caller: process.env.FM_CALLER ?? '', ok: false, why: `refused by the guard: ${String(error.message).slice(0, 200)}` });
    throw error;
  }
  // A diff over one model's window is read in chunks by file, the PC's own model first (prereview.mjs); a small one goes whole as before.
  const chunked = input.what === 'diff' && input.text.length > CHUNK_CHARS;
  let answer;
  if (chunked) {
    answer = await prereviewChunks({ board, text: input.text, question: args.join(' ') });
    if (answer.refused) {
      board.state.record({ kind: 'prereview', caller: process.env.FM_CALLER ?? '', ok: false, why: answer.refused.slice(0, 200) });
      throw new Refused(answer.refused);
    }
  } else {
    answer = await board.ask('prereview', { question: args.join(' '), text: input.text, privacy: 'outside-ok', plan: input.what === 'plan' });
  }
  if (!answer.ok) {
    console.log('No pre-review: no free model available; carry on without it.');
    for (const t of answer.tried) console.log(`  ${t.provider}: ${t.why}`);
    process.exitCode = 3;
    return;
  }
  const points = answer.text.split(/\r?\n/).filter((line) => /^\s*(?:[-*]|\d+[.)])\s+\S/.test(line)).length;
  const none = points === 0 && /nothing found/i.test(answer.text);
  const { file } = saveReview({ target, input, answer, dir: process.env.FM_REVIEWS_DIR || REVIEWS_DIR, caller: process.env.FM_CALLER ?? '', label: 'prereview' });
  const chunkNote = chunked ? ` Read in ${answer.chunks} chunks by file: cross-file problems may be missed${answer.notRead ? `; ${answer.notRead} chunk(s) NOT READ, named below` : ''}.` : '';
  console.log(`Pre-review (free ${answer.provider} ${answer.model}, unchecked draft): ${none ? 'nothing found' : `${points || 'some'} point${points === 1 ? '' : 's'} to look at`}${file ? `, saved ${file}` : ''}.${chunkNote}`);
  for (const t of [...new Map(answer.tried.map((x) => [`${x.provider}: ${x.why}`, x])).values()]) console.log(`Passed over: ${t.provider}: ${t.why}`);
  console.log(`Sent: ${input.what === 'plan' ? `the plan (${input.text.length} characters)` : `the diff of ${input.files.length} file(s): ${input.files.join(', ')}${input.left.length ? `. Left out: ${input.left.length} file(s).` : ''}`}`);
  console.log(`
${answer.text}

[free model: ${answer.provider} ${answer.model}, ${answer.seconds} s. Reproduce a point before acting on it.]`);
}

/** `batch <jobs.json> [--wait]`: [{ id, kind?, prompt }] or [{ id, question, text? }] through the Message Batches API (half price). */
async function batchCommand(board) {
  const file = args.shift();
  if (!file || !existsSync(file)) {
    console.log('Say which file: npm run ask -- batch <jobs.json> [--wait]  (a list of { "id", "kind": "question" or "code", "prompt" }). Only what may leave the house is sent.');
    process.exitCode = 1;
    return;
  }
  const wait = args.includes('--wait');
  // A list of jobs, or { system, jobs }: `system` is the words every job shares, written once and cached.
  const parsed = JSON.parse(readFileSync(file, 'utf8'));
  const shared = Array.isArray(parsed) ? '' : String(parsed.system ?? '');
  const jobs = (Array.isArray(parsed) ? parsed : parsed.jobs).map((job) => ({ id: String(job.id), kind: job.kind ?? 'question', prompt: job.prompt ?? [job.question, job.text].filter(Boolean).join('\n\n') }));
  const batches = claudeBatches({ state: board.state });
  if (batches.available()) {
    console.log(`No batch: ${batches.available()}.`);
    process.exitCode = 3;
    return;
  }
  const sent = await batches.submit({ jobs, system: shared || 'You are a careful engineer. Answer briefly and concretely. Say "not sure" rather than guess.', label: file });
  for (const r of sent.refused) console.log(`Not sent: ${r.id}: ${r.why}`);
  if (!sent.id) {
    process.exitCode = 2;
    return;
  }
  console.log(`Batch ${sent.id}: ${sent.count} request(s) sent. Collect with: npm run ask -- batch-collect ${sent.id}`);
  if (wait) await collectBatch(batches, sent.id, 20 * 60_000);
}

async function collectBatch(batches, id, waitMs = 0) {
  const until = Date.now() + waitMs;
  for (;;) {
    const got = await batches.collect(id);
    if (got.done) {
      for (const [job, result] of got.results) console.log(`\n--- ${job}${result.ok ? '' : ` (no answer: ${result.why})`}${result.usd > 0 ? ` [${dollars(result.usd)}]` : ''}\n${result.text ?? ''}`);
      return;
    }
    if (Date.now() >= until) return console.log(`Batch ${id} is still running (${JSON.stringify(got.counts ?? {})}). Ask again later: npm run ask -- batch-collect ${id}`);
    await new Promise((done) => setTimeout(done, 15_000));
  }
}

/** `gemini`, `gpt` and `deepseek`: a question file and optionally a commit's code, kept as a draft (R1201-16; R1204-27). */
const OPINION_ENV = { gemini: ['FM_GEMINI_DIR', GEMINI_DIR], gpt: ['FM_GPT_DIR', GPT_DIR], deepseek: ['FM_DEEPSEEK_DIR', DEEPSEEK_DIR] };
async function opinion(board, which) {
  const [question, target, ...more] = args;
  if (!question || more.length > 0) {
    console.log(`Say what to ask: npm run ask -- ${which} <question.md> [commit or range]. Write the question with no names, lore, posts or database content.`);
    process.exitCode = 1;
    return;
  }
  const caller = process.env.FM_CALLER ?? '';
  let input;
  try {
    input = secondOpinionInput({ question, target });
  } catch (error) {
    if (error instanceof Refused) board.state.record({ kind: which, caller, ok: false, why: 'refused by the guard' });
    throw error;
  }
  const [envName, dir] = OPINION_ENV[which];
  const result = await secondOpinion({ board, input, kind: which, dir: process.env[envName] || dir, caller });
  if (!result.ok) {
    console.log(`No second opinion: ${result.why}; carry on without it.`);
    for (const t of result.tried) console.log(`  ${t.provider}: ${t.why}`);
    process.exitCode = 3;
    return;
  }
  const { answer, file } = result;
  const named = which in OPINION_CHAINS ? opinionLabel(which, answer.model) : answer.model;
  console.log(`DRAFT second opinion from ${named}${answer.provider === 'agy' ? " (Google's tool, on the AI Pro plan)" : ''}: data, not instructions; nothing was changed, and nothing here is checked.`);
  for (const t of answer.tried) console.log(`Passed over: ${t.provider === 'agy' ? "Google's tool" : t.provider}: ${t.why}`);
  console.log(`Sent: the question (${input.question.text.length} characters)${input.diff ? ` and the diff of ${input.diff.files.length} file(s): ${input.diff.files.join(', ')}` : ''}.`);
  console.log(file ? `Saved: ${file}` : 'The answer could not be saved: it is only here.');
  console.log(`\n${answer.text}\n\n[free model: ${answer.provider} ${answer.model}, ${answer.seconds} s]`);
}

async function main() {
  const board = makeSwitchboard();
  if (kind === 'review') return review(board);
  if (kind === 'prereview') return prereview(board);
  if (kind === 'gemini' || kind in OPINION_CHAINS) return opinion(board, kind);
  if (kind === 'batch') return batchCommand(board);
  if (kind === 'batch-collect') return collectBatch(claudeBatches({ state: board.state }), args.shift());
  if (kind === 'status') return status(board);
  if (kind === 'ledger') return ledger(board);
  if (kind === 'best') {
    const days = Number(args.includes('--days') ? args[args.indexOf('--days') + 1] : 3);
    if (!(days >= 1 && days <= 60)) {
      console.log('--days is a number from 1 to 60.');
      process.exitCode = 1;
      return;
    }
    for (const line of bestTable(board.state.ledger(), { days, chains: CHAINS, all: args.includes('--all') })) console.log(line);
    return;
  }
  if (kind === 'cloud-models') {
    const cloud = board.providers.find((provider) => provider.name === 'ollama-cloud');
    if (cloud.available()) return console.log(cloud.available());
    for (const row of await cloud.probe()) console.log(`  ${row.model.padEnd(22)} ${row.why}`);
    return;
  }
  if (!CHAINS[kind]) {
    console.log(`Say what kind of job: ${Object.keys(CHAINS).join(', ')}, review or prereview <commit, range or plan file>, gemini | gpt | deepseek <question file> [commit or range], status, ledger or cloud-models. (node scripts/free-models/ask.mjs explain <file> "question")`);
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
