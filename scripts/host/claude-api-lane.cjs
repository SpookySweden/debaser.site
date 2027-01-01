#!/usr/bin/env node
/*
 * API LANE (coordinator-1206, 2026-12-06; Luke ~23:15Z, typed to the coordinator: "a yes set it up"): a headless Claude
 * Code builder billed to Luke's Anthropic API credit instead of his weekly Claude limit.
 *
 *   node scripts/host/claude-api-lane.cjs --worktree <path> --brief <file> [--model sonnet|opus|haiku|<id>] [--cap 25]
 *                                         [--name CYCLICAL-API] [--keep 20]
 *   node scripts/host/claude-api-lane.cjs --scan <file> [<file> ...]     is the key's value in these files? (counts only)
 *
 * The key: ANTHROPIC_API_KEY from the file the free-models Claude rung reads (G:\DEBASER-HOST\site.env, or FM_CLAUDE_ENV),
 * read with the rung's own reader. It goes ONLY into the child's environment: never an argument, never a file, never
 * printed. The child's environment starts clean of every ANTHROPIC_* and CLAUDE* variable of the caller (a Claude session
 * sets ANTHROPIC_BASE_URL, which would send the key elsewhere, and auth variables that outrank the key). In print mode
 * (-p) Claude Code always uses ANTHROPIC_API_KEY when it is set (code.claude.com/docs/en/authentication, precedence); the
 * run is stopped at once if the CLI's init message says any other source (apiKeySource is not "ANTHROPIC_API_KEY").
 * Everything the CLI prints passes through a redactor before it reaches the screen or the log; a hit is counted and the
 * run ends with exit 3.
 *
 * Spend: the CLI's own --max-budget-usd gets min(--cap, credit left - --keep), credit left being CLAUDE_CREDIT (in
 * scripts/free-models/state.mjs) minus every `usd` in the free-models ledger since that credit began. A watchdog also counts the tokens of each
 * answer (claudeCost, the rung's price list) and ends the run past 1.25 x that figure (the CLI's cap can be passed by one
 * answer). Each run is one ledger line: kind api-lane, caller API-LANE, usd = the CLI's total_cost_usd (the watchdog's
 * count when the CLI gave none), so `npm run ask -- ledger` shows it.
 *
 * Its git rules match the other lanes': it refuses a worktree on main or master; the brief's preface says heavy steps go
 * through heavy-step, commits stay on its branch and nothing is pushed to main without the coordinator's word.
 * Output: I:\DEBASER\sessions\api-lane\<stamp>-<name>.log (readable) and .jsonl (the CLI's events), and the run's summary
 * appended to <worktree>/Temp/api-lane/REPORT-<name>.md, where the builder writes its own report too.
 * Exit: the CLI's success 0; refused before starting 2; key seen in output 3; stopped (cap, watchdog, wrong billing) 4;
 * the CLI's error 1.
 */
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const REPO = process.env.API_LANE_REPO || path.resolve(__dirname, '..', '..'); // the repo whose free-models code it loads (tests: a copy elsewhere)
const LOG_DIR = process.env.API_LANE_LOG_DIR || 'I:\\DEBASER\\sessions\\api-lane';
const MODELS = { sonnet: 'claude-sonnet-5-5', opus: 'claude-opus-5-5', haiku: 'claude-haiku-5-5' };
const DEFAULT_CAP = 25;
const DEFAULT_KEEP = 20;
const MARK = '[ANTHROPIC_API_KEY]';

const args = process.argv.slice(2);
const opt = (name, fallback) => { const at = args.indexOf(name); return at !== -1 && args[at + 1] !== undefined ? args[at + 1] : fallback; };
const say = (line) => process.stdout.write(`${line}\n`);

async function load() {
  const providers = await import(pathToFileURL(path.join(REPO, 'scripts', 'free-models', 'providers.mjs')).href);
  const state = await import(pathToFileURL(path.join(REPO, 'scripts', 'free-models', 'state.mjs')).href);
  return { readClaudeKey: providers.readClaudeKey, claudeCost: providers.claudeCost, CLAUDE_ENV_FILE: providers.CLAUDE_ENV_FILE, makeState: state.makeState, CLAUDE_CREDIT: state.CLAUDE_CREDIT, onThisCredit: state.onThisCredit };
}

// Counts the key in a text and replaces it. A key shorter than 8 characters is no key (nothing to look for).
function redactor(key) {
  let hits = 0;
  const on = typeof key === 'string' && key.length >= 8;
  return {
    clean(text) {
      if (!on || !text.includes(key)) return text;
      const parts = text.split(key);
      hits += parts.length - 1;
      return parts.join(MARK);
    },
    hits: () => hits,
  };
}

// The Claude Code CLI: API_LANE_CLI (a test's fake, a .cjs run with node), the CLI this session runs in, the newest one the
// desktop app installed, or `claude` on PATH.
function findCli() {
  if (process.env.API_LANE_CLI) return process.env.API_LANE_CLI;
  if (process.env.CLAUDE_CODE_EXECPATH && /claude(\.exe)?$/i.test(process.env.CLAUDE_CODE_EXECPATH) && fs.existsSync(process.env.CLAUDE_CODE_EXECPATH)) return process.env.CLAUDE_CODE_EXECPATH;
  const base = path.join(process.env.LOCALAPPDATA || '', 'Claude-Data');
  const found = [];
  try {
    for (const box of fs.readdirSync(base)) {
      const cc = path.join(base, box, 'claude-code');
      if (!fs.existsSync(cc)) continue;
      for (const ver of fs.readdirSync(cc)) for (const hash of fs.readdirSync(path.join(cc, ver))) {
        const exe = path.join(cc, ver, hash, 'claude.exe');
        if (fs.existsSync(exe)) found.push({ ver: ver.split('.').map(Number), exe });
      }
    }
  } catch { /* none */ }
  found.sort((a, b) => { for (let i = 0; i < 3; i += 1) if ((a.ver[i] || 0) !== (b.ver[i] || 0)) return (b.ver[i] || 0) - (a.ver[i] || 0); return 0; });
  return found.length ? found[0].exe : 'claude';
}

function cleanEnv(key) {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (!/^(ANTHROPIC_|CLAUDE)/i.test(k)) env[k] = v;
  env.ANTHROPIC_API_KEY = key;
  env.FM_CALLER = 'API-LANE';
  return env;
}

function scan(files, key) {
  if (!key) { say('api-lane scan: no key to look for'); return 2; }
  let found = 0;
  for (const f of files) {
    let text = '';
    try { text = fs.readFileSync(f, 'utf8'); } catch { say(`api-lane scan: ${f}: unreadable`); continue; }
    const n = text.split(key).length - 1;
    found += n;
    say(`api-lane scan: ${f}: ${n ? `KEY FOUND ${n} time(s)` : 'clean'}`);
  }
  return found ? 1 : 0;
}

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
  else child.kill('SIGKILL');
}

function preface(name, branch, worktree) {
  return [
    `You are API-LANE "${name}", a headless DEBASER builder run by scripts/host/claude-api-lane.cjs and billed to Luke's Anthropic API credit (not his weekly Claude limit).`,
    `Worktree: ${worktree}, branch ${branch}. Follow CLAUDE.md and .claude/rules/core.md as every lane does. In particular:`,
    '- every heavy step (builds, verify, tsc, checks, dev servers, browser drives, shots) goes through heavy-step like any lane\'s;',
    `- commit only on ${branch}; never push main, never merge, without the coordinator's word;`,
    '- no database writes, no keys or .env* printed or copied, no deletes;',
    `- at the end, write your report to Temp/api-lane/REPORT-${name}.md in this worktree: what you did, commits, what you proved and what you could not.`,
    'There is no one to answer questions in this run: take the safe default, write the question in the report, and stop there.',
    '',
    '--- BRIEF ---',
    '',
  ].join('\n');
}

async function main() {
  const lib = await load();
  const key = lib.readClaudeKey();
  // PLANT-SLOT (the leak test puts a line here)

  if (args[0] === '--scan') return scan(args.slice(1), key);

  const worktree = opt('--worktree') ? path.resolve(opt('--worktree')) : null;
  const briefFile = opt('--brief') ? path.resolve(opt('--brief')) : null;
  const modelArg = opt('--model', 'sonnet');
  const model = MODELS[modelArg] || modelArg;
  const cap = Number(opt('--cap', DEFAULT_CAP));
  const keep = Number(opt('--keep', DEFAULT_KEEP));
  const name = String(opt('--name', 'API-LANE')).replace(/[^\w.-]+/g, '-').slice(0, 40);
  const refuse = (why) => { say(`api-lane: NOT STARTED: ${why}`); return 2; };

  if (!worktree || !briefFile) return refuse('say --worktree <path> and --brief <file>');
  if (!fs.existsSync(worktree)) return refuse(`no folder ${worktree}`);
  const git = spawnSync('git', ['-C', worktree, 'rev-parse', '--abbrev-ref', 'HEAD'], { encoding: 'utf8', windowsHide: true });
  const branch = (git.stdout || '').trim();
  if (git.status !== 0 || !branch) return refuse(`${worktree} is not a git worktree`);
  if (/^(main|master)$/.test(branch)) return refuse(`${worktree} is on ${branch}: an API lane works on its own branch`);
  let brief = '';
  try { brief = fs.readFileSync(briefFile, 'utf8').trim(); } catch { /* below */ }
  if (!brief) return refuse(`the brief ${briefFile} is missing or empty`);
  if (!/^claude-/.test(model)) return refuse(`unknown model ${modelArg} (sonnet, opus, haiku or a claude-* id)`);
  if (!(cap > 0) || !(keep >= 0)) return refuse('--cap must be above 0 and --keep 0 or more');
  if (!key) return refuse(`no ANTHROPIC_API_KEY in ${process.env.FM_CLAUDE_ENV || lib.CLAUDE_ENV_FILE}`);

  const state = lib.makeState();
  const spent = lib.onThisCredit(state.ledger()).reduce((sum, l) => sum + Number(l.usd), 0);
  const left = lib.CLAUDE_CREDIT.usd - spent;
  const allowed = Math.floor(Math.min(cap, left - keep) * 100) / 100;
  if (!(allowed >= 0.01)) return refuse(`the credit has $${left.toFixed(2)} left by the ledger and $${keep.toFixed(2)} stays untouched: nothing to spend`);

  fs.mkdirSync(LOG_DIR, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '').slice(0, 15);
  const logFile = path.join(LOG_DIR, `${stamp}-${name}.log`);
  const eventsFile = path.join(LOG_DIR, `${stamp}-${name}.jsonl`);
  const red = redactor(key);
  const log = (line) => { const clean = red.clean(String(line)); fs.appendFileSync(logFile, `${clean}\n`); say(clean); };

  const cli = findCli();
  const cliArgs = ['-p', '--output-format', 'stream-json', '--verbose', '--model', model, '--max-budget-usd', allowed.toFixed(2), '--permission-mode', 'bypassPermissions'];
  const [cmd, cmdArgs] = /\.c?js$/i.test(cli) ? [process.execPath, [cli, ...cliArgs]] : [cli, cliArgs];
  log(`api-lane: ${name} starting ${new Date().toISOString()}: ${model} in ${worktree} (branch ${branch}); brief ${briefFile}`);
  log(`api-lane: spend cap $${allowed.toFixed(2)} (asked $${cap.toFixed(2)}; credit $${lib.CLAUDE_CREDIT.usd.toFixed(2)}, $${spent.toFixed(2)} spent by the ledger, $${keep.toFixed(2)} kept); CLI ${cli}`);
  log(`api-lane: log ${logFile}; events ${eventsFile}`);

  const started = Date.now();
  const child = spawn(cmd, cmdArgs, { cwd: worktree, env: cleanEnv(key), windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  child.stdin.end(`${preface(name, branch, worktree)}${brief}\n`);

  const usageById = new Map();
  let result = null;
  let source = null;
  let stopped = null;
  const estimate = () => [...usageById.values()].reduce((s, u) => s + lib.claudeCost(model, u), 0);
  const stop = (why) => { if (stopped) return; stopped = why; log(`api-lane: STOPPING: ${why}`); killTree(child); };

  const onEvent = (ev) => {
    if (ev.type === 'system' && ev.subtype === 'init') {
      source = ev.apiKeySource;
      log(`api-lane: CLI started: model ${ev.model}, key source ${ev.apiKeySource}, Claude Code ${ev.claude_code_version || '?'}`);
      if (ev.apiKeySource !== 'ANTHROPIC_API_KEY') stop(`the CLI says its key source is "${ev.apiKeySource}", not ANTHROPIC_API_KEY: it would not bill the API credit`);
    } else if (ev.type === 'assistant' && ev.message) {
      if (ev.message.id && ev.message.usage) usageById.set(ev.message.id, ev.message.usage);
      for (const part of ev.message.content || []) {
        if (part.type === 'text' && part.text) log(`claude: ${part.text.slice(0, 2000)}`);
        if (part.type === 'tool_use') log(`tool: ${part.name} ${JSON.stringify(part.input || {}).slice(0, 300)}`);
      }
      const est = estimate();
      if (est > allowed * 1.25 + 0.02) stop(`the watchdog counts $${est.toFixed(4)} of tokens, past 1.25 x the $${allowed.toFixed(2)} cap`);
    } else if (ev.type === 'result') {
      result = ev;
    }
  };

  let buf = '';
  child.stdout.on('data', (d) => {
    buf += d.toString('utf8');
    let at;
    while ((at = buf.indexOf('\n')) !== -1) {
      const line = red.clean(buf.slice(0, at));
      buf = buf.slice(at + 1);
      if (!line.trim()) continue;
      fs.appendFileSync(eventsFile, `${line}\n`);
      try { onEvent(JSON.parse(line)); } catch { log(`cli: ${line.slice(0, 2000)}`); }
    }
  });
  child.stderr.on('data', (d) => log(`cli stderr: ${d.toString('utf8').trimEnd().slice(0, 2000)}`));
  const onSignal = () => stop('the launcher was interrupted');
  process.on('SIGINT', onSignal);
  process.on('SIGTERM', onSignal);

  const code = await new Promise((resolve) => child.on('close', (c) => resolve(c)));
  if (buf.trim()) { const line = red.clean(buf); fs.appendFileSync(eventsFile, `${line}\n`); try { onEvent(JSON.parse(line)); } catch { log(`cli: ${line.slice(0, 2000)}`); } }

  const seconds = Math.round((Date.now() - started) / 1000);
  const est = estimate();
  const usd = result && Number(result.total_cost_usd) >= 0 ? Number(result.total_cost_usd) : est;
  const capHit = result && result.subtype === 'error_max_budget_usd';
  const ok = !!(result && result.subtype === 'success' && !result.is_error && !stopped && red.hits() === 0);
  const why = stopped || (capHit ? `the CLI stopped at its $${allowed.toFixed(2)} cap` : result ? (result.is_error ? `the CLI ended in error: ${result.subtype}${result.api_error_status ? ` (HTTP ${result.api_error_status})` : ''}${result.result ? `: ${String(result.result).slice(0, 200)}` : ''}` : '') : `the CLI ended with no result (exit ${code})`);
  state.record({ kind: 'api-lane', caller: 'API-LANE', provider: 'claude', model, ok, usd: Number(usd.toFixed(6)), seconds, name, branch, turns: result ? result.num_turns : null, ...(why ? { why: red.clean(why).slice(0, 300) } : {}) });

  const summary = `api-lane: ${name} ended: ${ok ? 'success' : `NOT OK (${red.clean(why)})`}; ${model}, ${seconds} s, ${result ? result.num_turns : '?'} turns, $${usd.toFixed(4)} (CLI ${result && result.total_cost_usd !== undefined ? `$${Number(result.total_cost_usd).toFixed(4)}` : 'gave none'}, watchdog $${est.toFixed(4)}) of the $${allowed.toFixed(2)} cap; key source ${source || '?'}; ledger line written (caller API-LANE)`;
  if (result && result.result && result.subtype === 'success') log(`result: ${String(result.result).slice(0, 4000)}`);
  log(summary);
  if (red.hits()) log(`api-lane: THE KEY'S VALUE APPEARED ${red.hits()} time(s) in the CLI's output; it was replaced by ${MARK} before anything was shown or written. Tell the coordinator.`);
  try {
    const repDir = path.join(worktree, 'Temp', 'api-lane');
    fs.mkdirSync(repDir, { recursive: true });
    fs.appendFileSync(path.join(repDir, `REPORT-${name}.md`), `\n## Launcher (${new Date().toISOString()})\n${red.clean(summary)}\nLog: ${logFile}\n`);
  } catch { /* the log has it */ }
  if (red.hits()) return 3;
  if (stopped || capHit) return 4;
  return ok ? 0 : 1;
}

main().then((code) => { process.exitCode = code; }, (error) => { say(`api-lane: failed: ${String(error && error.message).split('\n')[0]}`); process.exitCode = 1; });
