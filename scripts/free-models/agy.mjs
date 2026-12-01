/*
 * FREE MODELS, `review` through Google's own tool (R1201-17 step B): Antigravity CLI (`agy`) on SERVER, signed in by
 * Luke with their AI Pro account, as a reviewer that may touch nothing. Public program code and plans only, through the
 * same gate as step A (switchboard.mjs `reviewInput`); one fresh chat per ask; a draft; and whenever anything here is
 * not exactly as proved, it is passed over and step A (the free Gemini key) answers.
 *
 * AGY_ROUTE is on because the canary (a made-up key it must not be able to read) held on SERVER by hand, 2026-12-01:
 * read, shell and @ mention leaked it with reads allowed, and under these locks every tool was refused, subagents' too.
 * Not covered by any rule: its web search and its timer. To prove a new version or new settings: run the canary again,
 * then set PROVED to what was proved.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { homedir, hostname } from 'node:os';
import { dirname, join } from 'node:path';
import { secretIn } from './guard.mjs';
import { Skip } from './providers.mjs';

export const AGY_ROUTE = true;
export const PROVED = {
  version: '1.5.21',
  sha256: '937CB9AE141B4FF2E0488BBDFE348E534728F5A16FFF3241B162B6D23A4C74E4',
  /** Of settings.json as the program itself last wrote it. Set with AGY_ROUTE, never before the canary. */
  settingsSha256: '2651C9E6B12A1127BC34BCD11A9BD048CD2CB681AEF17D49F0EAA32C1AF5CF5B',
  /** A Gemini model by name, so nothing else the plan offers can be the default. */
  model: 'gemini-4-hydrogen-medium',
};
export const AGY_MS = 180_000;
/**
 * Signed out, a headless run starts Google's sign-in (a link, and it may open a page on SERVER's screen) and waits for a
 * code. It is stopped at once, and not tried again for this long.
 */
export const SIGNED_OUT_SECONDS = 12 * 3600;
const SIGN_IN_ASKED = /authentication required|waiting for authentication/i;
/** Its own words for a spent allowance (never read from an answer that succeeded, which may well discuss quotas). */
const QUOTA_ASKED = /quota|rate.?limit|resource.?exhausted|too many requests|usage limit|\b429\b/i;
/** Seconds to the next UTC midnight, an hour at least: a quota or limit reply holds it until the next day (the coordinator, 2026-12-01). */
export const untilNextDay = (now = Date.now()) => Math.max(3600, Math.ceil((Date.UTC(new Date(now).getUTCFullYear(), new Date(now).getUTCMonth(), new Date(now).getUTCDate() + 1) - now) / 1000));
export const DENY = ['read_file(*)', 'write_file(*)', 'command(*)', 'read_url(*)', 'execute_url(*)', 'download_url(*)', 'mcp(*)'];

/** All the program gets of this process's environment: enough to start and to find its sign-in in Windows. */
const KEEP = ['SystemRoot', 'SystemDrive', 'windir', 'ComSpec', 'PATHEXT', 'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'USERNAME', 'USERDOMAIN', 'COMPUTERNAME', 'APPDATA', 'LOCALAPPDATA', 'ProgramData', 'ProgramFiles', 'TEMP', 'TMP', 'OS', 'PROCESSOR_ARCHITECTURE', 'NUMBER_OF_PROCESSORS'];

export function strippedEnv(from = process.env) {
  const env = {};
  for (const name of KEEP) if (from[name]) env[name] = from[name];
  const system = env.SystemRoot ?? 'C:\\Windows';
  env.PATH = `${system}\\System32;${system}`;
  env.AGY_CLI_DISABLE_AUTO_UPDATE = 'true';
  return env;
}

const samePlace = (a, b) => String(a).replace(/[\\/]+/g, '/').toLowerCase() === String(b).replace(/[\\/]+/g, '/').toLowerCase();

/** Why these settings do not lock it down, or null. Reads what they say: the program rewrites the file its own way. */
export function settingsRefusal(file, proved = PROVED, room = null) {
  let bytes;
  let settings;
  try {
    bytes = readFileSync(file);
    settings = JSON.parse(bytes.toString('utf8'));
  } catch {
    return 'its settings file is missing or is not readable JSON';
  }
  const rules = settings?.permissions ?? {};
  const missing = DENY.filter((rule) => !(Array.isArray(rules.deny) && rules.deny.includes(rule)));
  if (missing.length > 0) return `its settings no longer deny ${missing.join(', ')}`;
  if (Array.isArray(rules.allow) && rules.allow.length > 0) return 'its settings allow something';
  if (settings.toolPermission !== 'strict') return 'its settings are not "strict"';
  if (settings.agentMode !== undefined && settings.agentMode !== '') return `its settings set the mode "${settings.agentMode}"`;
  if (settings.useG1Credits !== undefined && settings.useG1Credits !== false) return 'AI credits are switched on';
  if (settings.modelProvider !== undefined) return 'its settings name a model provider (that can bill)';
  // `gcp` is what its "Use a Google Cloud project" sign-in writes (project and region).
  const cloud = ['gcp', 'customModelsConfig', 'auth'].find((key) => settings[key] !== undefined);
  if (cloud) return `its settings name a Google Cloud project or another way to bill ("${cloud}")`;
  // A folder it was told to trust (its first screen asks about the one it is started in): only ever the empty room.
  const trusted = settings.trustedWorkspaces ?? [];
  if (!Array.isArray(trusted) || trusted.some((folder) => !room || !samePlace(folder, room))) return 'its settings trust a folder besides its room';
  if (proved.settingsSha256 && createHash('sha256').update(bytes).digest('hex').toUpperCase() !== proved.settingsSha256) return 'its settings file is not the proved one';
  return null;
}

const holdsFile = (folder) => {
  if (!existsSync(folder)) return false;
  if (!statSync(folder).isDirectory()) return true;
  return readdirSync(folder).some((name) => holdsFile(join(folder, name)));
};

/**
 * Things the program loads by itself (Google's "customization discovery" and hooks pages): instruction files would be
 * fed into every review, and hooks and MCP servers run commands of their own.
 */
export function loadedRefusal(geminiHome) {
  const config = ['AGENTS.md', 'GEMINI.md', 'hooks.json', 'skills.json', 'rules.json', 'agents.json', 'plugins.json', 'rules', 'skills', 'agents', 'plugins'];
  const places = ['GEMINI.md', 'AGENTS.md', 'skills', 'antigravity-cli/skills', 'antigravity-cli/plugins', ...config.map((name) => `config/${name}`)];
  const found = places.find((place) => holdsFile(join(geminiHome, place)));
  return found ? `it would load .gemini/${found} by itself` : ownFilesRefusal(geminiHome);
}

const json = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};
const only = (value, names) => value !== null && typeof value === 'object' && Object.keys(value).every((key) => names.includes(key));

/** The files the program wrote for itself on its first start (seen 2026-12-01): refused once they hold anything more. */
function ownFilesRefusal(geminiHome) {
  const mcp = join(geminiHome, 'config', 'mcp_config.json');
  if (existsSync(mcp) && readFileSync(mcp, 'utf8').trim()) {
    const value = json(mcp);
    if (!only(value, ['mcpServers']) || Object.keys(value.mcpServers ?? {}).length > 0) return 'it has MCP servers set up (.gemini/config/mcp_config.json)';
  }
  const config = join(geminiHome, 'config', 'config.json');
  if (existsSync(config)) {
    const value = json(config);
    if (!only(value, ['plugins']) || !only(value.plugins ?? {}, ['swarm'])) return '.gemini/config/config.json holds more than the program wrote itself';
  }
  const projects = join(geminiHome, 'config', 'projects');
  for (const name of existsSync(projects) ? readdirSync(projects) : []) {
    const value = json(join(projects, name));
    if (!only(value, ['id', 'name', 'projectResources']) || Object.keys(value.projectResources ?? {}).length > 0) return `its project file ${name} gives the project something`;
  }
  return null;
}

/** The room must be empty, and in no repository (it reads instruction files and hooks up to a repository's root). */
export function roomRefusal(room) {
  if (!existsSync(room)) return 'its room folder is missing';
  if (readdirSync(room).length > 0) return 'its room folder is not empty';
  for (let at = room; ; at = dirname(at)) {
    if (existsSync(join(at, '.git'))) return 'its room is inside a repository';
    if (dirname(at) === at) return null;
  }
}

const powershell = (script, env) => spawnSync(join(env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', script], { env, encoding: 'utf8', windowsHide: true, timeout: 60_000 });

/**
 * Google ships a "swarm" plugin inside the program, switched on by itself: a small web board for watching several agents,
 * run as `node main.mjs` and restarted whenever it stops. These are the processes that look like it (never this query).
 */
const SIDECAR_QUERY = `$ErrorActionPreference = 'Stop'; $n = @(Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $PID -and $_.Name -eq 'node.exe' -and $_.CommandLine -match 'swarm_board|\\s"?main\\.mjs"?\\s*$' }).Count; "found $n"`;

/** The name its sign-in is kept under in Windows' Credential Manager (seen 2026-12-01). Only the name is ever read. */
export const SIGN_IN_ENTRY = 'gemini:antigravity';

/** The program itself: the proved file first (nothing else is ever run), then Google's signature, then its version. */
export const exeFacts = {
  sha256: (exe) => createHash('sha256').update(readFileSync(exe)).digest('hex').toUpperCase(),
  /** Whether Windows holds its sign-in. `cmdkey` lists names and never a password. */
  signedIn(env, entry = SIGN_IN_ENTRY) {
    const out = spawnSync(join(env.SystemRoot ?? 'C:\\Windows', 'System32', 'cmdkey.exe'), [`/list:${entry}`], { env, encoding: 'utf8', windowsHide: true, timeout: 30_000 });
    return String(out.stdout ?? '').includes(`Target: ${entry}`);
  },
  /** How many helper processes are running, or null when the list could not be read. */
  sidecar(env) {
    const found = /^found (\d+)/m.exec(String(powershell(SIDECAR_QUERY, env).stdout ?? ''));
    return found ? Number(found[1]) : null;
  },
  signature(exe, env) {
    const script = '$s = Get-AuthenticodeSignature -LiteralPath $env:AGY_EXE; "$($s.Status)"; "$($s.SignerCertificate.Subject)"';
    const out = powershell(script, { ...env, AGY_EXE: exe });
    const [status = '', subject = ''] = String(out.stdout ?? '').trim().split(/\r?\n/);
    return { status, subject };
  },
  version(exe, env, cwd) {
    const out = spawnSync(exe, ['--version'], { env, cwd, encoding: 'utf8', windowsHide: true, timeout: 30_000 });
    return String(out.stdout ?? '').trim();
  },
};

export function exeRefusal(exe, { env, cwd, proved = PROVED, facts = exeFacts }) {
  if (facts.sha256(exe) !== proved.sha256) return 'the program is not the proved file (it may have updated itself)';
  const signed = facts.signature(exe, env);
  if (signed.status !== 'Valid' || !/(^|, )O=Google LLC(,|$)/.test(signed.subject)) return "the program's signature is not Google's";
  const version = facts.version(exe, env, cwd);
  if (version !== proved.version) return `the program's version is ${version || 'unknown'}, not the proved ${proved.version}`;
  return null;
}

export function sidecarRefusal(env, facts = exeFacts) {
  const running = facts.sidecar(env);
  if (running === null) return "whether its 'swarm' helper is running could not be checked";
  return running > 0 ? "its 'swarm' helper is running" : null;
}

const killTree = (child, env) => {
  if (process.platform === 'win32') spawnSync(join(env.SystemRoot ?? process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'taskkill.exe'), ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 15_000 });
  child.kill();
};

/** One run: the words in on stdin, nothing on the command line but switches, killed with its children at the limit. */
export function runAgy({ command, args, input, env, cwd, maxMs, signal, stopOn }) {
  return new Promise((done) => {
    const child = spawn(command, args, { cwd, env, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    let timedOut = false;
    let stopped = false;
    let finished = false;
    let last;
    const finish = (code) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      clearTimeout(last);
      signal?.removeEventListener('abort', stop);
      done({ code, out, err, timedOut, stopped });
    };
    const end = () => {
      killTree(child, env);
      // A grandchild holding the pipes open must not hold the caller.
      last = setTimeout(() => finish(null), 5000);
    };
    const stop = () => {
      timedOut = true;
      end();
    };
    const timer = setTimeout(stop, maxMs);
    signal?.addEventListener('abort', stop);
    child.stdout.setEncoding('utf8').on('data', (chunk) => {
      if (out.length < 4_000_000) out += chunk;
    });
    child.stderr.setEncoding('utf8').on('data', (chunk) => {
      if (err.length < 100_000) err += chunk;
      if (stopOn && !stopped && !finished && stopOn.test(err)) {
        stopped = true;
        clearTimeout(timer);
        end();
      }
    });
    child.on('error', (error) => {
      err += error.message;
      finish(null);
    });
    child.on('close', finish);
    child.stdin.on('error', () => {});
    child.stdin.end(input);
  });
}

/** Of its stream-json lines: the `result` event's answer, and any tool it reached for. */
export function readStream(out) {
  const tools = new Set();
  let result = null;
  for (const line of String(out).split(/\r?\n/)) {
    let event;
    try {
      event = JSON.parse(line);
    } catch {
      continue;
    }
    if (event?.event === 'step_update' && event.step_update?.step_type === 'tool') tools.add(String(event.step_update.tool_name ?? 'unnamed'));
    if (event?.event === 'result') result = event.result ?? null;
  }
  return { result, tools: [...tools] };
}

export function agyProvider({
  stateDir,
  secrets = [],
  proved = PROVED,
  host = hostname(),
  from = process.env,
  // A real folder: what a Claude session writes under AppData lands in the Claude app's private box, where Luke's own
  // windows and Windows' scheduled tasks do not see it.
  exe = join(stateDir, 'agy', 'bin', 'agy.exe'),
  geminiHome = join(from.USERPROFILE ?? homedir(), '.gemini'),
  room = join(stateDir, 'agy-room'),
  facts = exeFacts,
  run = runAgy,
} = {}) {
  const settings = join(geminiHome, 'antigravity-cli', 'settings.json');
  const refusal = (env) => settingsRefusal(settings, proved, room) ??loadedRefusal(geminiHome) ?? roomRefusal(room) ?? exeRefusal(exe, { env, cwd: room, proved, facts }) ?? sidecarRefusal(env, facts);
  return {
    name: 'agy',
    outside: true,
    /** The cheap part: a worker, the phone or a machine without it is simply "not available". */
    available() {
      if (host.toLowerCase() !== 'server') return "Google's tool is only on SERVER";
      return existsSync(exe) ? null : "Google's tool is not installed";
    },
    async ask({ system, prompt, maxMs = AGY_MS, signal }) {
      const absent = this.available();
      if (absent) throw new Skip(absent);
      const env = strippedEnv(from);
      const no = refusal(env);
      if (no) throw new Skip(`not used: ${no}`);
      // Signed out it would start a sign-in (a page on SERVER's screen), so it is not run at all.
      if (!facts.signedIn(env)) throw new Skip('not signed in');
      const words = `${system}\n\n${prompt}`;
      const secret = secretIn(words, secrets);
      if (secret) throw new Skip(`not used: the input holds ${secret}`);
      const limit = Math.min(maxMs, AGY_MS);
      // Never --add-dir, --dangerously-skip-permissions, --remote-control, --settings or a prompt on the command line.
      const args = ['--input-format', 'stream-json', '--output-format', 'stream-json', '--model', proved.model, '--disable-slash-commands', '--print-timeout', `${Math.ceil(limit / 1000)}s`];
      const ran = await run({ command: exe, args, input: `${JSON.stringify({ event: 'user', message: { content: words } })}\n`, env, cwd: room, maxMs: limit, signal, stopOn: SIGN_IN_ASKED });
      // The program rewrites its settings when it starts: an answer given under a lost lock is not taken.
      const since = settingsRefusal(settings, { ...proved, settingsSha256: null }, room) ?? roomRefusal(room) ?? sidecarRefusal(env, facts);
      if (since) throw new Skip(`its answer was thrown away: after the run ${since}`);
      const { result, tools } = readStream(ran.out);
      // Read from its own messages only, never from the answer: a diff may well say "authentication required".
      if (result?.status !== 'SUCCESS' && SIGN_IN_ASKED.test(`${ran.err}\n${result?.error ?? ''}`)) throw new Skip('not signed in', SIGNED_OUT_SECONDS);
      if (result?.status !== 'SUCCESS' && QUOTA_ASKED.test(`${ran.err}\n${result?.error ?? ''}`)) throw new Skip('its quota or limit is reached', untilNextDay());
      if (ran.timedOut) throw new Skip(`no answer in ${Math.round(limit / 1000)} s`);
      if (ran.code !== 0 || result?.status !== 'SUCCESS') throw new Skip(`it failed (${result?.status ?? `exit ${ran.code}`})`);
      const text = String(result.response ?? '').trim();
      if (!text) throw new Skip('it answered nothing');
      // Its filter's refusal comes back as a successful answer (seen 2026-12-01).
      if (/^This request was blocked by Gemini's filters/i.test(text)) throw new Skip("Google's filter blocked the request");
      const note = tools.length > 0 ? `\n\n(It reached for a tool during this review: ${tools.join(', ')}.)` : '';
      return { text: `${text}${note}`, model: proved.model, tokensIn: Number(result.usage?.input_tokens) || 0, tokensOut: Number(result.usage?.output_tokens) || 0 };
    },
  };
}
