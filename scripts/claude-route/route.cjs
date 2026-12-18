#!/usr/bin/env node
/*
 * CLAUDE ROUTES (2026-12-16): four ways to start Claude Code, so bulk work stays off the $20 Pro weekly limit.
 *   claude-pro    the Pro subscription, config dir ~/.claude-acc2, Sonnet only (never Opus): orchestration, plans, diff
 *                 reviews, multi-file edits.
 *   claude-api    Luke's funded business key, config dir ~/.claude-api, Sonnet by default (Opus only if asked with --model):
 *                 heavy or overflow work. Headless and capped: scripts/host/claude-api-lane.cjs.
 *   claude-local  the gaming PC's Ollama (gemma4-12b-32k) over an SSH tunnel; read/explain/draft only (plan mode).
 *   claude-or     OpenRouter, hosted: same limits as local. Needs CLAUDE_OR_MODEL (an OpenRouter model id).
 * Secrets: only variable NAMES appear here. ANTHROPIC_API_KEY is read from G:\DEBASER-HOST\site.env (FM_CLAUDE_ENV) and
 * OPENROUTER_API_KEY from the repo's .env.local; each goes only into the child's environment, never an argument or a file.
 * The child starts clean of every ANTHROPIC_* and CLAUDE* variable of the caller, so a key can't go to the wrong address.
 * local and or run in plan mode by default (no edits, no commits); code sent to a hosted model leaves the house, so
 * never .env*, secrets or database output (SPEC-free-models.md). Dry run: CLAUDE_ROUTE_DRY=1 prints the plan, no secrets.
 * WORKERS (headless, billed away from Pro): `claude-local -p "..."`, `claude-or -p "..."`, `claude-api -p "..." --max-budget-usd 3`.
 *   --write  (local, or, api) = --permission-mode acceptEdits: the worker may edit files.
 *   --yolo   (local, or, api) = --dangerously-skip-permissions: refused unless the folder is a linked git worktree off main/master.
 *   claude-api -p without --max-budget-usd gets CLAUDE_API_MAX_USD (default 5). Interactive claude-api has no cap.
 *   claude-local uses gemma4-12b-32k: gemma4:12b with num_ctx 32768, made on the PC (ollama create; remove with ollama rm).
 *   Ollama's default there is 4096, and Claude Code's own prompt is longer, so the plain model answers HTTP 400.
 *   claude-local turns thinking off (MAX_THINKING_TOKENS=0) so gemma4:12b answers instead of spending its tokens
 *   reasoning (probed 2026-12-16: 28 tokens with thinking on, 2 off); CLAUDE_LOCAL_THINK=1 turns it back on.
 *   Headless local/or workers (-p) also get --bare (no hooks, CLAUDE.md, MCP or auto-memory: a smaller prompt for a small
 *   model, so give the task everything it needs); --no-bare keeps the project's context.
 *   claude-or picks CLAUDE_OR_MODEL (environment, then .env.local), else the first ':free' model the switchboard uses.
 */
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const profile = process.argv[2];
const raw = process.argv.slice(3);
const WRITE = raw.includes('--write');
const NO_BARE = raw.includes('--no-bare');
const YOLO = raw.includes('--yolo');
const args = raw.filter((a) => a !== '--write' && a !== '--yolo' && a !== '--no-bare');
const home = os.homedir();
const REPO = path.resolve(__dirname, '..', '..');
const SITE_ENV = process.env.FM_CLAUDE_ENV || 'G:\\DEBASER-HOST\\site.env';
const dry = process.env.CLAUDE_ROUTE_DRY === '1';

function fail(msg) { console.error(`claude-${profile || '?'}: ${msg}`); process.exit(2); }

function readVar(file, name) {
  try {
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
      const m = new RegExp(`^\\s*${name}\\s*=\\s*(.*?)\\s*$`).exec(line);
      if (m) return m[1].replace(/^["']|["']$/g, '').trim();
    }
  } catch { /* no file */ }
  return '';
}

function findCli() {
  if (process.env.CLAUDE_ROUTE_CLI) return process.env.CLAUDE_ROUTE_CLI;
  const x = process.env.CLAUDE_CODE_EXECPATH;
  if (x && /claude(\.exe)?$/i.test(x) && fs.existsSync(x)) return x;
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

function cleanEnv() {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (!/^(ANTHROPIC_|CLAUDE)/i.test(k)) env[k] = v;
  return env;
}

const hasFlag = (...f) => args.some((a) => f.includes(a.split('=')[0]));
const headless = () => hasFlag('-p', '--print');
const OR_DEFAULT_MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free'; // first of MODELS.openrouter in scripts/free-models/hosted.mjs
function git(...a) { const r = spawnSync('git', a, { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : ''; }
/** --write / --yolo for a worker. --yolo only in a linked worktree that is not on main or master. */
function needLinkedWorktree(what, instead) {
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD');
  const linked = git('rev-parse', '--git-dir') !== git('rev-parse', '--git-common-dir');
  if (!linked || /^(main|master|HEAD)$/.test(branch)) fail(`${what} needs a linked git worktree on its own branch (not main or master); ${instead}.`);
}
/** Raw permission flags typed straight through (not --write/--yolo): the same worktree rule as --yolo. Plan mode is always allowed. */
function rawPermissionFlags() {
  const bad = [];
  args.forEach((a, i) => {
    const name = a.split('=')[0];
    if (name === '--dangerously-skip-permissions' || name === '--allow-dangerously-skip-permissions') bad.push(name);
    else if (name === '--permission-mode') {
      const v = a.includes('=') ? a.split('=')[1] : args[i + 1];
      if (v !== 'plan') bad.push(`--permission-mode ${v || ''}`.trim());
    }
  });
  if (bad.length) needLinkedWorktree(bad.join(', '), 'use --write here, or plan mode');
}
function writeFlags() {
  rawPermissionFlags(); // called for api, local and or, never pro
  if (YOLO) {
    needLinkedWorktree('--yolo', 'use --write here');
    return ['--dangerously-skip-permissions'];
  }
  return WRITE ? ['--permission-mode', 'acceptEdits'] : [];
}
const modelArg = () => { const i = args.findIndex((a) => a === '--model' || a.startsWith('--model=')); return i < 0 ? '' : (args[i].includes('=') ? args[i].split('=')[1] : args[i + 1] || ''); };

function freePort() {
  return new Promise((res) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)); }); });
}

async function main() {
  const env = cleanEnv();
  let pre = [];
  let tunnel = null;
  let note = '';
  if (profile === 'pro') {
    if (/opus/i.test(modelArg())) fail('the Pro lane is Sonnet only (never Opus); use claude-api for Opus.');
    env.CLAUDE_CONFIG_DIR = process.env.CLAUDE_PRO_CONFIG_DIR || path.join(home, '.claude-acc2');
    if (!hasFlag('--model')) pre = ['--model', 'sonnet'];
    note = 'Pro subscription, Sonnet';
  } else if (profile === 'api') {
    const key = readVar(SITE_ENV, 'ANTHROPIC_API_KEY');
    if (!key) fail(`no ANTHROPIC_API_KEY in ${SITE_ENV}`);
    env.ANTHROPIC_API_KEY = key;
    env.CLAUDE_CONFIG_DIR = process.env.CLAUDE_API_CONFIG_DIR || path.join(home, '.claude-api');
    if (!hasFlag('--model')) pre = ['--model', 'sonnet'];
    pre.push(...writeFlags());
    if (headless() && !hasFlag('--max-budget-usd')) pre.push('--max-budget-usd', process.env.CLAUDE_API_MAX_USD || '5');
    note = 'business API key (billed to credit), config .claude-api; headless capped runs: scripts/host/claude-api-lane.cjs';
  } else if (profile === 'local') {
    const model = process.env.CLAUDE_LOCAL_MODEL || 'gemma4-12b-32k';
    let url = process.env.OLLAMA_PC_URL; // set it only if Ollama listens on the LAN; by default it is reached over SSH
    if (!url) {
      const port = await freePort();
      if (dry) url = `http://127.0.0.1:${port} (SSH tunnel to gaming-pc, started on a real run)`;
      else {
        tunnel = spawn('ssh', ['-o', 'BatchMode=yes', '-N', '-o', 'ExitOnForwardFailure=yes', '-L', `${port}:127.0.0.1:11434`, 'gaming-pc'], { stdio: 'ignore', windowsHide: true });
        url = `http://127.0.0.1:${port}`;
        let up = false;
        for (let i = 0; i < 20 && !up; i += 1) {
          await new Promise((r) => setTimeout(r, 500));
          up = await fetch(`${url}/api/version`, { signal: AbortSignal.timeout(2000) }).then((r) => r.ok, () => false);
        }
        if (!up) { tunnel.kill(); fail('gaming PC Ollama did not answer through SSH (PC off, asleep, or in a game?).'); }
      }
    }
    env.ANTHROPIC_BASE_URL = url;
    env.ANTHROPIC_AUTH_TOKEN = 'ollama';
    env.ANTHROPIC_API_KEY = '';
    env.CLAUDE_CONFIG_DIR = process.env.CLAUDE_LOCAL_CONFIG_DIR || path.join(home, '.claude-local');
    if (!hasFlag('--model')) pre.push('--model', model);
    const wf = writeFlags();
    if (wf.length) pre.push(...wf);
    else if (!hasFlag('--permission-mode', '--dangerously-skip-permissions')) pre.push('--permission-mode', 'plan');
    if (headless() && !NO_BARE && !hasFlag('--bare')) pre.push('--bare');
    if (process.env.CLAUDE_LOCAL_THINK !== '1') env.MAX_THINKING_TOKENS = '0';
    note = `gaming PC Ollama ${model} at ${url}, ${wf.length ? wf.join(' ') : 'plan mode'}, thinking ${env.MAX_THINKING_TOKENS === '0' ? 'off' : 'on'}`;
  } else if (profile === 'or') {
    const model = process.env.CLAUDE_OR_MODEL || readVar(path.join(REPO, '.env.local'), 'CLAUDE_OR_MODEL') || OR_DEFAULT_MODEL;
    const token = process.env.OPENROUTER_API_KEY || readVar(path.join(REPO, '.env.local'), 'OPENROUTER_API_KEY') || readVar('G:\\debaser.site\\.env.local', 'OPENROUTER_API_KEY');
    if (!token) fail('no OPENROUTER_API_KEY (environment or .env.local).');
    env.ANTHROPIC_BASE_URL = 'https://openrouter.ai/api';
    env.ANTHROPIC_AUTH_TOKEN = token;
    env.ANTHROPIC_API_KEY = '';
    env.CLAUDE_CONFIG_DIR = process.env.CLAUDE_OR_CONFIG_DIR || path.join(home, '.claude-or');
    if (!hasFlag('--model')) pre.push('--model', model);
    const wf = writeFlags();
    if (wf.length) pre.push(...wf);
    else if (!hasFlag('--permission-mode', '--dangerously-skip-permissions')) pre.push('--permission-mode', 'plan');
    if (headless() && !NO_BARE && !hasFlag('--bare')) pre.push('--bare');
    if (process.env.CLAUDE_OR_THINK !== '1') env.MAX_THINKING_TOKENS = '0';
    note = `OpenRouter ${model} (hosted: code leaves the house), ${wf.length ? wf.join(' ') : 'plan mode'}`;
  } else fail('profile must be pro, api, local or or.');

  const cli = findCli();
  const full = [...pre, ...args];
  if (dry) {
    const shown = Object.keys(env).filter((k) => /^(ANTHROPIC_|CLAUDE|MAX_THINKING)/.test(k)).map((k) => `${k}=${/KEY|TOKEN/.test(k) ? (env[k] ? '<set>' : '<empty>') : env[k]}`);
    console.log(JSON.stringify({ profile, note, cli, args: full, env: shown }, null, 1));
    return;
  }
  console.error(`claude-${profile}: ${note}`);
  const child = spawn(cli, full, { env, stdio: 'inherit' });
  child.on('exit', (code) => { if (tunnel) tunnel.kill(); process.exit(code ?? 0); });
}
main();
